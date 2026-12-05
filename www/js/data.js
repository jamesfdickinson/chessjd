/* Tournament data for the public site: back end calls, sample data and formatting.
   Exports Tournament, TournamentApi and Format. Each page script in js/pages/ creates
   its own TournamentApi.

   Only these back end fields are ever read: id, name, details, type, hidden, startDateTime,
   hostName, price, rounds, state, allowRegistration, faqContent, signUpText, and
   accessCodeBasic (only whether one is set, never its value). Everything else in the
   response (emails, access codes, players) is ignored. Player names are never shown.

   hidden = true: never listed; the page still opens by direct link but is not indexed.
   An access code set: the app asks for it to register. Shown as "Private", like the app. */

/* ---------- Sample data (used while config.USE_MOCK_DATA is true) ----------
   Same field names as the back end tournament object. timeZone and location are not in
   the back end yet (TODO back end); the pages show them when present. */
const daysFromNow = (days, hourUtc) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hourUtc, 0, 0, 0);
  return d.toISOString();
};

const MOCK_TOURNAMENTS = [
  {
    id: 8541, name: "Spring Scholastic Open", type: "Chess", hidden: false,
    details: "Open to all K-12 players. Bring a board and clock if you have one.",
    startDateTime: daysFromNow(5, 16), timeZone: "America/Los_Angeles",
    location: "Lincoln Elementary School gym, Springfield",
    price: 15, hostName: "Springfield Scholastic Chess",
    rounds: 5, state: "registration", allowRegistration: true
  },
  {
    id: 8542, name: "Thursday Night Rapid", type: "Chess", hidden: false, details: "",
    startDateTime: daysFromNow(9, 0), timeZone: "America/New_York",
    location: "Riverside Library, meeting room B",
    price: 0, hostName: "Riverside Chess Club",
    rounds: 4, state: "registration", allowRegistration: true
  },
  {
    id: 8543, name: "Winter Quads", type: "Chess", hidden: false, details: "",
    startDateTime: daysFromNow(16, 17),
    price: 10, hostName: "Oak Park Chess Club",
    rounds: 3, state: "registration", allowRegistration: true
  },
  {
    id: 8544, name: "District Team Championship", type: "Chess", hidden: false, details: "",
    startDateTime: daysFromNow(23, 15), timeZone: "America/Denver",
    location: "Central High School cafeteria",
    price: 20, hostName: "Mountain District Schools",
    rounds: 6, state: "setup", allowRegistration: false
  },
  {
    // Finished: shown at /t/8400 but not in the list.
    id: 8400, name: "Fall Kickoff Swiss", type: "Chess", hidden: false, details: "",
    startDateTime: daysFromNow(-30, 16), timeZone: "America/Los_Angeles",
    location: "Lincoln Elementary School gym, Springfield",
    price: 10, hostName: "Springfield Scholastic Chess",
    rounds: 5, state: "end", allowRegistration: false
  },
  {
    // Hidden, with an access code: not in the list; /t/8600 opens by direct link, never indexed.
    id: 8600, name: "Room 12 Lunch Ladder", type: "Chess", hidden: true, details: "",
    accessCodeBasic: "sample", startDateTime: daysFromNow(3, 19), location: "Room 12",
    price: 0, hostName: "Room 12 Chess Club", rounds: 4,
    state: "registration", allowRegistration: true
  }
];

const text = (value) => (typeof value === "string" ? value.trim() : "");

/* The safe tournament object the pages use. Built from a raw back end record; nothing
   else from the response survives. */
export class Tournament {
  // More than 36 hours past its start counts as finished, even if never closed.
  static FINISHED_AFTER_MS = 36 * 3600 * 1000;

  static isChess(raw) {
    return !!raw && String(raw.type || "").toLowerCase() === "chess";
  }

  constructor(raw) {
    let start = raw.startDateTime ? new Date(raw.startDateTime) : null;
    if (start && (isNaN(start.getTime()) || start.getUTCFullYear() < 2000)) start = null;
    const price = Number(raw.price);

    this.id = Number(raw.id);
    this.name = text(raw.name) || "Chess tournament";
    this.details = text(raw.details);
    this.start = start;
    this.timeZone = text(raw.timeZone);
    this.location = text(raw.location);
    this.fee = isFinite(price) && price >= 0 ? { amount: price, currency: text(raw.currency) || "USD" } : null;
    this.organizer = text(raw.hostName);
    this.rounds = Number(raw.rounds) > 0 ? Number(raw.rounds) : 0;
    this.state = String(raw.state || "").toLowerCase(); // shown as-is, like the app
    this.allowRegistration = raw.allowRegistration === true;
    // Same rule as the app's "Access: Private". Only the yes/no is kept, never the code.
    this.needsPassword = !!text(raw.accessCodeBasic);
    this.faqHtml = text(raw.faqContent);     // organizer HTML: tournament.js rebuilds it safely
    this.signUpHtml = text(raw.signUpText);  // same
    this.listed = raw.hidden !== true;
  }

