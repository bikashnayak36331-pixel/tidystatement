// TidyStatement backend: checkout redirect (Polar, or PayPal while Polar is not live),
// payment notifications (Polar webhook, PayPal IPN), licence lookup, anonymous page
// counters and the contact form.
// No statement data ever reaches this function.

const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SB_SECRET_KEY") ?? "";
const PAYPAL_EMAIL = (Deno.env.get("PAYPAL_EMAIL") ?? "").toLowerCase();
const SITE = Deno.env.get("SITE_URL") ?? "https://bikashnayak36331-pixel.github.io/tidystatement/";
const PRICE = Number(Deno.env.get("PRICE_USD") ?? "19");
const TEST_TOKEN = Deno.env.get("TEST_TOKEN") ?? "";
// Polar: a checkout link, the product it sells and the webhook signing secret.
// Checkout goes to Polar as soon as POLAR_CHECKOUT_URL is set.
const POLAR_CHECKOUT_URL = (Deno.env.get("POLAR_CHECKOUT_URL") ?? "").trim();
const POLAR_PRODUCT_ID = (Deno.env.get("POLAR_PRODUCT_ID") ?? "").trim();
const POLAR_WEBHOOK_SECRET = (Deno.env.get("POLAR_WEBHOOK_SECRET") ?? "").trim();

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
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function bytesToB64(buf: ArrayBuffer): string {
  let bin = "";
  for (const b of new Uint8Array(buf)) bin += String.fromCharCode(b);
  return btoa(bin);
}
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function hmacB64(key: Uint8Array, text: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return bytesToB64(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(text)));
}
// Polar signs "{id}.{timestamp}.{body}" with HMAC-SHA256. Endpoints created since
// September 2026 use the Standard Webhooks key (the base64 part of the secret);
// older ones use the bytes of the whole secret string. Either is accepted.
async function polarSignatureOk(req: Request, raw: string): Promise<boolean> {
  if (!POLAR_WEBHOOK_SECRET) return false;
  const id = req.headers.get("webhook-id") ?? "";
  const ts = req.headers.get("webhook-timestamp") ?? "";
  const sigs = (req.headers.get("webhook-signature") ?? "").split(" ").map((x) => x.trim()).filter((x) => x.startsWith("v1,")).map((x) => x.slice(3));
  if (!id || !/^\d{9,11}$/.test(ts) || !sigs.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 900) return false;
  const signed = `${id}.${ts}.${raw}`;
  const keys: Uint8Array[] = [new TextEncoder().encode(POLAR_WEBHOOK_SECRET)];
  try { keys.unshift(b64ToBytes(POLAR_WEBHOOK_SECRET.replace(/^whsec_/, ""))); } catch (_e) { /* not base64: legacy key only */ }
  for (const key of keys) {
    const want = await hmacB64(key, signed);
    if (sigs.some((s) => sameText(s, want))) return true;
  }
  return false;
}

