// Zero-dependency static build: renders pages from data.mjs into dist/.
// Run: npm run build   (Vercel runs this automatically on every push)
import { mkdirSync, rmSync, writeFileSync, cpSync, existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { site, work, social, services, reasons, steps, faqs } from "./data.mjs";

const OUT = "dist";
// Version stamp for CSS/JS so browsers never pair new HTML with an old cached stylesheet.
const ver = (f) => {
  const dir = existsSync("static") ? "static" : ".";
  return createHash("md5").update(readFileSync(`${dir}/${f}`)).digest("hex").slice(0, 8);
};
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const domain = (u) => new URL(u).hostname.replace(/^www\./, "");
const wa = (text) => `https://wa.me/${site.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

const waIcon = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.39 1.26 4.83L2 22l5.36-1.41c1.4.76 2.99 1.2 4.68 1.2h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.51 2 12.04 2zm5.79 14.09c-.24.68-1.4 1.32-1.93 1.4-.5.08-1.12.11-1.8-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3 0-1.42.75-2.12 1.02-2.41.27-.29.58-.36.78-.36.19 0 .39 0 .56.01.18.01.42-.07.65.5.24.58.82 2 .89 2.15.07.15.12.32.02.51-.09.19-.14.31-.28.48-.14.17-.29.37-.42.5-.14.14-.29.29-.12.57.17.28.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.33 1.44.28.14.44.12.6-.07.17-.19.71-.83.9-1.11.19-.28.38-.24.64-.14.26.1 1.66.78 1.94.93.28.14.47.21.54.33.07.12.07.68-.17 1.36z"/></svg>`;
const SCENES = [["studio", "/", "Studio"], ["work", "/work", "Work"], ["services", "/services", "Services"], ["process", "/process", "Process"], ["about", "/about", "About"], ["contact", "/start-project", "Contact"]];
const pad = (n) => String(n).padStart(2, "0");
const igIconRaw = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`;
const extIcon = `<svg class="ext" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5"/></svg>`;

function layout({ path, title, description, body, bodyClass = "", module = "", scene = "", enter = "fade", cursor = false }) {
  const url = site.url + (path === "/" ? "/" : path);
  const ld = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: site.name,
    url: site.url,
    logo: `${site.url}/mark-192.png`,
    image: `${site.url}/og.jpg`,
    email: site.email,
    telephone: "+" + site.whatsapp,
    address: { "@type": "PostalAddress", addressLocality: "Nashik", addressRegion: "Maharashtra", addressCountry: "IN" },
    areaServed: "IN",
    sameAs: [`https://instagram.com/${site.instagram}`],
    description: "Digital studio in Nashik, India, building websites, custom software, social media and brands for growing businesses.",
  };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#0D0C0A">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${site.name}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.url}/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="64x64" href="/mark-64.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&family=Instrument+Serif:ital@0;1&display=swap">
<link rel="stylesheet" href="/styles.css?v=${ver("styles.css")}">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script src="/site.js?v=${ver("site.js")}" defer></script>
${module ? `<script type="module" src="/3d/${module}.js?v=${ver(`3d/${module}.js`)}"></script>` : ""}
</head>
<body class="${bodyClass}" data-scene="${scene || "page"}"${cursor ? " data-cursor" : ""}>
<div class="tx tx-in-${enter}" aria-hidden="true"><i class="tx-l"></i><i class="tx-r"></i><i class="tx-beam"></i></div>
<div class="tx-out" aria-hidden="true"><i class="tx-l"></i><i class="tx-r"></i></div>
${cursor ? '<div class="cursor" aria-hidden="true"><i></i></div>' : ""}
<a class="skip" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"></div>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="/" aria-label="NexForge Studio home">
      <img src="/mark-64.png" width="34" height="34" alt="">
      <span>NexForge</span>
    </a>
    ${scene && scene !== "studio" ? `<p class="scene-tag" aria-hidden="true"><i></i>${esc(SCENES.find((x) => x[0] === scene)?.[2] || "")}<small>${pad(SCENES.findIndex((x) => x[0] === scene) + 1)} / ${pad(SCENES.length)}</small></p>` : ""}
    <nav class="nav" id="nav" aria-label="Main">
${SCENES.map(([k, href, label]) => `      <a href="${href}" data-tx${k === scene ? ' class="on" aria-current="page"' : ""}${k === "contact" ? ' data-pill' : ""}>${label}</a>`).join("\n")}
    </nav>
    <button class="snd" type="button" aria-pressed="false" aria-label="Sound off. Turn sound on"><svg class="snd-i" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="snd-w" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/><path class="snd-x" d="m16 9 5 6m0-6-5 6"/></svg><span class="snd-t">Sound</span></button>
    <button class="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Open menu">
      <span></span><span></span>
    </button>
  </div>
</header>
<main id="main">
${body}
</main>
${scene && scene !== "studio" ? '<a class="to-studio" href="/" data-tx><span aria-hidden="true">&larr;</span> <span class="ts-l">Back to studio</span> <kbd>Esc</kbd></a>' : ""}
<footer class="foot">
  <div class="wrap foot-cta">
    <p class="foot-big">Have a project in mind?</p>
    <div class="actions">
      <a class="btn" href="${wa("Hi NexForge, I'd like to talk about a project.")}" target="_blank" rel="noopener">${waIcon} Message us on WhatsApp</a>
      <a class="btn btn-ghost" href="/start-project">Start a project</a>
    </div>
  </div>
  <div class="wrap foot-in">
    <div>
      <a class="brand" href="/"><img src="/mark-64.png" width="34" height="34" alt=""><span>NexForge Studio</span></a>
      <p>Websites, software, social media and branding. Based in Nashik, Maharashtra, working with businesses across India.</p>
    </div>
    <nav class="foot-cols" aria-label="Footer">
      <div>
        <h2>Services</h2>
        <ul class="foot-links">
${services.map((sv) => `          <li><a href="/services/${sv.slug}">${esc(sv.title[0].toUpperCase() + sv.title.slice(1))}</a></li>`).join("\n")}
        </ul>
      </div>
      <div>
        <h2>Studio</h2>
        <ul class="foot-links">
          <li><a href="/#work">Recent work</a></li>
          <li><a href="/#social">Instagram we run</a></li>
          <li><a href="/#process">Process</a></li>
          <li><a href="/#faq">FAQ</a></li>
          <li><a href="/start-project">Start a project</a></li>
        </ul>
      </div>
      <div>
        <h2>Contact</h2>
        <ul class="foot-links">
          <li><a href="${wa()}" rel="noopener" target="_blank">WhatsApp +91 ${site.whatsapp.slice(2, 7)} ${site.whatsapp.slice(7)}</a></li>
          <li><a href="mailto:${site.email}">${site.email}</a></li>
          <li><a href="https://instagram.com/${site.instagram}" rel="noopener" target="_blank">Instagram @${site.instagram}</a></li>
        </ul>
      </div>
    </nav>
    <p class="foot-word" aria-hidden="true">NexForge</p>
    <p class="copy">© ${new Date().getFullYear()} NexForge Studio. This site is hand-coded: plain HTML, CSS and a little JavaScript, no templates.</p>
  </div>
</footer>
<a class="wa-float" href="${wa("Hi NexForge, I'd like to talk about a project.")}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">${waIcon}</a>
</body>
</html>
`;
}

// Drawn illustrations for work that has no public link.
const omrRows = Array.from({ length: 6 }, (_, r) => {
  const pick = [1, 3, 0, 2, 1, 3][r];
  const y = 74 + r * 26;
  const bubbles = [0, 1, 2, 3]
    .map((c) => `<circle cx="${88 + c * 30}" cy="${y}" r="9" ${c === pick ? 'fill="#cf8c5d" stroke="#cf8c5d"' : 'fill="none" stroke="#9a948a"'} stroke-width="1.6"/>`)
    .join("");
  return `<text x="52" y="${y + 4}" font-size="11" fill="#6b665e" font-family="sans-serif">${r + 1}</text>${bubbles}<path d="M222 ${y} l5 5 9 -10" fill="none" stroke="#3f9b6a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
}).join("");
const arts = {
  omr: `<svg viewBox="0 0 400 250" role="img" aria-label="Illustration of an OMR answer sheet being checked">
  <rect width="400" height="250" fill="#18191c"/>
  <rect x="34" y="18" width="222" height="226" rx="6" fill="#ece9e2"/>
  <rect x="34" y="18" width="222" height="34" rx="6" fill="#d9d4ca"/>
  <rect x="48" y="30" width="90" height="8" rx="4" fill="#8f897f"/><rect x="190" y="30" width="52" height="8" rx="4" fill="#8f897f"/>
  ${omrRows}
  <rect x="276" y="60" width="96" height="124" rx="10" fill="#25282d" stroke="#3a3e45"/>
  <circle cx="324" cy="98" r="22" fill="none" stroke="#cf8c5d" stroke-width="3"/>
  <path d="M313 98 l8 8 15 -16" fill="none" stroke="#cf8c5d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="292" y="136" width="64" height="7" rx="3.5" fill="#a0a4aa"/><rect x="300" y="152" width="48" height="7" rx="3.5" fill="#5b5f66"/>
</svg>`,
};

