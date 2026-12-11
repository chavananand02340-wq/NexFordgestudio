// NexForge Studio: hand-written, no frameworks.
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var root = document.documentElement;

  /* ---------- Menu ---------- */
  var menu = document.querySelector(".menu");
  var nav = document.getElementById("nav");
  var setOpen = function (open) {
    if (!menu || !nav) return;
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  if (menu && nav) {
    menu.addEventListener("click", function () { setOpen(menu.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
  }

  /* ---------- Scroll: progress bar + header that hides on the way down ---------- */
  var bar = document.querySelector(".progress");
  var header = document.querySelector(".top");
  var lastY = window.scrollY;
  var ticking = false;
  function onScroll() {
    var y = window.scrollY;
    var max = root.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0) + ")";
    if (header) {
      var menuOpen = nav && nav.classList.contains("open");
      var hide = y > 160 && y > lastY + 4 && !menuOpen;
      if (hide) header.classList.add("is-hidden");
      else if (y < lastY - 4 || y < 160) header.classList.remove("is-hidden");
      root.classList.toggle("hdr-hidden", header.classList.contains("is-hidden"));
      header.classList.toggle("is-scrolled", y > 8);
    }
    lastY = y;
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();


  /* ---------- Screenshot frames: show the site name if an image can't load ---------- */
  document.querySelectorAll("img[data-shot]").forEach(function (img) {
    var fail = function () { img.parentNode.classList.add("noimg"); };
    img.addEventListener("error", fail);
    if (img.complete && img.naturalWidth === 0) fail();
  });


  /* ---------- Work carousel: arrows, counter, keyboard, screenshot fallback ---------- */
  document.querySelectorAll("[data-car]").forEach(function (car) {
    var track = car.querySelector(".car-track");
    var cards = track.querySelectorAll(".card");
    var prev = car.querySelector('[data-dir="-1"]');
    var next = car.querySelector('[data-dir="1"]');
    var count = car.querySelector(".car-count b");

    var step = function () {
      var c = cards[0];
      return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 16) : track.clientWidth;
    };
    var update = function () {
      var max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
      var idx = Math.round(track.scrollLeft / step());
      if (track.scrollLeft >= max) idx = cards.length - 1 - Math.max(0, Math.round(track.clientWidth / step()) - 1);
      if (count) count.textContent = String(Math.min(cards.length, idx + 1));
      var allFit = track.scrollWidth <= track.clientWidth + 2;
      car.querySelector(".car-ctrl").hidden = allFit;
    };
    [prev, next].forEach(function (btn) {
      btn.addEventListener("click", function () {
        track.scrollBy({ left: Number(btn.dataset.dir) * step(), behavior: reduce ? "auto" : "smooth" });
      });
    });
    track.addEventListener("scroll", function () { requestAnimationFrame(update); }, { passive: true });
    window.addEventListener("resize", update);
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); next.click(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prev.click(); }
    });
    update();

    // If a live screenshot can't load, show the domain instead of a broken image
    track.querySelectorAll(".card-img img").forEach(function (img) {
      var fail = function () { img.parentNode.classList.add("noimg"); };
      img.addEventListener("error", fail);
      if (img.complete && img.naturalWidth === 0 && img.getAttribute("loading") !== "lazy") fail();
    });
  });


  /* ---------- Project brief: validation, clean WhatsApp message, confirmation, never lose data ---------- */
  var params = new URLSearchParams(location.search);
  var pre = params.get("service");
  var serviceNames = {
    "website-development": "Website development",
    "custom-software": "Custom software",
    "social-media-management": "Social media management",
    "branding-creative": "Branding and creative",
  };
  function buildMessage(form) {
    var d = new FormData(form);
    var val = function (k) { return String(d.get(k) || "").trim(); };
    var lines = ["Hi NexForge! I'd like to start a project.", ""];
    lines.push("*Name:* " + (val("name") || "…"));
    if (val("business")) lines.push("*Business:* " + val("business"));
    var needs = d.getAll("need");
    lines.push("*Service:* " + (needs.length ? needs.join(", ") : "…"));
    lines.push("*Timeline:* " + (val("when") || "…"));
    if (val("link")) lines.push("*Current site / social:* " + val("link"));
    lines.push("", "*About the project:*", val("message") || "…");
    return lines.join("\n");
  }
  document.querySelectorAll(".wa-form").forEach(function (form) {
    if (pre && serviceNames[pre]) {
      form.querySelectorAll('input[name="need"]').forEach(function (box) { if (box.value === serviceNames[pre]) box.checked = true; });
    }
    var textEl = form.querySelector(".wa-text");
    var timeEl = form.querySelector(".wa-bubble time");
    var sent = form.querySelector(".x-sent");
    var waUrl = function () { return "https://wa.me/" + form.dataset.wa + "?text=" + encodeURIComponent(buildMessage(form)); };
    var render = function () {
      if (textEl) textEl.textContent = buildMessage(form);
      if (timeEl) timeEl.textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      if (sent && !sent.hidden) sent.querySelector(".wa-send").href = waUrl();
    };
    var KEY = "nf_brief";
    var save = function () {
      try {
        var d = {};
        new FormData(form).forEach(function (v, k) { (d[k] = d[k] || []).push(v); });
        sessionStorage.setItem(KEY, JSON.stringify(d));
      } catch (err) {}
    };
    try {
      var saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
      if (saved) form.querySelectorAll("input, textarea").forEach(function (el) {
        var v = saved[el.name];
        if (!v) return;
        if (el.type === "checkbox" || el.type === "radio") el.checked = v.indexOf(el.value) > -1 || el.checked;
        else el.value = v[0];
      });
    } catch (err) {}
    form.addEventListener("input", function (e) { render(); save(); clearErr(e.target); });
    form.addEventListener("change", function (e) { render(); save(); clearErr(e.target); });
    render();

    function fieldOf(name) {
      var el = form.querySelector('[name="' + name + '"]');
      return el && (el.closest("fieldset") || el.closest(".f"));
    }
    function setErr(name, on) {
      var wrap = fieldOf(name);
      if (!wrap) return;
      var err = wrap.querySelector(".f-err");
      wrap.classList.toggle("has-err", on);
      if (err) err.hidden = !on;
      form.querySelectorAll('[name="' + name + '"]').forEach(function (el) { if (on) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid"); });
    }
    function clearErr(el) { if (el && el.name) setErr(el.name, false); }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = new FormData(form);
      var missing = [];
      if (!String(d.get("name") || "").trim()) missing.push("name");
      if (form.querySelector('[name="need"]') && !d.getAll("need").length) missing.push("need");
      if (form.querySelector('[name="when"]') && !d.get("when")) missing.push("when");
      if (form.querySelector('[name="message"]') && !String(d.get("message") || "").trim()) missing.push("message");
      ["name", "need", "when", "message"].forEach(function (n) { setErr(n, missing.indexOf(n) > -1); });
      if (missing.length) {
        var first = form.querySelector('[name="' + missing[0] + '"]');
        if (first) { first.focus({ preventScroll: true }); (first.closest("fieldset") || first).scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); }
        if (window.NFDesk) window.NFDesk.no();
        return;
      }
      var url = waUrl();
      window.open(url, "_blank", "noopener");
      if (sent) {
        sent.querySelector(".wa-send").href = url;
        sent.hidden = false;
        form.classList.add("is-sent");
        sent.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      }
      if (window.NFDesk) window.NFDesk.celebrate();
    });
    var edit = form.querySelector(".wa-edit");
    if (edit) edit.addEventListener("click", function () {
      sent.hidden = true;
      form.classList.remove("is-sent");
      form.querySelector('[name="message"]').focus();
    });
  });

  /* ---------- Hide the floating WhatsApp button while a form is on screen ---------- */
  var floatBtn = document.querySelector(".wa-float");
  var forms = document.querySelectorAll(".wa-form, .desk");
  if (floatBtn && forms.length && "IntersectionObserver" in window) {
    var visibleForms = new Set();
    var fio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) visibleForms.add(en.target); else visibleForms.delete(en.target); });
      floatBtn.classList.toggle("hide", visibleForms.size > 0);
    });
    forms.forEach(function (f) { fio.observe(f); });
  }

  try {
    console.log("%cNexForge Studio%c\nHand-written HTML, CSS and JS with a Three.js studio. Want one like this? https://wa.me/919405370657", "font: 700 18px sans-serif; color: #FF6A3D;", "font: 13px sans-serif; color: inherit;");
  } catch (e) {}
})();

