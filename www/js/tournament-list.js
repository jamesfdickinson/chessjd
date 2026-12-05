/* A list of upcoming tournaments in an element marked data-tournament-list.
   Optional data-limit="3" shows only the first few. Used by js/pages/home.js and tournaments.js. */
import { Format } from "./data.js";

export class TournamentList {
  constructor(container, api) {
    this.container = container;
    this.api = api;
    this.limit = parseInt(container.getAttribute("data-limit"), 10) || 0;
  }

  async render() {
    let list;
    try {
      list = await this.api.getTournaments();
    } catch {
      this.#status("Tournaments could not be loaded right now. Please try again shortly.");
      return;
    }
    if (!list.length) {
      this.#status("No tournaments listed right now.", "Host one.", this.api.appUrl());
      return;
    }
    const ul = document.createElement("ul");
    ul.className = "tournament-list";
    ul.append(...(this.limit ? list.slice(0, this.limit) : list).map((t) => this.#entry(t)));
    this.container.replaceChildren(ul);
  }

  // Same layout as a row in the app's tournament list: icon, name, grey lines, badge.
  #entry(t) {
    const img = document.createElement("img");
    Object.assign(img, { className: "thumb", src: "/images/chess_rook_white.png", alt: "", width: 56, height: 56 });

    const label = TournamentList.#span("label");
    label.append(
      TournamentList.#span("t-name", t.name),
      TournamentList.#span("t-meta", Format.date(t.start, t.timeZone, true))
    );
    if (t.location) label.append(TournamentList.#span("t-meta", t.location));
    if (t.organizer) label.append(TournamentList.#span("t-meta", `Organizer: ${t.organizer}`));

    const badge = t.phase === "live" ? "Live" : t.registrationOpen ? "Open" : "Soon";
    const row = TournamentList.#span("row");
    row.append(label, TournamentList.#span("badge", badge));

    const a = document.createElement("a");
    a.href = `/t/${t.id}`;
    a.append(img, row);

    const li = document.createElement("li");
    li.append(a);
    return li;
  }

  #status(message, linkText, linkHref) {
    const p = document.createElement("p");
    p.className = "list-status";
    p.textContent = message;
    if (linkText) {
      const a = document.createElement("a");
      a.href = linkHref;
      a.textContent = linkText;
      p.append(" ", a);
    }
    this.container.replaceChildren(p);
  }

  static #span(className, value = "") {
    const el = document.createElement("span");
    el.className = className;
    el.textContent = value;
    return el;
  }
}
