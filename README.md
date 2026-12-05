# chessjd.com

Static public site for Chess JD: plain HTML, CSS and JavaScript. No framework, no build step.
The site files are in `/www` (same layout as the CardsJD.com repo). Sign-in, registration,
payments and organizer tools live in the app at `https://app.chessjd.com`.

## Pages

| Address | File |
|---|---|
| `/` | `www/index.html` |
| `/tournaments/` | `www/tournaments/index.html` (list loaded by JS) |
| `/host/` | `www/host/index.html` (what it does and how a tournament runs, for hosts; `/organisers/` and `/overview/` redirect here) |
| `/help/` | `www/help/index.html` (joining a tournament, for players and parents) |
| `/pricing/`, `/terms/`, `/privacy/`, `/refunds/`, `/contact/` | placeholders, marked TODO |
| `/8541` | `www/tournament.html` (rewrite in `web.config`, address stays `/8541`) |
| `/8541/anything` | 302 redirect to `https://app.chessjd.com/8541/anything` |
| anything else | `www/404.html` with status 404 |

## How it works

- **Shared header and footer:** each page has its own copy, between the `site-header` and
  `site-footer` comments. The copies are identical, so to change the menu or footer, search
  and replace across `www/`. This keeps every page complete as raw HTML (crawlers see the real
  text and links) with no build step.
- **Settings:** `www/js/config.js` holds everything you might change: back end addresses,
  app address, GA4 measurement ID, and `USE_MOCK_DATA`.
- **Data:** `www/js/data.js` calls the back end, or returns the sample tournaments while
  `USE_MOCK_DATA` is `true`. It reads only safe fields and never shows player names.
- **Tournament page:** `www/js/tournament.js` reads the number from the address, fills the
  page with `textContent` only, and sets the title, description and canonical tag. Unknown,
  non-chess and private (without a valid `?code=`) tournaments all show the same "not found"
  message and get `noindex`.
- **Look:** `www/css/site.css`. Ionic/Material style (same buttons, list rows and badges as the
  app), header bar in the same blue as the buttons (`#3880ff`).

## Run locally

`web.config` rules only run under IIS, so test with IIS Express (it includes URL Rewrite):

```powershell
& "C:\Program Files\IIS Express\iisexpress.exe" /path:"$PWD\www" /port:8099
```

The site shows live tournaments (`USE_MOCK_DATA: false`). The back end only accepts browser
calls from `https://chessjd.com`, so on localhost the lists show "could not be loaded". To
work on the pages locally, set `USE_MOCK_DATA: true` for the session (do not commit it), then
open http://localhost:8099/ and http://localhost:8099/8541 (sample tournament).
Sample tournaments: `8541`-`8544` (upcoming), `8400` (finished), `8600` (private,
open with `/8600?code=knight`).

## Before going live

- Back end: add public read-only endpoints that return only safe fields (see `config.js`),
  and switch the two addresses in `config.js` to them.
- GA4 measurement ID in `config.js`.
- Real pricing, terms, privacy, refund policy and contact details.
- Cloudflare: turn on "Always Use HTTPS".
- App: answer on `app.chessjd.com` in chess mode; send signed-out visitors on a tournament
  address to `https://chessjd.com/{id}`; return users to that tournament after sign-in.
