// SceneManager for the NexForge Interactive Studio (home page).
// StudioEnvironment + MainScreen + InteractiveObjects + DragController + WelcomeCharacter + DialogueSystem.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Points, Sprite, Object3D,
  PlaneGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, SphereGeometry, CircleGeometry, ShapeGeometry, Shape, BufferGeometry,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, PointsMaterial, SpriteMaterial, CanvasTexture, TextureLoader,
  SpotLight, PointLight, AmbientLight, HemisphereLight, DirectionalLight, PMREMGenerator, Fog, Color, Vector2, Vector3, Plane, Raycaster,
  ACESFilmicToneMapping, SRGBColorSpace, AdditiveBlending, DoubleSide, PCFSoftShadowMap, Float32BufferAttribute, MathUtils,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { loadCharacter, walkTo, turnTo } from "./character.js";

const NF = window.NF || {};
const root = document.documentElement;
const section = document.getElementById("studio");
const canvas = document.getElementById("studio-gl");
const ORANGE = new Color("#FF6A3D");
const BG = new Color("#0D0C0A");

const DESTS = {
  work: { url: "/work", tx: "curtain", title: "See our work", line: "Want to see what we've built?", screen: "THE SHOWROOM" },
  services: { url: "/services", tx: "door", title: "What we do", line: "Curious about what we do?", screen: "THE WORKSHOP" },
  process: { url: "/process", tx: "sweep", title: "How we work", line: "Let me show you how we work.", screen: "HOW WE WORK" },
  start: { url: "/start-project", tx: "lamp", title: "Start a project", line: "Have something in mind? Let's build it.", screen: "START A PROJECT" },
};
const ORDER = ["work", "services", "process", "start"];

if (section && canvas) {
  try { boot(); } catch (e) { console.error(e); root.classList.add("no-webgl"); }
}

function glowTex(inner = "rgba(255,200,170,1)", mid = "rgba(255,106,61,.5)") {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner); grd.addColorStop(0.3, mid); grd.addColorStop(1, "rgba(255,106,61,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  return t;
}

