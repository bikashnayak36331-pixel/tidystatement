# TidyStatement

Private bank statement converter that runs in the browser: PDF, CSV and Excel statements to Excel, CSV, QBO, QFX, OFX, QIF, Xero, QuickBooks Online and YNAB. Statements are never uploaded.

Live site: https://bikashnayak36331-pixel.github.io/tidystatement/

## Layout

- `assets/core.js` – parsing and export engine (no network access)
- `assets/app.js` – interface, licence handling
- `build/build.mjs`, `build/data.mjs` – static site generator and its content
- `supabase/` – payment notification and licence backend (edge function + schema)
- `tests/` – engine tests and synthetic statement fixtures

## Commands

    node build/build.mjs                 # regenerate every page
    python3 tests/make_pdfs.py           # rebuild PDF fixtures (needs reportlab)
    TS_NODE_MODULES=/path/to/node_modules node tests/core.test.mjs   # needs pdfjs-dist and fflate

Generated HTML is committed because the site is served straight from the `main` branch by GitHub Pages.
