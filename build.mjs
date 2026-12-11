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
<meta name="theme-color" content="#11100F">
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
${module === "studio" ? `<link rel="preload" href="/models/host.glb" as="fetch" type="model/gltf-binary" crossorigin="anonymous">` : ""}
</head>
<body class="${bodyClass}" data-scene="${scene || "page"}"${cursor ? " data-cursor" : ""}>
<div class="tx tx-in-${enter}" aria-hidden="true"><i class="tx-l"></i><i class="tx-r"></i><b class="tx-label"></b></div>
<div class="tx-out" aria-hidden="true"><i class="tx-l"></i><i class="tx-r"></i><b class="tx-label"></b></div>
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
    <button class="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Open menu">
      <span></span><span></span>
    </button>
  </div>
</header>
<main id="main">
${body}
</main>
${scene && scene !== "studio" ? '<a class="to-studio" href="/" data-back><span class="ts-i" aria-hidden="true">&larr;</span> <span class="ts-l">Back to studio</span> <kbd>Esc</kbd></a>' : ""}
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
          <li><a href="/work">Our work</a></li>
          <li><a href="/process">How we work</a></li>
          <li><a href="/about#instagram">Instagram we run</a></li>
          <li><a href="/about#faq">FAQ</a></li>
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

function contactForm(selected = "") {
  return briefForm(selected);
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

// The project brief: every field becomes one line of a clean WhatsApp message
function briefForm(selected = "") {
  return `<form class="wa-form brief" data-wa="${site.whatsapp}" novalidate>
  <div class="f-row">
    <label class="f"><span class="f-l">Your name <b class="req">required</b></span>
      <input name="name" autocomplete="name" required placeholder="e.g. Priya Sharma" aria-describedby="err-name">
      <span class="f-err" id="err-name" hidden>Add your name so we know who we're talking to.</span>
    </label>
    <label class="f"><span class="f-l">Business name <span class="opt">optional</span></span>
      <input name="business" autocomplete="organization" placeholder="e.g. Sharma Sweets">
    </label>
  </div>
  <fieldset class="f" aria-describedby="err-need">
    <legend class="f-l">What do you need? <b class="req">required</b></legend>
    <div class="chips">
${services.map((s) => `      <label class="chip"><input type="checkbox" name="need" value="${esc(cap(s.title))}"${s.slug === selected ? " checked" : ""}><span>${esc(s.short)}</span></label>`).join("\n")}
      <label class="chip"><input type="checkbox" name="need" value="Not sure yet"><span>Not sure yet</span></label>
    </div>
    <span class="f-err" id="err-need" hidden>Pick at least one, or "Not sure yet".</span>
  </fieldset>
  <fieldset class="f" aria-describedby="err-when">
    <legend class="f-l">When do you need it? <b class="req">required</b></legend>
    <div class="chips">
${["As soon as possible", "This month", "In 1–2 months", "Just exploring"].map((v) => `      <label class="chip"><input type="radio" name="when" value="${v}"><span>${v}</span></label>`).join("\n")}
    </div>
    <span class="f-err" id="err-when" hidden>Pick a rough timeline.</span>
  </fieldset>
  <label class="f"><span class="f-l">Current website or Instagram <span class="opt">optional</span></span>
    <input name="link" inputmode="url" autocomplete="url" placeholder="e.g. yourshop.com or @yourshop">
  </label>
  <label class="f"><span class="f-l">Tell us about the project <b class="req">required</b></span>
    <textarea name="message" rows="4" required placeholder="What does your business do, and what should this project achieve?" aria-describedby="err-message"></textarea>
    <span class="f-err" id="err-message" hidden>A line or two is enough: what should the project do for you?</span>
  </label>
  <div class="wa-preview" aria-hidden="true">
    <div class="wa-bar"><img src="/mark-64.png" width="28" height="28" alt=""><span><strong>NexForge Studio</strong><small>Your message preview</small></span></div>
    <div class="wa-chat"><p class="wa-bubble"><span class="wa-text"></span><time></time></p></div>
  </div>
  <button class="btn btn-send" type="submit">${waIcon} Send your project brief</button>
  <p class="form-note">Opens WhatsApp with your brief filled in, ready to send to +91 ${site.whatsapp.slice(2, 7)} ${site.whatsapp.slice(7)}. Prefer email? <a href="mailto:${site.email}">${site.email}</a></p>
  <div class="x-sent" role="status" hidden>
    <p class="x-sent-k">Brief ready</p>
    <p class="x-sent-t">Great. Let's make it happen.</p>
    <p class="x-sent-d">WhatsApp has opened with your brief. Press send there and we'll reply with next steps and a clear quote.</p>
    <div class="actions"><a class="btn wa-send" href="${wa()}" target="_blank" rel="noopener">${waIcon} Open WhatsApp again</a><button class="btn btn-ghost wa-edit" type="button">Edit the brief</button></div>
  </div>
</form>`;
}

// ---------- v5: shared bits ----------
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const svcName = (s) => esc(cap(s.title)).replace(" and ", " &amp; ");
const DESTS5 = [
  ["work", "/work", "See our work", "The showroom", "Seven real projects, live sites and what we delivered."],
  ["services", "/services", "What we do", "The workshop", "Websites, custom software, social media and branding."],
  ["process", "/process", "How we work", "Four stages", "Discovery, planning, design and development, launch and support."],
  ["start", "/start-project", "Start a project", "The project desk", "Send us your brief on WhatsApp in under two minutes."],
];
const xHead = (k, title, id, sub = "", tag = "h1") => `<header class="x-head">
    <p class="x-k">${k}</p>
    <${tag} class="x-t" id="${id}">${title}</${tag}>
    ${sub ? `<p class="x-s">${esc(sub)}</p>` : ""}
  </header>`;
const xEnd = (title, primary = ["/start-project", "Start a project"]) => `<section class="x-end" aria-labelledby="end-h">
  <div class="wrap x-end-in">
    <h2 class="x-end-t" id="end-h">${title}</h2>
    <div class="actions"><a class="btn" href="${primary[0]}" data-tx>${primary[1]}</a><a class="btn btn-ghost" href="${wa("Hi NexForge, I'd like to talk about a project.")}" target="_blank" rel="noopener">${waIcon} Chat on WhatsApp</a></div>
  </div>
</section>`;


// ---------- Home: what each room holds, visible without a click ----------
const shown = work.filter((w) => w.shots && w.shots.mobile);
const roomPreview = {
  work: `<span class="pv-phones">${shown.slice(0, 3).map((w) => `<img src="/${esc(w.shots.mobile)}" alt="" width="90" height="155" loading="lazy" decoding="async">`).join("")}</span><span class="pv-note">${work.length} real projects</span>`,
  services: `<span class="pv-chips">${["Websites", "Software", "Social", "Branding"].map((t) => `<i>${t}</i>`).join("")}</span>`,
  process: `<span class="pv-steps">${["Talk", "Quote", "Build", "Launch"].map((t, i) => `<i><b>${i + 1}</b>${t}</i>`).join("")}</span>`,
  start: `<span class="pv-chat"><i>Hi NexForge, I need a website for my shop.</i><em>WhatsApp brief · 2 min</em></span>`,
};

// A rail of real projects right under the studio, so the work is seen without entering a room.
function recentWork() {
  return `<section class="rw" id="recent-work" aria-labelledby="rw-h">
  <div class="wrap rw-top">
    <div>
      <p class="x-k">(The showroom) Real work, live today</p>
      <h2 class="rw-t" id="rw-h">Sites we built for <em>real businesses.</em></h2>
    </div>
    <a class="rw-all" href="/work" data-tx>See all ${work.length} projects <span aria-hidden="true">&rarr;</span></a>
  </div>
  <ul class="rw-track" role="list">
${shown
  .map(
    (w) => `    <li class="rw-card">
      <a href="${esc(w.url)}" target="_blank" rel="noopener">
        <span class="rw-shot"><img src="/${esc(w.shots.mobile)}" alt="${esc(w.name)} website on a phone" width="540" height="929" loading="lazy" decoding="async"></span>
        <span class="rw-meta">
          <span class="rw-cat">${esc(w.category)}</span>
          <span class="rw-name">${esc(w.name)}</span>
          ${w.tags ? `<span class="rw-tags">${w.tags.map((t) => `<i>${esc(t)}</i>`).join("")}</span>` : ""}
          <span class="rw-go">${esc(domain(w.url))}${extIcon}</span>
        </span>
      </a>
    </li>`
  )
  .join("\n")}
  </ul>
</section>`;
}

// ---------- Home: the studio ----------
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
  <div class="studio-stage">
    <canvas id="studio-gl" aria-hidden="true"></canvas>
    <div class="studio-fallback" aria-hidden="true"><span class="sf-screen"><img src="/mark-192.png" width="96" height="96" alt=""><b>NexForge Studio</b></span></div>
    <p class="studio-say" aria-live="polite"><span></span></p>
    <button class="skip-intro" type="button">Skip intro <span aria-hidden="true">&rarr;</span></button>
  </div>
  <div class="studio-head">
    <p class="eyebrow"><span class="dot"></span>Digital studio · Nashik, India</p>
    <h1 id="studio-h" class="studio-h"><span>We forge digital</span> <span>experiences<i>.</i></span></h1>
    <p class="studio-hint"><span class="hint-d">Choose a room to step inside</span><span class="hint-m">Tap a room to step inside</span></p>
  </div>
  <nav class="dests" aria-label="Explore the studio">
${DESTS5.map(([k, href, t, sub], i) => `    <a class="dest dest-${k}" data-dest="${k}" href="${href}"><span class="dest-pv" aria-hidden="true">${roomPreview[k]}</span><small>${pad(i + 1)} · ${sub}</small><strong>${t}</strong></a>`).join("\n")}
  </nav>
  <a class="studio-scroll" href="#directory"><span>Or go straight there</span><i aria-hidden="true"></i></a>
</section>

${recentWork()}

<section class="x-dir" id="directory" aria-labelledby="dir-h">
  <div class="wrap">
    ${xHead("(Directory) Everything in the studio", "Straight to <em>the point.</em>", "dir-h", "Prefer to skip the tour? Every room is one tap away.", "h2")}
    <ol class="x-dir-list" role="list">
${DESTS5.map(([k, href, t, sub, d], i) => `      <li><a class="x-dir-row" href="${href}" data-tx><span class="x-dir-n">${pad(i + 1)}</span><span class="x-dir-c"><small>${sub}</small><strong>${t}</strong><span>${esc(d)}</span></span><span class="x-dir-a" aria-hidden="true">&rarr;</span></a></li>`).join("\n")}
      <li><a class="x-dir-row" href="/about" data-tx><span class="x-dir-n">05</span><span class="x-dir-c"><small>The studio</small><strong>About NexForge</strong><span>Less noise, more impact: who we are, the Instagram we run, and answers to common questions.</span></span><span class="x-dir-a" aria-hidden="true">&rarr;</span></a></li>
    </ol>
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

// ---------- v5: destination pages ----------
const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const showOrder = ["Sanskriti Art", "Vaishnavi E-Mart", "Astrodisha", "OMR Checker", "SCC Portal", "Forever Handy", "Beast Algo"];
const showroomItems = showOrder.map((n) => work.find((w) => w.name === n)).filter(Boolean);
const deskShot = (u) => `https://s0.wp.com/mshots/v1/${encodeURIComponent(u)}?w=1280&h=800`;

function exhibit(w, i) {
  const id = slug(w.name);
  const eager = i < 2;
  const phone = w.shots && w.shots.mobile
    ? `<span class="x-ex-phone"><img src="/${w.shots.mobile}" alt="${esc(w.name)} on a phone" width="540" height="929" loading="${eager ? "eager" : "lazy"}" decoding="async"></span>`
    : "";
  const desk = w.url
    ? `<span class="x-ex-browser" aria-hidden="true"><span class="x-bar"><i></i><i></i><i></i><em>${esc(domain(w.url))}</em></span><span class="x-view"><img data-desk src="${deskShot(w.url)}" alt="" width="1280" height="800" loading="${eager ? "eager" : "lazy"}" decoding="async"></span></span>`
    : w.art && arts[w.art]
      ? `<span class="x-ex-browser is-art" aria-hidden="true"><span class="x-bar"><i></i><i></i><i></i><em>Private tool</em></span><span class="x-view">${arts[w.art]}</span></span>`
      : "";
  return `  <article class="x-ex${i % 2 ? " flip" : ""}${w.url ? "" : " is-private"}" id="${id}" aria-labelledby="${id}-h">
    <div class="x-ex-stage">
      <div class="x-ex-plinth" aria-hidden="true"></div>
      <div class="x-ex-devices${phone ? "" : " no-phone"}">${desk}${phone}</div>
    </div>
    <div class="x-ex-copy">
      <p class="x-ex-n"><span>${pad(i + 1)}</span> / ${pad(showroomItems.length)} · ${esc(w.category)}</p>
      <h2 id="${id}-h">${esc(w.name)}</h2>
      <p class="x-ex-d">${esc(w.desc || "")}</p>
      ${w.tags ? `<h3 class="x-mini">What NexForge delivered</h3><ul class="x-tags" role="list">${w.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
      <div class="actions">${
        w.url
          ? `<a class="btn" href="${esc(w.url)}" target="_blank" rel="noopener">Visit live website ${extIcon}<span class="sr-only"> (opens ${esc(domain(w.url))} in a new tab)</span></a>`
          : `<a class="btn btn-ghost" href="${wa(`Hi NexForge, I'd like to see a demo of ${w.name}.`)}" target="_blank" rel="noopener">${waIcon} Ask for a demo</a>`
      }</div>
    </div>
  </article>`;
}

const workPage = layout({
  path: "/work",
  title: "The showroom: our work | NexForge Studio",
  description: "Real projects by NexForge Studio: online stores, web apps and software for businesses in Nashik and across India, with links to the live sites.",
  bodyClass: "is-showroom",
  scene: "work",
  enter: "curtain",
  cursor: true,
  body: `
<section class="x-hero x-hero-work" aria-labelledby="sr-h">
  <div class="x-spot" aria-hidden="true"></div>
  <div class="wrap">
    ${xHead("(The showroom) Selected work", "See our <em>work.</em>", "sr-h", "Seven real projects for real businesses. Every screen here is the actual site, and every link goes to it.")}
    <nav class="x-index" aria-label="Projects">
      <ol role="list">${showroomItems.map((w, i) => `<li><a href="#${slug(w.name)}"><span>${pad(i + 1)}</span>${esc(w.name)}</a></li>`).join("")}</ol>
    </nav>
  </div>
</section>
<div class="x-show">
  <div class="wrap">
${showroomItems.map(exhibit).join("\n")}
  </div>
</div>
${xEnd("Your project <em>could be next.</em>")}
`,
});

// Workshop: four stations, each with its own composition
const stationArt = {
  "website-development": `<div class="ws-art ws-web" aria-hidden="true">
        <span class="ws-ph p1"><img src="/shot-vaishnavi-mobile.jpg" alt="" width="540" height="929" loading="lazy" decoding="async"></span>
        <span class="ws-ph p2"><img src="/shot-sanskriti-mobile.jpg" alt="" width="540" height="929" loading="lazy" decoding="async"></span>
        <span class="ws-ph p3"><img src="/shot-foreverhandy-mobile.jpg" alt="" width="540" height="929" loading="lazy" decoding="async"></span>
      </div>`,
  "custom-software": `<div class="ws-art ws-soft" aria-hidden="true">
        <span class="ws-dash"><span class="ws-side"><b></b><b></b><b class="on"></b><b></b></span><span class="ws-main"><span class="ws-kpis"><b><i>Students</i></b><b><i>Fees</i></b><b class="hot"><i>Results</i></b></span><span class="ws-chart"><i style="--h:42%"></i><i style="--h:68%"></i><i style="--h:54%"></i><i style="--h:88%" class="hot"></i><i style="--h:61%"></i><i style="--h:74%"></i></span><span class="ws-rows"><b></b><b></b><b></b></span></span></span>
        <span class="ws-ph p-soft"><img src="/shot-scc-mobile.jpg" alt="" width="540" height="929" loading="lazy" decoding="async"></span>
      </div>`,
  "social-media-management": `<div class="ws-art ws-social" aria-hidden="true">
${social.map((a, i) => `        <span class="ws-strip s${i + 1}"><span class="ws-strip-h"><i></i>@${esc(a.handle)}</span><img src="/${a.image}" alt="" width="1096" height="480" loading="lazy" decoding="async"></span>`).join("\n")}
      </div>`,
  "branding-creative": `<div class="ws-art ws-brand" aria-hidden="true">
        <span class="ws-mark"><img src="/mark-192.png" alt="" width="192" height="192" loading="lazy"></span>
        <span class="ws-type"><b>Aa</b><i>Archivo · Instrument Serif</i></span>
        <span class="ws-sw"><b style="--c:#11100F"></b><b style="--c:#1B1A19"></b><b style="--c:#F4EFE6"></b><b style="--c:#A8A49E"></b><b style="--c:#FF6A3D"></b></span>
        <span class="ws-word">NexForge</span>
      </div>`,
};
const stationNote = {
  "website-development": "Real stores we built: Vaishnavi E-Mart, Sanskriti Art and Forever Handy.",
  "custom-software": "Inspired by the SCC Portal we run for a coaching institute. The phone is the real app.",
  "social-media-management": "Real feeds we plan and post for: these are their actual posts.",
  "branding-creative": "Our own identity, built in-house: mark, type, colour and voice.",
};

const servicesIndex = layout({
  path: "/services",
  title: "The workshop: what we do | NexForge Studio",
  description: "Website development, custom software, social media management and branding, built by NexForge Studio in Nashik for businesses across India.",
  bodyClass: "is-workshop",
  scene: "services",
  enter: "door",
  cursor: true,
  body: `
<section class="x-hero x-hero-ws" aria-labelledby="ws-h">
  <div class="wrap">
    ${xHead("(The workshop) What we do", "Four stations. <em>One team.</em>", "ws-h", "Each station is one thing we make. Walk through them, see real examples, and start the one you need.")}
    <nav class="x-index x-index-ws" aria-label="Stations">
      <ol role="list">${services.map((s, i) => `<li><a href="#${s.slug}"><span>${pad(i + 1)}</span>${esc(s.short)}</a></li>`).join("")}</ol>
    </nav>
  </div>
</section>
<div class="x-stations">
${services
  .map((s, i) => {
    const rel = work.filter((w) => s.related.includes(w.name));
    return `  <section class="x-st x-st-${s.slug}${i % 2 ? " flip" : ""}" id="${s.slug}" aria-labelledby="${s.slug}-h">
    <div class="wrap x-st-in">
      <div class="x-st-stage">
        <span class="x-st-num" aria-hidden="true">${pad(i + 1)}</span>
        ${stationArt[s.slug] || ""}
        <p class="x-st-note">${esc(stationNote[s.slug] || "")}</p>
      </div>
      <div class="x-st-copy">
        <p class="x-k">Station ${pad(i + 1)}</p>
        <h2 id="${s.slug}-h">${svcName(s)}</h2>
        <p class="x-st-tag">${esc(s.tagline)}</p>
        <h3 class="x-mini">What we build</h3>
        <ul class="x-caps" role="list">${s.capabilities.map(([t, d]) => `<li><strong>${esc(t)}</strong><span>${esc(d)}</span></li>`).join("")}</ul>
        <h3 class="x-mini">How it runs</h3>
        <ol class="x-steps" role="list">${s.process.map(([t]) => `<li>${esc(t)}</li>`).join("")}</ol>
        ${rel.length ? `<h3 class="x-mini">Real work</h3><ul class="x-tags x-tags-link" role="list">${rel.map((w) => `<li><a href="/work#${slug(w.name)}" data-tx>${esc(w.name)}</a></li>`).join("")}</ul>` : ""}
        <div class="actions"><a class="btn" href="/start-project?service=${s.slug}" data-tx>Start this project</a><a class="btn btn-ghost" href="/services/${s.slug}">Full details</a></div>
      </div>
    </div>
  </section>`;
  })
  .join("\n")}
</div>
${xEnd("Not sure which station? <em>Ask us.</em>")}
`,
});

// Process: an interactive four-stage timeline
const stages = [
  ["discovery", "Discovery", "Understand the business, the goal and what you need.", steps[0],
    ["A WhatsApp message or a quick call about your business", "Questions about your goal, not a template pitch", "On WhatsApp, a call, a video meeting, or in person in Nashik"],
    "You talk directly to the people who will build it."],
  ["planning", "Planning", "Define the scope, the structure and the experience.", steps[1],
    ["Scope, timeline and cost in writing before any work starts", "Payment terms written into the quote", "Larger software planned in stages"],
    "A clear written quote, so nothing is a surprise later."],
  ["build", "Design & development", "Design, build, test and refine with your feedback.", steps[2],
    ["Progress you can see as we go", "Your feedback at each stage", "Built for phones first and quick to load"],
    "You see it take shape and steer it as we go."],
  ["launch", "Launch & support", "Go live, then maintain and support it.", steps[3],
    ["Hosting and domain set up, or connected to what you have", "Updates, fixes and improvements after launch", "A site you can keep changing"],
    "We stay on after launch, so it keeps working for you."],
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
  description: "How a NexForge Studio project runs: discovery, planning, design and development with your feedback, then launch and support.",
  bodyClass: "is-process",
  scene: "process",
  enter: "sweep",
  cursor: true,
  body: `
<section class="x-hero x-hero-pw" aria-labelledby="pw-h">
  <div class="wrap">
    ${xHead("(Four stages) How we work", "Four stages. <em>No surprises.</em>", "pw-h", "From your first message to a live project. Pick a stage to see what happens and what you can expect.")}
  </div>
</section>
<section class="x-tl" data-timeline aria-label="Project stages">
  <div class="wrap">
    <div class="x-tl-track" role="tablist" aria-label="Stages">
      <span class="x-tl-line" aria-hidden="true"><i></i></span>
${stages.map(([k, n, short], i) => `      <button class="x-tl-node" type="button" role="tab" id="tab-${k}" aria-controls="${k}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-stage="${k}"><span class="x-tl-dot" aria-hidden="true">${pad(i + 1)}</span><strong>${esc(n)}</strong><small>${esc(short)}</small></button>`).join("\n")}
    </div>
${stages
  .map(
    ([k, n, short, [t, d], exp, promise], i) => `    <section class="x-tl-panel" role="tabpanel" id="${k}" aria-labelledby="tab-${k}"${i ? " hidden" : ""}>
      <div class="x-tl-art" aria-hidden="true">${stageArt[k]}</div>
      <div class="x-tl-copy">
        <p class="x-k">Stage ${pad(i + 1)} · ${esc(n)}</p>
        <h2>${esc(t)}</h2>
        <p class="x-tl-d">${esc(d)}</p>
        <h3 class="x-mini">What you can expect</h3>
        <ul class="ticks">${exp.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <p class="x-tl-promise">${esc(promise)}</p>
        <div class="x-tl-nav">${i ? `<button class="btn btn-ghost btn-sm" type="button" data-go="${stages[i - 1][0]}">&larr; ${esc(stages[i - 1][1])}</button>` : ""}${i < 3 ? `<button class="btn btn-sm" type="button" data-go="${stages[i + 1][0]}">Next: ${esc(stages[i + 1][1])} &rarr;</button>` : `<a class="btn btn-sm" href="/start-project" data-tx>Start stage one</a>`}</div>
      </div>
    </section>`
  )
  .join("\n")}
  </div>
</section>
${xEnd("Ready for <em>stage one?</em>")}
`,
});

// About
const principles = [
  ["Built around real business needs", "We start from what the project has to achieve for you."],
  ["Direct communication", "You talk to the people building it. No account managers."],
  ["Custom, never templated", "Designed for your business, not dressed-up templates."],
  ["Practical solutions", "The simplest thing that works, built to be easy to run."],
  ["Support beyond launch", "Updates, fixes and improvements once you're live."],
];
const aboutPage = layout({
  path: "/about",
  title: "About NexForge Studio | Less noise. More impact.",
  description: "NexForge Studio is a digital studio in Nashik, Maharashtra, building websites, software, social media and brands for businesses across India.",
  bodyClass: "is-about",
  scene: "about",
  enter: "curtain",
  cursor: true,
  body: `
<section class="x-ab" aria-labelledby="ab-h">
  <div class="wrap">
    <p class="x-k">(About) NexForge Studio · Nashik</p>
    <h1 class="x-ab-t" id="ab-h"><span>Less noise.</span><span class="o">More impact.</span></h1>
    <p class="x-ab-s">A digital studio in Nashik, Maharashtra. We build websites, online stores, custom software, social media and brands for businesses across India.</p>
  </div>
</section>
<section class="x-pr" aria-label="How we work with you">
  <div class="wrap">
    <ol class="x-pr-list" role="list">
${principles.map(([t, d], i) => `      <li><span class="x-pr-n">${pad(i + 1)}</span><strong>${esc(t)}</strong><span>${esc(d)}</span></li>`).join("\n")}
    </ol>
  </div>
</section>
<section class="sec wall" id="instagram" aria-labelledby="wall-h">
  <div class="wrap">
    ${xHead("(Creative wall) Instagram", "Feeds we <em>plan, shoot and run.</em>", "wall-h", "Real accounts we create posts, reels and creatives for. Pick a frame to look closer.", "h2")}
    <ul class="wall-grid" role="list">
${social
  .map(
    (a, i) => `      <li class="wf wf-${i + 1}">
        <button class="wf-frame" type="button" data-wall="${i}" aria-haspopup="dialog">
          <span class="wf-pin" aria-hidden="true"></span>
          <span class="wf-img"><img src="/${a.image}" alt="Recent posts from @${esc(a.handle)}" width="1096" height="480" loading="lazy" decoding="async"></span>
          <span class="wf-cap"><small>@${esc(a.handle)}</small><strong>${esc(a.name)}</strong><span>${esc(a.category)}</span></span>
        </button>
      </li>`
  )
  .join("\n")}
    </ul>
    <a class="ig-studio" href="https://instagram.com/${site.instagram}" target="_blank" rel="noopener">
      <span class="ig-studio-mark"><img src="/mark-64.png" width="48" height="48" alt=""></span>
      <span class="ig-studio-t"><small>Follow the studio</small><strong>@${site.instagram}</strong><span>Behind the scenes, new launches and work in progress.</span></span>
      <span class="btn btn-sm">${igIcon} Follow on Instagram</span>
    </a>
  </div>
  <div class="wall-zoom" role="dialog" aria-modal="true" aria-label="Instagram account" hidden>
${social
  .map(
    (a, i) => `    <figure class="wz" data-i="${i}" hidden>
      <img src="/${a.image}" alt="Recent posts from @${esc(a.handle)}" width="1096" height="480">
      <figcaption><span><small>${esc(a.category)}</small><strong>${esc(a.name)}</strong></span>
        <span class="actions"><a class="btn btn-sm" href="https://instagram.com/${esc(a.handle)}" target="_blank" rel="noopener">${igIcon} Open @${esc(a.handle)}</a><button class="btn btn-ghost btn-sm wz-close" type="button">Back to the wall</button></span>
      </figcaption>
    </figure>`
  )
  .join("\n")}
  </div>
</section>
<section class="sec noticeboard" id="faq" aria-labelledby="faq-h">
  <div class="wrap">
    ${xHead("(Noticeboard) FAQ", "Questions people <em>ask.</em>", "faq-h", "", "h2")}
    <div class="notes">
${faqs.map(([q, a]) => `      <details class="note"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n")}
    </div>
  </div>
</section>
${xEnd("Let's build something that <em>stands out.</em>")}
`,
});

// ---------- Start a project: the project desk ----------
const start = layout({
  path: "/start-project",
  title: "Start a project | NexForge Studio",
  description: "Tell NexForge Studio about your project. Your brief goes straight to us on WhatsApp, and we reply with next steps and a clear quote.",
  bodyClass: "is-desk",
  module: "desk",
  scene: "contact",
  enter: "envelope",
  body: `
<section class="desk" aria-labelledby="desk-h">
  <div class="desk-lamp" aria-hidden="true"></div>
  <div class="wrap desk-in">
    <div class="desk-side">
      ${xHead("(The project desk) Start a project", "Let's build something <em>that stands out.</em>", "desk-h", "Fill in the brief. It becomes a WhatsApp message to us, and we reply with next steps and a clear quote.")}
      <div class="desk-guide" aria-hidden="true"><canvas id="desk-gl"></canvas><p class="desk-say"><span>Tell me about your project.</span></p></div>
      <ul class="desk-contacts" role="list">
        <li><small>WhatsApp</small><a href="${wa()}" target="_blank" rel="noopener">+91 ${site.whatsapp.slice(2, 7)} ${site.whatsapp.slice(7)}</a></li>
        <li><small>Email</small><a href="mailto:${site.email}">${site.email}</a></li>
        <li><small>Instagram</small><a href="https://instagram.com/${site.instagram}" target="_blank" rel="noopener">@${site.instagram}</a></li>
      </ul>
    </div>
    <div class="desk-paper">
      <p class="desk-paper-h" aria-hidden="true">Project brief · NexForge Studio</p>
      ${briefForm()}
    </div>
  </div>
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
