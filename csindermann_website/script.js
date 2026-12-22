const siteScript = document.currentScript;
const pageLanguage = (siteScript?.dataset.language || document.documentElement.lang || "en").startsWith("de") ? "de" : "en";
const publicationDataUrl = siteScript?.dataset.publicationsUrl || "data/publications.json";

const body = document.body;
const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".site-nav");
const header = document.querySelector("[data-header]");
const navLinks = [...document.querySelectorAll(".site-nav a")];
const sections = navLinks
  .map((link) => document.querySelector(link.hash))
  .filter(Boolean)
  .reverse();

const strings = {
  en: {
    noYear: "No year",
    citations: "citations",
    venueMissing: "Venue not listed on Google Scholar",
    scholarRecord: "Google Scholar record",
    publicationLink: "Open publication",
    selectedPublications: "Selected publications",
    noMatches: "No publications match the current filter.",
    showing: (visible, total, format) => `Showing ${format.format(visible)} of ${format.format(total)} publications.`,
    source: (date) => `Data source: Google Scholar. Last refreshed: ${date}.`,
    loadError: "Publication data could not be loaded. Please use the Google Scholar link above.",
  },
  de: {
    noYear: "Kein Jahr",
    citations: "Zitationen",
    venueMissing: "Publikationsort nicht bei Google Scholar gelistet",
    scholarRecord: "Google-Scholar-Eintrag",
    publicationLink: "Publikation öffnen",
    selectedPublications: "Ausgewählte Publikationen",
    noMatches: "Keine Publikationen entsprechen dem aktuellen Filter.",
    showing: (visible, total, format) => `${format.format(visible)} von ${format.format(total)} Publikationen werden angezeigt.`,
    source: (date) => `Datenquelle: Google Scholar. Zuletzt aktualisiert: ${date}.`,
    loadError: "Die Publikationsdaten konnten nicht geladen werden. Bitte nutzen Sie den Google-Scholar-Link oben.",
  },
}[pageLanguage];

const numberFormat = new Intl.NumberFormat(pageLanguage === "de" ? "de-DE" : "en-US");

