/* Tournament splash page. /t/8541 is served by tournament.html (the /t/* route in
   staticwebapp.config.json). /t/8541/anything goes to the app.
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

  function setRow(id, value, href) {
    var row = $(id);
    var cell = row.querySelector("td");
    row.hidden = !value;
    cell.textContent = "";
    if (value && href) {
      var a = document.createElement("a");
      a.href = href;
      a.textContent = value;
      cell.appendChild(a);
    } else {
      cell.textContent = value || "";
    }
  }

  // Same as the app: the visitor's own time zone, e.g. "Dec 12, 2026, 8:30 AM".
  function appDate(date) {
    if (!date) return "";
    return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  }

  /* The FAQ and sign-up text are HTML written by the organizer. They are never put on the
     page as-is: the HTML is parsed off-page and rebuilt from the plain tags below with no
     attributes (links keep only a web or mail address). Scripts, styles, images, frames and
     event handlers cannot get through. */
  var KEEP = /^(P|BR|STRONG|B|EM|I|U|S|UL|OL|LI|H3|H4|H5|H6|BLOCKQUOTE|A|TABLE|THEAD|TBODY|TR|TD|TH|HR|SUB|SUP|PRE|CODE)$/;
  var DROP = /^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|TEMPLATE|NOSCRIPT|SVG|MATH|FORM|INPUT|BUTTON|SELECT|TEXTAREA|HEAD|TITLE|LINK|META|AUDIO|VIDEO|IMG)$/;

  function copySafe(from, to) {
    Array.prototype.forEach.call(from.childNodes, function (node) {
      if (node.nodeType === 3) {
        to.appendChild(document.createTextNode(node.nodeValue));
        return;
      }
      if (node.nodeType !== 1) return;
      var tag = node.nodeName.toUpperCase();
      if (DROP.test(tag)) return;
      if (tag === "H1" || tag === "H2") tag = "H3"; // the page has its own h1
      if (!KEEP.test(tag)) {
        copySafe(node, to); // unknown tag: keep its text, lose the tag
        return;
      }
      var el = document.createElement(tag);
      if (tag === "A") {
        var href = (node.getAttribute("href") || "").trim();
        if (/^(https?:\/\/|mailto:)/i.test(href)) {
          el.setAttribute("href", href);
          el.setAttribute("rel", "nofollow noopener");
        }
      }
      copySafe(node, el);
      to.appendChild(el);
    });
  }

  function setSection(id, html) {
    var section = $(id);
    var box = section.querySelector(".content");
    box.replaceChildren();
    if (html) copySafe(new DOMParser().parseFromString(html, "text/html").body, box);
    section.hidden = !box.textContent.trim();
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
    var url = SITE + "/t/" + t.id;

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
      setMeta("robots", "noindex"); // hidden: reachable by link, never indexed
    }

    $("t-name").textContent = t.name;
    // Same rows and wording as the app's overview. Location and a paid entry fee are
    // extra rows, shown only when there is something to show.
    setRow("t-when", appDate(t.start));
    setRow("t-where", t.location);
    setRow("t-organizer", t.organizer, t.organizer ? api.appUrl("Host/" + encodeURIComponent(t.organizer)) : "");
    setRow("t-rounds", t.rounds ? String(t.rounds) : "");
    setRow("t-fee", t.fee && t.fee.amount > 0 ? api.formatFee(t.fee) : "");

    var details = $("t-about");
    details.textContent = t.details;
    details.hidden = !t.details;

    // Same as the app's overview page: one "Enter" button, whatever the state.
    $("t-enter").href = api.appUrl(String(t.id));

    // Same rule as the app: an access code set means "Private".
    setRow("t-access", t.needsPassword ? "Private" : "Public");
    setRow("t-status", t.state);
    setSection("t-faq", t.faqHtml);
    setSection("t-signup", t.signUpHtml);

    if (t.listed) structuredData(t, url);
    show("t-details");
  }

  function load() {
    // /t/8541/anything: the same path in the app (the app has no /t/ prefix).
    var deep = /^\/t\/(\d{1,9})\/(.+)$/.exec(location.pathname);
    if (deep) {
      setMeta("robots", "noindex");
      location.replace(api.appUrl(deep[1] + "/" + deep[2]) + location.search + location.hash);
      return;
    }
    var match = /^\/t\/(\d{1,9})\/?$/.exec(location.pathname);
    if (!match) {
      notFound();
      return;
    }
    var id = parseInt(match[1], 10);
    show("t-loading");
    api.getTournament(id).then(function (result) {
      if (result.status === "ok") render(result.tournament);
      else if (result.status === "notfound") notFound();
      else show("t-error");
    });
  }

  $("t-retry").addEventListener("click", load);
  load();
})();