function boot() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const small = () => innerWidth < 760;
  const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
  const lite = small() || weak;

  const renderer = new WebGLRenderer({ canvas, antialias: !lite, powerPreference: "high-performance" });
  let dpr = Math.min(devicePixelRatio || 1, lite ? 1.5 : 2);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(BG, 1);
  if (!lite) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; }

  const scene = new Scene();
  scene.fog = new Fog(BG, 9, 22);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;
  pmrem.dispose();

  const camera = new PerspectiveCamera(35, 1, 0.1, 60);
  const camPos = new Vector3(), camLook = new Vector3(), camGoal = new Vector3(), lookGoal = new Vector3();

  /* ---------------- StudioEnvironment ---------------- */
  const floor = new Mesh(new PlaneGeometry(40, 40), new MeshStandardMaterial({ color: 0x0c0b0a, roughness: 0.55, metalness: 0.15, envMapIntensity: 0.25 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Back wall with vertical panel seams
  const wallTex = (() => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#121110"; g.fillRect(0, 0, 512, 256);
    for (let x = 0; x < 512; x += 32) { g.fillStyle = "rgba(244,239,230,.035)"; g.fillRect(x, 0, 1, 256); }
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
  })();
  const wall = new Mesh(new PlaneGeometry(40, 12), new MeshStandardMaterial({ map: wallTex, roughness: 0.9, metalness: 0.1 }));
  wall.position.set(0, 6, -4.2);
  wall.receiveShadow = true;
  scene.add(wall);

  // Faint orange light strips in the distance
  const stripMat = new MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0 });
  const strips = new Group();
  for (const x of [-7.5, -5.5, 6.5, 8.5]) {
    const s = new Mesh(new PlaneGeometry(0.05, 5.5), stripMat);
    s.position.set(x, 2.9, -4.15);
    strips.add(s);
  }
  const floorLine = new Mesh(new PlaneGeometry(30, 0.03), stripMat);
  floorLine.position.set(0, 0.02, -4.1);
  strips.add(floorLine);
  scene.add(strips);

  // Lights
  const ambient = new HemisphereLight(0x3a332c, 0x080706, 0);
  scene.add(ambient);
  const spot = new SpotLight(0xfff0e2, 0, 22, 0.55, 0.65, 1.2);
  spot.position.set(-0.6, 8.5, 4);
  spot.target.position.set(0, 0, 0.6);
  spot.castShadow = !lite;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0004;
  scene.add(spot, spot.target);
  const rim = new DirectionalLight(0x8ea0ff, 0);
  rim.position.set(5, 4, -3);
  scene.add(rim);
  const warm = new PointLight(ORANGE, 0, 9, 2);
  warm.position.set(0.6, 2.2, -2.2);
  scene.add(warm);

  // Volumetric cone of the spotlight
  const cone = new Mesh(
    new ConeGeometry(2.4, 8.6, 48, 1, true),
    new MeshBasicMaterial({ color: 0xfff2e6, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })
  );
  cone.position.set(-0.4, 4.3, 2.6);
  cone.rotation.x = 0.06;
  scene.add(cone);

  // Dust in the light
  const dustN = lite ? 70 : 240;
  const dustPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 6;
    dustPos[i * 3 + 1] = Math.random() * 5;
    dustPos[i * 3 + 2] = (Math.random() - 0.3) * 5;
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute("position", new Float32BufferAttribute(dustPos, 3));
  const glow = glowTex();
  const dust = new Points(dustGeo, new PointsMaterial({ size: 0.04, map: glow, color: 0xffd9c4, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
  scene.add(dust);

  /* ---------------- MainScreen ---------------- */
  const SW = 1024, SH = 576;
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = SW; screenCanvas.height = SH;
  const sg = screenCanvas.getContext("2d");
  const screenTex = new CanvasTexture(screenCanvas);
  screenTex.colorSpace = SRGBColorSpace;
  screenTex.anisotropy = 4;
  const logo = new Image();
  logo.src = "/mark-192.png";
  const screen = { power: 0, sweep: -1, near: 0, label: "", state: "off", flash: 0 };

  function drawScreen() {
    const g = sg;
    g.fillStyle = "#070605"; g.fillRect(0, 0, SW, SH);
    if (screen.power <= 0) { screenTex.needsUpdate = true; return; }
    g.globalAlpha = screen.power;
    // backdrop
    const bg = g.createRadialGradient(SW / 2, SH * 0.55, 20, SW / 2, SH * 0.55, SW * 0.7);
    bg.addColorStop(0, `rgba(255,106,61,${0.12 + screen.near * 0.35 + screen.flash * 0.6})`);
    bg.addColorStop(1, "rgba(13,12,10,1)");
    g.fillStyle = bg; g.fillRect(0, 0, SW, SH);
    // grid
    g.strokeStyle = "rgba(244,239,230,.05)"; g.lineWidth = 1;
    for (let x = 0; x <= SW; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, SH); g.stroke(); }
    for (let y = 0; y <= SH; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(SW, y); g.stroke(); }

    g.textAlign = "center";
    if (screen.state === "target") {
      g.fillStyle = "#FF6A3D";
      g.font = "600 26px Archivo, sans-serif";
      g.fillText(screen.near > 0.55 ? "RELEASE TO OPEN" : "BRING IT CLOSER", SW / 2, SH / 2 - 54);
      g.fillStyle = "#F4EFE6";
      g.font = "800 84px Archivo, sans-serif";
      g.fillText(screen.label, SW / 2, SH / 2 + 34);
    } else if (screen.state === "open") {
      g.fillStyle = "#F4EFE6";
      g.font = "800 96px Archivo, sans-serif";
      g.fillText(screen.label, SW / 2, SH / 2 + 30);
    } else {
      if (logo.complete && logo.naturalWidth) g.drawImage(logo, SW / 2 - 70, SH / 2 - 150, 140, 140);
      g.fillStyle = "#F4EFE6";
      g.font = "800 64px Archivo, sans-serif";
      g.fillText("NEXFORGE STUDIO", SW / 2, SH / 2 + 60);
      g.fillStyle = "#A39A8C";
      g.font = "500 22px Archivo, sans-serif";
      g.fillText(coarse ? "TAP AN OBJECT, OR DRAG IT HERE" : "DRAG AN OBJECT ONTO THIS SCREEN", SW / 2, SH / 2 + 110);
    }
    // light sweep across the logo
    if (screen.sweep >= 0 && screen.sweep <= 1) {
      const x = -300 + screen.sweep * (SW + 600);
      const sw = g.createLinearGradient(x - 160, 0, x + 160, 0);
      sw.addColorStop(0, "rgba(255,106,61,0)"); sw.addColorStop(0.5, "rgba(255,150,110,.45)"); sw.addColorStop(1, "rgba(255,106,61,0)");
      g.globalCompositeOperation = "lighter";
      g.fillStyle = sw; g.fillRect(0, 0, SW, SH);
      g.globalCompositeOperation = "source-over";
    }
    // scanlines
    g.fillStyle = "rgba(0,0,0,.18)";
    for (let y = 0; y < SH; y += 4) g.fillRect(0, y, SW, 1);
    g.globalAlpha = 1;
    screenTex.needsUpdate = true;
  }

  const screenGroup = new Group();
  const SCW = 5.4, SCH = SCW * (SH / SW);
  const panel = new Mesh(new PlaneGeometry(SCW, SCH), new MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  const frameMat = new MeshStandardMaterial({ color: 0x1b1917, metalness: 0.9, roughness: 0.25, emissive: ORANGE, emissiveIntensity: 0 });
  const bezel = new Mesh(new BoxGeometry(SCW + 0.22, SCH + 0.22, 0.12), frameMat);
  bezel.position.z = -0.07;
  bezel.castShadow = true;
  const halo = new Sprite(new SpriteMaterial({ map: glow, color: ORANGE, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
  halo.scale.set(SCW * 1.9, SCH * 2.2, 1);
  halo.position.z = -0.2;
  const stand = new Mesh(new BoxGeometry(0.18, 2, 0.18), frameMat);
  stand.position.set(0, -SCH / 2 - 0.9, -0.1);
  screenGroup.add(halo, bezel, panel, stand);
  scene.add(screenGroup);

  /* ---------------- InteractiveObjects ---------------- */
  const chrome = new MeshPhysicalMaterial({ color: 0xece6dc, metalness: 1, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.1 });
  const dark = new MeshPhysicalMaterial({ color: 0x24201d, metalness: 0.9, roughness: 0.3, clearcoat: 0.6 });
  const hot = new MeshStandardMaterial({ color: 0x2a0d04, emissive: ORANGE, emissiveIntensity: 1.6, roughness: 0.4 });
  const loader = new TextureLoader();

  function makeWork() {
    const g = new Group();
    const glass = new Mesh(new BoxGeometry(1.15, 0.78, 0.05), new MeshPhysicalMaterial({ color: 0x9fb2c8, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.18, clearcoat: 1 }));
    const rim = new Mesh(new BoxGeometry(1.2, 0.83, 0.03), chrome);
    rim.position.z = -0.03;
    rim.scale.set(1, 1, 1);
    const shots = ["/shot-sanskriti-mobile.jpg", "/shot-vaishnavi-mobile.jpg", "/shot-astrodisha-mobile.jpg"];
    shots.forEach((src, i) => {
      const tex = loader.load(src);
      tex.colorSpace = SRGBColorSpace;
      const p = new Mesh(new PlaneGeometry(0.3, 0.52), new MeshBasicMaterial({ map: tex, toneMapped: false }));
      p.position.set((i - 1) * 0.34, 0, 0.05 + (i === 1 ? 0.08 : 0));
      p.rotation.y = (1 - i) * 0.18;
      g.add(p);
    });
    const inner = new Mesh(new PlaneGeometry(1.12, 0.75), new MeshBasicMaterial({ color: 0x0d0c0a }));
    inner.position.z = -0.01;
    g.add(rim, inner, glass);
    glass.position.z = 0.12;
    return g;
  }
  function makeToolbox() {
    const g = new Group();
    const body = new Mesh(new BoxGeometry(0.9, 0.42, 0.46), dark);
    const band = new Mesh(new BoxGeometry(0.92, 0.06, 0.48), hot);
    band.position.y = 0.12;
    const lid = new Mesh(new BoxGeometry(0.92, 0.07, 0.48), chrome);
    lid.position.set(0, 0.26, -0.18);
    lid.rotation.x = -0.9;
    lid.geometry.translate(0, 0, 0.22);
    const pen = new Mesh(new CylinderGeometry(0.03, 0.03, 0.55, 12), chrome);
    pen.position.set(-0.22, 0.34, 0.02); pen.rotation.z = 0.35;
    const brush = new Mesh(new ConeGeometry(0.06, 0.22, 16), hot);
    brush.position.set(0.05, 0.36, 0.04); brush.rotation.z = -0.2;
    const ruler = new Mesh(new BoxGeometry(0.06, 0.5, 0.02), chrome);
    ruler.position.set(0.25, 0.32, 0); ruler.rotation.z = -0.4;
    for (const m of [body, lid]) m.castShadow = true;
    g.add(body, band, lid, pen, brush, ruler);
    return g;
  }
  function makeProcess() {
    const g = new Group();
    const ring = new Mesh(new TorusGeometry(0.46, 0.045, 16, 80), chrome);
    const ring2 = new Mesh(new TorusGeometry(0.33, 0.02, 12, 60), dark);
    const hub = new Mesh(new CylinderGeometry(0.12, 0.12, 0.1, 6), dark);
    hub.rotation.x = Math.PI / 2;
    g.add(ring, ring2, hub);
    const nodes = [];
    for (let i = 0; i < 4; i++) {
      const m = new Mesh(new SphereGeometry(0.08, 20, 16), new MeshStandardMaterial({ color: 0x2a0d04, emissive: ORANGE, emissiveIntensity: 0.2, roughness: 0.3 }));
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      m.position.set(Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0);
      nodes.push(m); g.add(m);
    }
    g.userData.nodes = nodes;
    g.userData.spin = ring;
    return g;
  }
  function makeEnvelope() {
    const g = new Group();
    const mat = new MeshStandardMaterial({ color: 0xff6a3d, emissive: ORANGE, emissiveIntensity: 0.35, roughness: 0.55 });
    const body = new Mesh(new BoxGeometry(0.88, 0.56, 0.04), mat);
    const flapShape = new Shape();
    flapShape.moveTo(-0.44, 0.28); flapShape.lineTo(0.44, 0.28); flapShape.lineTo(0, -0.04); flapShape.lineTo(-0.44, 0.28);
    const flap = new Mesh(new ShapeGeometry(flapShape), new MeshStandardMaterial({ color: 0xd9502a, emissive: ORANGE, emissiveIntensity: 0.2, roughness: 0.5, side: DoubleSide }));
    flap.position.z = 0.025;
    const seal = new Mesh(new CylinderGeometry(0.08, 0.08, 0.02, 32), chrome);
    seal.rotation.x = Math.PI / 2; seal.position.set(0, -0.02, 0.04);
    const g2 = new Sprite(new SpriteMaterial({ map: glow, color: ORANGE, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false }));
    g2.scale.set(1.7, 1.3, 1); g2.position.z = -0.1;
    body.castShadow = true;
    g.add(g2, body, flap, seal);
    return g;
  }

  const makers = { work: makeWork, services: makeToolbox, process: makeProcess, start: makeEnvelope };
  const objects = ORDER.map((key, i) => {
    const mesh = makers[key]();
    const holder = new Group();
    holder.add(mesh);
    // floor glow under each object
    const pad = new Mesh(new CircleGeometry(0.45, 40), new MeshBasicMaterial({ map: glow, color: ORANGE, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
    pad.rotation.x = -Math.PI / 2;
    scene.add(pad);
    const hit = new Mesh(new SphereGeometry(0.62, 12, 8), new MeshBasicMaterial({ visible: false }));
    holder.add(hit);
    holder.scale.setScalar(0.001);
    scene.add(holder);
    return {
      key, i, holder, mesh, pad, hit,
      home: new Vector3(), pos: new Vector3(), vel: new Vector3(), target: new Vector3(),
      hover: 0, hoverT: 0, appear: 0, appearT: 0, grabbed: false, entering: false,
      label: document.querySelector(`.dest[data-dest="${key}"]`),
    };
  });
  const hitList = objects.map((o) => o.hit);

  /* ---------------- WelcomeCharacter ---------------- */
  let guide = null;
  const guideSpot = new Vector3();
  const blob = new Mesh(new CircleGeometry(0.55, 32), new MeshBasicMaterial({ map: glowTex("rgba(0,0,0,.65)", "rgba(0,0,0,.35)"), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.01;
  blob.visible = false;
  scene.add(blob);

  /* ---------------- DialogueSystem ---------------- */
  const say = section.querySelector(".studio-say");
  const sayText = say && say.querySelector("span");
  let sayTimer = 0, sayFor = 0;
  function speak(text, hold = 3.2) {
    if (!say) return;
    sayText.textContent = text;
    say.classList.add("on");
    sayFor = hold; sayTimer = 0;
    NF.audio && NF.audio.play("blip");
  }
  function quiet() { if (say) say.classList.remove("on"); sayFor = 0; }

  /* ---------------- Layout (responsive) ---------------- */
  let portrait = false;
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const a = w / h;
    camera.aspect = a;
    portrait = a < 0.85;
    section.classList.toggle("is-portrait", portrait);
    if (portrait) {
      camera.fov = 42;
      const zoom = Math.max(0, 0.56 - a) * 10;
      camGoal.set(0, 2.15, 12.6 + zoom);
      lookGoal.set(0, 2.05, 0);
      screenGroup.position.set(0, 3.75, -3);
      screenGroup.scale.setScalar(0.66);
      guideSpot.set(-1.2, 0, 0.5);
      const pts = [[0.45, 2.1], [1.4, 2.1], [0.45, 1.1], [1.4, 1.1]];
      objects.forEach((o, i) => o.home.set(pts[i][0], pts[i][1], 2.2));
      objects.forEach((o) => (o.baseScale = 0.95));
    } else {
      camera.fov = 34;
      const wide = MathUtils.clamp((a - 0.85) / 1.0, 0, 1);
      camGoal.set(0.5, 1.5, 8.6 - wide * 1.2);
      lookGoal.set(0.5, 1.55, 0);
      screenGroup.position.set(1.45, 2.7, -3);
      screenGroup.scale.setScalar(0.7 + wide * 0.06);
      guideSpot.set(-1.35 - wide * 0.45, 0, 0.2);
      const xs = [0, 1.05, 2.1, 3.15].map((x) => x * (0.72 + wide * 0.28));
      objects.forEach((o, i) => o.home.set(xs[i], 0.95 + (i % 2) * 0.14, 1.7));
      objects.forEach((o) => (o.baseScale = 0.85));
    }
    objects.forEach((o) => { if (!o.grabbed && !o.entering) o.pos.copy(o.home); o.target.copy(o.home); });
    if (!entering) { camPos.copy(camGoal); camLook.copy(lookGoal); }
    camera.updateProjectionMatrix();
    if (guide && phase !== "walk") guide.root.position.copy(guideSpot);
    blob.position.set(guideSpot.x, 0.01, guideSpot.z);
  }

  /* ---------------- Intro timeline ---------------- */
  const seen = sessionStorage.getItem("nf_intro") === "done";
  const skipBtn = section.querySelector(".skip-intro");
  let phase = "dark"; // dark -> lights -> walk -> greet -> ready
  let clock = 0, lights = 0, lightsGoal = 0;
  const greetTimers = [];
  function at(sec, fn) { greetTimers.push({ sec, fn, done: false }); }

  function finishIntro(instant) {
    sessionStorage.setItem("nf_intro", "done");
    if (skipBtn) skipBtn.hidden = true;
    lightsGoal = 1;
    if (instant) lights = 1;
    screen.power = 1; screen.state = "idle"; drawScreen();
    objects.forEach((o, i) => { o.appearT = 1; if (instant) o.appear = 1; });
    if (guide) {
      walking = null;
      guide.root.position.copy(guideSpot);
      guide.root.rotation.y = 0.35;
      guide.setBase("Idle", instant ? 0 : 0.3);
      guide.look.on = true;
    }
    phase = "ready";
    section.classList.add("studio-ready");
    greetTimers.forEach((t) => (t.done = true));
  }

  let walking = null;
  function startIntro() {
    phase = "lights";
    section.classList.add("studio-intro");
    at(0.5, () => { lightsGoal = 1; NF.audio && NF.audio.play("power"); });
    at(1.0, () => { screen.power = 0.01; screen.state = "idle"; screen.sweep = 0; });
    at(1.5, () => {
      if (!guide) return;
      phase = "walk";
      guide.root.visible = true;
      walking = walkTo(guide, new Vector3(guideSpot.x - (portrait ? 3.2 : 4.2), 0, guideSpot.z), guideSpot, 1.45);
    });
    at(3.0, () => {});
    at(3.5, () => { if (guide) { guide.gesture("Wave"); speak("Hey! Welcome to NexForge.", 2.2); } });
    at(5.1, () => {
      phase = "ready";
      section.classList.add("studio-ready");
      speak("What would you like to explore?", 4);
      objects.forEach((o) => (o.appearT = 1));
      if (guide) guide.look.on = true;
      sessionStorage.setItem("nf_intro", "done");
      if (skipBtn) skipBtn.hidden = true;
    });
  }
  if (skipBtn) skipBtn.addEventListener("click", () => { finishIntro(false); quiet(); });

  /* ---------------- DragController ---------------- */
  const ray = new Raycaster();
  const ndc = new Vector2();
  const dragPlane = new Plane();
  const hitPoint = new Vector3();
  const screenCenter = new Vector3();
  let hovered = null, grabbed = null, downAt = null, downTime = 0, moved = 0;
  const pointer = { x: 0, y: 0, inside: false };
  const cursor = document.querySelector(".cursor");

  function setNdc(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    pointer.x = ndc.x; pointer.y = ndc.y;
  }
  function pick() {
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(hitList, false);
    if (!hits.length) return null;
    return objects.find((o) => o.hit === hits[0].object) || null;
  }
  function setHover(o) {
    if (hovered === o) return;
    if (hovered && hovered.label) hovered.label.classList.remove("hot");
    hovered = o;
    if (o) {
      if (o.label) o.label.classList.add("hot");
      NF.audio && NF.audio.play("tick");
      if (phase === "ready" && !o.introduced && sayFor <= 0.5) { o.introduced = true; speak(DESTS[o.key].line, 2.6); }
    }
    cursorState();
  }
  function cursorState() {
    canvas.style.cursor = grabbed ? "grabbing" : hovered ? "grab" : "default";
    if (cursor) { cursor.classList.toggle("is-grab", !!hovered && !grabbed); cursor.classList.toggle("is-grabbing", !!grabbed); }
  }

  canvas.addEventListener("pointermove", (e) => {
    setNdc(e);
    pointer.inside = true;
    if (phase !== "ready" || entering) return;
    if (grabbed) {
      if (downAt) moved = Math.max(moved, Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y));
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(dragPlane, hitPoint)) grabbed.target.copy(hitPoint);
      return;
    }
    if (e.pointerType === "mouse") setHover(pick());
  });
  canvas.addEventListener("pointerleave", () => { pointer.inside = false; if (!grabbed) setHover(null); });
  canvas.addEventListener("pointerdown", (e) => {
    if (phase !== "ready" || entering) return;
    setNdc(e);
    const o = pick();
    if (!o) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    grabbed = o; o.grabbed = true; downAt = { x: e.clientX, y: e.clientY }; downTime = performance.now(); moved = 0;
    hovered = o;
    camera.getWorldDirection(hitPoint);
    dragPlane.setFromNormalAndCoplanarPoint(hitPoint.negate(), o.pos);
    o.target.copy(o.pos);
    NF.audio && NF.audio.play("grab");
    if (o.label) o.label.classList.add("hot");
    screen.state = "target"; screen.label = DESTS[o.key].screen; drawScreen();
    cursorState();
  });
  const release = (e) => {
    if (!grabbed) return;
    const o = grabbed;
    grabbed = null; o.grabbed = false;
    const tap = moved < 8 && performance.now() - downTime < 450;
    if (tap || screen.near > 0.5) enter(o.key);
    else {
      o.target.copy(o.home);
      screen.state = "idle"; drawScreen();
      NF.audio && NF.audio.play("drop");
      if (e && e.pointerType !== "mouse") setHover(null);
    }
    cursorState();
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  // Labels: keyboard and tap path to the exact same transition
  objects.forEach((o) => {
    if (!o.label) return;
    o.label.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      if (phase !== "ready") finishIntro(true);
      enter(o.key);
    });
    o.label.addEventListener("pointerenter", () => setHover(o));
    o.label.addEventListener("pointerleave", () => setHover(null));
    o.label.addEventListener("focus", () => setHover(o));
    o.label.addEventListener("blur", () => setHover(null));
  });

  /* ---------------- Screen activation + cinematic exit ---------------- */
  let entering = null, enterT = 0;
  function enter(key) {
    if (entering) return;
    const d = DESTS[key];
    const o = objects.find((x) => x.key === key);
    entering = { key, o };
    enterT = 0;
    o.entering = true;
    screen.state = "open"; screen.label = d.screen; screen.flash = 0;
    drawScreen();
    quiet();
    if (guide) guide.gesture("ThumbsUp");
    NF.audio && NF.audio.play("whoosh");
    sessionStorage.setItem("nf_intro", "done");
    if (reduce) { NF.go ? NF.go(d.url, d.tx, true) : location.assign(d.url); }
  }

  /* ---------------- Loop ---------------- */
  let last = 0, raf = 0, running = false, visible = true, t = 0;
  let frames = 0, sampleStart = 0, adapted = false;
  const tmp = new Vector3(), proj = new Vector3();

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
    last = now;
    t += dt;
    clock += dt;
    tick(dt);
    renderer.render(scene, camera);
    placeLabels();
    if (!adapted) {
      if (!sampleStart) sampleStart = now;
      frames++;
      if (now - sampleStart > 2500) {
        adapted = true;
        if (frames / ((now - sampleStart) / 1000) < 38 && dpr > 1) { dpr = 1; renderer.setPixelRatio(1); layout(); }
      }
    }
  }

  function tick(dt) {
    // intro timers
    for (const tm of greetTimers) if (!tm.done && clock >= tm.sec) { tm.done = true; tm.fn(); }
    if (walking && walking.step(dt)) {
      walking = null;
      guide.setBase("Idle", 0.4);
      phase = phase === "walk" ? "greet" : phase;
    }
    if (guide && !walking && (phase === "greet" || phase === "ready")) {
      const faceY = phase === "ready" ? (portrait ? 0.25 : 0.35) : 0;
      turnTo(guide, faceY, dt, 4);
    }

    // lights
    lights += (lightsGoal - lights) * Math.min(1, dt * 1.6);
    spot.intensity = lights * 70;
    ambient.intensity = lights * 0.9;
    rim.intensity = lights * 1.1;
    cone.material.opacity = lights * 0.018;
    dust.material.opacity = lights * 0.55;
    stripMat.opacity = 0.25 + lights * 0.35;
    warm.intensity = screen.power * (5 + screen.near * 22 + screen.flash * 40);

    // screen
    let redraw = false;
    if (screen.power > 0 && screen.power < 1) { screen.power = Math.min(1, screen.power + dt * 1.6); redraw = true; }
    if (screen.sweep >= 0) { screen.sweep += dt * 0.7; redraw = true; if (screen.sweep > 1.05) screen.sweep = -1; }

    // proximity of the grabbed object to the screen (in screen space)
    let near = 0;
    if (grabbed) {
      panel.getWorldPosition(screenCenter);
      proj.copy(grabbed.pos).project(camera);
      tmp.copy(screenCenter).project(camera);
      const dx = (proj.x - tmp.x) * camera.aspect, dy = proj.y - tmp.y;
      const dist = Math.hypot(dx, dy);
      near = MathUtils.clamp(1 - (dist - 0.15) / 0.75, 0, 1);
      // magnetic pull
      if (near > 0.35) grabbed.target.lerp(screenCenter, (near - 0.35) * 0.08);
    }
    const prevNear = screen.near;
    screen.near += (near - screen.near) * Math.min(1, dt * 8);
    if (Math.abs(prevNear - screen.near) > 0.01) redraw = true;
    if (near > 0.55 && prevNear <= 0.55) NF.audio && NF.audio.play("lock");
    frameMat.emissiveIntensity = screen.near * 2.2 + screen.flash * 3;
    halo.material.opacity = screen.power * (0.12 + screen.near * 0.5 + screen.flash);

    // objects
    objects.forEach((o, i) => {
      o.appear += (o.appearT - o.appear) * Math.min(1, dt * (3 + i * 0.4));
      const want = o === hovered || o.grabbed ? 1 : 0;
      o.hover += (want - o.hover) * Math.min(1, dt * 8);
      if (!o.grabbed && !o.entering) o.target.copy(o.home);
      // spring follow
      const k = o.grabbed ? 18 : 9, damp = o.grabbed ? 0.72 : 0.8;
      tmp.subVectors(o.target, o.pos).multiplyScalar(k * dt);
      o.vel.add(tmp).multiplyScalar(damp);
      o.pos.add(o.vel);
      const bob = reduce ? 0 : Math.sin(t * 1.3 + i * 1.7) * 0.06 * (1 - o.hover * 0.5);
      o.holder.position.set(o.pos.x, o.pos.y + bob + o.hover * 0.12, o.pos.z);
      const s = Math.max(0.001, o.appear * (o.baseScale || 1) * (1 + o.hover * 0.12));
      o.holder.scale.setScalar(o.entering ? o.holder.scale.x : s);
      // idle rotation + tilt from velocity
      o.mesh.rotation.y = reduce ? 0.2 : Math.sin(t * 0.6 + i) * 0.35 + o.vel.x * 2.5;
      o.mesh.rotation.x = -o.vel.y * 2.5;
      o.mesh.rotation.z = -o.vel.x * 3;
      if (o.key === "process") {
        o.mesh.userData.spin.rotation.z = t * 0.8;
        o.mesh.userData.nodes.forEach((n, j) => (n.material.emissiveIntensity = 0.2 + Math.max(0, Math.sin(t * 2 - j * 1.2)) * 2.2));
      }
      o.pad.position.set(o.pos.x, 0.012, o.pos.z);
      o.pad.material.opacity = o.appear * (0.18 + o.hover * 0.5) * (o.grabbed ? 0.3 : 1);
      o.pad.scale.setScalar(1 + o.hover * 0.3);
    });

    // enter transition: object flies into the screen, camera pushes into the screen
    if (entering) {
      enterT += dt;
      const o = entering.o;
      panel.getWorldPosition(screenCenter);
      o.target.copy(screenCenter);
      o.pos.lerp(screenCenter, Math.min(1, dt * 6));
      o.holder.scale.multiplyScalar(Math.max(0.6, 1 - dt * 3));
      if (enterT > 0.35) {
        screen.flash = Math.min(1, screen.flash + dt * 1.6);
        redraw = true;
        camGoal.lerpVectors(camGoal, tmp.set(screenCenter.x, screenCenter.y, screenCenter.z + 1.6), Math.min(1, dt * 2.2));
        lookGoal.lerp(screenCenter, Math.min(1, dt * 3));
      }
      if (enterT > 0.75 && !entering.left) {
        entering.left = true;
        const d = DESTS[entering.key];
        if (NF.go) NF.go(d.url, d.tx); else location.assign(d.url);
      }
    }

    // camera with gentle parallax
    const par = reduce || entering ? 0 : 1;
    camPos.lerp(camGoal, Math.min(1, dt * (entering ? 3 : 2)));
    camLook.lerp(lookGoal, Math.min(1, dt * 3));
    camera.position.set(camPos.x + pointer.x * 0.35 * par, camPos.y + pointer.y * 0.18 * par, camPos.z);
    camera.lookAt(camLook);

    // guide
    if (guide) {
      guide.look.tx = MathUtils.clamp(pointer.x * 0.8 - 0.1, -0.7, 0.7);
      guide.look.ty = MathUtils.clamp(-pointer.y * 0.5, -0.4, 0.3);
      guide.update(dt, t);
    }

    // dialogue timing
    if (sayFor > 0) { sayTimer += dt; if (sayTimer > sayFor) quiet(); }
    if (redraw) drawScreen();
  }

  // HTML overlays follow their 3D anchors
  function placeLabels() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    objects.forEach((o) => {
      if (!o.label) return;
      if (portrait) { o.label.style.transform = ""; o.label.style.opacity = ""; return; }
      proj.copy(o.holder.position);
      proj.y -= portrait ? 0.5 : 0.62;
      proj.project(camera);
      const x = (proj.x * 0.5 + 0.5) * w, y = (-proj.y * 0.5 + 0.5) * h;
      o.label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, 0)`;
      o.label.style.opacity = o.entering ? 0 : Math.min(1, o.appear * 1.4).toFixed(2);
    });
    if (guide && say) {
      proj.copy(guide.headPosition());
      proj.y += 0.55;
      proj.project(camera);
      const x = (proj.x * 0.5 + 0.5) * w, y = (-proj.y * 0.5 + 0.5) * h;
      say.style.transform = `translate3d(${Math.max(12, x - 40).toFixed(1)}px, ${y.toFixed(1)}px, 0) translateY(-100%)`;
    }
  }

  function play() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  new ResizeObserver(() => { layout(); if (!running) { renderer.render(scene, camera); placeLabels(); } }).observe(canvas);
  layout();
  drawScreen();
  root.classList.add("studio-live");

  // Character loads progressively; the studio is usable before it arrives.
  const guideReady = loadCharacter("/models/guide.glb", { shadows: !lite })
    .then((g) => {
      guide = g;
      g.root.visible = phase === "walk" || phase === "greet" || (phase === "lights" && clock > 1.5);
      g.root.position.copy(guideSpot);
      g.setBase("Idle", 0);
      scene.add(g.root);
      blob.visible = lite;
      if (phase === "ready") { g.root.visible = true; g.root.rotation.y = 0.35; g.look.on = true; }
      return g;
    })
    .catch(() => null);

  new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible && !document.hidden ? play() : stop(); }).observe(section);
  document.addEventListener("visibilitychange", () => { document.hidden || !visible ? stop() : play(); });
  // Returning from a destination with the back button: reset the exit state
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    entering = null;
    objects.forEach((o) => { o.entering = false; o.pos.copy(o.home); o.target.copy(o.home); o.holder.scale.setScalar(1); });
    screen.state = "idle"; screen.flash = 0; screen.near = 0; drawScreen();
    layout();
  });

  if (reduce || seen) {
    guideReady.then(() => finishIntro(true));
    finishIntro(true);
    if (seen && !reduce) setTimeout(() => speak("What would you like to explore?", 3), 600);
  } else {
    // give the character up to 2.5s to load; the intro runs either way
    Promise.race([guideReady, new Promise((r) => setTimeout(r, 2500))]).then(() => {
      if (guide) guide.root.visible = false;
      clock = 0;
      startIntro();
    });
  }
  play();

  // Small API for tests and the nav
  window.NFStudio = { enter, skip: () => finishIntro(true) };
  document.fonts && document.fonts.ready.then(drawScreen);
  logo.onload = drawScreen;
}
