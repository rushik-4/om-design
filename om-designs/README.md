# OM Designs — Wedding Invitation Platform (Flask + SQLite)

Create · Design · Impact. 55+ regional templates, 11 languages, live editor, publish/share links,
packages & payments, user dashboard and a separate, secret admin panel — all backed by a **real database**,
so data from any device/login appears in the admin panel.

## Quick start (Windows / Mac / Linux)
```
pip install -r requirements.txt
python setup.py        # creates the database, your admin login, and .env (with a secret admin address)
python app.py          # open http://127.0.0.1:5000
```
`setup.py` prints your **admin address**, e.g. `/om-AbC123...`. There is **no `/admin`** page — the
real address is random and stored in `.env` (`ADMIN_PATH`). Keep it private. Anyone opening it still needs the admin password.

## Folder layout
```
app.py              server: pages, API, database, uploads, Razorpay verify, export
setup.py            one-time setup (DB + admin + .env)
schema.sql          database tables (users, invitations, payments, templates, settings, logs, uploads)
settings_default.json  default prices/payment settings (Basic 599, Premium 999, Signature 1599)
templates/          HTML pages (Jinja): home, templates, pricing, login, register, dashboard, new, editor,
                    checkout, receipt, design (/t/<id>), invitation (/i/<slug>), 404, admin/login, admin/panel
static/css/         app.css (website & panels), inv.css (invitation)
static/js/          common.js (shared), inv.js (invitation engine), art.js, i18n*.js (11 languages), designs.js (templates)
static/js/pages/    one script per page (home, dashboard, editor, checkout, admin ...)
static/img/         illustrations + logo
uploads/            customer photos (created at runtime)
instance/           the SQLite database file (omdesigns.db) — back this up
```

## Pages
Home `/` · Designs `/templates` · Pricing `/pricing` · Login `/login` · Register `/register` ·
Dashboard `/dashboard` · Editor `/edit/<id>` · Checkout `/checkout/<id>` · Receipt `/receipt/<id>` ·
Design link `/t/<template-id>` (shareable link for every template) · Invitation `/i/<slug>` ·
Admin: `/<ADMIN_PATH>` (overview, customers, logins, invitations, templates, **design studio**, payments, pricing, payment settings, assets, site settings).

## How packages & payment work (new)
* Anyone can **preview** every design free. Before payment (or while a payment is still *pending*) nobody can use/edit a design.
* Customer picks a package on `/pricing` → pays at `/checkout/plan` → the payment is **pending** until you accept it in Admin → Payments (UPI/bank/link/WhatsApp), or instantly **accepted** for Razorpay / test mode.
* After acceptance the customer can edit every design **up to their package** (Basic → basic designs, Premium → basic+premium, Signature → all). Higher designs stay preview-only with an Upgrade button.
* **My plan** page (nav) shows the package, status, payments and an upgrade button. Share link and "Download HTML" appear only after payment + publish.
* 9 envelope designs (same size, different needlework): 3 Basic, 3 Premium, 3 Signature; customers can also change envelope colours.
* **Email to the owner** (omcore411@gmail.com by default; change with `ADMIN_EMAIL`): sent on every new payment and every Contact message — but only if SMTP is configured in `.env` (`SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER=omcore411@gmail.com`, `SMTP_PASS=<Gmail App Password>`, `SMTP_FROM`). Without SMTP the notification is printed in the server console; payments and messages are always visible in the admin panel. Email was not tested with a real mail server.
* If you add or retier designs in `static/js/designs.js`, regenerate `tiers.json` (id → tier) so the server enforces them. Designs made in the admin studio are read from the database automatically.

## Forgot password
* Customers: `/forgot` page. If you set SMTP in `.env` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) the reset link is emailed (valid 1 hour, single use). Not tested with a real mail server.
* Without SMTP: Admin → Customers → **Reset link** creates a link you send to the customer (copy or WhatsApp).
* Admin forgot the password: run `python setup.py` again with the same admin email and a new password (the secret admin address stays the same).

## Admin: what you can do
* See every customer, login count/last login, invitations, views, payments (data from all devices).
* **Design studio** — create a **blank** design or copy a ready one; choose which pages/sections it has (even a one-page design), reorder them, replace pictures, set palette, fonts, frame, cover, animation… with live preview; they appear in the public gallery instantly.
* Mark UPI/bank payments paid/rejected/refunded, edit prices & coupons, hide/rename templates, download any invitation or template as a single offline HTML file.
* Admin-owned invitations are free.

## Customers
* Pick a package on `/pricing` (default price shown at checkout), choose a design, edit, then pay & publish.
* **Images tab** in the editor: every library picture (gods, haldi, mehendi, couple, florals, frames…) can be replaced with another library picture or the customer's own photo.
* The shareable link appears only after payment/publish.

## Payments — IMPORTANT
* **Test payment (demo)** is ON by default so you can try the flow. **Turn it off** in Admin → Payment settings before going live, otherwise anyone can publish for free.
* Admin → Payment settings lets you add several UPI IDs and bank accounts. **UPI QR:** you gave GPay numbers 8767939756 / 8767397562, but a QR needs the full UPI ID (`name@bank`). A guessed ID could send money to a stranger, so the QR stays off until you enter the real UPI ID in Admin → Payment settings. Until then customers see your numbers and enter the UTR; you verify and mark paid.
* **Razorpay (cards/netbanking):** put `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `.env`. The secret never reaches the browser; payments are verified by signature on the server. Not tested with real keys (none were available).

## Deploying online
1. Get a server/host with Python 3.10+ (VPS, PythonAnywhere, Render, Railway…).
2. Upload the folder, `pip install -r requirements.txt`, run `python setup.py`.
3. Set `HTTPS=1` in `.env` and serve over HTTPS: `gunicorn -w 2 -b 127.0.0.1:8000 app:app` behind nginx/Caddy.
4. Back up `instance/omdesigns.db` and `uploads/` regularly.
The SQLite file is fine for small/medium traffic; for heavy traffic move to MySQL/PostgreSQL (same tables).

## Honest limits
* Tested here with automated browser runs: register → edit → photo upload → test payment → publish → public link → 11-language popup → admin sees another device's data → design studio → offline export. Real Razorpay, real UPI and real-phone testing were **not** done.
* Package rules: the server requires a valid payment before publishing, but does not strictly enforce which template tier each package may use (advisory).
* Illustrations are generated artwork bundled in `static/img`; real couple photos come from customers' uploads. Google Fonts need internet (exported files fall back to system fonts offline).
* The reference websites mentioned in the original brief were not inspected.
