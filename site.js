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

  /* ---------- Services board: traces power up in view, then a signal travels the copper bus ---------- */
  var boardEl = document.querySelector(".board");
  if (boardEl) {
    var bus = boardEl.querySelector(":scope > ul");
    var setBus = function () {
      var items = bus.querySelectorAll(":scope > li");
      var last = items[items.length - 1];
      if (last) bus.style.setProperty("--bus", last.offsetTop + 40 + "px");
    };
    setBus();
    window.addEventListener("resize", setBus);
    var start = function () {
      boardEl.classList.add("go");
      if (!reduce) setTimeout(function () { boardEl.classList.add("live"); }, 1400);
    };
    if ("IntersectionObserver" in window && !reduce) {
      var bio = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { start(); bio.disconnect(); }
      }, { rootMargin: "0px 0px -20% 0px" });
      bio.observe(boardEl);
    } else { start(); }
    bus.querySelectorAll(":scope > li").forEach(function (li) {
      var on = function () { li.classList.add("lit"); };
      var off = function () { li.classList.remove("lit"); };
      li.addEventListener("pointerenter", on);
      li.addEventListener("pointerleave", off);
      li.addEventListener("focusin", on);
      li.addEventListener("focusout", off);
    });
  }

  /* ---------- Screenshot frames: show the site name if an image can't load ---------- */
  document.querySelectorAll("img[data-shot]").forEach(function (img) {
    var fail = function () { img.parentNode.classList.add("noimg"); };
    img.addEventListener("error", fail);
    if (img.complete && img.naturalWidth === 0) fail();
  });

  /* ---------- Where am I: highlight the current section in the section bar and header ---------- */
  var secLinks = document.querySelectorAll('.secnav a, .nav a[href^="/#"]');
  var secIds = ["work", "services", "social", "why", "process", "faq", "contact"];
  var secEls = secIds.map(function (id) { return document.getElementById(id); }).filter(Boolean);
  var secBar = document.querySelector(".secnav ul");
  if (secEls.length && secLinks.length) {
    var current = null;
    var mark = function () {
      var line = window.innerHeight * 0.35, cur = null;
      secEls.forEach(function (el) { if (el.getBoundingClientRect().top <= line) cur = el.id; });
      if (cur === current) return;
      current = cur;
      secLinks.forEach(function (a) {
        var on = cur && a.getAttribute("href").replace("/", "") === "#" + cur;
        a.classList.toggle("on", !!on);
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        if (on && secBar && a.closest(".secnav")) {
          var left = a.offsetLeft - (secBar.clientWidth - a.offsetWidth) / 2;
          secBar.scrollTo({ left: left, behavior: reduce ? "auto" : "smooth" });
        }
      });
    };
    var mTick = false;
    window.addEventListener("scroll", function () {
      if (!mTick) { mTick = true; requestAnimationFrame(function () { mark(); mTick = false; }); }
    }, { passive: true });
    mark();
  }

  /* ---------- Process steps light up as you scroll past them ---------- */
  if ("IntersectionObserver" in window) {
    var stepIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("on"); stepIO.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -35% 0px" });
    document.querySelectorAll(".steps li").forEach(function (li, i) {
      li.style.transitionDelay = finePointer ? i * 120 + "ms" : "0ms";
      stepIO.observe(li);
    });
  } else {
    document.querySelectorAll(".steps li").forEach(function (li) { li.classList.add("on"); });
  }

  /* ---------- Section headings: copper trace draws in on arrival ---------- */
  root.classList.add("js");
  var heads = document.querySelectorAll(".block-head");
  if ("IntersectionObserver" in window && !reduce) {
    var headIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); headIO.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -15% 0px" });
    heads.forEach(function (h) { headIO.observe(h); });
  } else {
    heads.forEach(function (h) { h.classList.add("in"); });
  }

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

  /* ---------- WhatsApp form with live message preview ---------- */
  var params = new URLSearchParams(location.search);
  var pre = params.get("service");
  var serviceNames = {
    "website-development": "Website development",
    "custom-software": "Custom software",
    "social-media-management": "Social media management",
    "branding-creative": "Branding and creative",
  };

  function buildMessage(form) {
    var data = new FormData(form);
    var name = (data.get("name") || "").trim();
    var business = (data.get("business") || "").trim();
    var needs = data.getAll("need");
    var message = (data.get("message") || "").trim();
    var lines = ["Hi NexForge! I'd like to start a project.", ""];
    lines.push("Name: " + (name || "…"));
    if (business) lines.push("Business: " + business);
    if (needs.length) lines.push("Looking for: " + needs.join(", "));
    var when = data.get("when");
    var have = data.getAll("have");
    if (when) lines.push("Timeline: " + when);
    if (have.length) lines.push("Already have: " + have.join(", "));
    if (message) lines.push("", message);
    return { name: name, text: lines.join("\n") };
  }

  document.querySelectorAll(".wa-form").forEach(function (form) {
    if (pre && serviceNames[pre]) {
      form.querySelectorAll('input[name="need"]').forEach(function (box) {
        if (box.value === serviceNames[pre]) box.checked = true;
      });
    }

    var nameInput = form.querySelector('input[name="name"]');
    var error = form.querySelector(".form-error");
    var textEl = form.querySelector(".wa-text");
    var timeEl = form.querySelector(".wa-bubble time");
    var bubble = form.querySelector(".wa-bubble");

    var render = function () {
      if (!textEl) return;
      textEl.textContent = buildMessage(form).text;
      var d = new Date();
      timeEl.textContent = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      if (!reduce && bubble) {
        bubble.classList.remove("tick");
        void bubble.offsetWidth;
        bubble.classList.add("tick");
      }
    };
    form.addEventListener("input", render);
    form.addEventListener("change", render);
    render();

    nameInput.addEventListener("input", function () {
      nameInput.removeAttribute("aria-invalid");
      error.hidden = true;
    });

    // Never lose a brief: keep what's typed for this browsing session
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
      if (saved) {
        form.querySelectorAll("input, textarea").forEach(function (el) {
          var v = saved[el.name];
          if (!v) return;
          if (el.type === "checkbox" || el.type === "radio") el.checked = v.indexOf(el.value) > -1 || el.checked;
          else el.value = v[0];
        });
        render();
      }
    } catch (err) {}
    form.addEventListener("input", save);
    form.addEventListener("change", save);

    var ready = form.querySelector(".wa-ready");
    var send = form.querySelector(".wa-send");
    var waUrl = function () { return "https://wa.me/" + form.dataset.wa + "?text=" + encodeURIComponent(buildMessage(form).text); };
    if (ready) {
      var sync = function () { if (!ready.hidden) send.href = waUrl(); };
      form.addEventListener("input", sync);
      form.addEventListener("change", sync);
      form.querySelector(".wa-edit").addEventListener("click", function () {
        ready.hidden = true;
        form.classList.remove("is-ready");
        nameInput.focus();
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = buildMessage(form);
      if (!msg.name) {
        nameInput.setAttribute("aria-invalid", "true");
        error.hidden = false;
        nameInput.focus();
        if (window.NFDesk) window.NFDesk.nod();
        return;
      }
      if (ready) {
        send.href = waUrl();
        ready.hidden = false;
        form.classList.add("is-ready");
        if (window.NFDesk) window.NFDesk.celebrate();
        if (window.NF && NF.audio) NF.audio.play("lock");
        send.focus({ preventScroll: true });
        ready.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        return;
      }
      var btn = form.querySelector('button[type="submit"]');
      btn.classList.add("sent");
      setTimeout(function () { btn.classList.remove("sent"); }, 1600);
      window.open(waUrl(), "_blank", "noopener");
    });
  });

  /* ---------- Hide the floating WhatsApp button while the hero or a form is on screen
     (both already have their own WhatsApp button, and the float would cover content) ---------- */
  var floatBtn = document.querySelector(".wa-float");
  var forms = document.querySelectorAll(".hero, .page-hero, .wa-form");
  if (floatBtn && forms.length && "IntersectionObserver" in window) {
    var visible = new Set();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) visible.add(en.target); else visible.delete(en.target);
      });
      floatBtn.classList.toggle("hide", visible.size > 0);
    });
    forms.forEach(function (f) { io.observe(f); });
  }

  /* ---------- For the developers reading the console ---------- */
  try {
    console.log(
      "%cNexForge Studio%c\nYou're looking at hand-written HTML, CSS and JS. No framework, no template.\nWant one like this? https://wa.me/919405370657",
      "font: 700 18px sans-serif; color: #cf8c5d;",
      "font: 13px sans-serif; color: inherit;"
    );
  } catch (e) {}
})();

