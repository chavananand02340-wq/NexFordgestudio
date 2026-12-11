// NexForge Studio home: the architectural studio, the Creative Director, and four experience portals.
// Composition, intro choreography, input (hover, click, tap; never blocks page scroll), and the
// cinematic portal transitions into each destination, plus the pull-back when a visitor returns.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Vector2, Vector3, Raycaster, Fog, Color, PMREMGenerator, Mesh, CircleGeometry, MeshBasicMaterial,
  ACESFilmicToneMapping, SRGBColorSpace, PCFSoftShadowMap, MathUtils, SpotLight,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildEnvironment, screenPainter } from "./env.js";
import { buildPortals, PORTALS } from "./portals.js";
import { buildDeskSet } from "./deskset.js";
import { loadCharacter, walkTo, turnTo } from "./character.js";
import { canvasTex } from "./tex.js";

const NF = window.NF || {};
const root = document.documentElement;
const section = document.getElementById("studio");
const canvas = document.getElementById("studio-gl");
const BG = new Color("#11100F");

if (section && canvas) {
  try { boot(); } catch (e) { console.error(e); root.classList.add("no-webgl"); }
}

function boot() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobileUI = matchMedia("(max-width: 759px)");
  const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
  const lite = innerWidth < 760 || weak;

  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  let dpr = Math.min(devicePixelRatio || 1, lite ? 1.75 : 2);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(BG, 1);
  if (!lite) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; }

  const scene = new Scene();
  scene.fog = new Fog(BG, 14, 34);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;
  pmrem.dispose();

  const camera = new PerspectiveCamera(34, 1, 0.1, 80);
  const camPos = new Vector3(), camLook = new Vector3(), camGoal = new Vector3(), lookGoal = new Vector3();
  const wideCam = new Vector3(), wideLook = new Vector3();

  const E = buildEnvironment({ scene, renderer, lite });
  const P = screenPainter(E.screenCanvas, E.screenTex);
  // the opening set: him at his desk; the camera dives into his monitor
  const desk = buildDeskSet({ screenCanvas: E.screenCanvas, aspect: E.SCW / E.SCH });
  desk.g.visible = false;
  scene.add(desk.g);
  const portals = buildPortals({ lite });
  portals.forEach((p) => scene.add(p.g));
  const hitList = portals.map((p) => p.hit);
  portals.forEach((p) => { p.label = section.querySelector(`.dest[data-dest="${p.key}"]`); });
  // phones: a name tag in front of each room, so the scene itself says what every room holds
  const stageEl = canvas.parentElement;
  portals.forEach((p) => {
    const d = PORTALS.find((x) => x.key === p.key);
    const t = document.createElement("a");
    t.className = "room-tag"; t.href = d.url; t.tabIndex = -1; t.setAttribute("aria-hidden", "true");
    t.innerHTML = `<b>${d.n}</b>${d.sub}`;
    t.addEventListener("click", (e) => { e.preventDefault(); if (phase !== "ready") finishIntro(); enter(p.key); });
    stageEl.appendChild(t); p.tag = t;
  });

  // soft contact shadow under the host on devices without shadow maps
  const blobTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(0,0,0,.55)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const blob = new Mesh(new CircleGeometry(0.55, 32), new MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.095;
  scene.add(blob);

  /* ---------------- Composition: wide and portrait are designed separately ---------------- */
  let portrait = false, viewShift = 0, viewShiftNow = 0;
  const hostSpot = new Vector3();
  let hostFace = 0;
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    E.resizeReflector(w * dpr, h * dpr);
    const a = w / h;
    camera.aspect = a;
    portrait = a < 1.05 || mobileUI.matches;
    section.classList.toggle("is-portrait", portrait);
    let pos;
    if (portrait) {
      // phone: the display on top, the host centre stage, the four portals as a framed 2 x 2 around him
      camera.fov = 40;
      const tall = MathUtils.clamp((1.05 - a) / 0.45, 0, 1);
      wideCam.set(0, 2.85 + tall * 0.35, 6.9 + tall * 1.1);
      wideLook.set(0, 1.42 + tall * 0.12, -1.9);
      hostSpot.set(0, 0.09, -1.45); // forward, between the front rooms, so he reads larger than the rooms behind him
      // a horseshoe round the host: two rooms behind his shoulders, two in front of him, none hiding another
      pos = [[-1.22, -3.55, 1.0], [1.22, -3.55, 1.0], [-1.72, -0.85, 1.0], [1.72, -0.85, 1.0]]; // back row 01 02, front row 03 04, like the cards below
      // never crop the front rooms: pull back until their plinths fit the width of the stage
      const halfH = Math.tan(MathUtils.degToRad(camera.fov / 2)) * a;
      const need = 1.75 / halfH; // the front rooms may run off the edges a little; the scene stays close // front plinth edge (1.72 + 0.6) plus a little air
      const dz = wideCam.z - (-0.85), dy = wideCam.y - 0.4;
      const len = Math.hypot(dz, dy);
      if (len < need) { const k = need / len; wideCam.z = -0.85 + dz * k; wideCam.y = 0.4 + dy * k; }
      viewShift = 0;
    } else {
      // wide: the display is the focal point, the host on the dais, portals in a shallow arc either side
      camera.fov = 32;
      const wide = MathUtils.clamp((a - 1.3) / 0.8, 0, 1);
      wideCam.set(0, 2.25, 9.4 - wide * 0.7);
      wideLook.set(0, 1.85, -2);
      hostSpot.set(0, 0.09, -2.2);
      const sx = 1.85 + wide * 0.2, ox = 3.2 + wide * 0.45;
      viewShift = 0.045 + wide * 0.02; // frame the display slightly right of centre, clear of the headline
      pos = [[-ox, -1.25, 1], [-sx, -0.25, 1], [sx, -0.25, 1], [ox, -1.25, 1]];
    }
    portals.forEach((p, i) => {
      p.g.position.set(pos[i][0], 0, pos[i][1]);
      p.baseScale = pos[i][2];
      // turn each portal to face the camera on the floor plane
      p.g.rotation.y = Math.atan2(wideCam.x - pos[i][0], wideCam.z - pos[i][1]) * 0.85;
    });
    hostFace = Math.atan2(wideCam.x - hostSpot.x, wideCam.z - hostSpot.z);
    desk.g.position.set(hostSpot.x, 0.09, hostSpot.z); desk.g.rotation.y = hostFace; desk.g.updateMatrixWorld(true);
    if (!entering && !returning && phase !== "intro") { camGoal.copy(wideCam); lookGoal.copy(wideLook); if (camIntro >= 1) { camPos.copy(camGoal); camLook.copy(lookGoal); } }
    camera.updateProjectionMatrix();
    if (host && !walking) host.root.position.copy(hostSpot);
    labelsStatic = mobileUI.matches;
    section.classList.toggle("dests-static", labelsStatic);
  }
  let labelsStatic = mobileUI.matches;

  /* ---------------- Captions (small, elegant, no audio) ---------------- */
  const say = section.querySelector(".studio-say");
  const sayText = say && say.querySelector("span");
  let sayFor = 0;
  function caption(text, hold = 3.2) {
    if (!say) return;
    sayText.textContent = text;
    say.classList.add("on");
    sayFor = hold;
  }
  function quiet() { if (say) say.classList.remove("on"); sayFor = 0; }

  /* ---------------- State ---------------- */
  let host = null, walking = null, phase = "dark", clock = 0, t = 0;
  let lights = 0, lightsGoal = 0, camIntro = 1;
  let entering = null, returning = null, onArrive = null, pull = null, shot = null;
  let hovered = null;
  const timers = [];
  const at = (sec, fn) => timers.push({ sec, fn, done: false });
  const skipBtn = section.querySelector(".skip-intro");

  function setFocus(p) {
    if (p) { P.s.focus = { key: p.key, n: p.n, title: p.title, sub: p.sub, line: p.line }; }
    focusGoal = p ? 1 : 0;
  }
  let focusGoal = 0;

  function revealPortals(stagger) {
    portals.forEach((p, i) => {
      const go = () => { p.appearGoal = 1; p.litGoal = 1; setTimeout(() => (p.litGoal = 0), 900); };
      stagger ? at(clock + 0.05 + i * 0.32, go) : (p.appearGoal = 1, p.appear = 1);
    });
  }

  function finishIntro() {
    onArrive = null;
    pull = null; shot = null;
    desk.g.visible = false;
    if (host) host.sit(0, 0, true);
    section.classList.remove("studio-film");
    camGoal.copy(wideCam); lookGoal.copy(wideLook);
    sessionStorage.setItem("nf_intro", "done");
    if (skipBtn) skipBtn.hidden = true;
    lightsGoal = 1; lights = Math.max(lights, 0.98);
    P.s.power = 1;
    portals.forEach((p) => { p.appearGoal = 1; p.appear = 1; });
    if (host) {
      walking = null;
      host.root.visible = true;
      host.root.position.copy(hostSpot);
      host.root.rotation.y = hostFace;
      host.setBase("idle", 0.2);
      host.look.on = true;
      host.smile(0.25);
    }
    camIntro = 1;
    phase = "ready";
    timers.forEach((tm) => (tm.done = true));
    section.classList.add("studio-ready");
    section.classList.remove("studio-intro");
  }

  // the opening: camera enters the studio, lights come up, the host walks in, greets, presents the rooms
  // The opening: a close-up of the host, who greets the visitor; then the camera pulls back through the studio
  // to reveal the media wall behind him, the rooms rise one by one and he presents them.
  function startIntro() {
    phase = "intro";
    clock = 0;
    camIntro = 1;
    section.classList.add("studio-intro", "studio-film");
    // act 1: he is at his desk, building a site; act 2: the camera dives into his monitor;
    // act 3: the monitor becomes the media wall, and the camera pulls back into the studio
    identFrom = -1;
    desk.g.visible = true;
    desk.g.updateMatrixWorld(true);
    const L = (x, y, z) => desk.toWorld(new Vector3(x, y, z));
    const mc = desk.toWorld(desk.monitor.center);
    const tanV = Math.tan(MathUtils.degToRad(camera.fov / 2));
    // fill the frame with a screen; on a phone fit its width instead, so the wordmark is never cut
    const fill = (w, h) => portrait ? (w / (2 * tanV * camera.aspect)) * 1.04 : Math.min(h / (2 * tanV), w / (2 * tanV * camera.aspect)) * 0.96;
    // into the monitor: always fill the frame (on a phone the boom flash hides the crop); the camera stays in front of him
    const dMon = Math.min(desk.monitor.h / (2 * tanV), desk.monitor.w / (2 * tanV * camera.aspect)) * 0.96;
    const monFill = L(0, desk.monitor.center.y, desk.monitor.center.z - dMon);
    const far = portrait ? 1.3 : 1;
    const face = L(0, 1.22, 0.02);
    const LAUNCH = 2.75; // the moment he clicks Launch
    shot = { t: 0, keys: [
      { at: 0, pos: L(-0.62 * far, 1.45, 1.2 * far), look: face },
      { at: 1.55, pos: L(-0.52 * far, 1.42, 1.05 * far), look: face },
      { at: 2.05, pos: L(-1.6, 1.62, 0.3), look: L(0, 1.15, 0.6) },
      { at: 2.5, pos: L(0.42, 1.42, -0.5), look: mc },
      { at: LAUNCH + 0.1, pos: L(0.38, 1.36, -0.25), look: mc },
      { at: LAUNCH + 0.5, pos: monFill, look: mc },
    ] };
    desk.restart(LAUNCH);
    camPos.copy(shot.keys[0].pos); camLook.copy(face); camGoal.copy(camPos); lookGoal.copy(camLook);
    lights = 0.42; lightsGoal = 0.42;
    P.s.power = 0;
    if (host) {
      host.root.visible = true;
      host.root.position.copy(hostSpot);
      host.root.rotation.y = hostFace;
      host.setBase("idle", 0);
      host.sit(1, 1, true);
      host.look.on = true;
      host.lookAtWorld(mc);
      host.smile(0.2);
    }
    at(0.3, () => { if (host) { host.lookAtWorld(camera.position.clone()); host.smile(0.7); } });
    at(0.45, () => { if (host) { host.sit(1, 0); host.gesture("wave"); } caption("Hi, welcome to NexForge.", 1.3); });
    at(1.6, () => { if (host) { host.sit(1, 1); host.lookAtWorld(mc); host.smile(0.35); } });
    at(1.9, () => { P.s.power = 1; P.draw(); });
    at(LAUNCH, () => { if (host) host.smile(0.8); });
    at(LAUNCH + 0.55, () => {
      // boom: from his monitor to the same picture on the media wall, then a fast pull back into the studio
      desk.g.visible = false;
      lights = 1; lightsGoal = 1;
      if (host) { host.sit(0, 0, true); host.lookAtWorld(null); host.smile(0.45); }
      const sc = new Vector3(); E.screen.getWorldPosition(sc);
      const pos = sc.clone().add(new Vector3(0, 0, fill(E.SCW, E.SCH)));
      camPos.copy(pos); camLook.copy(sc); camGoal.copy(pos); lookGoal.copy(sc);
      shot = null;
      P.s.flash = 1; P.s.sweep = 0;
      boom();
      pull = { t: 0, dur: 2.4, from: pos, look: sc };
    });
    at(LAUNCH + 1.6, () => { section.classList.add("studio-ready"); });
    at(LAUNCH + 1.7, () => { revealPortals(true); });
    at(LAUNCH + 2.9, () => {
      if (host) { host.gesture("present"); host.lookAtWorld(portals[3].g.position.clone().setY(1.2)); }
      caption("Four rooms. Choose where to begin.", 2.6);
    });
    at(LAUNCH + 4.6, () => { if (host) host.lookAtWorld(null); finishIntro(); });
  }
  // a hot flash over the stage at the cut
  const boomEl = document.createElement("div");
  boomEl.className = "studio-boom";
  canvas.parentElement.appendChild(boomEl);
  function boom() { boomEl.classList.remove("go"); void boomEl.offsetWidth; boomEl.classList.add("go"); }
  let identFrom = -1;
  if (skipBtn) skipBtn.addEventListener("click", () => { finishIntro(); quiet(); });

  /* ---------------- Input: hover, click, tap. Never captures the pointer, never blocks scroll ---------------- */
  const ray = new Raycaster();
  const ndc = new Vector2();
  const pointer = { x: 0, y: 0 };
  const cursor = document.querySelector(".cursor");
  function setNdc(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }
  function pick() {
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(hitList, false);
    return hits.length ? portals.find((p) => p.hit === hits[0].object) : null;
  }
  function setHover(p) {
    if (hovered === p) return;
    if (hovered) { hovered.hoverGoal = 0; if (hovered.label) hovered.label.classList.remove("hot"); }
    hovered = p;
    if (p) {
      p.hoverGoal = 1;
      if (p.label) p.label.classList.add("hot");
      if (phase === "ready" && host) host.lookAtWorld(p.g.position.clone().setY(1.0));
    } else if (host) host.lookAtWorld(null);
    if (!entering) setFocus(p);
    canvas.style.cursor = p ? "pointer" : "default";
    if (cursor) cursor.classList.toggle("is-link", !!p);
  }
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    if (e.pointerType !== "mouse" || phase !== "ready" || entering) return;
    setNdc(e);
    setHover(pick());
  }, { passive: true });
  canvas.addEventListener("pointerleave", () => setHover(null), { passive: true });
  let down = null;
  canvas.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now(), sy: scrollY }; }, { passive: true });
  canvas.addEventListener("pointerup", (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) + Math.abs(scrollY - down.sy);
    const quick = performance.now() - down.t < 600;
    down = null;
    if (moved > 12 || !quick || entering) return; // it was a scroll or a drag: leave it alone
    setNdc(e);
    const p = pick();
    if (!p) return;
    if (phase !== "ready") finishIntro();
    enter(p.key);
  }, { passive: true });
  canvas.addEventListener("pointercancel", () => { down = null; }, { passive: true });

  portals.forEach((p) => {
    if (!p.label) return;
    p.label.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      if (phase !== "ready") finishIntro();
      enter(p.key);
    });
    p.label.addEventListener("pointerenter", () => { if (phase === "ready") setHover(p); });
    p.label.addEventListener("pointerleave", () => setHover(null));
    p.label.addEventListener("focus", () => { if (phase === "ready") setHover(p); });
    p.label.addEventListener("blur", () => setHover(null));
  });

  /* ---------------- Portal transitions ---------------- */
  const focusW = new Vector3(), dir = new Vector3();
  function focusPose(p, dist) {
    p.focusMesh.getWorldPosition(focusW);
    dir.copy(wideCam).sub(focusW).setY(0).normalize();
    return { pos: focusW.clone().addScaledVector(dir, dist).setY(focusW.y + 0.08), look: focusW.clone() };
  }
  function enter(key) {
    if (entering) return;
    const p = portals.find((x) => x.key === key);
    if (!p) return;
    setHover(null);
    entering = { p, t: 0 };
    quiet();
    setFocus(p);
    P.s.sweep = 0;
    p.litGoal = 1;
    portals.forEach((o) => { if (o !== p) o.dimGoal = 1; });
    if (host) {
      host.lookAtWorld(p.g.position.clone().setY(1.1));
      host.gesture("agree");
    }
    sessionStorage.setItem("nf_intro", "done");
    section.classList.add("is-entering");
    if (reduce) { NF.go ? NF.go(p.url, p.tx, { key, instant: true }) : location.assign(p.url); }
  }

  /* ---------------- Loop ---------------- */
  let last = 0, raf = 0, running = false, screenClock = 0;
  let frames = 0, sampleStart = 0, adapted = false;
  const proj = new Vector3();

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.06, (now - last) / 1000) : 0.016;
    last = now;
    t += dt; clock += dt;
    tick(dt);
    renderer.render(scene, camera);
    placeLabels();
    if (!adapted) {
      if (!sampleStart) sampleStart = now;
      frames++;
      if (now - sampleStart > 3000) {
        adapted = true;
        const fps = frames / ((now - sampleStart) / 1000);
        if (fps < 38 && dpr > 1) { dpr = Math.max(1, dpr * 0.7); renderer.setPixelRatio(dpr); renderer.shadowMap.enabled = false; layout(); }
      }
    }
  }

  function tick(dt) {
    for (const tm of timers) if (!tm.done && clock >= tm.sec) { tm.done = true; tm.fn(); }

    // host
    if (host) {
      if (walking && walking.step(dt)) { walking = null; if (onArrive) { const f = onArrive; onArrive = null; f(); } }
      if (!walking && host.root.visible) turnTo(host, hostFace, dt, 2.6);
      if (!host.look.world) {
        host.look.tx = entering ? 0 : MathUtils.clamp(pointer.x * 0.55, -0.6, 0.6);
        host.look.ty = MathUtils.clamp(-pointer.y * 0.25, -0.2, 0.2);
      }
      host.update(dt);
      blob.position.set(host.root.position.x, 0.095, host.root.position.z);
      blob.visible = host.root.visible;
    }

    // lights and screen
    lights += (lightsGoal - lights) * Math.min(1, dt * 1.4);
    const roomDim = entering ? 1 - Math.min(1, entering.t * 1.2) * 0.4 : 1;
    E.setLights(lights * roomDim);
    if (P.s.power > 0 && P.s.power < 1) P.s.power = Math.min(1, P.s.power + dt * 0.9);
    if (P.s.sweep >= 0) { P.s.sweep += dt * 0.6; if (P.s.sweep > 1.05) P.s.sweep = -1; }
    P.s.focusV += (focusGoal - P.s.focusV) * Math.min(1, dt * 6);
    P.s.t += dt;
    if (!entering && !returning && P.s.flash > 0) P.s.flash = Math.max(0, P.s.flash - dt * 1.1);
    E.setScreenGlow(P.s.power * lights, P.s.focusV * 0.6 + P.s.flash);
    screenClock += dt;
    if (screenClock > 1 / 24) { screenClock = 0; P.draw(); }

    // portals
    portals.forEach((p) => {
      p.dim += ((p.dimGoal || 0) - p.dim) * Math.min(1, dt * 3);
      p.update(t, dt);
    });

    // entering a portal: acknowledge, activate, light reacts, geometry opens, camera travels in
    if (entering) {
      const e = entering;
      e.t += dt;
      const p = e.p;
      p.open = MathUtils.clamp((e.t - 0.35) / 1.25, 0, 1);
      if (e.t > 0.45) {
        const k = MathUtils.smootherstep(MathUtils.clamp((e.t - 0.45) / 1.15, 0, 1), 0, 1);
        const pose = focusPose(p, MathUtils.lerp(2.4, 0.75, k));
        camGoal.copy(pose.pos); lookGoal.copy(pose.look);
      }
      if (e.t > 1.25) P.s.flash = Math.min(1, P.s.flash + dt * 1.5);
      if (e.t > 1.9 && !e.left) {
        e.left = true;
        if (NF.go) NF.go(p.url, p.tx, { key: p.key }); else location.assign(p.url);
      }
    }

    // returning from a destination: start inside the portal, close it, pull back to the studio
    if (returning) {
      const r = returning;
      r.t += dt;
      r.p.open = 1 - MathUtils.smoothstep(r.t, 0.15, 1.5);
      if (r.t > 0.3 && !r.released) { r.released = true; camGoal.copy(wideCam); lookGoal.copy(wideLook); }
      P.s.flash = Math.max(0, P.s.flash - dt * 0.9);
      if (r.t > 1.0 && !r.waved && host) { r.waved = true; host.gesture("wave"); host.smile(0.55); }
      if (r.t > 2.2) { returning = null; r.p.litGoal = 0; setFocus(null); if (host) host.smile(0.25); }
    }

    // camera: intro dolly, soft parallax when idle
    if (camIntro < 1) camIntro = Math.min(1, camIntro + dt / 7.5);
    const ci = 1 - Math.pow(1 - camIntro, 3);
    const par = reduce || entering || returning || phase !== "ready" ? 0 : 1;
    const speed = entering ? 3.4 : returning ? 1.7 : 2.2;
    if (desk.g.visible) { if (identFrom >= 0) desk.setIdent(MathUtils.clamp((clock - identFrom) / 0.8, 0, 1)); desk.update(dt); }
    if (shot) {
      // a scripted camera move through keyframes, eased segment by segment
      shot.t += dt;
      const ks = shot.keys;
      let i = 0;
      while (i < ks.length - 2 && shot.t > ks[i + 1].at) i++;
      const a = ks[i], b = ks[i + 1];
      const k = MathUtils.smootherstep(MathUtils.clamp((shot.t - a.at) / (b.at - a.at), 0, 1), 0, 1);
      camPos.lerpVectors(a.pos, b.pos, k);
      camLook.lerpVectors(a.look, b.look, k);
      camGoal.copy(camPos); lookGoal.copy(camLook);
      if (shot.t >= ks[ks.length - 1].at) shot = null;
    } else if (pull) {
      pull.t += dt;
      const k = MathUtils.smootherstep(Math.min(1, pull.t / pull.dur), 0, 1);
      camPos.lerpVectors(pull.from, wideCam, k);
      // rise a little on the way out, like a crane
      camPos.y += Math.sin(k * Math.PI) * 0.35;
      camLook.lerpVectors(pull.look, wideLook, k);
      camGoal.copy(camPos); lookGoal.copy(camLook);
      if (k >= 1) { camGoal.copy(wideCam); lookGoal.copy(wideLook); pull = null; }
    } else {
      camPos.lerp(camGoal, Math.min(1, dt * speed));
      camLook.lerp(lookGoal, Math.min(1, dt * (entering ? 3.2 : 2.6)));
    }
    camera.position.set(
      camPos.x + pointer.x * 0.35 * par,
      camPos.y + pointer.y * 0.15 * par + (1 - ci) * 1.2,
      camPos.z + (1 - ci) * 6.5
    );
    camera.lookAt(camLook.x, camLook.y + (1 - ci) * 0.4, camLook.z);
    const vs = entering || phase !== "ready" ? (pull ? viewShift * MathUtils.smoothstep(pull.t / pull.dur, 0.4, 1) : 0) : viewShift;
    viewShiftNow += (vs - viewShiftNow) * Math.min(1, dt * 2.5);
    const cw = canvas.clientWidth, chh = canvas.clientHeight;
    if (Math.abs(viewShiftNow) > 0.0005) camera.setViewOffset(cw, chh, -viewShiftNow * cw, 0, cw, chh); else camera.clearViewOffset();

    if (sayFor > 0) { sayFor -= dt; if (sayFor <= 0) quiet(); }
  }

  function placeLabels() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    portals.forEach((p) => {
      if (!p.label) return;
      if (labelsStatic) { p.label.style.transform = ""; p.label.style.opacity = ""; return; }
      proj.set(0, 0, 0.75).applyMatrix4(p.g.matrixWorld);
      proj.project(camera);
      const x = (proj.x * 0.5 + 0.5) * w, y = (-proj.y * 0.5 + 0.5) * h;
      p.label.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + 10).toFixed(1)}px, 0) translate(-50%, 0)`;
      p.label.style.opacity = entering ? 0 : Math.min(1, p.appear * 1.3).toFixed(2);
    });
    portals.forEach((p) => {
      if (!p.tag) return;
      if (!labelsStatic) { p.tag.style.opacity = 0; p.tag.style.pointerEvents = "none"; return; }
      const back = p.g.position.z < -2; // back-row rooms: tag above the arch, clear of the host
      if (back) proj.set(0, 1.9, 0); else proj.set(0, 0.02, 0.62);
      proj.applyMatrix4(p.g.matrixWorld);
      proj.project(camera);
      const x = (proj.x * 0.5 + 0.5) * w, y = (-proj.y * 0.5 + 0.5) * h;
      p.tag.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, ${back ? "-100%" : "-30%"})`;
      const o = entering || phase !== "ready" ? Math.max(0, p.appear - 0.6) * 2.5 : 1;
      p.tag.style.opacity = (entering ? 0 : Math.min(1, o)).toFixed(2);
      p.tag.style.pointerEvents = phase === "ready" && !entering ? "auto" : "none";
    });
    if (host && say && !labelsStatic) {
      proj.copy(host.headPosition());
      proj.y += 0.05;
      proj.project(camera);
      const x = (proj.x * 0.5 + 0.5) * w, y = (-proj.y * 0.5 + 0.5) * h;
      const bw = say.offsetWidth || 220;
      // beside his head, not over the screen copy
      say.style.transform = `translate3d(${MathUtils.clamp(x + 34, 12, w - bw - 12).toFixed(1)}px, ${Math.max(70, y + 40).toFixed(1)}px, 0) translateY(-100%)`;
    } else if (say) say.style.transform = "";
  }

  function play() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  new ResizeObserver(() => { layout(); if (!running) { renderer.render(scene, camera); placeLabels(); } }).observe(canvas);
  mobileUI.addEventListener && mobileUI.addEventListener("change", layout);
  layout();
  camPos.copy(camGoal); camLook.copy(lookGoal);
  P.draw();
  root.classList.add("studio-live");

  const hostReady = loadCharacter("/models/host.glb", { shadows: !lite })
    .then((g) => {
      host = g;
      g.root.visible = phase === "ready" || phase === "intro";
      g.root.position.copy(hostSpot);
      g.root.rotation.y = hostFace;
      g.setBase("idle", 0);
      scene.add(g.root);
      // portrait lighting that travels with him: a soft warm key from the front-left and a cool rim behind
      const keyL = new SpotLight(0xffe4cc, 9, 7, 0.42, 0.9, 1.6);
      keyL.position.set(-1.1, 2.4, 2.1); keyL.target.position.set(0, 1.45, 0);
      const rimL = new SpotLight(0xcfd8ff, 7, 6, 0.5, 0.8, 1.6);
      rimL.position.set(1.2, 2.6, -1.6); rimL.target.position.set(0, 1.35, 0);
      g.root.add(keyL, keyL.target, rimL, rimL.target);
      if (phase === "ready") { g.look.on = true; g.smile(0.25); }
      return g;
    })
    .catch((e) => { console.warn(e); return null; });

  new IntersectionObserver(([en]) => { en.isIntersecting && !document.hidden ? play() : stop(); }).observe(section);
  document.addEventListener("visibilitychange", () => { document.hidden ? stop() : play(); });
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    // back/forward cache: never come back to a half-finished transition
    entering = null;
    section.classList.remove("is-entering");
    portals.forEach((p) => { p.open = 0; p.dimGoal = 0; p.dim = 0; p.litGoal = 0; });
    P.s.flash = 0; setFocus(null);
    camGoal.copy(wideCam); lookGoal.copy(wideLook); camPos.copy(wideCam); camLook.copy(wideLook);
    layout();
  });
  addEventListener("pagehide", stop);

  const seen = sessionStorage.getItem("nf_intro") === "done";
  const returnKey = sessionStorage.getItem("nf_return");
  sessionStorage.removeItem("nf_return");
  const back = returnKey && portals.find((p) => p.key === returnKey);

  if (back && !reduce) {
    finishIntro();
    hostReady.then(() => finishIntro());
    back.open = 1; back.litGoal = 1; back.lit = 1;
    setFocus(back); P.s.focusV = 1; P.s.flash = 1;
    back.g.updateMatrixWorld(true);
    const pose = focusPose(back, 0.75);
    camPos.copy(pose.pos); camLook.copy(pose.look); camGoal.copy(pose.pos); lookGoal.copy(pose.look);
    returning = { p: back, t: 0 };
  } else if (reduce || seen) {
    hostReady.then(() => finishIntro());
    finishIntro();
    if (seen && !reduce) {
      setTimeout(() => { if (host && !entering) { host.gesture("wave"); host.smile(0.55); caption("Welcome back. Where to?", 2.6); } }, 600);
    }
  } else {
    // the intro opens on the host, so give him time to arrive (he is preloaded with the page)
    Promise.race([hostReady, new Promise((r) => setTimeout(r, 9000))]).then(() => startIntro());
  }
  play();

  window.NFStudio = {
    enter,
    skip: () => finishIntro(),
    // framing helper for visual QA
    frame(x, y, z, lx, ly, lz) { camGoal.set(x, y, z); lookGoal.set(lx, ly, lz); camPos.copy(camGoal); camLook.copy(lookGoal); viewShift = 0; },
    phase: () => phase,
    clock: () => clock,
    host: () => host,
    where(key) {
      const p = portals.find((x) => x.key === key); if (!p) return null;
      const v = new Vector3(0, 1, 0).applyMatrix4(p.g.matrixWorld).project(camera), r = canvas.getBoundingClientRect();
      return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, phase };
    },
  };
  document.fonts && document.fonts.ready.then(() => P.draw());
  P.logo.onload = () => P.draw();
}
