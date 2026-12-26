// TidyStatement backend: PayPal checkout redirect, payment notification (IPN),
// licence lookup, anonymous page counters and the contact form.
// No statement data ever reaches this function.

const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SB_SECRET_KEY") ?? "";
const PAYPAL_EMAIL = (Deno.env.get("PAYPAL_EMAIL") ?? "").toLowerCase();
const SITE = Deno.env.get("SITE_URL") ?? "https://bikashnayak36331-pixel.github.io/tidystatement/";
const PRICE = Number(Deno.env.get("PRICE_USD") ?? "19");
const TEST_TOKEN = Deno.env.get("TEST_TOKEN") ?? "";

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Max-Age": "86400",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json", "cache-control": "no-store" } });
}

async function db(path: string, init: RequestInit & { prefer?: string } = {}): Promise<Response> {
  const headers: Record<string, string> = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "content-type": "application/json" };
  if (init.prefer) headers.Prefer = init.prefer;
  return await fetch(`${SB_URL}/rest/v1/${path}`, { ...init, headers });
}

function newKey(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  let out = "TS";
  for (let i = 0; i < 20; i++) { if (i % 5 === 0) out += "-"; out += alphabet[bytes[i] % alphabet.length]; }
  return out;
}

const TOKEN_RE = /^[a-z0-9-]{16,64}$/;

async function bump(kind: string, name: string) {
  await db("rpc/bump", { method: "POST", body: JSON.stringify({ p_kind: kind.slice(0, 12), p_name: name.slice(0, 120) }) });
}

