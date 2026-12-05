# chessjd.com

Static public site for Chess JD: plain HTML, CSS and JavaScript. No framework, no build step.
The site files are in `/www` (same layout as the CardsJD.com repo). Sign-in, registration,
payments and organizer tools live in the app at `https://app.chessjd.com`.

## Pages

| Address | File |
|---|---|
| `/` | `www/index.html` |
| `/tournaments/` | `www/tournaments/index.html` (list loaded by JS) |
| `/host/` | `www/host/index.html` (what it does and how a tournament runs, for hosts) |
| `/help/` | `www/help/index.html` (joining a tournament, for players and parents) |
| `/pricing/`, `/terms/`, `/privacy/`, `/refunds/`, `/contact/` | placeholders, marked TODO |
| `/t/8541` | `www/tournament.html` (the `/t/*` route in `staticwebapp.config.json`, address stays `/t/8541`) |
| `/t/8541/anything` | `js/pages/tournament.js` sends the browser to `https://app.chessjd.com/8541/anything` |
| anything else | `www/404.html` with status 404 |

The site is hosted on Azure Static Web Apps, which reads `www/staticwebapp.config.json` and
ignores `www/web.config`. Its routes can match `/t/*` but not "a number", which is why
tournament pages live under `/t/`. The app (`app.chessjd.com`) and tournamentjd.com use the
number with no prefix, so links to the app are built as `/{id}`. `web.config` is only used by
IIS Express for local testing; keep the two in step.

## How it works

- **Shared header and footer:** each page has its own copy, between the `site-header` and
  `site-footer` comments. The copies are identical, so to change the menu or footer, search
  and replace across `www/`. This keeps every page complete as raw HTML (crawlers see the real
  text and links) with no build step.
- **Scripts:** ES modules, no build step. Each page loads one script from `www/js/pages/`,
  which imports the shared classes it needs and starts them:

  | Page | Script | Starts |
  |---|---|---|
  | `index.html` | `pages/home.js` | analytics, tournament list (first 3) |
  | `tournaments/index.html` | `pages/tournaments.js` | analytics, tournament list |
  | `tournament.html` | `pages/tournament.js` | analytics, and its own classes: `TournamentPage` reads the number from the address and fills the splash page with `textContent` only (unknown and non-chess tournaments show "not found" with `noindex`); `SafeHtml` rebuilds the organizer's FAQ and sign-up HTML from plain tags; `PageHead` sets the description, robots, canonical and structured data |
  | `help/`, `host/`, `contact/`, `pricing/`, `privacy/`, `terms/`, `refunds/`, `404.html` | `pages/static.js` (shared) | analytics |

  Each page that shows tournament data has its own script, so it can grow on its own. The
  plain content pages share `pages/static.js`; give a page its own script once it shows
  data. A class used by only one page lives in that page's script. The shared ones, in
  `www/js/`, one job each:

  | File | What it does |
  |---|---|
  | `config.js` | Settings you might change: back end and app addresses, GA4 ID, `USE_MOCK_DATA` |
  | `data.js` | `Tournament` (the safe tournament object), `TournamentApi` (back end calls, or sample tournaments while `USE_MOCK_DATA` is `true`), `Format` (dates and fees). Reads only safe fields and never shows player names |
  | `tournament-list.js` | `TournamentList`: the list on the home and tournaments pages |
  | `analytics.js` | `Analytics`: GA4, only when an ID is set |
- **Hidden and password tournaments:** `hidden` = never listed; its page still opens by
  direct link but gets `noindex`. Tournaments with an access code are listed and shown like
  any other; the Access row uses the app's rule: "Private" when an access code is set, else
  "Public". (In the app, `isPublic: true` means anyone can open the tournament, but the
  access code is still needed to register; `isPublic: false` needs the code to open it.)
- **Look:** `www/css/site.css`. Ionic/Material style (same buttons, list rows and badges as the
  app), header bar in the same blue as the buttons (`#3880ff`).

## Run locally

Test with IIS Express (it includes URL Rewrite and reads `web.config`):

```powershell
& "C:\Program Files\IIS Express\iisexpress.exe" /path:"$PWD\www" /port:8099
```

The site shows live tournaments (`USE_MOCK_DATA: false`). The back end only accepts browser
calls from `https://chessjd.com`, so on localhost the lists show "could not be loaded". To
work on the pages locally, set `USE_MOCK_DATA: true` for the session (do not commit it), then
open http://localhost:8099/ and http://localhost:8099/t/8541 (sample tournament).
Sample tournaments: `8541`-`8544` (upcoming), `8400` (finished), `8600` (hidden and
password-protected: not in the list, opens by direct link).

## Before going live

- Back end: add public read-only endpoints that return only safe fields (see `config.js`),
  and switch the two addresses in `config.js` to them.
- GA4 measurement ID in `config.js`.
- Real pricing, terms, privacy, refund policy and contact details.
- Cloudflare: turn on "Always Use HTTPS".
- App: answer on `app.chessjd.com` in chess mode; send signed-out visitors on a tournament
  address to `https://chessjd.com/t/{id}`; return users to that tournament after sign-in.