// 3D layer: tilt cards, scroll-linked depth, timeline progress, reveals.
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;

  // Cursor tilt on portfolio stages and Instagram cards
  if (fine && !reduce) {
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      var max = el.classList.contains("pj-stage") ? 10 : 7;
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.setProperty("--ry", (x * max * 2).toFixed(2) + "deg");
        el.style.setProperty("--rx", (-y * max * 2).toFixed(2) + "deg");
      });
      el.addEventListener("pointerleave", function () { el.style.setProperty("--ry", "0deg"); el.style.setProperty("--rx", "0deg"); });
    });
    document.querySelectorAll(".sv").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--gx", (e.clientX - r.left) + "px");
        el.style.setProperty("--gy", (e.clientY - r.top) + "px");
      });
    });
  }

  // Scroll-linked: devices straighten as they reach the middle; process line fills
  var stages = [].slice.call(document.querySelectorAll(".pj-stage"));
  var tl = document.querySelector(".tl");
  var tlItems = tl ? [].slice.call(tl.querySelectorAll("li")) : [];
  if (reduce) { tlItems.forEach(function (li) { li.classList.add("on"); }); if (tl) tl.style.setProperty("--prog", 1); }
  else if (stages.length || tl) {
    var ticking = false;
    var update = function () {
      ticking = false;
      var vh = window.innerHeight;
      stages.forEach(function (s) {
        var r = s.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var p = ((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2);
        s.style.setProperty("--sp", Math.max(-1, Math.min(1, p)).toFixed(3));
      });
      if (tl) {
        var r = tl.getBoundingClientRect();
        var prog = Math.max(0, Math.min(1, (vh * .75 - r.top) / (r.height + vh * .2)));
        tl.style.setProperty("--prog", prog.toFixed(3));
        tlItems.forEach(function (li, i) { li.classList.toggle("on", prog >= (i / tlItems.length) * .95 + .02); });
      }
    };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  // Reveals
  var els = document.querySelectorAll(".pj, .pj-extra, .sh, .sv, .why3 li, .tl li, .igc, .ig-studio, .wa-form, .faq details, .card, .why li");
  if (!("IntersectionObserver" in window) || reduce) return;
  document.documentElement.classList.add("rv-on");
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("rv-in"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -6% 0px", threshold: .06 });
  els.forEach(function (el) { el.classList.add("rv"); io.observe(el); });
})();


/* =====================================================================
   NexForge studio layer: transitions, audio, cursor, scene pages.
   ===================================================================== */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var NF = (window.NF = window.NF || {});

  // If the 3D studio can't start (old browser, blocked module), show the designed fallback
  if (document.querySelector(".studio")) setTimeout(function () { if (!root.classList.contains("studio-live")) root.classList.add("no-webgl"); }, 6000);

  /* ---------- AudioController: synthesised, off by default, never autoplays ---------- */
  var ctx = null, master = null, drone = null;
  var soundOn = false;
  try { soundOn = localStorage.getItem("nf_sound") === "on"; } catch (e) {}
  function ac() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slide) {
    var c = ac(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, from, to, vol) {
    var c = ac(); if (!c) return;
    var len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    src.buffer = buf; f.type = "bandpass"; f.Q.value = 1.2;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.value = vol || 0.12;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }
  var sounds = {
    tick: function () { tone(1800, 0.04, "sine", 0.025); },
    blip: function () { tone(660, 0.08, "sine", 0.04, 880); },
    grab: function () { tone(220, 0.12, "triangle", 0.06, 330); },
    drop: function () { tone(330, 0.14, "triangle", 0.05, 180); },
    lock: function () { tone(523, 0.1, "sine", 0.05); setTimeout(function () { tone(784, 0.16, "sine", 0.05); }, 70); },
    whoosh: function () { noise(0.7, 300, 2600, 0.16); tone(110, 0.6, "sine", 0.08, 55); },
    power: function () { tone(55, 1.2, "sawtooth", 0.025, 110); },
  };
  function startDrone() {
    if (drone || !document.querySelector(".studio")) return;
    var c = ac(); if (!c) return;
    var g = c.createGain(), f = c.createBiquadFilter();
    g.gain.value = 0; f.type = "lowpass"; f.frequency.value = 420;
    var o1 = c.createOscillator(), o2 = c.createOscillator();
    o1.type = "sawtooth"; o2.type = "sawtooth"; o1.frequency.value = 55; o2.frequency.value = 55.4;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(master);
    o1.start(); o2.start();
    g.gain.linearRampToValueAtTime(0.025, c.currentTime + 2);
    drone = { g: g, o: [o1, o2] };
  }
  function stopDrone() {
    if (!drone) return;
    var d = drone; drone = null;
    d.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
    setTimeout(function () { d.o.forEach(function (o) { o.stop(); }); }, 500);
  }
  NF.audio = { play: function (n) { if (soundOn && sounds[n]) try { sounds[n](); } catch (e) {} } };
  var snd = document.querySelector(".snd");
  function paintSnd() {
    if (!snd) return;
    snd.setAttribute("aria-pressed", String(soundOn));
    snd.setAttribute("aria-label", soundOn ? "Sound on. Turn sound off" : "Sound off. Turn sound on");
    snd.classList.toggle("on", soundOn);
  }
  if (snd) {
    paintSnd();
    snd.addEventListener("click", function () {
      soundOn = !soundOn;
      try { localStorage.setItem("nf_sound", soundOn ? "on" : "off"); } catch (e) {}
      paintSnd();
      if (soundOn) { sounds.blip(); startDrone(); } else stopDrone();
    });
    // the browser only allows audio after a gesture, so a saved "on" resumes on first interaction
    if (soundOn) document.addEventListener("pointerdown", function once() { startDrone(); document.removeEventListener("pointerdown", once); });
  }

  /* ---------- Transition system ---------- */
  var out = document.querySelector(".tx-out");
  NF.go = function (url, type, instant) {
    if (instant || reduce || !out) { location.assign(url); return; }
    out.className = "tx-out run tx-" + (type || "fade");
    NF.audio.play("whoosh");
    setTimeout(function () { location.assign(url); }, type === "fade" ? 320 : 560);
  };
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[data-tx]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname) {
      if (url.hash) return; // same-page anchors scroll normally
      e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); return;
    }
    e.preventDefault();
    var p = url.pathname;
    var type = p === "/work" || p === "/about" ? "curtain" : p.indexOf("/services") === 0 ? "door" : p === "/process" ? "sweep" : p === "/start-project" ? "lamp" : "fade";
    NF.go(url.href, type);
  });
  // back/forward cache restores pages mid-exit: clear the cover
  window.addEventListener("pageshow", function (e) { if (e.persisted && out) out.className = "tx-out"; });
  // Escape takes you back to the studio from any destination (after closing an open panel)
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || document.body.dataset.scene === "studio" || document.body.dataset.scene === "page") return;
    if (document.querySelector("[role=dialog]:not([hidden])")) return;
    var t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    NF.go("/", "fade");
  });

  /* ---------- Custom cursor (desktop 3D scenes) ---------- */
  var cur = document.querySelector(".cursor");
  if (cur && fine && !reduce) {
    root.classList.add("has-cursor");
    var cx = -100, cy = -100, rx = -100, ry = -100, live = false;
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      cx = e.clientX; cy = e.clientY;
      var t = e.target;
      var formy = t.closest && t.closest("input, textarea, select, .wa-form, [contenteditable]");
      cur.classList.toggle("is-off", !!formy);
      cur.classList.toggle("is-link", !formy && !!(t.closest && t.closest("a, button, summary, [data-tilt]")));
      if (!live) { live = true; rx = cx; ry = cy; loop(); }
    }, { passive: true });
    document.addEventListener("pointerdown", function () { cur.classList.add("is-down"); });
    document.addEventListener("pointerup", function () { cur.classList.remove("is-down"); });
    document.addEventListener("mouseleave", function () { cur.classList.add("is-off"); });
    function loop() {
      rx += (cx - rx) * 0.22; ry += (cy - ry) * 0.22;
      cur.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0)";
      cur.firstChild && (cur.firstChild.style.transform = "translate3d(" + (cx - rx).toFixed(1) + "px," + (cy - ry).toFixed(1) + "px,0)");
      requestAnimationFrame(loop);
    }
  }

  /* ---------- Shared dialog helper (Esc, back button, focus) ---------- */
  function panelController(dialog, items, attr, onShow) {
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
      if (push) history.pushState({ panel: key }, "", "#" + key);
      var f = item.querySelector("a, button");
      if (f) f.focus({ preventScroll: true });
      if (onShow) onShow(item);
      NF.audio.play("whoosh");
    }
    function hide(pop) {
      if (!open) return;
      dialog.classList.remove("open");
      document.body.classList.remove("has-dialog");
      setTimeout(function () { dialog.hidden = true; }, reduce ? 0 : 450);
      open = null;
      if (!pop && location.hash) history.pushState({}, "", location.pathname);
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    }
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && open) { e.preventDefault(); hide(); } });
    dialog.addEventListener("click", function (e) { if (e.target === dialog) hide(); });
    window.addEventListener("popstate", function () {
      var h = location.hash.slice(1);
      if (h && items.some(function (el) { return el.dataset[attr] === h; })) show(h, false); else hide(true);
    });
    return { show: show, hide: hide, get open() { return open; } };
  }
  NF.panel = panelController;

  /* ---------- Tilt for [data-tilt] outside the home page ---------- */
  if (fine && !reduce && document.body.dataset.scene !== "studio") {
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--ry", (((e.clientX - r.left) / r.width - 0.5) * 14).toFixed(2) + "deg");
        el.style.setProperty("--rx", (-((e.clientY - r.top) / r.height - 0.5) * 14).toFixed(2) + "deg");
      });
      el.addEventListener("pointerleave", function () { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    });
  }

  /* ---------- WorkShowroom ---------- */
  var hall = document.querySelector("[data-showroom]");
  if (hall) {
    var cards = [].slice.call(hall.querySelectorAll(".ex"));
    var abouts = [].slice.call(document.querySelectorAll(".sr-about"));
    var count = hall.querySelector(".sr-count b");
    var active = 0;
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    function setActive(i, quiet) {
      active = Math.max(0, Math.min(cards.length - 1, i));
      cards.forEach(function (c, j) {
        var o = j - active;
        c.style.setProperty("--o", o);
        c.style.setProperty("--ao", Math.abs(o));
        c.classList.toggle("is-active", o === 0);
        c.querySelector(".ex-card").tabIndex = Math.abs(o) <= 1 ? 0 : -1;
      });
      abouts.forEach(function (a, j) { a.hidden = j !== active; });
      if (count) count.textContent = pad(active + 1);
      if (!quiet) NF.audio.play("tick");
    }
    hall.querySelector(".sr-prev").addEventListener("click", function () { setActive(active - 1); });
    hall.querySelector(".sr-next").addEventListener("click", function () { setActive(active + 1); });
    document.addEventListener("keydown", function (e) {
      if (detail.open || e.target.closest("input, textarea")) return;
      if (e.key === "ArrowRight") setActive(active + 1);
      if (e.key === "ArrowLeft") setActive(active - 1);
    });
    // swipe / drag the hall
    var sx = null, sxT = 0;
    hall.addEventListener("pointerdown", function (e) { sx = e.clientX; sxT = Date.now(); });
    hall.addEventListener("pointerup", function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 40 && Date.now() - sxT < 800) { setActive(active + (dx < 0 ? 1 : -1)); hall.dataset.swiped = "1"; setTimeout(function () { hall.dataset.swiped = ""; }, 50); }
    });

    var dlg = document.querySelector(".ex-detail");
    var fulls = [].slice.call(dlg.querySelectorAll(".ex-full"));
    var detail = panelController(dlg, fulls, "slug");
    function closer(i) {
      var c = cards[i];
      c.classList.add("zoom");
      NF.audio.play("whoosh");
      setTimeout(function () { c.classList.remove("zoom"); detail.show(c.id, true); }, reduce ? 0 : 380);
    }
    cards.forEach(function (c, i) {
      c.querySelector(".ex-card").addEventListener("click", function () {
        if (hall.dataset.swiped) return;
        if (i !== active) setActive(i); else closer(i);
      });
    });
    document.querySelectorAll(".sr-closer").forEach(function (b) { b.addEventListener("click", function () { closer(active); }); });
    dlg.querySelectorAll(".ex-back").forEach(function (b) { b.addEventListener("click", function () { detail.hide(); }); });

    // Real desktop screenshots come from the live sites; hide the frame if one isn't ready
    document.querySelectorAll("img[data-desk]").forEach(function (img) {
      var tries = 0;
      function check() {
        if (img.naturalWidth >= 1000) return img.closest(".ex-browser").classList.add("ok");
        if (tries++ < 2) setTimeout(function () { img.src = img.src.replace(/&r=\d+$/, "") + "&r=" + tries; }, 3500);
        else img.closest(".ex-browser").classList.add("none");
      }
      img.addEventListener("load", check);
      img.addEventListener("error", function () { img.closest(".ex-browser").classList.add("none"); });
      if (img.complete && img.naturalWidth) check();
    });

    var start = location.hash.slice(1);
    var si = cards.findIndex(function (c) { return c.id === start; });
    setActive(si > -1 ? si : 0, true);
    if (si > -1) detail.show(start, false);
  }

  /* ---------- ServiceEnvironment (workshop stations) ---------- */
  var stPanels = document.querySelector(".st-panels");
  if (stPanels) {
    var panels = [].slice.call(stPanels.querySelectorAll(".st-panel"));
    var ws = panelController(stPanels, panels, "slug");
    document.querySelectorAll(".st-card").forEach(function (b) {
      b.addEventListener("click", function () { ws.show(b.dataset.panel, true); });
    });
    stPanels.querySelectorAll(".st-close").forEach(function (b) { b.addEventListener("click", function () { ws.hide(); }); });
    var h = location.hash.slice(1);
    if (h && panels.some(function (p) { return p.dataset.slug === h; })) ws.show(h, false);
    if (fine && !reduce) document.querySelectorAll(".st").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--gx", e.clientX - r.left + "px");
        el.style.setProperty("--gy", e.clientY - r.top + "px");
      });
    });
  }

  /* ---------- ProcessScene ---------- */
  var pw = document.querySelector("[data-process]");
  if (pw) {
    var stagesEl = [].slice.call(pw.querySelectorAll(".pw-stage"));
    var rail = [].slice.call(pw.querySelectorAll(".pw-rail li"));
    var fill = pw.querySelector(".pw-fill");
    var upd = function () {
      var vh = window.innerHeight, r = pw.getBoundingClientRect();
      var prog = Math.max(0, Math.min(1, (vh * 0.5 - r.top) / r.height));
      if (fill) fill.style.transform = "scaleY(" + prog.toFixed(3) + ")";
      var railEl = pw.querySelector(".pw-rail");
      if (railEl) railEl.classList.toggle("off", r.top > vh * 0.6 || r.bottom < vh * 0.4);
      stagesEl.forEach(function (s, i) {
        var b = s.getBoundingClientRect();
        var on = b.top < vh * 0.62 && b.bottom > vh * 0.3;
        if (b.top < vh * 0.7) s.classList.add("in");
        rail[i] && rail[i].classList.toggle("on", on);
        rail[i] && rail[i].classList.toggle("done", b.bottom <= vh * 0.3);
      });
    };
    if (reduce) stagesEl.forEach(function (s) { s.classList.add("in"); });
    var tk = false;
    window.addEventListener("scroll", function () { if (!tk) { tk = true; requestAnimationFrame(function () { tk = false; upd(); }); } }, { passive: true });
    window.addEventListener("resize", upd);
    upd();
  }

  /* ---------- Instagram creative wall ---------- */
  var zoom = document.querySelector(".wall-zoom");
  if (zoom) {
    var figs = [].slice.call(zoom.querySelectorAll(".wz"));
    var wz = panelController(zoom, figs, "i");
    document.querySelectorAll("[data-wall]").forEach(function (b) { b.addEventListener("click", function () { wz.show(b.dataset.wall, false); }); });
    zoom.querySelectorAll(".wz-close").forEach(function (b) { b.addEventListener("click", function () { wz.hide(true); }); });
  }

  /* ---------- About: the light follows you across the statement ---------- */
  var abHero = document.querySelector(".ab-hero");
  if (abHero && !reduce) {
    abHero.addEventListener("pointermove", function (e) {
      var r = abHero.getBoundingClientRect();
      abHero.style.setProperty("--lx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
      abHero.style.setProperty("--ly", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
    });
  }
})();