  get phase() {
    if (this.state === "end") return "finished";
    if (this.start && this.start.getTime() < Date.now() - Tournament.FINISHED_AFTER_MS) return "finished";
    if (this.state === "play") return "live";
    return "upcoming";
  }

  get registrationOpen() {
    return this.allowRegistration && this.state !== "setup" && this.state !== "end";
  }
}

/* Back end calls. Every method resolves; failures are reported in the result. */
export class TournamentApi {
  // The list endpoint blanks some fields (allowRegistration is always false), so each
  // candidate's own record is loaded to get the real values. At most this many.
  // TODO back end: return the real values from the list, then remove that step.
  static MAX_LIST_CHECKS = 25;

  constructor(config) {
    this.config = config;
  }

  get useMock() {
    return this.config.USE_MOCK_DATA === true;
  }

  appUrl(path = "") {
    return `${String(this.config.APP_URL || "").replace(/\/$/, "")}/${path}`;
  }

  // Upcoming, listed chess tournaments, soonest first. Rejects on failure.
  async getTournaments() {
    const records = this.useMock
      ? await TournamentApi.#delay(250).then(() => MOCK_TOURNAMENTS)
      : await this.#fullRecords(await this.#fetchJson(this.config.TOURNAMENT_LIST_URL));
    const time = (t) => (t.start ? t.start.getTime() : Infinity);
    return (Array.isArray(records) ? records : [])
      .filter(Tournament.isChess)
      .map((raw) => new Tournament(raw))
      .filter((t) => t.listed && t.phase !== "finished")
      .sort((a, b) => time(a) - time(b));
  }

  // { status: "ok", tournament } | { status: "notfound" } | { status: "error" }.
  // Unknown and non-chess tournaments both give "notfound" on purpose.
  async getTournament(id) {
    try {
      const raw = this.useMock
        ? await TournamentApi.#delay(250).then(() => MOCK_TOURNAMENTS.find((t) => t.id === id) || null)
        : await this.#fetchRaw(id);
      if (!raw || !Tournament.isChess(raw) || Number(raw.id) !== id) return { status: "notfound" };
      return { status: "ok", tournament: new Tournament(raw) };
    } catch {
      return { status: "error" };
    }
  }

  async #fetchJson(url) {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    // The back end answers 204 (empty) for an unknown number.
    if ([204, 401, 403, 404].includes(res.status)) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = await res.text();
    return body ? JSON.parse(body) : null;
  }

  #fetchRaw(id) {
    return this.#fetchJson(this.config.TOURNAMENT_URL.replace("{id}", encodeURIComponent(id)));
  }

  async #fullRecords(list) {
    const candidates = (Array.isArray(list) ? list : [])
      .filter((raw) => Tournament.isChess(raw) && raw.hidden !== true && new Tournament(raw).phase !== "finished")
      .slice(0, TournamentApi.MAX_LIST_CHECKS);
    const records = await Promise.all(candidates.map((raw) => this.#fetchRaw(raw.id).catch(() => null)));
    return records.filter((r) => r && Tournament.isChess(r) && r.hidden !== true);
  }

  static #delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

/* Display formatting, in the visitor's own locale. */
export class Format {
  // Long form for lists and descriptions, e.g. "Sat, Dec 12, 2026, 8:30 AM PST".
  static date(date, timeZone, withTime) {
    if (!date) return "Date to be announced";
    const opts = { weekday: "short", year: "numeric", month: "short", day: "numeric" };
    if (withTime) Object.assign(opts, { hour: "numeric", minute: "2-digit", timeZoneName: "short" });
    if (timeZone) opts.timeZone = timeZone;
    try {
      return new Intl.DateTimeFormat(undefined, opts).format(date);
    } catch {
      delete opts.timeZone; // unknown time zone name: use the visitor's own
      return new Intl.DateTimeFormat(undefined, opts).format(date);
    }
  }

  // Same as the app's overview, e.g. "Dec 12, 2026, 8:30 AM", in the visitor's time zone.
  static appDate(date) {
    return date ? date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "";
  }

  static fee(fee) {
    if (!fee) return "";
    if (fee.amount === 0) return "Free";
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency: fee.currency }).format(fee.amount);
    } catch {
      return `${fee.amount} ${fee.currency}`;
    }
  }
}