// deno-lint-ignore no-explicit-any
async function recordPolarOrder(o: any, event: string, verified: string): Promise<string> {
  const id = String(o?.id ?? "").toLowerCase();
  if (!UUID_RE.test(id)) return "no order id";
  if (POLAR_PRODUCT_ID && o.product_id !== POLAR_PRODUCT_ID) return "other product";
  if (event === "order.refunded") {
    // A full refund revokes the key; a partial refund keeps it.
    const full = o.status === "refunded" || (Number(o.refunded_amount ?? 0) >= Number(o.net_amount ?? 0) && Number(o.net_amount ?? 0) > 0);
    if (!full) return "partial refund";
    const r = await db(`orders?txn_id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ revoked: true, status: "refunded" }) });
    return r.ok ? "revoked" : "db error " + r.status;
  }
  if (o.paid !== true && o.status !== "paid") return "ignored " + String(o.status ?? "");
  const existing = await (await db(`orders?txn_id=eq.${id}&select=id`)).json();
  if (Array.isArray(existing) && existing.length) return "duplicate";
  const ref = String(o.metadata?.reference_id ?? o.metadata?.referenceId ?? "");
  const checkout = String(o.checkout_id ?? "").toLowerCase();
  const row = {
    txn_id: id,
    provider: "polar",
    token: TOKEN_RE.test(ref) ? ref : "",
    checkout_id: UUID_RE.test(checkout) ? checkout : null,
    invoice: o.invoice_number ? String(o.invoice_number).slice(0, 60) : null,
    receipt: o.receipt_number ? String(o.receipt_number).slice(0, 60) : null,
    payer_email: String(o.customer?.email ?? "").toLowerCase().slice(0, 200),
    gross: Number(o.net_amount ?? 0) / 100,
    fee: Number(o.platform_fee_amount ?? 0) / 100,
    currency: String(o.currency ?? "").toUpperCase().slice(0, 8),
    status: "paid",
    country: o.billing_address?.country ?? o.customer?.billing_address?.country ?? null,
    license_key: newKey(),
    verified,
  };
  const r = await db("orders", { method: "POST", body: JSON.stringify(row), prefer: "return=minimal" });
  return r.ok ? "stored" : "db error " + r.status;
}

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
      if (!TOKEN_RE.test(token) || (!PAYPAL_EMAIL && !POLAR_CHECKOUT_URL)) return new Response("Checkout is not available right now.", { status: 400, headers: CORS });
      await db("intents", { method: "POST", body: JSON.stringify({ token, src: (url.searchParams.get("src") ?? "").slice(0, 120) }), prefer: "resolution=ignore-duplicates,return=minimal" });
      if (POLAR_CHECKOUT_URL) {
        // The reference travels with the checkout and comes back on the paid order,
        // which is how the browser that started the purchase gets unlocked.
        const sep = POLAR_CHECKOUT_URL.includes("?") ? "&" : "?";
        return new Response(null, { status: 302, headers: { ...CORS, Location: `${POLAR_CHECKOUT_URL}${sep}reference_id=${token}&utm_source=tidystatement` } });
      }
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

    if (route === "polar" && req.method === "POST") {
      const raw = await req.text();
      if (!(await polarSignatureOk(req, raw))) return new Response("bad signature", { status: 403 });
      // deno-lint-ignore no-explicit-any
      let ev: any = null;
      try { ev = JSON.parse(raw); } catch (_e) { return new Response("bad body", { status: 400 }); }
      const type = String(ev?.type ?? "");
      let outcome = "ignored " + type;
      if (type === "order.paid" || type === "order.refunded") outcome = await recordPolarOrder(ev.data, type, "POLAR");
      await db("ipn_log", { method: "POST", body: JSON.stringify({ verified: "POLAR", outcome, txn_id: String(ev?.data?.id ?? "").slice(0, 60), status: type, body: raw.slice(0, 6000) }), prefer: "return=minimal" });
      // A 5xx makes Polar deliver the event again later.
      return new Response("OK", { status: outcome.startsWith("db error") ? 503 : 200 });
    }

    if (route === "status" && req.method === "GET") {
      const token = url.searchParams.get("t") ?? "";
      const checkout = (url.searchParams.get("c") ?? "").toLowerCase();
      const tries: string[] = [];
      if (TOKEN_RE.test(token)) tries.push(`token=eq.${token}`);
      if (UUID_RE.test(checkout)) tries.push(`checkout_id=eq.${checkout}`);
      for (const f of tries) {
        const rows = await (await db(`orders?${f}&revoked=eq.false&select=license_key&limit=1`)).json();
        if (Array.isArray(rows) && rows.length) return json({ paid: true, key: rows[0].license_key });
      }
      return json({ paid: false });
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
      const ref = String(b.txn ?? "").trim().replace(/^#/, "");
      if (!/^[^@\s]+@[^@\s]+$/.test(email) || !/^[A-Za-z0-9-]{4,40}$/.test(ref)) return json({ found: false });
      // The reference is a PayPal transaction ID, or a Polar order ID, invoice number or receipt number.
      const filters = [`txn_id=eq.${ref.toUpperCase()}`, `txn_id=eq.${ref.toLowerCase()}`, `invoice=ilike.${ref}`, `receipt=ilike.${ref}`];
      for (const f of filters) {
        const rows = await (await db(`orders?${f}&payer_email=eq.${encodeURIComponent(email)}&revoked=eq.false&select=license_key&limit=1`)).json();
        if (Array.isArray(rows) && rows.length) return json({ found: true, key: rows[0].license_key });
      }
      return json({ found: false });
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

    if (route === "health") return json({ ok: true, checkout: POLAR_CHECKOUT_URL ? "polar" : PAYPAL_EMAIL ? "paypal" : "none", polar_webhook: !!POLAR_WEBHOOK_SECRET, paypal: !!PAYPAL_EMAIL, db: !!SB_KEY });
    return json({ error: "not found" }, 404);
  } catch (e) {
    return json({ error: String((e as Error).message ?? e).slice(0, 200) }, 500);
  }
});
