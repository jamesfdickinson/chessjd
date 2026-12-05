/* Tournament splash page. /8541 is served by tournament.html (see web.config).
   All organizer text is inserted with textContent. Player names are never shown.
   Needs config.js and data.js. */
(function () {
  "use strict";

  var api = window.ChessJD;
  var SITE = "https://chessjd.com";

  function $(id) { return document.getElementById(id); }

  function show(id) {
    ["t-loading", "t-notfound", "t-error", "t-details"].forEach(function (s) {
      $(s).hidden = s !== id;
    });
  }

  function setMeta(name, content) {
    var el = document.querySelector('meta[name="' + name + '"]');
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute("name", name);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  }

  function setCanonical(href) {
    var link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = href;
  }

  function notFound() {
    setMeta("robots", "noindex");
    document.title = "Tournament not found | Chess JD";
    show("t-notfound");
  }

  function setRow(id, value) {
    var row = $(id);
    row.hidden = !value;
    row.querySelector("dd").textContent = value || "";
  }

  function structuredData(t, url) {
    if (!t.start) return;
    var data = {
      "@context": "https://schema.org",
      "@type": "Event",
      name: t.name,
      startDate: t.start.toISOString(),
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      eventStatus: "https://schema.org/EventScheduled",
      url: url
    };
    if (t.location) data.location = { "@type": "Place", name: t.location, address: t.location };
    if (t.organizer) data.organizer = { "@type": "Organization", name: t.organizer };
    if (t.fee) {
      data.offers = {
        "@type": "Offer", price: t.fee.amount, priceCurrency: t.fee.currency,
        url: api.appUrl(String(t.id)), availability: "https://schema.org/InStock"
      };
    }
    var script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }

  function render(t) {
    var url = SITE + "/" + t.id;
    var when = api.formatDate(t.start, t.timeZone, true);

    document.title = t.name + " | Chess JD";
    setMeta("description", [
      t.name + ": chess tournament",
      t.start ? "on " + api.formatDate(t.start, t.timeZone, false) : "",
      t.location ? "at " + t.location : "",
      t.organizer ? "run by " + t.organizer : ""
    ].filter(Boolean).join(" ") + ". Details and registration on Chess JD.");

    if (t.listed) {
      setCanonical(url);
    } else {
      setMeta("robots", "noindex"); // private or hidden: reachable by link, never indexed
    }

    $("t-name").textContent = t.name;
    setRow("t-when", when);
    setRow("t-where", t.location);
    setRow("t-fee", api.formatFee(t.fee));
    setRow("t-organizer", t.organizer);
    setRow("t-format", t.format);

    var details = $("t-about");
    details.textContent = t.details;
    details.hidden = !t.details;

    var banner = $("t-banner");
    var button = $("t-register");
    button.href = api.appUrl(String(t.id));
    banner.hidden = true;
    banner.className = "status-banner";

    if (t.phase === "finished") {
      banner.hidden = false;
      banner.classList.add("finished");
      banner.textContent = "This tournament has finished.";
      button.textContent = "See results";
    } else if (t.phase === "live") {
      banner.hidden = false;
      banner.classList.add("live");
      banner.textContent = "This tournament is under way.";
      button.textContent = "Follow live";
    } else if (t.registrationOpen) {
      button.textContent = "Register";
    } else {
      banner.hidden = false;
      banner.classList.add("live");
      banner.textContent = "Registration is not open yet.";
      button.textContent = "View tournament";
    }

    if (t.listed) structuredData(t, url);
    show("t-details");
  }

  function load() {
    var match = /^\/(\d{1,9})\/?$/.exec(location.pathname);
    if (!match) {
      notFound();
      return;
    }
    var id = parseInt(match[1], 10);
    var code = new URLSearchParams(location.search).get("code") || "";
    show("t-loading");
    api.getTournament(id, code).then(function (result) {
      if (result.status === "ok") render(result.tournament);
      else if (result.status === "notfound") notFound();
      else show("t-error");
    });
  }

  $("t-retry").addEventListener("click", load);
  load();
})();