/* =====================================================================
   NexForge studio layer: transitions, cursor, and the scene pages.
   ===================================================================== */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var NF = (window.NF = window.NF || {});
  var scene = document.body.dataset.scene;

  // Where each scene sits in the studio, for the return trip
  var SCENE_KEY = { work: "work", services: "services", process: "process", contact: "start" };
  var LABEL = { work: "The showroom", services: "The workshop", process: "Four stages", start: "The project desk", about: "The studio", studio: "The studio" };

  /* ---------- Reveals ---------- */
  var rv = document.querySelectorAll(".x-ex, .x-st, .x-dir-row, .x-pr-list li, .wf, .note, .x-head, .x-tl-track");
  if ("IntersectionObserver" in window && !reduce) {
    root.classList.add("rv-on");
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); rio.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    rv.forEach(function (el) { rio.observe(el); });
  } else rv.forEach(function (el) { el.classList.add("in"); });

  /* ---------- TransitionController ---------- */
  var out = document.querySelector(".tx-out");
  var inTx = document.querySelector(".tx");
  // label on the entry overlay: where you are arriving
  try {
    var via = JSON.parse(sessionStorage.getItem("nf_via") || "null");
    sessionStorage.removeItem("nf_via");
    if (inTx) {
      var lbl = inTx.querySelector(".tx-label");
      var key = via && via.key ? via.key : SCENE_KEY[scene] || scene;
      if (lbl && LABEL[key] && scene !== "studio" && scene !== "page") lbl.textContent = LABEL[key];
      if (via && via.from === "studio") inTx.classList.add("from-screen");
    }
  } catch (e) {}

  var leaving = false;
  NF.go = function (url, type, opts) {
    opts = opts || {};
    if (leaving) return;
    leaving = true;
    try { sessionStorage.setItem("nf_via", JSON.stringify({ key: opts.key || null, from: scene === "studio" ? "studio" : scene })); } catch (e) {}
    if (reduce || opts.instant || !out) { location.href = url; return; }
    var lbl = out.querySelector(".tx-label");
    if (lbl) lbl.textContent = opts.label || LABEL[opts.key] || "";
    out.className = "tx-out run tx-" + (type || "fade");
    if (type === "contract") document.body.classList.add("is-leaving");
    var dur = { screen: 380, contract: 720, curtain: 620, door: 620, sweep: 560, envelope: 600, fade: 380 }[type] || 420;
    setTimeout(function () { location.href = url; }, dur);
  };
  function typeFor(path) {
    if (path === "/" || path === "/index.html") return "contract";
    if (/^\/work/.test(path)) return "curtain";
    if (/^\/services\/?$/.test(path)) return "door";
    if (/^\/process/.test(path)) return "sweep";
    if (/^\/start-project/.test(path)) return "envelope";
    if (/^\/about/.test(path)) return "curtain";
    return "fade";
  }
  function keyFor(path) {
    if (/^\/work/.test(path)) return "work";
    if (/^\/services\/?$/.test(path)) return "services";
    if (/^\/process/.test(path)) return "process";
    if (/^\/start-project/.test(path)) return "start";
    if (/^\/about/.test(path)) return "about";
    return null;
  }
  function backToStudio() {
    try { if (SCENE_KEY[scene]) sessionStorage.setItem("nf_return", SCENE_KEY[scene]); } catch (e) {}
    NF.go("/", "contract", { label: "Back to the studio" });
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[data-tx], a[data-back]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (a.target === "_blank") return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin) return;
    if (u.pathname === location.pathname) {
      if (u.hash) return; // in-page anchor: let the browser scroll
      e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); return;
    }
    e.preventDefault();
    if (a.hasAttribute("data-back") || ((u.pathname === "/") && scene !== "studio")) { backToStudio(); return; }
    NF.go(u.pathname + u.search + u.hash, typeFor(u.pathname), { key: keyFor(u.pathname) });
  });
  // back/forward cache: never return to a covered page
  window.addEventListener("pageshow", function (e) {
    leaving = false;
    if (out) out.className = "tx-out";
    document.body.classList.remove("is-leaving");
    if (e.persisted && inTx) inTx.style.display = "none";
  });
  // Escape: back to the studio from any scene (not while typing or in a dialog)
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || scene === "studio" || scene === "page" || !scene) return;
    if (e.target.closest("input, textarea, select") || document.body.classList.contains("has-dialog")) return;
    var nav = document.getElementById("nav");
    if (nav && nav.classList.contains("open")) return;
    backToStudio();
  });

  /* ---------- Custom cursor (desktop only) ---------- */
  var cur = document.querySelector(".cursor");
  if (cur && fine && !reduce) {
    root.classList.add("has-cursor");
    var cx = -100, cy = -100, tx = -100, ty = -100;
    window.addEventListener("pointermove", function (e) {
      tx = e.clientX; ty = e.clientY;
      var t = e.target;
      cur.classList.toggle("is-link", !!t.closest("a, button, label, summary, [role=tab]"));
      cur.classList.toggle("is-off", !!t.closest("input, textarea, select"));
    }, { passive: true });
    window.addEventListener("pointerdown", function () { cur.classList.add("is-down"); });
    window.addEventListener("pointerup", function () { cur.classList.remove("is-down"); });
    (function loop() { cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22; cur.style.transform = "translate3d(" + cx + "px," + cy + "px,0)"; requestAnimationFrame(loop); })();
  }

  /* ---------- Shared dialog helper (Esc, back button, focus) ---------- */
  function panelController(dialog, items, attr) {
    var lastFocus = null, open = null;
    function show(key, push) {
      var item = items.find(function (el) { return el.dataset[attr] === key; });
      if (!item) return;
      lastFocus = document.activeElement;
      items.forEach(function (el) { el.hidden = el !== item; });
      dialog.hidden = false;
      requestAnimationFrame(function () { dialog.classList.add("open"); });
      document.body.classList.add("has-dialog");
      open = key;
      if (push) history.pushState({ panel: key }, "", "#" + attr + "-" + key);
      var f = item.querySelector("a, button");
      if (f) f.focus({ preventScroll: true });
    }
    function hide(pop) {
      if (!open) return;
      dialog.classList.remove("open");
      document.body.classList.remove("has-dialog");
      setTimeout(function () { dialog.hidden = true; }, reduce ? 0 : 400);
      open = null;
      if (!pop && /^#/.test(location.hash)) history.back();
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    }
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && open) { e.preventDefault(); hide(); } });
    dialog.addEventListener("click", function (e) { if (e.target === dialog) hide(); });
    window.addEventListener("popstate", function () {
      var h = location.hash.replace("#" + attr + "-", "");
      if (h !== location.hash && items.some(function (el) { return el.dataset[attr] === h; })) show(h, false); else hide(true);
    });
    return { show: show, hide: hide };
  }
  NF.panel = panelController;

  /* ---------- Showroom: real desktop screenshots, with a graceful fallback ---------- */
  document.querySelectorAll("img[data-desk]").forEach(function (img) {
    var tries = 0;
    var box = img.closest(".x-ex-devices");
    function check() {
      if (img.naturalWidth >= 1000) { box.classList.add("has-desk"); return; }
      // mShots returns a small placeholder while it renders the page: ask again
      if (tries++ < 3) setTimeout(function () { img.src = img.src.replace(/&r=\d+$/, "") + "&r=" + tries; }, 3000);
      else box.classList.add("no-desk");
    }
    img.addEventListener("load", check);
    img.addEventListener("error", function () { box.classList.add("no-desk"); });
    if (img.complete && img.naturalWidth) check();
  });
  // active project in the index as you scroll
  var exs = [].slice.call(document.querySelectorAll(".x-ex, .x-st"));
  var idx = document.querySelectorAll(".x-index a");
  if (exs.length && idx.length && "IntersectionObserver" in window) {
    var aio = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        idx.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    exs.forEach(function (x) { aio.observe(x); });
  }

  /* ---------- Process: interactive timeline ---------- */
  var tl = document.querySelector("[data-timeline]");
  if (tl) {
    var tabs = [].slice.call(tl.querySelectorAll("[role=tab]"));
    var panels = [].slice.call(tl.querySelectorAll("[role=tabpanel]"));
    var line = tl.querySelector(".x-tl-line i");
    function select(k, focus, push) {
      var i = tabs.findIndex(function (t) { return t.dataset.stage === k; });
      if (i < 0) return;
      tabs.forEach(function (t, j) {
        t.setAttribute("aria-selected", String(j === i));
        t.tabIndex = j === i ? 0 : -1;
        t.classList.toggle("done", j < i);
      });
      panels.forEach(function (p, j) { p.hidden = j !== i; p.classList.remove("in"); if (j === i) { void p.offsetWidth; requestAnimationFrame(function () { p.classList.add("in"); }); } });
      if (line) line.style.transform = "scaleX(" + (i / (tabs.length - 1)) + ")";
      tl.style.setProperty("--stage", i);
      if (focus) tabs[i].focus();
      if (push) history.replaceState(null, "", "#" + k);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t.dataset.stage, false, true); });
      t.addEventListener("keydown", function (e) {
        var n = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (e.key === "Home") n = -i; if (e.key === "End") n = tabs.length - 1 - i;
        if (!n) return;
        e.preventDefault();
        select(tabs[(i + n + tabs.length) % tabs.length].dataset.stage, true, true);
      });
    });
    tl.querySelectorAll("[data-go]").forEach(function (b) {
      b.addEventListener("click", function () {
        select(b.dataset.go, true, true);
        var top = tl.getBoundingClientRect().top + window.scrollY - 80;
        if (tl.getBoundingClientRect().top < 0) window.scrollTo({ top: top, behavior: reduce ? "auto" : "smooth" });
      });
    });
    var h = location.hash.slice(1);
    select(tabs.some(function (t) { return t.dataset.stage === h; }) ? h : tabs[0].dataset.stage, false, false);
    window.addEventListener("hashchange", function () { var k = location.hash.slice(1); if (k) select(k, false, false); });
  }

  /* ---------- Instagram creative wall ---------- */
  var zoom = document.querySelector(".wall-zoom");
  if (zoom) {
    var figs = [].slice.call(zoom.querySelectorAll(".wz"));
    var wz = panelController(zoom, figs, "i");
    document.querySelectorAll("[data-wall]").forEach(function (b) { b.addEventListener("click", function () { wz.show(b.dataset.wall, true); }); });
    zoom.querySelectorAll(".wz-close").forEach(function (b) { b.addEventListener("click", function () { wz.hide(); }); });
  }
})();