async function recordPayment(p: URLSearchParams, verified: string): Promise<string> {
  const status = p.get("payment_status") ?? "";
  const receiver = (p.get("receiver_email") ?? p.get("business") ?? "").toLowerCase();
  const txn = p.get("txn_id") ?? "";
  if (!txn) return "no txn";
  if (PAYPAL_EMAIL && receiver !== PAYPAL_EMAIL) return "wrong receiver";
  if (status === "Refunded" || status === "Reversed") {
    const parent = p.get("parent_txn_id") ?? "";
    if (parent) await db(`orders?txn_id=eq.${encodeURIComponent(parent)}`, { method: "PATCH", body: JSON.stringify({ revoked: true, status }) });
    return "revoked";
  }
  if (status !== "Completed" && status !== "Pending") return "ignored " + status;
  const gross = Number(p.get("mc_gross") ?? "0");
  const currency = p.get("mc_currency") ?? "";
  if (currency !== "USD" || gross < PRICE - 0.01) return "wrong amount";
  const existing = await (await db(`orders?txn_id=eq.${encodeURIComponent(txn)}&select=id,status`)).json();
  if (Array.isArray(existing) && existing.length) {
    if (existing[0].status !== status) await db(`orders?txn_id=eq.${encodeURIComponent(txn)}`, { method: "PATCH", body: JSON.stringify({ status }) });
    return "duplicate";
  }
  const row = {
    txn_id: txn,
    token: (p.get("custom") ?? "").slice(0, 64),
    payer_email: (p.get("payer_email") ?? "").toLowerCase(),
    gross,
    fee: Number(p.get("mc_fee") ?? "0"),
    currency,
    status,
    pending_reason: p.get("pending_reason"),
    country: p.get("residence_country"),
    license_key: newKey(),
    verified,
  };
  const r = await db("orders", { method: "POST", body: JSON.stringify(row), prefer: "return=minimal" });
  return r.ok ? "stored" : "db error " + r.status;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url);
  const route = url.pathname.replace(/\/+$/, "").split("/").pop() ?? "";

  try {
    if (route === "checkout" && req.method === "GET") {
      const token = url.searchParams.get("t") ?? "";
      if (!TOKEN_RE.test(token) || !PAYPAL_EMAIL) return new Response("Checkout is not available right now.", { status: 400, headers: CORS });
      await db("intents", { method: "POST", body: JSON.stringify({ token, src: (url.searchParams.get("src") ?? "").slice(0, 120) }), prefer: "resolution=ignore-duplicates,return=minimal" });
      const q = new URLSearchParams({
        cmd: "_xclick",
        business: PAYPAL_EMAIL,
        item_name: "TidyStatement Pro - lifetime licence",
        item_number: "TS-PRO",
        amount: PRICE.toFixed(2),
        currency_code: "USD",
        no_shipping: "1",
        no_note: "1",
        custom: token,
        notify_url: `${SB_URL}/functions/v1/api/ipn`,
        return: `${SITE}thanks/?t=${token}`,
        cancel_return: `${SITE}?cancelled=1`,
        rm: "1",
        charset: "utf-8",
      });
      return new Response(null, { status: 302, headers: { ...CORS, Location: `https://www.paypal.com/cgi-bin/webscr?${q}` } });
    }

    if (route === "ipn" && req.method === "POST") {
      const raw = await req.text();
      let verified = "ERROR";
      try {
        const v = await fetch("https://ipnpb.paypal.com/cgi-bin/webscr", {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "TidyStatement-IPN/1.0" },
          body: "cmd=_notify-validate&" + raw,
        });
        verified = (await v.text()).trim().slice(0, 20);
      } catch (_e) { verified = "ERROR"; }
      const p = new URLSearchParams(raw);
      let outcome = "not verified";
      if (verified === "VERIFIED") outcome = await recordPayment(p, verified);
      await db("ipn_log", { method: "POST", body: JSON.stringify({ verified, outcome, txn_id: p.get("txn_id"), status: p.get("payment_status"), body: raw.slice(0, 6000) }), prefer: "return=minimal" });
      // A 5xx makes PayPal retry later, which is what we want if verification itself failed.
      return new Response("OK", { status: verified === "ERROR" ? 503 : 200 });
    }

    if (route === "status" && req.method === "GET") {
      const token = url.searchParams.get("t") ?? "";
      if (!TOKEN_RE.test(token)) return json({ paid: false });
      const rows = await (await db(`orders?token=eq.${token}&revoked=eq.false&select=license_key&limit=1`)).json();
      return Array.isArray(rows) && rows.length ? json({ paid: true, key: rows[0].license_key }) : json({ paid: false });
    }

    if (route === "verify" && req.method === "GET") {
      const key = (url.searchParams.get("key") ?? "").trim().toUpperCase();
      if (!/^TS(-[A-Z0-9]{5}){4}$/.test(key)) return json({ valid: false });
      const rows = await (await db(`orders?license_key=eq.${key}&revoked=eq.false&select=id&limit=1`)).json();
      return json({ valid: Array.isArray(rows) && rows.length > 0 });
    }

    if (route === "recover" && req.method === "POST") {
      const b = JSON.parse(await req.text() || "{}");
      const email = String(b.email ?? "").trim().toLowerCase();
      const txn = String(b.txn ?? "").trim().toUpperCase();
      if (!/^[^@\s]+@[^@\s]+$/.test(email) || !/^[A-Z0-9]{10,24}$/.test(txn)) return json({ found: false });
      const rows = await (await db(`orders?txn_id=eq.${txn}&payer_email=eq.${encodeURIComponent(email)}&revoked=eq.false&select=license_key&limit=1`)).json();
      return Array.isArray(rows) && rows.length ? json({ found: true, key: rows[0].license_key }) : json({ found: false });
    }

    if (route === "hit" && req.method === "POST") {
      const b = JSON.parse(await req.text() || "{}");
      const kind = String(b.k ?? "pv").replace(/[^a-z]/g, "").slice(0, 12) || "pv";
      const name = String(b.n ?? "").replace(/[^\w\-./:> ]/g, "").slice(0, 120);
      if (name) await bump(kind, name);
      const ref = String(b.r ?? "").replace(/[^\w\-.]/g, "").slice(0, 80);
      if (ref && kind === "pv") await bump("ref", ref);
      return new Response(null, { status: 204, headers: CORS });
    }

    if (route === "contact" && req.method === "POST") {
      const b = JSON.parse(await req.text() || "{}");
      const email = String(b.email ?? "").trim().slice(0, 200);
      const body = String(b.message ?? "").trim().slice(0, 4000);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || body.length < 5) return json({ ok: false, error: "Please give a valid email and a message." }, 400);
      const r = await db("messages", { method: "POST", body: JSON.stringify({ email, body }), prefer: "return=minimal" });
      return json({ ok: r.ok });
    }

    // Self-test of the payment path, for the operator only. Never reachable without the secret.
    if (route === "selftest" && req.method === "POST" && TEST_TOKEN && url.searchParams.get("s") === TEST_TOKEN) {
      const p = new URLSearchParams(await req.text());
      return json({ outcome: await recordPayment(p, "SELFTEST") });
    }

    if (route === "health") return json({ ok: true, paypal: !!PAYPAL_EMAIL, db: !!SB_KEY });
    return json({ error: "not found" }, 404);
  } catch (e) {
    return json({ error: String((e as Error).message ?? e).slice(0, 200) }, 500);
  }
});
