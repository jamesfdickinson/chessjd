/* Tournament data for the public site: back end calls, sample data and formatting.
   Needs js/config.js loaded first.

   Only these back end fields are ever read: id, name, details, type, isPublic,
   hidden, startDateTime, hostName, price, rounds, pairing, state, allowRegistration,
   faqContent, signUpText, and accessCodeBasic (only whether one is set, never its value).
   Everything else in the response (emails, access codes, players) is ignored.
   Player names are never shown.

   hidden = true: never listed; the page still opens by direct link but is not indexed.
   isPublic = true: anyone can open the tournament in the app. If a basic access code is
   set, it is still needed to register.
   isPublic = false: the code is needed to open the tournament in the app at all.
   Both kinds are listed and shown here; the Access row says which applies. */
(function () {
  "use strict";

  var config = window.CHESSJD_CONFIG || {};

  /* ---------- Sample data (used while config.USE_MOCK_DATA is true) ----------
     Same field names as the back end tournament object.
     timeZone and location are not in the back end yet (TODO back end); the pages
     show them when present and hide the row when not. */
  function daysFromNow(days, hourUtc) {
    var d = new Date();
    d.setUTCDate(d.getUTCDate() + days);
    d.setUTCHours(hourUtc, 0, 0, 0);
    return d.toISOString();
  }

  var MOCK_TOURNAMENTS = [
    {
      id: 8541, name: "Spring Scholastic Open", type: "Chess", isPublic: true, hidden: false,
      details: "Open to all K-12 players. Bring a board and clock if you have one.",
      startDateTime: daysFromNow(5, 16), timeZone: "America/Los_Angeles",
      location: "Lincoln Elementary School gym, Springfield",
      price: 15, hostName: "Springfield Scholastic Chess",
      rounds: 5, pairing: "Swiss", state: "registration", allowRegistration: true
    },
    {
      id: 8542, name: "Thursday Night Rapid", type: "Chess", isPublic: true, hidden: false,
      details: "",
      startDateTime: daysFromNow(9, 0), timeZone: "America/New_York",
      location: "Riverside Library, meeting room B",
      price: 0, hostName: "Riverside Chess Club",
      rounds: 4, pairing: "Swiss", state: "registration", allowRegistration: true
    },
    {
      id: 8543, name: "Winter Quads", type: "Chess", isPublic: true, hidden: false,
      details: "",
      startDateTime: daysFromNow(16, 17),
      price: 10, hostName: "Oak Park Chess Club",
      rounds: 3, pairing: "RoundRobin", state: "registration", allowRegistration: true
    },
    {
      id: 8544, name: "District Team Championship", type: "Chess", isPublic: true, hidden: false,
      details: "",
      startDateTime: daysFromNow(23, 15), timeZone: "America/Denver",
      location: "Central High School cafeteria",
      price: 20, hostName: "Mountain District Schools",
      rounds: 6, pairing: "Swiss", state: "setup", allowRegistration: false
    },
    {
      // Finished: shown at /t/8400 but not in the list.
      id: 8400, name: "Fall Kickoff Swiss", type: "Chess", isPublic: true, hidden: false,
      details: "",
      startDateTime: daysFromNow(-30, 16), timeZone: "America/Los_Angeles",
      location: "Lincoln Elementary School gym, Springfield",
      price: 10, hostName: "Springfield Scholastic Chess",
      rounds: 5, pairing: "Swiss", state: "end", allowRegistration: false
    },
    {
      // Hidden: not in the list; /t/8600 opens by direct link and is never indexed.
      id: 8600, name: "Room 12 Lunch Ladder", type: "Chess", isPublic: false, hidden: true,
      details: "",
      startDateTime: daysFromNow(3, 19), location: "Room 12",
      price: 0, hostName: "Room 12 Chess Club", rounds: 4, pairing: "Swiss",
      state: "registration", allowRegistration: true
    }
  ];

  /* ---------- Normalizing ---------- */

  var PAIRING_LABELS = {
    swiss: "Swiss",
    roundrobin: "Round robin",
    weights: "Swiss-style",
    elimination: "Elimination"
  };

  function phaseOf(raw, start) {
    var state = String(raw.state || "").toLowerCase();
    if (state === "end") return "finished";
    // More than 36 hours past its start: finished, even if the organizer never closed it.
    if (start && start.getTime() < Date.now() - 36 * 3600 * 1000) return "finished";
    if (state === "play") return "live";
    return "upcoming";
  }

  function formatOf(raw) {
    var pairing = PAIRING_LABELS[String(raw.pairing || "").toLowerCase()] || "";
    var rounds = Number(raw.rounds) > 0 ? raw.rounds + (raw.rounds == 1 ? " round" : " rounds") : "";
    return [pairing, rounds].filter(Boolean).join(", ");
  }

  function text(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  // Builds the safe object the pages use. Nothing else from the response survives.
  function normalize(raw) {
    var start = raw.startDateTime ? new Date(raw.startDateTime) : null;
    if (start && (isNaN(start.getTime()) || start.getUTCFullYear() < 2000)) start = null;
    var price = Number(raw.price);
    var state = String(raw.state || "").toLowerCase();
    return {
      id: Number(raw.id),
      name: text(raw.name) || "Chess tournament",
      details: text(raw.details),
      start: start,
      timeZone: text(raw.timeZone),
      location: text(raw.location),
      fee: isFinite(price) && price >= 0 ? { amount: price, currency: text(raw.currency) || "USD" } : null,
      organizer: text(raw.hostName),
      format: formatOf(raw),
      rounds: Number(raw.rounds) > 0 ? Number(raw.rounds) : 0,
      state: state,                      // raw back end state, shown as-is like the app
      phase: phaseOf(raw, start),
      registrationOpen: raw.allowRegistration === true && state !== "setup" && state !== "end",
      // Same rule as the app's "Access: Private": a basic access code is set. Only the
      // yes/no is kept; the code itself never leaves this function.
      needsPassword: !!text(raw.accessCodeBasic),
      faqHtml: text(raw.faqContent),     // organizer HTML: tournament.js rebuilds it safely
      signUpHtml: text(raw.signUpText),  // same
      listed: raw.hidden !== true
    };
  }

  function isChess(raw) {
    return raw && String(raw.type || "").toLowerCase() === "chess";
  }

  function upcomingSorted(list) {
    return list
      .filter(function (t) { return t.listed && t.phase !== "finished"; })
      .sort(function (a, b) {
        return (a.start ? a.start.getTime() : Infinity) - (b.start ? b.start.getTime() : Infinity);
      });
  }

  function delay(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  /* ---------- Public API ---------- */

  function fetchJson(url) {
    return fetch(url, { headers: { Accept: "application/json" } }).then(function (res) {
      // The back end answers 204 (empty) for an unknown number.
      if (res.status === 204 || res.status === 404 || res.status === 403 || res.status === 401) return null;
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.text().then(function (body) { return body ? JSON.parse(body) : null; });
    });
  }

  function fetchTournamentRaw(id) {
    return fetchJson(config.TOURNAMENT_URL.replace("{id}", encodeURIComponent(id)));
  }

  // The list endpoint blanks some fields (allowRegistration is always false, isPublic null),
  // so each candidate's own record is loaded to get the real values.
  // TODO back end: return the real values from the list, then remove this step.
  var MAX_LIST_CHECKS = 25;

  function fullRecords(list) {
    var candidates = list.filter(function (raw) {
      return isChess(raw) && raw.hidden !== true && normalize(raw).phase !== "finished";
    }).slice(0, MAX_LIST_CHECKS);
    return Promise.all(candidates.map(function (raw) {
      return fetchTournamentRaw(raw.id).catch(function () { return null; });
    })).then(function (records) {
      return records.filter(function (r) { return r && isChess(r) && r.hidden !== true; });
    });
  }

  // Resolves to an array of upcoming, listed chess tournaments. Rejects on failure.
  function getTournaments() {
    var source = config.USE_MOCK_DATA
      ? delay(250).then(function () { return MOCK_TOURNAMENTS; })
      : fetchJson(config.TOURNAMENT_LIST_URL).then(function (data) {
          return fullRecords(Array.isArray(data) ? data : []);
        });
    return source.then(function (data) {
      var list = Array.isArray(data) ? data : [];
      return upcomingSorted(list.filter(isChess).map(normalize));
    });
  }

  // Resolves to { status: "ok", tournament } | { status: "notfound" } | { status: "error" }.
  // Unknown and non-chess tournaments both give "notfound" on purpose.
  function getTournament(id) {
    var source = config.USE_MOCK_DATA
      ? delay(250).then(function () {
          return MOCK_TOURNAMENTS.filter(function (t) { return t.id === id; })[0] || null;
        })
      : fetchTournamentRaw(id);
    return source.then(function (raw) {
      if (!raw || !isChess(raw) || Number(raw.id) !== id) {
        return { status: "notfound" };
      }
      return { status: "ok", tournament: normalize(raw) };
    }, function () {
      return { status: "error" };
    });
  }

  /* ---------- Formatting ---------- */

  function formatDate(date, timeZone, withTime) {
    if (!date) return "Date to be announced";
    var opts = { weekday: "short", year: "numeric", month: "short", day: "numeric" };
    if (withTime) {
      opts.hour = "numeric";
      opts.minute = "2-digit";
      opts.timeZoneName = "short";
    }
    if (timeZone) opts.timeZone = timeZone;
    try {
      return new Intl.DateTimeFormat(undefined, opts).format(date);
    } catch (e) {
      delete opts.timeZone; // unknown time zone name: use the visitor's own
      return new Intl.DateTimeFormat(undefined, opts).format(date);
    }
  }

  function formatFee(fee) {
    if (!fee) return "";
    if (fee.amount === 0) return "Free";
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency: fee.currency }).format(fee.amount);
    } catch (e) {
      return fee.amount + " " + fee.currency;
    }
  }

  function appUrl(path) {
    return String(config.APP_URL || "").replace(/\/$/, "") + "/" + (path || "");
  }

  window.ChessJD = {
    config: config,
    getTournaments: getTournaments,
    getTournament: getTournament,
    formatDate: formatDate,
    formatFee: formatFee,
    appUrl: appUrl
  };
})();
