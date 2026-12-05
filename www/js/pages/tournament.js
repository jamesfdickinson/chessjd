/* Tournament splash page (tournament.html, served at /t/{id} by the /t/* route in
   staticwebapp.config.json). /t/{id}/anything goes to the same path in the app.
   All organizer text is inserted with textContent, or rebuilt by SafeHtml.
   Player names are never shown. */
import { config } from "../config.js";
import { Analytics } from "../analytics.js";
import { Format, TournamentApi } from "../data.js";

/* The FAQ and sign-up text are HTML written by the organizer. They are never put on the
   page as-is: the HTML is parsed off-page and rebuilt from the plain tags below with no
   attributes (links keep only a web or mail address). Scripts, styles, images, frames and
   event handlers cannot get through. */
class SafeHtml {
  static KEEP = /^(P|BR|STRONG|B|EM|I|U|S|UL|OL|LI|H3|H4|H5|H6|BLOCKQUOTE|A|TABLE|THEAD|TBODY|TR|TD|TH|HR|SUB|SUP|PRE|CODE)$/;
  static DROP = /^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|TEMPLATE|NOSCRIPT|SVG|MATH|FORM|INPUT|BUTTON|SELECT|TEXTAREA|HEAD|TITLE|LINK|META|AUDIO|VIDEO|IMG)$/;

  // Replaces the contents of `target` with a safe copy of `html`.
  static render(html, target) {
    target.replaceChildren();
    if (html) SafeHtml.#copy(new DOMParser().parseFromString(html, "text/html").body, target);
  }

  static #copy(from, to) {
    for (const node of from.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        to.appendChild(document.createTextNode(node.nodeValue));
        continue;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) continue;
      let tag = node.nodeName.toUpperCase();
      if (SafeHtml.DROP.test(tag)) continue;
      if (tag === "H1" || tag === "H2") tag = "H3"; // the page has its own h1
      if (!SafeHtml.KEEP.test(tag)) {
        SafeHtml.#copy(node, to); // unknown tag: keep its text, lose the tag
        continue;
      }
      const el = document.createElement(tag);
      if (tag === "A") {
        const href = (node.getAttribute("href") || "").trim();
        if (/^(https?:\/\/|mailto:)/i.test(href)) {
          el.setAttribute("href", href);
          el.setAttribute("rel", "nofollow noopener");
        }
      }
      SafeHtml.#copy(node, el);
      to.appendChild(el);
    }
  }
}

/* Description, robots, canonical link and structured data in the page head. */
class PageHead {
  static setMeta(name, content) {
    let el = document.querySelector(`meta[name="${name}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute("name", name);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  }

  static setCanonical(href) {
    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = href;
  }

  static addJsonLd(data) {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }
}

class TournamentPage {
  static SITE = "https://chessjd.com";
  static STATES = ["t-loading", "t-notfound", "t-error", "t-details"];

  constructor(api) {
    this.api = api;
  }

  start() {
    this.#el("t-retry").addEventListener("click", () => this.load());
    this.load();
  }

  async load() {
    const path = location.pathname;

    // /t/8541/anything: the same path in the app (the app has no /t/ prefix).
    const deep = /^\/t\/(\d{1,9})\/(.+)$/.exec(path);
    if (deep) {
      PageHead.setMeta("robots", "noindex");
      location.replace(this.api.appUrl(`${deep[1]}/${deep[2]}`) + location.search + location.hash);
      return;
    }

    const match = /^\/t\/(\d{1,9})\/?$/.exec(path);
    if (!match) {
      this.#notFound();
      return;
    }

    this.#show("t-loading");
    const result = await this.api.getTournament(parseInt(match[1], 10));
    if (result.status === "ok") this.#render(result.tournament);
    else if (result.status === "notfound") this.#notFound();
    else this.#show("t-error");
  }

  #render(t) {
    const url = `${TournamentPage.SITE}/t/${t.id}`;

    document.title = `${t.name} | Chess JD`;
    PageHead.setMeta("description", [
      `${t.name}: chess tournament`,
      t.start ? `on ${Format.date(t.start, t.timeZone, false)}` : "",
      t.location ? `at ${t.location}` : "",
      t.organizer ? `run by ${t.organizer}` : ""
    ].filter(Boolean).join(" ") + ". Details and registration on Chess JD.");

    if (t.listed) PageHead.setCanonical(url);
    else PageHead.setMeta("robots", "noindex"); // hidden: reachable by link, never indexed

    this.#el("t-name").textContent = t.name;

    // Same rows and wording as the app's overview. Location and a paid entry fee are
    // extra rows, shown only when there is something to show.
    this.#setRow("t-when", Format.appDate(t.start));
    this.#setRow("t-where", t.location);
    this.#setRow("t-organizer", t.organizer,
      t.organizer ? this.api.appUrl(`Host/${encodeURIComponent(t.organizer)}`) : "");
    this.#setRow("t-rounds", t.rounds ? String(t.rounds) : "");
    this.#setRow("t-fee", t.fee && t.fee.amount > 0 ? Format.fee(t.fee) : "");
    this.#setRow("t-access", t.needsPassword ? "Private" : "Public"); // same rule as the app
    this.#setRow("t-status", t.state);

    const about = this.#el("t-about");
    about.textContent = t.details;
    about.hidden = !t.details;

    // Same as the app's overview page: one "Enter" button, whatever the state.
    this.#el("t-enter").href = this.api.appUrl(String(t.id));

    this.#setSection("t-faq", t.faqHtml);
    this.#setSection("t-signup", t.signUpHtml);

    const eventData = t.listed ? this.#eventData(t, url) : null;
    if (eventData) PageHead.addJsonLd(eventData);
    this.#show("t-details");
  }

  #eventData(t, url) {
    if (!t.start) return null;
    const data = {
      "@context": "https://schema.org",
      "@type": "Event",
      name: t.name,
      startDate: t.start.toISOString(),
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      eventStatus: "https://schema.org/EventScheduled",
      url
    };
    if (t.location) data.location = { "@type": "Place", name: t.location, address: t.location };
    if (t.organizer) data.organizer = { "@type": "Organization", name: t.organizer };
    if (t.fee) {
      data.offers = {
        "@type": "Offer", price: t.fee.amount, priceCurrency: t.fee.currency,
        url: this.api.appUrl(String(t.id)), availability: "https://schema.org/InStock"
      };
    }
    return data;
  }

  #notFound() {
    PageHead.setMeta("robots", "noindex");
    document.title = "Tournament not found | Chess JD";
    this.#show("t-notfound");
  }

  #show(id) {
    for (const state of TournamentPage.STATES) this.#el(state).hidden = state !== id;
  }

  #setRow(id, value, href) {
    const row = this.#el(id);
    const cell = row.querySelector("td");
    row.hidden = !value;
    if (value && href) {
      const a = document.createElement("a");
      a.href = href;
      a.textContent = value;
      cell.replaceChildren(a);
    } else {
      cell.textContent = value || "";
    }
  }

  #setSection(id, html) {
    const section = this.#el(id);
    const box = section.querySelector(".content");
    SafeHtml.render(html, box);
    section.hidden = !box.textContent.trim();
  }

  #el(id) {
    return document.getElementById(id);
  }
}

Analytics.start(config.GA_MEASUREMENT_ID);
new TournamentPage(new TournamentApi(config)).start();
