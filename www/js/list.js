/* Fills every element with data-tournament-list with upcoming tournaments.
   Optional data-limit="3" shows only the first few. Needs config.js and data.js. */
(function () {
  "use strict";

  var api = window.ChessJD;

  function status(container, message, linkText, linkHref) {
    var p = document.createElement("p");
    p.className = "list-status";
    p.textContent = message;
    if (linkText) {
      p.appendChild(document.createTextNode(" "));
      var a = document.createElement("a");
      a.href = linkHref;
      a.textContent = linkText;
      p.appendChild(a);
    }
    container.replaceChildren(p);
  }

  function span(className, value) {
    var el = document.createElement("span");
    el.className = className;
    el.textContent = value;
    return el;
  }

  // Same layout as a row in the app's tournament list: icon, name, grey lines, badge.
  function entry(t) {
    var li = document.createElement("li");
    var a = document.createElement("a");
    a.href = "/t/" + t.id;

    var img = document.createElement("img");
    img.className = "thumb";
    img.src = "/images/chess_rook_white.png";
    img.alt = "";
    img.width = 56;
    img.height = 56;

    var label = document.createElement("span");
    label.className = "label";
    label.appendChild(span("t-name", t.name));
    label.appendChild(span("t-meta", api.formatDate(t.start, t.timeZone, true)));
    if (t.location) label.appendChild(span("t-meta", t.location));
    if (t.organizer) label.appendChild(span("t-meta", "Organizer: " + t.organizer));

    var row = document.createElement("span");
    row.className = "row";
    row.appendChild(label);
    var badge = t.phase === "live" ? "Live" : t.registrationOpen ? "Open" : "Soon";
    row.appendChild(span("badge", badge));

    a.append(img, row);
    li.appendChild(a);
    return li;
  }

  function render(container) {
    var limit = parseInt(container.getAttribute("data-limit"), 10) || 0;
    api.getTournaments().then(function (list) {
      if (!list.length) {
        status(container, "No tournaments listed right now.", "Host one.", api.appUrl(""));
        return;
      }
      var ul = document.createElement("ul");
      ul.className = "tournament-list";
      (limit ? list.slice(0, limit) : list).forEach(function (t) { ul.appendChild(entry(t)); });
      container.replaceChildren(ul);
    }).catch(function () {
      status(container, "Tournaments could not be loaded right now. Please try again shortly.");
    });
  }

  document.querySelectorAll("[data-tournament-list]").forEach(render);
})();