const shot = (u) => `https://s0.wp.com/mshots/v1/${encodeURIComponent(u)}?w=800&h=500`;
// Own screenshot if provided in data.mjs, otherwise an automatic one from the live site.
const shotFor = (w, kind) => {
  if (w.shots && w.shots[kind]) return "/" + w.shots[kind];
  const u = encodeURIComponent(w.url);
  return kind === "mobile"
    ? `https://s0.wp.com/mshots/v1/${u}?vpw=390&vph=844&w=390&h=844`
    : `https://s0.wp.com/mshots/v1/${u}?w=1200&h=750`;
};
const ownShots = () => work.flatMap((w) => (w.shots ? Object.values(w.shots) : []));

function desktopFrame(w, eager) {
  return `<span class="f-desk">
    <span class="f-bar" aria-hidden="true"><i></i><i></i><i></i><em>${esc(domain(w.url))}</em></span>
    <span class="f-screen"><img data-shot src="${shotFor(w, "desktop")}" alt="${esc(w.name)} website on a laptop" width="1200" height="750" loading="${eager ? "eager" : "lazy"}" decoding="async"><span class="f-fallback" aria-hidden="true">${esc(domain(w.url))}</span></span>
  </span>`;
}
function phoneFrame(w, eager) {
  return `<span class="f-phone">
    <span class="f-screen"><img data-shot src="${shotFor(w, "mobile")}" alt="${esc(w.name)} website on a phone" width="390" height="844" loading="${eager ? "eager" : "lazy"}" decoding="async"><span class="f-fallback" aria-hidden="true">${esc(w.name)}</span></span>
  </span>`;
}

// Three large featured projects: laptop + phone preview, what we built, services delivered.
function featuredList(items) {
  return `<ol class="feat" role="list">
${items
  .map(
    (w, i) => `  <li class="feat-item${i % 2 ? " flip" : ""}">
    <a class="feat-media" href="${esc(w.url)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">
      ${w.shots && w.shots.desktop ? desktopFrame(w, i === 0) : ""}
      ${phoneFrame(w, i === 0)}
    </a>
    <div class="feat-copy">
      <p class="feat-cat">${esc(w.category)}</p>
      <h3>${esc(w.name)}</h3>
      <p class="feat-desc">${esc(w.desc || "")}</p>
      ${w.tags ? `<p class="feat-label">Services delivered</p><ul class="card-tags" role="list">${w.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
      <a class="btn btn-ghost" href="${esc(w.url)}" target="_blank" rel="noopener">Visit ${esc(domain(w.url))}${extIcon}</a>
    </div>
  </li>`
  )
  .join("\n")}
</ol>`;
}

// Small drawn visuals for each service (illustrations, not client work).
const svcArt = {
  "website-development": `<svg viewBox="0 0 280 180" aria-hidden="true"><rect x="10" y="12" width="260" height="160" rx="10" fill="#18191c" stroke="#3a3e45"/><rect x="10" y="12" width="260" height="22" rx="10" fill="#2f3238"/><circle cx="24" cy="23" r="3" fill="#4a4e56"/><circle cx="34" cy="23" r="3" fill="#4a4e56"/><circle cx="44" cy="23" r="3" fill="#4a4e56"/><rect x="24" y="46" width="120" height="12" rx="6" fill="#e6e6e3"/><rect x="24" y="64" width="86" height="8" rx="4" fill="#5b5f66"/><rect x="24" y="80" width="54" height="16" rx="8" fill="#cf8c5d"/><g fill="#25282d" stroke="#3a3e45"><rect x="24" y="106" width="72" height="54" rx="6"/><rect x="104" y="106" width="72" height="54" rx="6"/><rect x="184" y="106" width="72" height="54" rx="6"/></g><g fill="#3a3e45"><rect x="32" y="114" width="56" height="26" rx="4"/><rect x="112" y="114" width="56" height="26" rx="4"/><rect x="192" y="114" width="56" height="26" rx="4"/></g><g fill="#cf8c5d"><rect x="32" y="146" width="24" height="6" rx="3"/><rect x="112" y="146" width="24" height="6" rx="3"/><rect x="192" y="146" width="24" height="6" rx="3"/></g><rect x="196" y="44" width="60" height="50" rx="8" fill="#25282d" stroke="#cf8c5d"/><path d="M212 62h28l-4 14h-20z" fill="none" stroke="#cf8c5d" stroke-width="2"/><circle cx="218" cy="82" r="2.5" fill="#cf8c5d"/><circle cx="234" cy="82" r="2.5" fill="#cf8c5d"/></svg>`,
  "custom-software": `<svg viewBox="0 0 280 180" aria-hidden="true"><rect x="10" y="12" width="260" height="160" rx="10" fill="#18191c" stroke="#3a3e45"/><rect x="10" y="12" width="56" height="160" rx="10" fill="#25282d"/><g fill="#3a3e45"><rect x="22" y="30" width="32" height="6" rx="3"/><rect x="22" y="46" width="26" height="6" rx="3"/><rect x="22" y="62" width="30" height="6" rx="3"/></g><rect x="22" y="78" width="32" height="6" rx="3" fill="#cf8c5d"/><g fill="#cf8c5d"><rect x="86" y="88" width="16" height="36" rx="3"/><rect x="110" y="70" width="16" height="54" rx="3"/><rect x="134" y="98" width="16" height="26" rx="3"/><rect x="158" y="58" width="16" height="66" rx="3"/></g><path d="M80 124h104" stroke="#3a3e45"/><rect x="196" y="30" width="60" height="40" rx="6" fill="#25282d" stroke="#3a3e45"/><rect x="204" y="40" width="30" height="6" rx="3" fill="#5b5f66"/><rect x="204" y="52" width="40" height="10" rx="3" fill="#e6e6e3"/><g fill="#25282d"><rect x="80" y="138" width="176" height="10" rx="3"/><rect x="80" y="154" width="176" height="10" rx="3"/></g><rect x="80" y="30" width="100" height="10" rx="5" fill="#e6e6e3"/></svg>`,
  "social-media-management": `<svg viewBox="0 0 280 180" aria-hidden="true"><rect x="92" y="6" width="96" height="170" rx="14" fill="#18191c" stroke="#3a3e45"/><circle cx="112" cy="30" r="10" fill="none" stroke="#cf8c5d" stroke-width="2"/><rect x="128" y="24" width="44" height="5" rx="2.5" fill="#e6e6e3"/><rect x="128" y="33" width="30" height="4" rx="2" fill="#5b5f66"/><g fill="#2f3238"><rect x="100" y="50" width="25" height="32" rx="2"/><rect x="128" y="50" width="25" height="32" rx="2"/><rect x="156" y="50" width="25" height="32" rx="2"/><rect x="100" y="85" width="25" height="32" rx="2"/><rect x="156" y="85" width="25" height="32" rx="2"/><rect x="100" y="120" width="25" height="32" rx="2"/><rect x="128" y="120" width="25" height="32" rx="2"/><rect x="156" y="120" width="25" height="32" rx="2"/></g><rect x="128" y="85" width="25" height="32" rx="2" fill="#cf8c5d"/><path d="M137 95v12l9-6z" fill="#1c140d"/><path d="M40 70c0-8 12-10 14-2 2-8 14-6 14 2 0 10-14 16-14 16s-14-6-14-16z" fill="#cf8c5d"/><rect x="206" y="60" width="52" height="22" rx="11" fill="#25282d" stroke="#3a3e45"/><rect x="216" y="69" width="32" height="4" rx="2" fill="#a0a4aa"/><rect x="24" y="110" width="52" height="22" rx="11" fill="#25282d" stroke="#3a3e45"/><rect x="34" y="119" width="32" height="4" rx="2" fill="#a0a4aa"/></svg>`,
  "branding-creative": `<svg viewBox="0 0 280 180" aria-hidden="true"><rect x="10" y="12" width="260" height="160" rx="10" fill="#18191c" stroke="#3a3e45"/><circle cx="76" cy="78" r="38" fill="none" stroke="#cf8c5d" stroke-width="3"/><path d="M60 98V60l32 38V60" fill="none" stroke="#e6e6e3" stroke-width="4" stroke-linejoin="round"/><g><rect x="140" y="38" width="28" height="28" rx="6" fill="#cf8c5d"/><rect x="174" y="38" width="28" height="28" rx="6" fill="#e6e6e3"/><rect x="208" y="38" width="28" height="28" rx="6" fill="#2a2d32" stroke="#3a3e45"/></g><text x="140" y="112" font-family="Archivo, sans-serif" font-weight="700" font-size="34" fill="#e6e6e3">Aa</text><rect x="196" y="88" width="48" height="6" rx="3" fill="#5b5f66"/><rect x="196" y="100" width="34" height="6" rx="3" fill="#5b5f66"/><rect x="38" y="138" width="204" height="18" rx="4" fill="#25282d"/><rect x="46" y="144" width="70" height="6" rx="3" fill="#cf8c5d"/></svg>`,
};

const projectNoun = {
  "website-development": "website",
  "custom-software": "software",
  "social-media-management": "social media",
  "branding-creative": "branding",
};

function servicesShowcase() {
  return `<div class="board svc-board">
  <span class="board-node" aria-hidden="true"><img src="/mark-192.png" width="72" height="72" alt=""></span>
  <ul>