menuToggle?.addEventListener("click", () => {
  const isOpen = body.classList.toggle("nav-open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

let activeHash = "";
const setActiveLink = (hash) => {
  if (activeHash === hash) return;
  activeHash = hash;

  navLinks.forEach((link) => {
    const active = link.hash === hash;
    link.classList.toggle("is-active", active);
    if (active) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  });
};

nav?.addEventListener("click", (event) => {
  if (event.target instanceof HTMLAnchorElement) {
    setActiveLink(event.target.hash);
    body.classList.remove("nav-open");
    menuToggle?.setAttribute("aria-expanded", "false");
  }
});

try {
  // Remove the language preference saved by earlier versions of the site.
  localStorage.removeItem("preferredLanguage");
} catch {
  // The browser may block access to local storage.
}

document.querySelectorAll("[data-language-option]").forEach((link) => {
  link.addEventListener("click", () => {
    try {
      sessionStorage.setItem("preferredLanguage", link.dataset.languageOption);
    } catch {
      // The language link still works when session storage is unavailable.
    }
  });
});

const updateActiveLink = () => {
  const readingPosition = (header?.offsetHeight ?? 0) + window.innerHeight * 0.15;
  const atPageEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
  const section = atPageEnd
    ? sections[0]
    : sections.find((item) => item.getBoundingClientRect().top <= readingPosition);

  setActiveLink(section ? `#${section.id}` : "");
};

window.addEventListener("scroll", updateActiveLink, { passive: true });
window.addEventListener("resize", updateActiveLink);
window.addEventListener("load", updateActiveLink);
updateActiveLink();

const featuredPublicationDetails = new Map([
  ["ymA6CQMAAAAJ:eJXPG6dFmWUC", {
    sourceUrl: "https://www.psycharchives.org/en/item/ce45818c-29d4-4ebf-9888-7eb2a89d5fce",
  }],
  ["ymA6CQMAAAAJ:4fKUyHm3Qg0C", {
    sourceUrl: "https://www.sciencedirect.com/science/article/pii/S2451958826002113",
    title: "In search of vivid deliberation or reinforcing echo? A three-study project on the psychological basis of individuals’ selective exposure and selective avoidance tendencies in political conversations with ChatGPT",
  }],
  ["ymA6CQMAAAAJ:p2g8aNsByqUC", {
    sourceUrl: "https://www.sciencedirect.com/science/article/pii/S0160791X24001179",
  }],
  ["ymA6CQMAAAAJ:08ZZubdj9fEC", {
    sourceUrl: "https://link.springer.com/article/10.1007/s44202-024-00315-2",
  }],
]);

const publicationList = document.querySelector("#publication-list");
const publicationCount = document.querySelector("#publication-count");
const publicationMeta = document.querySelector("#publication-meta");
const publicationSearch = document.querySelector("#publication-search");
const publicationYear = document.querySelector("#publication-year");

const setMetric = (name, value) => {
  const node = document.querySelector(`[data-metric="${name}"]`);
  if (node && Number.isFinite(value)) {
    node.textContent = numberFormat.format(value);
  }
};

const createPublicationCard = (publication) => {
  const article = document.createElement("article");
  article.className = "publication";

  const meta = document.createElement("div");
  meta.className = "publication-meta-line";

  const year = document.createElement("span");
  year.textContent = publication.year || strings.noYear;
  meta.append(year);

  if (publication.citedBy) {
    const citations = document.createElement("span");
    citations.textContent = `${numberFormat.format(publication.citedBy)} ${strings.citations}`;
    meta.append(citations);
  }

  const title = document.createElement("h3");
  title.textContent = publication.title;

  const authors = document.createElement("p");
  authors.textContent = publication.authors;

  const venue = document.createElement("p");
  venue.textContent = publication.venue || strings.venueMissing;

  article.append(meta, title, authors, venue);

  const publicationUrl = publication.sourceUrl || publication.url;
  if (publicationUrl) {
    const link = document.createElement("a");
    link.href = publicationUrl;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = publication.sourceUrl ? strings.publicationLink : strings.scholarRecord;
    article.append(link);
  }

  return article;
};

const renderPublications = (publications, examples) => {
  const searchTerm = publicationSearch?.value.trim().toLowerCase() || "";
  const selectedYear = publicationYear?.value || "";
  const hasFilters = Boolean(searchTerm || selectedYear);
  const candidates = hasFilters ? publications : examples;
  const filtered = candidates.filter((publication) => {
    const haystack = [
      publication.title,
      publication.authors,
      publication.venue,
      publication.year,
    ]
      .join(" ")
      .toLowerCase();

    return (
      (!searchTerm || haystack.includes(searchTerm)) &&
      (!selectedYear || String(publication.year) === selectedYear)
    );
  });

  publicationList?.replaceChildren(
    ...(filtered.length
      ? filtered.map(createPublicationCard)
      : [Object.assign(document.createElement("p"), { textContent: strings.noMatches })])
  );

  if (publicationCount) {
    publicationCount.textContent = hasFilters
      ? strings.showing(filtered.length, publications.length, numberFormat)
      : strings.selectedPublications;
  }
};

const loadPublications = async () => {
  if (!publicationList) return;

  try {
    const response = await fetch(publicationDataUrl, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Publication data request failed with ${response.status}`);
    }

    const data = await response.json();
    const records = Array.isArray(data.publications) ? data.publications : [];
    const examplesById = new Map();
    const publications = records.map((record) => {
      const scholarId = new URLSearchParams(record.url?.split("?")[1]).get("citation_for_view");
      const details = featuredPublicationDetails.get(scholarId);
      if (!details) return record;

      const publication = { ...record, ...details };
      examplesById.set(scholarId, publication);
      return publication;
    });
    const examples = [...featuredPublicationDetails.keys()]
      .map((id) => examplesById.get(id))
      .filter(Boolean);
    const years = [...new Set(publications.map((item) => item.year).filter(Boolean))]
      .sort((a, b) => b - a);

    years.forEach((year) => {
      const option = document.createElement("option");
      option.value = String(year);
      option.textContent = String(year);
      publicationYear?.append(option);
    });

    setMetric("publicationCount", publications.length);
    setMetric("citationsAll", data.metrics?.citationsAll);
    setMetric("hIndexAll", data.metrics?.hIndexAll);
    setMetric("i10IndexAll", data.metrics?.i10IndexAll);

    if (publicationMeta && data.fetchedAt) {
      publicationMeta.textContent = strings.source(data.fetchedAt);
    }

    publicationSearch?.addEventListener("input", () => renderPublications(publications, examples));
    publicationYear?.addEventListener("change", () => renderPublications(publications, examples));
    renderPublications(publications, examples);
  } catch (error) {
    if (publicationCount) {
      publicationCount.textContent = strings.loadError;
    }
  }
};

loadPublications();
