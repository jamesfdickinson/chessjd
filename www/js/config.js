/* Chess JD site settings. Change these values here only. */
window.CHESSJD_CONFIG = {
  // false = live tournaments from the back end (the same one app.chessjd.com uses).
  // true = the sample tournaments in js/data.js, for working on the site offline.
  // The back end CORS policy allows https://chessjd.com only, so the live calls
  // fail from www.chessjd.com, localhost and preview addresses.
  USE_MOCK_DATA: false,

  // Back end calls. {id} is replaced with the tournament number.
  // These are the app's own endpoints. They return every tournament field,
  // including private ones (owner email, access codes, banned/muted users).
  // This site reads only safe fields, but the data still reaches the browser.
  // TODO back end: add public endpoints that return only safe fields, e.g.
  //   /api/public/tournaments?game=chess  and  /api/public/tournaments/{id}
  // and switch these two addresses to them.
  TOURNAMENT_LIST_URL: "https://bracketjd-api.azurewebsites.net/api/tournament/type/Chess?maxDays=120",
  TOURNAMENT_URL: "https://bracketjd-api.azurewebsites.net/api/tournament/{id}",

  // The tournament app (sign-in, registration, payments, pairings).
  APP_URL: "https://app.chessjd.com",

  // TODO GA4 measurement ID, e.g. "G-XXXXXXXXXX". Empty = analytics off.
  GA_MEASUREMENT_ID: ""
};