${services
  .map(
    (s, i) => `    <li class="svc${i % 2 ? " flip" : ""}">
      <div class="svc-copy">
        <h3><a href="/services/${s.slug}">${esc(s.title[0].toUpperCase() + s.title.slice(1))}</a></h3>
        <p>${esc(s.desc)}</p>
        <ul class="svc-get" role="list">
${s.capabilities.slice(0, 4).map(([t]) => `          <li>${esc(t)}</li>`).join("\n")}
        </ul>
        <div class="svc-cta">
          <a class="btn btn-sm" href="/start-project?service=${s.slug}">Start a ${esc(projectNoun[s.slug] || "")} project</a>
          <a class="svc-more" href="/services/${s.slug}">How we work<span class="sr-only"> on ${esc(s.title)}</span></a>
        </div>
      </div>
      <div class="svc-art">${svcArt[s.slug] || ""}</div>
    </li>`
  )
  .join("\n")}
  </ul>
</div>`;
}
const arrow = (d) =>
  `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="${d === "prev" ? "M12 4 6 10l6 6" : "M8 4l6 6-6 6"}"/></svg>`;

// Horizontal carousel of live projects. Screenshots are generated automatically from each URL.
function workList(items, { id, heading, sub }) {
  return `<div class="car" data-car>
  <div class="car-top">
    <div class="block-head">
      <h2 id="${id}">${esc(heading)}</h2>
      ${sub ? `<p>${esc(sub)}</p>` : ""}
    </div>
    <div class="car-ctrl">
      <span class="car-count" aria-live="polite"><b>1</b> / ${items.length}</span>
      <button class="car-btn" type="button" data-dir="-1" aria-label="Previous project">${arrow("prev")}</button>
      <button class="car-btn" type="button" data-dir="1" aria-label="Next project">${arrow("next")}</button>
    </div>
  </div>
  <ul class="car-track" aria-labelledby="${id}">
${items
  .map(
    (w, i) => {
      const href = w.url || wa(`Hi NexForge, I'd like a demo of ${w.name}.`);
      const bar = w.url ? domain(w.url) : "Private software, demo on request";
      const img = w.art
        ? `<span class="card-art">${arts[w.art] || ""}<span class="art-note">Illustration</span></span>`
        : w.shots && w.shots.mobile
        ? `<img src="/${esc(w.shots.mobile)}" alt="${esc(w.name)} on a phone" width="540" height="929" loading="lazy" decoding="async">`
        : `<img src="${shot(w.url)}" alt="Homepage of ${esc(w.name)}" width="800" height="500" loading="${i < 3 ? "eager" : "lazy"}" decoding="async"><span class="card-fallback" aria-hidden="true">${esc(domain(w.url))}</span>`;
      return `    <li class="card">
      <a href="${esc(href)}" target="_blank" rel="noopener">
        <span class="card-shot">
          <span class="card-bar" aria-hidden="true"><i></i><i></i><i></i><em>${esc(bar)}</em></span>
          <span class="card-img">${img}</span>
        </span>
        <span class="card-meta">
          <span class="card-cat">${esc(w.category)}</span>
          <span class="card-name">${esc(w.name)}</span>
          ${w.desc ? `<span class="card-desc">${esc(w.desc)}</span>` : ""}
          ${w.tags ? `<span class="card-tags">${w.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</span>` : ""}
          <span class="card-go">${w.url ? "Visit live site" : "Ask for a demo"}${extIcon}</span>
        </span>
      </a>
    </li>`;
    }
  )
  .join("\n")}
  </ul>
</div>`;
}

const igIcon = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`;

// Instagram accounts we manage, as a horizontal carousel (same controls as Recent work).
function socialList(items, { id, heading, sub, kicker }) {
  return `<div class="car" data-car>
  <div class="car-top">
    <div class="block-head${kicker ? " has-kicker" : ""}">
      ${kicker ? `<p class="kicker">${esc(kicker)}</p>` : ""}
      <h2 id="${id}">${esc(heading)}</h2>
      ${sub ? `<p>${esc(sub)}</p>` : ""}
    </div>
    <div class="car-ctrl">
      <span class="car-count" aria-live="polite"><b>1</b> / ${items.length}</span>
      <button class="car-btn" type="button" data-dir="-1" aria-label="Previous account">${arrow("prev")}</button>
      <button class="car-btn" type="button" data-dir="1" aria-label="Next account">${arrow("next")}</button>
    </div>
  </div>
  <ul class="car-track ig-track" aria-labelledby="${id}">
${items
  .map(
    (a) => `    <li class="card ig-card">
      <a href="https://instagram.com/${esc(a.handle)}" target="_blank" rel="noopener">
        <span class="ig-head">${igIcon}<em>@${esc(a.handle)}</em></span>
        <span class="ig-grid"><img src="/${esc(a.image)}" alt="Recent posts on @${esc(a.handle)}" width="1096" height="480" loading="lazy" decoding="async"></span>
        <span class="card-meta">
          <span class="card-cat">${esc(a.category)}</span>
          <span class="card-name">${esc(a.name)}</span>
          <span class="card-go">View on Instagram${extIcon}</span>
        </span>
      </a>
    </li>`
  )
  .join("\n")}
  </ul>
</div>`;
}

function contactForm(selected = "", { twoStep = false } = {}) {
  return `<form class="wa-form" data-wa="${site.whatsapp}"${twoStep ? " data-two-step" : ""} novalidate>
  <label><span>Your name</span>
    <input name="name" autocomplete="name" required placeholder="e.g. Priya Sharma">
  </label>
  <label><span>Business name <span class="opt">(optional)</span></span>
    <input name="business" autocomplete="organization" placeholder="e.g. Sharma Sweets">
  </label>
  <fieldset>
    <legend>What do you need?</legend>
    <div class="chips">
${services
  .map(
    (s) =>
      `      <label class="chip"><input type="checkbox" name="need" value="${esc(s.title)}"${s.slug === selected ? " checked" : ""}><span>${esc(s.short)}</span></label>`
  )
  .join("\n")}
      <label class="chip"><input type="checkbox" name="need" value="Not sure yet"><span>Not sure yet</span></label>
    </div>
  </fieldset>
  <fieldset>
    <legend>When do you need it? <span class="opt">(optional)</span></legend>
    <div class="chips">
      <label class="chip"><input type="radio" name="when" value="This month"><span>This month</span></label>
      <label class="chip"><input type="radio" name="when" value="In 1–2 months"><span>In 1–2 months</span></label>
      <label class="chip"><input type="radio" name="when" value="Just exploring"><span>Just exploring</span></label>
    </div>
  </fieldset>
  <fieldset>
    <legend>What do you already have? <span class="opt">(optional)</span></legend>
    <div class="chips">
      <label class="chip"><input type="checkbox" name="have" value="Logo"><span>Logo</span></label>
      <label class="chip"><input type="checkbox" name="have" value="Product photos"><span>Product photos</span></label>
      <label class="chip"><input type="checkbox" name="have" value="Domain name"><span>Domain name</span></label>
      <label class="chip"><input type="checkbox" name="have" value="Instagram page"><span>Instagram page</span></label>
    </div>
  </fieldset>
  <label><span>Tell us a little about it</span>
    <textarea name="message" rows="4" placeholder="What does your business do, and what should the project achieve?"></textarea>
  </label>
  <p class="form-error" role="alert" hidden>Add your name so we know who we're talking to.</p>
  <div class="wa-preview" aria-hidden="true">
    <div class="wa-bar"><img src="/mark-64.png" width="28" height="28" alt=""><span><strong>NexForge Studio</strong><small>Your message preview</small></span></div>
    <div class="wa-chat"><p class="wa-bubble"><span class="wa-text"></span><time></time></p></div>
  </div>
  <button class="btn" type="submit">${twoStep ? "Finish the brief" : `${waIcon} Send on WhatsApp`}</button>
  ${twoStep ? `<div class="wa-ready" hidden><p class="wa-ready-t">Great. Let's make it happen.</p><a class="btn wa-send" href="${wa()}" target="_blank" rel="noopener">${waIcon} Send your project brief</a><button class="wa-edit" type="button">Edit the brief</button></div>` : ""}
  <p class="form-note">Opens WhatsApp with your message filled in. Prefer email? <a href="mailto:${site.email}">${site.email}</a></p>
</form>`;
}

const icon = (d) => `<svg class="r-icon" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const reasonIcons = [
  icon('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 14h3M8 17h6"/>'),
  icon('<path d="M4 5h16v10H9l-5 4z"/><path d="M8 10h8"/>'),
  icon('<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="4"/>'),
];

const featured = work.filter((w) => w.featured && w.url).slice(0, 3);
const others = work.filter((w) => !featured.includes(w));

// ---------- Home (3D) ----------
const pjOrder = ["Sanskriti Art", "Vaishnavi E-Mart", "Astrodisha", "Beast Algo", "SCC Portal", "Forever Handy"];
const portfolio = pjOrder.map((n) => work.find((w) => w.name === n)).filter(Boolean);
const extra = work.filter((w) => !portfolio.includes(w));
const sh = (k, title, id, sub = "") => `<header class="sh">
      <p class="sh-k">${k}</p>
      <h2 class="sh-t" id="${id}">${title}</h2>
      ${sub ? `<p class="sh-s">${esc(sub)}</p>` : ""}
    </header>`;

const svScene = {
  "website-development": `<div class="ly ly0 plate"></div>
        <div class="ly ly1 win"><i></i><b class="l1"></b><b class="l2"></b><b class="l3"></b></div>
        <div class="ly ly2 win win-b"><i></i><b class="l1"></b><b class="cta"></b><b class="g g1"></b><b class="g g2"></b><b class="g g3"></b></div>
        <div class="ly ly3 chip-ui"><b></b></div>`,
  "custom-software": `<div class="ly ly0 plate grid"></div>
        <div class="ly ly1 dash"><b class="bar" style="--h:40%"></b><b class="bar" style="--h:75%"></b><b class="bar" style="--h:55%"></b><b class="bar hot" style="--h:92%"></b><b class="bar" style="--h:66%"></b></div>
        <div class="ly ly2 kpi"><b class="l1"></b><b class="big"></b></div>
        <div class="ly ly3 rows"><b></b><b></b><b></b></div>`,
  "social-media-management": `<div class="ly ly0 plate"></div>
        <div class="ly ly1 frame f1"></div>
        <div class="ly ly2 frame f2"><span class="play"></span></div>
        <div class="ly ly3 frame f3"></div>
        <div class="ly ly4 bubble">&#9829;</div>`,
  "branding-creative": `<div class="ly ly0 plate"></div>
        <div class="ly ly1 type">N</div><div class="ly ly1b type">N</div><div class="ly ly2 type type-top">N</div>
        <div class="ly ly3 swatches"><b></b><b></b><b></b></div>
        <div class="ly ly4 ring-ui"></div>`,
};

const home = layout({
  path: "/",
  title: "NexForge Studio | We forge digital experiences",
  description:
    "NexForge Studio is a Nashik digital studio building websites, online stores, custom software, social media and brands for growing businesses across India.",
  bodyClass: "is-home",
  module: "studio",
  scene: "studio",
  cursor: true,
  enter: "fade",
  body: `
<section class="studio" id="studio" aria-labelledby="studio-h">
  <canvas id="studio-gl" aria-hidden="true"></canvas>
  <div class="studio-fallback" aria-hidden="true"><span class="sf-screen"><img src="/mark-192.png" width="96" height="96" alt=""><b>NexForge Studio</b></span></div>
  <div class="studio-ui">
    <div class="studio-head">
      <p class="eyebrow"><span class="dot"></span>Digital studio · Nashik, India</p>
      <h1 id="studio-h" class="studio-h">We forge digital experiences<i>.</i></h1>
    </div>
    <p class="studio-say" aria-live="polite"><span></span></p>
    <nav class="dests" aria-label="Explore the studio">
${[["work", "/work", "See our work", "The showroom"], ["services", "/services", "What we do", "The workshop"], ["process", "/process", "How we work", "Four stages"], ["start", "/start-project", "Start a project", "The project desk"]]
  .map(([k, href, t, sub], i) => `      <a class="dest dest-${k}" data-dest="${k}" href="${href}"><small>${pad(i + 1)} · ${sub}</small><strong>${t}</strong></a>`)
  .join("\n")}
    </nav>
    <p class="studio-hint"><span class="hint-d">Drag an object onto the screen, or click it</span><span class="hint-m">Tap an object, or drag it onto the screen</span></p>
    <button class="skip-intro" type="button">Skip intro</button>
    <a class="studio-scroll" href="#work"><span>Scroll to explore everything</span><i aria-hidden="true"></i></a>
  </div>
</section>

<div class="marquee" aria-label="Brands we have worked with">
  <div class="marquee-track">
${[0, 1].map((k) => `    <ul role="list"${k ? ' aria-hidden="true"' : ""}>${[...work.map((w) => w.name), ...social.filter((a) => !work.some((w) => w.name === a.name)).map((a) => a.name)].map((n) => `<li>${esc(n)}</li>`).join("")}</ul>`).join("\n")}
  </div>
</div>

<nav class="secnav" aria-label="Sections on this page">
  <ul>
    <li><a href="#work">Work</a></li>
    <li><a href="#services">Services</a></li>
    <li><a href="#why">Why us</a></li>
    <li><a href="#process">Process</a></li>
    <li><a href="#social">Instagram</a></li>
    <li><a href="#faq">FAQ</a></li>
    <li><a href="#contact">Contact</a></li>
  </ul>
</nav>

<section class="sec sec-work" id="work" aria-labelledby="work-h">
  <div class="wrap">
    ${sh("(01) Selected work", "Work that's <em>live</em> right now.", "work-h", "Real projects for real businesses. Open any of them and try it yourself.")}
    <ol class="pj-list" role="list">
${portfolio
  .map(
    (w, i) => `      <li class="pj${i % 2 ? " flip" : ""}">
        <a class="pj-stage" href="${esc(w.url)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true" data-tilt>
          <span class="pj-glow"></span>
          <span class="pj-num">${pad(i + 1)}</span>
          <span class="pj-dev">
            <span class="pj-screen"><img data-shot src="/${esc(w.shots.mobile)}" alt="" width="540" height="929" loading="${i < 2 ? "eager" : "lazy"}" decoding="async"></span>
          </span>
          <span class="pj-url"><i></i>${esc(domain(w.url))}</span>
        </a>
        <div class="pj-copy">
          <p class="pj-cat"><span>${pad(i + 1)}</span>${esc(w.category)}</p>
          <h3>${esc(w.name)}</h3>
          <p class="pj-desc">${esc(w.desc || "")}</p>
          ${w.tags ? `<ul class="pj-tags" role="list">${w.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
          <a class="pj-go" href="${esc(w.url)}" target="_blank" rel="noopener">Visit Live Website <span class="pj-arrow">${extIcon}</span></a>
        </div>
      </li>`
  )
  .join("\n")}
    </ol>
${extra
  .map(
    (w) => `    <a class="pj-extra" href="${esc(w.url || wa(`Hi NexForge, I'd like a demo of ${w.name}.`))}" target="_blank" rel="noopener">
      <span class="pj-extra-art">${w.art ? arts[w.art] || "" : ""}</span>
      <span class="pj-extra-copy"><small>${esc(w.category)}</small><strong>${esc(w.name)}</strong><span>${esc(w.desc || "")}</span></span>
      <span class="pj-go">${w.url ? "Visit Live Website" : "Ask for a demo"} <span class="pj-arrow">${extIcon}</span></span>
    </a>`
  )
  .join("\n")}
  </div>
</section>

<section class="sec sec-services" id="services" aria-labelledby="services-h">
  <div class="wrap">
    ${sh("(02) Services", "Four crafts. <em>One</em> team.", "services-h", "Pick one, or let us suggest where to start.")}
    <ul class="sv-grid" role="list">
${services
  .map(
    (s, i) => `      <li class="sv sv-${s.slug}">
        <div class="sv-scene" aria-hidden="true"><div class="sv-iso">
        ${svScene[s.slug] || ""}
        </div></div>
        <div class="sv-copy">
          <p class="sv-n">${pad(i + 1)}</p>
          <h3><a href="/services/${s.slug}">${esc(s.title[0].toUpperCase() + s.title.slice(1)).replace(" and ", " &amp; ")}</a></h3>
          <p class="sv-d">${esc(s.desc)}</p>
          <ul class="sv-caps" role="list">${s.capabilities.slice(0, 4).map(([t]) => `<li>${esc(t)}</li>`).join("")}</ul>
          <div class="sv-cta">
            <a class="btn btn-sm" href="/start-project?service=${s.slug}">Start a ${esc(projectNoun[s.slug] || "")} project</a>
            <a class="sv-more" href="/services/${s.slug}">How we work<span class="sr-only"> on ${esc(s.title)}</span> &rarr;</a>
          </div>
        </div>
      </li>`
  )
  .join("\n")}
    </ul>
  </div>
</section>

<section class="sec sec-why" id="why" aria-labelledby="why-h">
  <div class="wrap">
    <p class="sh-k">(03) Why NexForge</p>
    <h2 class="why-t" id="why-h"><span>Less noise.</span> <span class="o">More impact.</span></h2>
    <ol class="why3" role="list">
${reasons.map(([t, d], i) => `      <li><span class="why-n" aria-hidden="true">${pad(i + 1)}</span><h3>${esc(t === "You talk to the builders" ? "You talk directly to the builders" : t)}.</h3><p>${esc(d)}</p></li>`).join("\n")}
    </ol>
  </div>
</section>

<section class="sec sec-process" id="process" aria-labelledby="process-h">
  <div class="wrap">
    ${sh("(04) Process", "From first message to <em>launch.</em>", "process-h")}
    <ol class="tl" role="list">
      <span class="tl-line" aria-hidden="true"><span></span></span>
${steps.map(([t, d], i) => `      <li><span class="tl-dot" aria-hidden="true">${pad(i + 1)}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join("\n")}
    </ol>
  </div>
</section>

<section class="sec sec-ig" id="social" aria-labelledby="social-h">
  <div class="wrap">
    ${sh("(05) Instagram &amp; creative", "Feeds we <em>plan, shoot</em> and run.", "social-h", "Posts, reels and creatives we make every week for these brands.")}
    <ul class="ig-float" role="list">
${social
  .map(
    (a, i) => `      <li class="igc" style="--d:${i}">
        <a href="https://instagram.com/${esc(a.handle)}" target="_blank" rel="noopener" data-tilt>
          <span class="igc-top">${igIconRaw}<em>@${esc(a.handle)}</em><span class="igc-dots"><i></i><i></i><i></i></span></span>
          <span class="igc-img"><img src="/${esc(a.image)}" alt="Recent posts on @${esc(a.handle)}" width="1096" height="480" loading="lazy" decoding="async"></span>
          <span class="igc-meta"><small>${esc(a.category)}</small><strong>${esc(a.name)}</strong><span class="pj-go">View on Instagram <span class="pj-arrow">${extIcon}</span></span></span>
        </a>
      </li>`
  )
  .join("\n")}
    </ul>
    <a class="ig-studio" href="https://instagram.com/${site.instagram}" target="_blank" rel="noopener">
      <span class="ig-ring"><img src="/mark-192.png" width="72" height="72" alt=""></span>
      <span class="ig-studio-copy">
        <small>Follow the studio</small>
        <strong>@${site.instagram}</strong>
        <span>Behind the scenes, new launches and work in progress.</span>
      </span>
      <span class="btn ig-btn">${igIconRaw} Follow on Instagram</span>
    </a>
  </div>
</section>

<section class="sec sec-faq" id="faq" aria-labelledby="faq-h">
  <div class="wrap faq-wrap">
    ${sh("(06) FAQ", "Questions people <em>ask.</em>", "faq-h")}
    <div class="faq">
${faqs.map(([q, a]) => `      <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n")}
    </div>
  </div>
</section>

<section class="end-cta" aria-labelledby="end-h">
  <div class="end-glow" aria-hidden="true"></div>
  <div class="wrap end-in">
    <p class="sh-k">(07) Start a project</p>
    <h2 class="mega end-t" id="end-h">Let's build something that <span class="o">stands out.</span></h2>
    <div class="actions">
      <a class="btn" href="/start-project">Start a Project</a>
      <a class="btn btn-ghost" href="${wa("Hi NexForge, I'd like to talk about a project.")}" target="_blank" rel="noopener">${waIcon} Chat on WhatsApp</a>
    </div>
    <ul class="end-contacts" role="list">
      <li><small>WhatsApp</small><a href="${wa()}" target="_blank" rel="noopener">+91 ${site.whatsapp.slice(2, 7)} ${site.whatsapp.slice(7)}</a></li>
      <li><small>Email</small><a href="mailto:${site.email}">${site.email}</a></li>
      <li><small>Instagram</small><a href="https://instagram.com/${site.instagram}" target="_blank" rel="noopener">@${site.instagram}</a></li>
    </ul>
  </div>
</section>

<section class="sec contact tone-contact" id="contact" aria-labelledby="contact-h">
  <div class="wrap contact-in">
    <div class="block-head">
      <h2 id="contact-h">Tell us what you're building</h2>
      <p>Fill this in and it opens WhatsApp with your message ready to send.</p>
    </div>
    ${contactForm()}
  </div>
</section>
`,
});

// ---------- Service pages ----------
function servicePage(s) {
  const rel = work.filter((w) => s.related.includes(w.name));
  return layout({
    path: `/services/${s.slug}`,
    title: `${s.title[0].toUpperCase() + s.title.slice(1)} | NexForge Studio`,
    description: `${s.tagline} ${s.desc}`,
    body: `
<section class="page-hero">
  <div class="wrap">
    <a class="back" href="/#services">All services</a>
    <h1>${esc(s.title[0].toUpperCase() + s.title.slice(1))}</h1>
    <p class="lead">${esc(s.tagline)}</p>
    <div class="actions">
      <a class="btn" href="/start-project?service=${s.slug}">Start a project</a>
    </div>
  </div>
</section>

<section class="block" aria-labelledby="p-h">
  <div class="wrap">
    <div class="block-head"><h2 id="p-h">Sounds familiar?</h2></div>
    <ul class="problems">
${s.problems.map((p) => `      <li>${esc(p)}</li>`).join("\n")}
    </ul>
  </div>
</section>

<section class="block band" aria-labelledby="c-h">
  <div class="wrap">
    <div class="block-head"><h2 id="c-h">What we build</h2></div>
    <dl class="caps">
${s.capabilities.map(([t, d]) => `      <div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join("\n")}
    </dl>
  </div>
</section>

<section class="block" aria-labelledby="s-h">
  <div class="wrap">
    <div class="block-head"><h2 id="s-h">How we work</h2></div>
    <ol class="steps">
${s.process.map(([t, d]) => `      <li><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join("\n")}
    </ol>
  </div>
</section>

${
  s.slug === "social-media-management"
    ? `<section class="block band" aria-labelledby="ig-h">
  <div class="wrap">
    ${socialList(social, { id: "ig-h", heading: "Accounts we run", sub: "Posts, reels and creatives we plan and make for these brands." })}
  </div>
</section>`
    : ""
}

${
  rel.length
    ? `<section class="block band" aria-labelledby="r-h">
  <div class="wrap">
    ${workList(rel, { id: "r-h", heading: "Related work" })}
  </div>
</section>`
    : ""
}

<section class="block" aria-labelledby="y-h">
  <div class="wrap">
    <div class="block-head"><h2 id="y-h">Why NexForge</h2></div>
    <ul class="ticks">
${s.whyUs.map((w) => `      <li>${esc(w)}</li>`).join("\n")}
    </ul>
  </div>
</section>

<section class="block" aria-labelledby="o-h">
  <div class="wrap">
    <div class="block-head"><h2 id="o-h">Other services</h2></div>
    <ul class="others">
${services
  .filter((o) => o.slug !== s.slug)
  .map((o) => `      <li><a href="/services/${o.slug}"><span><strong>${esc(o.title[0].toUpperCase() + o.title.slice(1))}</strong><small>${esc(o.desc)}</small></span>${arrow("next")}</a></li>`)
  .join("\n")}
    </ul>
  </div>
</section>

<section class="block contact" aria-labelledby="contact-h">
  <div class="wrap contact-in">
    <div class="block-head">
      <h2 id="contact-h">Start a project</h2>
      <p>Tell us a little about it. The form opens WhatsApp with your message ready to send.</p>
    </div>
    ${contactForm(s.slug)}
  </div>
</section>
`,
  });
}

// ---------- Destination pages ----------
const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const showOrder = ["Sanskriti Art", "Vaishnavi E-Mart", "Astrodisha", "OMR Checker", "SCC Portal", "Forever Handy", "Beast Algo"];
const showroomItems = showOrder.map((n) => work.find((w) => w.name === n)).filter(Boolean);
const deskShot = (u) => `https://s0.wp.com/mshots/v1/${encodeURIComponent(u)}?w=1200&h=750`;
const exVisual = (w, eager) => {
  const browser = w.url
    ? `<span class="ex-browser"><span class="ex-bar"><i></i><i></i><i></i><em>${esc(domain(w.url))}</em></span><span class="ex-view"><img data-desk src="${deskShot(w.url)}" alt="" width="1200" height="750" loading="${eager ? "eager" : "lazy"}" decoding="async"></span></span>`
    : `<span class="ex-browser ex-art"><span class="ex-bar"><i></i><i></i><i></i><em>Private software · demo on request</em></span><span class="ex-view">${arts[w.art] || ""}</span></span>`;
  const phone = w.shots && w.shots.mobile ? `<span class="ex-phone"><img src="/${esc(w.shots.mobile)}" alt="" width="540" height="929" loading="${eager ? "eager" : "lazy"}" decoding="async"></span>` : "";
  return browser + phone;
};
const exLink = (w) =>
  w.url
    ? `<a class="btn" href="${esc(w.url)}" target="_blank" rel="noopener">Visit live website ${extIcon}<span class="sr-only"> (opens ${esc(domain(w.url))} in a new tab)</span></a>`
    : `<a class="btn" href="${wa(`Hi NexForge, I'd like a demo of ${w.name}.`)}" target="_blank" rel="noopener">${waIcon} Ask for a demo</a>`;

const workPage = layout({
  path: "/work",
  title: "The showroom: our work | NexForge Studio",
  description: "Real websites, stores and software NexForge Studio has built: Sanskriti Art, Vaishnavi E-Mart, Astrodisha, OMR Checker, SCC Portal, Forever Handy and Beast Algo.",
  bodyClass: "is-showroom",
  scene: "work",
  enter: "curtain",
  cursor: true,
  body: `
<section class="showroom" aria-labelledby="sr-h">
  <div class="sr-stage" aria-hidden="true"><span class="sr-spot"></span><span class="sr-floor"></span></div>
  <div class="wrap sr-head">
    <p class="sh-k">(Showroom) Selected work</p>
    <h1 class="sh-t" id="sr-h">See our <em>work.</em></h1>
    <p class="sh-s">${showroomItems.length} real projects for real businesses. Step closer to any of them, then open the live site.</p>
  </div>
  <div class="sr-hall" data-showroom>
    <ol class="sr-track" role="list">
${showroomItems
  .map(
    (w, i) => `      <li class="ex" id="${slug(w.name)}" data-i="${i}">
        <button class="ex-card" type="button" aria-label="Step closer to ${esc(w.name)}">
          <span class="ex-visual">${exVisual(w, i < 3)}</span>
          <span class="ex-plate"><small>${pad(i + 1)} · ${esc(w.category)}</small><strong>${esc(w.name)}</strong></span>
        </button>
      </li>`
  )
  .join("\n")}
    </ol>
    <div class="sr-ctrl">
      <button class="car-btn sr-prev" type="button" aria-label="Previous project">${arrow("prev")}</button>
      <span class="sr-count" aria-live="polite"><b>01</b> / ${pad(showroomItems.length)}</span>
      <button class="car-btn sr-next" type="button" aria-label="Next project">${arrow("next")}</button>
    </div>
  </div>
  <div class="wrap sr-info">
${showroomItems
  .map(
    (w, i) => `    <div class="sr-about" data-i="${i}"${i ? " hidden" : ""}>
      <p class="pj-cat"><span>${pad(i + 1)}</span>${esc(w.category)}</p>
      <h2>${esc(w.name)}</h2>
      <p class="pj-desc">${esc(w.desc || "")}</p>
      <div class="actions"><button class="btn btn-ghost sr-closer" type="button">Step closer</button>${exLink(w)}</div>
    </div>`
  )
  .join("\n")}
  </div>
</section>

<div class="ex-detail" role="dialog" aria-modal="true" aria-label="Project details" hidden>
  <div class="ex-detail-in">
${showroomItems
  .map(
    (w, i) => `    <article class="ex-full" data-slug="${slug(w.name)}" hidden>
      <div class="ex-full-visual">${exVisual(w, false)}</div>
      <div class="ex-full-copy">
        <p class="pj-cat"><span>${pad(i + 1)}</span>${esc(w.category)}</p>
        <h2>${esc(w.name)}</h2>
        <p class="pj-desc">${esc(w.desc || "")}</p>
        ${w.tags ? `<p class="feat-label">Services delivered</p><ul class="pj-tags" role="list">${w.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
        <div class="actions">${exLink(w)}<button class="btn btn-ghost ex-back" type="button">Back to showroom</button></div>
        ${w.url ? `<p class="ex-note">Opens ${esc(domain(w.url))} in a new tab.</p>` : ""}
      </div>
    </article>`
  )
  .join("\n")}
  </div>
</div>
`,
});

const servicesIndex = layout({
  path: "/services",
  title: "The workshop: what we do | NexForge Studio",
  description: "Website development, custom software, social media management and branding, built by NexForge Studio in Nashik for businesses across India.",
  bodyClass: "is-workshop",
  scene: "services",
  enter: "door",
  cursor: true,
  body: `
<section class="workshop" aria-labelledby="ws-h">
  <div class="wrap">
    <header class="sh">
      <p class="sh-k">(Workshop) What we do</p>
      <h1 class="sh-t" id="ws-h">Four stations. <em>One</em> team.</h1>
      <p class="sh-s">Each station is one service. Open one to see what we build, how the work runs, and start that project.</p>
    </header>
    <ul class="stations" role="list">
${services
  .map(
    (s, i) => `      <li class="st sv sv-${s.slug}" id="${s.slug}">
        <button class="st-card" type="button" aria-haspopup="dialog" data-panel="${s.slug}">
          <span class="sv-scene st-scene" aria-hidden="true"><span class="sv-iso">${svScene[s.slug] || ""}</span></span>
          <span class="st-copy"><span class="sv-n">${pad(i + 1)}</span><strong>${esc(s.title[0].toUpperCase() + s.title.slice(1)).replace(" and ", " &amp; ")}</strong><span class="sv-d">${esc(s.desc)}</span><span class="st-open">Open station <span aria-hidden="true">&rarr;</span></span></span>
        </button>
      </li>`
  )
  .join("\n")}
    </ul>
  </div>
</section>
<div class="st-panels" role="dialog" aria-modal="true" aria-label="Service details" hidden>
${services
  .map((s, i) => {
    const rel = work.filter((w) => s.related.includes(w.name));
    return `  <article class="st-panel" data-slug="${s.slug}" hidden>
    <button class="st-close" type="button" aria-label="Close station">&times;</button>
    <p class="sv-n">${pad(i + 1)} · Station</p>
    <h2>${esc(s.title[0].toUpperCase() + s.title.slice(1)).replace(" and ", " &amp; ")}</h2>
    <p class="st-tag">${esc(s.tagline)}</p>
    <div class="st-grid">
      <div><h3>What we build</h3><dl class="st-caps">${s.capabilities.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join("")}</dl></div>
      <div><h3>How we work</h3><ol class="st-steps">${s.process.map(([t, d]) => `<li><strong>${esc(t)}</strong><span>${esc(d)}</span></li>`).join("")}</ol>
        <h3>Sounds familiar?</h3><ul class="st-probs">${s.problems.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>
    </div>
    ${rel.length ? `<p class="feat-label">Related work</p><ul class="pj-tags" role="list">${rel.map((w) => `<li><a href="/work#${slug(w.name)}" data-tx>${esc(w.name)}</a></li>`).join("")}</ul>` : ""}
    <div class="actions"><a class="btn" href="/start-project?service=${s.slug}" data-tx>Start this project</a><a class="btn btn-ghost" href="/services/${s.slug}">Full service page</a></div>
  </article>`;
  })
  .join("\n")}
</div>
`,
});

const stages = [
  ["discovery", "Discovery", steps[0], ["A conversation with the people who will actually build it", "Questions about your business and your goal, not a template pitch", "On WhatsApp, a call, a video meeting, or in person in Nashik"]],
  ["planning", "Planning", steps[1], ["Scope, timeline and cost in writing before any work starts", "Payment terms written into the quote, so you know what's due and when", "Larger software planned in stages"]],
  ["build", "Design & development", steps[2], ["Progress you can see as we go", "Your feedback at each stage", "Built for phones first and quick to load"]],
  ["launch", "Launch & support", steps[3], ["Hosting and domain set up for you, or connected to what you have", "Updates, fixes and improvements after launch", "A site you can keep changing, not one nobody can touch"]],
];
const stageArt = {
  discovery: `<span class="pa pa-brief"><span class="pa-env"><i class="pa-flap"></i></span><span class="pa-paper"><b></b><b></b><b></b><b></b></span><span class="pa-bubble">${waIcon}</span></span>`,
  planning: `<span class="pa pa-blue"><span class="pa-half pa-top"><i></i></span><span class="pa-half pa-bot"><i></i></span><span class="pa-pin"></span></span>`,
  build: `<span class="pa pa-build"><span class="pa-scr s1"><b></b><b></b></span><span class="pa-scr s2"><b></b><b class="o"></b></span><span class="pa-scr s3"><b></b><b></b><b></b></span></span>`,
  launch: `<span class="pa pa-launch"><span class="pa-rays"></span><span class="pa-disp"><span class="pa-live"><i></i>Live</span><span class="pa-check"></span></span><span class="pa-standd"></span></span>`,
};
const processPage = layout({
  path: "/process",
  title: "How we work | NexForge Studio",
  description: "How a NexForge Studio project runs: discovery, a written quote, design and development with your feedback, then launch and support.",
  bodyClass: "is-process",
  scene: "process",
  enter: "sweep",
  body: `
<section class="pw-intro" aria-labelledby="pw-h">
  <div class="wrap">
    <p class="sh-k">(Process) How we work</p>
    <h1 class="sh-t" id="pw-h">Four stages. <em>No surprises.</em></h1>
    <p class="sh-s">From your first message to a live project, here's what happens and what you can expect at each step.</p>
  </div>
</section>
<div class="pw" data-process>
  <ol class="pw-rail" aria-hidden="true">${stages.map(([k, n], i) => `<li data-for="${k}"><span>${pad(i + 1)}</span>${esc(n)}</li>`).join("")}<span class="pw-fill"></span></ol>
${stages
  .map(
    ([k, n, [t, d], exp], i) => `  <section class="pw-stage" id="${k}" aria-labelledby="${k}-h">
    <div class="wrap pw-in">
      <div class="pw-art" aria-hidden="true">${stageArt[k]}</div>
      <div class="pw-copy">
        <p class="pw-n"><span>${pad(i + 1)}</span>${esc(n)}</p>
        <h2 id="${k}-h">${esc(t)}</h2>
        <p class="pw-d">${esc(d)}</p>
        <h3>What you can expect</h3>
        <ul class="ticks">${exp.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      </div>
    </div>
  </section>`
  )
  .join("\n")}
</div>
<section class="end-cta" aria-labelledby="end-h">
  <div class="end-glow" aria-hidden="true"></div>
  <div class="wrap end-in">
    <h2 class="mega end-t" id="end-h">Ready for <span class="o">step one?</span></h2>
    <div class="actions"><a class="btn" href="/start-project" data-tx>Start a Project</a><a class="btn btn-ghost" href="${wa("Hi NexForge, I'd like to talk about a project.")}" target="_blank" rel="noopener">${waIcon} Chat on WhatsApp</a></div>
  </div>
</section>
`,
});

const aboutPage = layout({
  path: "/about",
  title: "About NexForge Studio | Less noise. More impact.",
  description: "NexForge Studio is a digital studio in Nashik, Maharashtra, building websites, software, social media and brands for businesses across India.",
  bodyClass: "is-about",
  scene: "about",
  enter: "curtain",
  cursor: true,
  body: `
<section class="ab-hero" aria-labelledby="ab-h">
  <div class="ab-light" aria-hidden="true"></div>
  <div class="wrap">
    <p class="sh-k">(About) NexForge Studio</p>
    <h1 class="why-t ab-t" id="ab-h"><span>Less noise.</span> <span class="o">More impact.</span></h1>
    <p class="ab-intro">NexForge Studio is a digital studio based in Nashik, Maharashtra. We build websites, online stores, custom software, social media and brands for businesses across India, and you talk directly to the people doing the work.</p>
  </div>
</section>
<section class="sec sec-why" aria-label="Our principles">
  <div class="wrap">
    <ol class="why3" role="list">
${reasons.map(([t, d], i) => `      <li><span class="why-n" aria-hidden="true">${pad(i + 1)}</span><h3>${esc(t === "You talk to the builders" ? "You talk directly to the builders" : t)}.</h3><p>${esc(d)}</p></li>`).join("\n")}
    </ol>
  </div>
</section>
<section class="sec wall" id="instagram" aria-labelledby="wall-h">
  <div class="wrap">
    ${sh("(Creative wall) Instagram", "Feeds we <em>plan, shoot</em> and run.", "wall-h", "Real accounts we create posts, reels and creatives for. Pick a frame to look closer.")}
    <ul class="wall-grid" role="list">
${social
  .map(
    (a, i) => `      <li class="wf" style="--d:${i}">
        <button class="wf-frame" type="button" data-wall="${i}" aria-haspopup="dialog" aria-label="Look closer at @${esc(a.handle)}" data-tilt>
          <span class="wf-pin" aria-hidden="true"></span>
          <span class="igc-img"><img src="/${esc(a.image)}" alt="" width="1096" height="480" loading="lazy" decoding="async"></span>
          <span class="wf-cap"><small>@${esc(a.handle)}</small><strong>${esc(a.name)}</strong><span>${esc(a.category)}</span></span>
        </button>
      </li>`
  )
  .join("\n")}
    </ul>
    <a class="ig-studio" href="https://instagram.com/${site.instagram}" target="_blank" rel="noopener">
      <span class="ig-ring"><img src="/mark-192.png" width="72" height="72" alt=""></span>
      <span class="ig-studio-copy"><small>Follow the studio</small><strong>@${site.instagram}</strong><span>Behind the scenes, new launches and work in progress.</span></span>
      <span class="btn ig-btn">${igIconRaw} Follow on Instagram</span>
    </a>
  </div>
</section>
<div class="wall-zoom" role="dialog" aria-modal="true" aria-label="Instagram account" hidden>
${social
  .map(
    (a, i) => `  <figure class="wz" data-i="${i}" hidden>
    <img src="/${esc(a.image)}" alt="Recent posts on @${esc(a.handle)}" width="1096" height="480" loading="lazy" decoding="async">
    <figcaption><small>${esc(a.category)}</small><strong>${esc(a.name)}</strong>
      <span class="actions"><a class="btn" href="https://instagram.com/${esc(a.handle)}" target="_blank" rel="noopener">${igIconRaw} Open @${esc(a.handle)}</a><button class="btn btn-ghost wz-close" type="button">Back to the wall</button></span>
    </figcaption>
  </figure>`
  )
  .join("\n")}
</div>
<section class="sec noticeboard" id="faq" aria-labelledby="faq-h">
  <div class="wrap">
    ${sh("(Noticeboard) FAQ", "Questions people <em>ask.</em>", "faq-h")}
    <div class="notes">
${faqs.map(([q, a], i) => `      <details class="note" style="--r:${[-1.2, 0.8, -0.5, 1.1, -0.9, 0.6, -0.4, 1][i % 8]}deg"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n")}
    </div>
  </div>
</section>
<section class="end-cta" aria-labelledby="end-h">
  <div class="end-glow" aria-hidden="true"></div>
  <div class="wrap end-in">
    <h2 class="mega end-t" id="end-h">Let's build something that <span class="o">stands out.</span></h2>
    <div class="actions"><a class="btn" href="/start-project" data-tx>Start a Project</a><a class="btn btn-ghost" href="${wa("Hi NexForge, I'd like to talk about a project.")}" target="_blank" rel="noopener">${waIcon} Chat on WhatsApp</a></div>
  </div>
</section>
`,
});

// ---------- Start a project: the project desk ----------
const start = layout({
  path: "/start-project",
  title: "Start a project | NexForge Studio",
  description: "Tell NexForge Studio about your website, software, social media or branding project and get a clear quote on WhatsApp.",
  bodyClass: "is-desk",
  scene: "contact",
  enter: "lamp",
  module: "desk",
  body: `
<section class="desk" aria-labelledby="desk-h">
  <div class="desk-lamp" aria-hidden="true"></div>
  <div class="wrap desk-in">
    <div class="desk-side">
      <p class="sh-k">(Project desk) Start a project</p>
      <h1 class="sh-t" id="desk-h">Let's build something that <em>stands out.</em></h1>
      <p class="sh-s">Fill in the brief. It turns into a WhatsApp message to us, ready to send, and we reply with next steps and a clear quote.</p>
      <div class="desk-guide" aria-hidden="true"><canvas id="desk-gl"></canvas><p class="desk-say"><span></span></p></div>
      <ul class="end-contacts" role="list">
        <li><small>WhatsApp</small><a href="${wa()}" target="_blank" rel="noopener">+91 ${site.whatsapp.slice(2, 7)} ${site.whatsapp.slice(7)}</a></li>
        <li><small>Email</small><a href="mailto:${site.email}">${site.email}</a></li>
        <li><small>Instagram</small><a href="https://instagram.com/${site.instagram}" target="_blank" rel="noopener">@${site.instagram}</a></li>
      </ul>
    </div>
    <div class="desk-paper">
      <p class="paper-k" aria-hidden="true">Project brief · NexForge Studio</p>
      ${contactForm("", { twoStep: true })}
    </div>
  </div>
  <div class="desk-top" aria-hidden="true"></div>
</section>
`,
});

const notFound = layout({
  path: "/404",
  title: "Page not found | NexForge Studio",
  description: "This page doesn't exist.",
  body: `
<section class="page-hero">
  <div class="wrap">
    <h1>This page doesn't exist</h1>
    <p class="lead">The link may be old or mistyped. Head back to the home page, or message us if you were looking for something specific.</p>
    <div class="actions"><a class="btn" href="/">Go to the home page</a></div>
  </div>
</section>
`,
});

// ---------- Write ----------
rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}/services`, { recursive: true });
// Assets live in static/, or in the repo root if they were uploaded without the folder.
const ASSETS = ["styles.css", "site.js", "mark-64.png", "mark-192.png", "apple-touch-icon.png", "og.jpg"];
const assetDir = existsSync("static") ? "static" : ".";
for (const a of social) ASSETS.push(a.image);
for (const f of ownShots()) ASSETS.push(f);
for (const d of ["3d", "models"]) cpSync(`${assetDir}/${d}`, `${OUT}/${d}`, { recursive: true });
for (const f of ASSETS) {
  if (!existsSync(`${assetDir}/${f}`)) throw new Error(`Missing asset: ${f} (looked in ${assetDir}/)`);
  cpSync(`${assetDir}/${f}`, `${OUT}/${f}`);
}
writeFileSync(`${OUT}/index.html`, home);
writeFileSync(`${OUT}/start-project.html`, start);
writeFileSync(`${OUT}/work.html`, workPage);
writeFileSync(`${OUT}/services.html`, servicesIndex);
writeFileSync(`${OUT}/services/index.html`, servicesIndex);
writeFileSync(`${OUT}/process.html`, processPage);
writeFileSync(`${OUT}/about.html`, aboutPage);
writeFileSync(`${OUT}/404.html`, notFound);
for (const s of services) writeFileSync(`${OUT}/services/${s.slug}.html`, servicePage(s));

const paths = ["/", "/work", "/services", "/process", "/about", "/start-project", ...services.map((s) => `/services/${s.slug}`)];
writeFileSync(
  `${OUT}/sitemap.xml`,
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
    .map((p) => `  <url><loc>${site.url}${p === "/" ? "/" : p}</loc></url>`)
    .join("\n")}\n</urlset>\n`
);
writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
console.log(`Built ${paths.length + 1} pages into ${OUT}/`);
