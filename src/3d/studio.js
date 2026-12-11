// SceneManager for the NexForge studio (home page).
// StudioEnvironment + MainScreen + InteractiveObjects (on matching plinths) + DragController
// + CharacterController + dialogue + the screen-expand transition out, and the pull-back on return.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Sprite,
  PlaneGeometry, BoxGeometry, CylinderGeometry, TorusGeometry, SphereGeometry, CircleGeometry, ExtrudeGeometry, Shape, ShapeGeometry,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, SpriteMaterial, CanvasTexture, TextureLoader,
  SpotLight, PointLight, HemisphereLight, DirectionalLight, RectAreaLight, PMREMGenerator, Fog, Color, Vector2, Vector3, Plane, Raycaster,
  ACESFilmicToneMapping, SRGBColorSpace, AdditiveBlending, DoubleSide, PCFSoftShadowMap, MathUtils,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { loadCharacter, walkTo, turnTo } from "./character.js";

const NF = window.NF || {};
const root = document.documentElement;
const section = document.getElementById("studio");
const canvas = document.getElementById("studio-gl");
const ORANGE = new Color("#FF6A3D");
const BG = new Color("#11100F");

const DESTS = {
  work: { url: "/work", tx: "curtain", line: "Want to see what we've built?", screen: "THE SHOWROOM", sub: "See our work" },
  services: { url: "/services", tx: "door", line: "Here's everything we make.", screen: "THE WORKSHOP", sub: "What we do" },
  process: { url: "/process", tx: "sweep", line: "Four stages. No surprises.", screen: "FOUR STAGES", sub: "How we work" },
  start: { url: "/start-project", tx: "envelope", line: "Have something in mind? Let's build it.", screen: "THE PROJECT DESK", sub: "Start a project" },
};
const ORDER = ["work", "services", "process", "start"];

if (section && canvas) {
  try { boot(); } catch (e) { console.error(e); root.classList.add("no-webgl"); }
}

function glowTex(inner = "rgba(255,200,170,1)", mid = "rgba(255,106,61,.5)", outer = "rgba(255,106,61,0)") {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner); grd.addColorStop(0.35, mid); grd.addColorStop(1, outer);
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  return t;
}

function boot() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
  const lite = innerWidth < 760 || weak;

  const renderer = new WebGLRenderer({ canvas, antialias: !lite || devicePixelRatio < 2, powerPreference: "high-performance" });
  let dpr = Math.min(devicePixelRatio || 1, lite ? 1.6 : 2);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(BG, 1);
  if (!lite) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; }

  const scene = new Scene();
  scene.fog = new Fog(BG, 11, 26);
  const pmrem = new PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.28;
  pmrem.dispose();

  const camera = new PerspectiveCamera(34, 1, 0.1, 60);
  const camPos = new Vector3(), camLook = new Vector3(), camGoal = new Vector3(), lookGoal = new Vector3();

  /* ---------------- Materials: one language for the whole room ---------------- */
  const M = {
    ivory: new MeshPhysicalMaterial({ color: 0xede7dc, roughness: 0.46, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.45 }),
    graphite: new MeshStandardMaterial({ color: 0x1f1d1b, roughness: 0.34, metalness: 0.7 }),
    stone: new MeshStandardMaterial({ color: 0x2a2725, roughness: 0.62, metalness: 0.12 }),
    brass: new MeshStandardMaterial({ color: 0xb59674, roughness: 0.3, metalness: 0.92 }),
    orange: new MeshStandardMaterial({ color: 0xff6a3d, emissive: ORANGE, emissiveIntensity: 0.18, roughness: 0.42, metalness: 0.1 }),
    glowLine: new MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0 }),
  };

  /* ---------------- StudioEnvironment ---------------- */
  const floor = new Mesh(new PlaneGeometry(60, 60), new MeshStandardMaterial({ color: 0x0e0d0c, roughness: 0.36, metalness: 0.35, envMapIntensity: 0.18 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Back wall with architectural vertical fins that catch the grazing light
  const wall = new Mesh(new PlaneGeometry(60, 14), new MeshStandardMaterial({ color: 0x141312, roughness: 0.85, metalness: 0.05 }));
  wall.position.set(0, 7, -5);
  wall.receiveShadow = true;
  scene.add(wall);
  const finCount = 46;
  const fins = new InstancedMesh(new BoxGeometry(0.12, 9, 0.34), new MeshStandardMaterial({ color: 0x1d1b19, roughness: 0.55, metalness: 0.35 }), finCount);
  const dummy = new Object3D();
  for (let i = 0; i < finCount; i++) {
    dummy.position.set(-17 + i * 0.74, 4.5, -4.82);
    dummy.updateMatrix();
    fins.setMatrixAt(i, dummy.matrix);
  }
  fins.receiveShadow = true;
  scene.add(fins);
  // a single warm line where wall meets floor
  const baseLine = new Mesh(new PlaneGeometry(60, 0.025), M.glowLine);
  baseLine.position.set(0, 0.03, -4.6);
  scene.add(baseLine);

  // Architectural N: the studio mark as a sculpture
  const nSculpt = (() => {
    const g = new Group();
    const s = new Shape();
    // N built from three slabs, as one outline
    const W = 2.2, H = 3.4, T = 0.5;
    s.moveTo(0, 0); s.lineTo(T, 0); s.lineTo(T, H - 1.1); s.lineTo(W - T, 0); s.lineTo(W, 0); s.lineTo(W, H); s.lineTo(W - T, H);
    s.lineTo(W - T, 1.1); s.lineTo(T, H); s.lineTo(0, H); s.lineTo(0, 0);
    const geo = new ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
    geo.translate(-W / 2, 0, -0.21);
    const n = new Mesh(geo, M.brass);
    n.castShadow = true; n.receiveShadow = true;
    const edge = new Mesh(new BoxGeometry(W + 0.1, 0.03, 0.46), M.orange);
    edge.position.y = 0.015;
    const base = new Mesh(new BoxGeometry(W + 0.6, 0.18, 1.0), M.stone);
    base.position.y = -0.09; base.receiveShadow = true;
    g.add(base, n, edge);
    return g;
  })();
  nSculpt.rotation.y = 0.5;
  scene.add(nSculpt);

  // Lights
  const hemi = new HemisphereLight(0x8a8178, 0x0a0908, 0);
  scene.add(hemi);
  const key = new SpotLight(0xfff2e4, 0, 26, 0.6, 0.7, 1.3);
  key.position.set(-1.2, 9, 5.5);
  key.target.position.set(0, 0, 0.4);
  key.castShadow = !lite;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const rimL = new DirectionalLight(0xffb48f, 0);
  rimL.position.set(-6, 4, -4);
  const rimR = new DirectionalLight(0xc9d2e0, 0);
  rimR.position.set(6, 5, -3);
  scene.add(rimL, rimR);
  const screenSpill = new PointLight(ORANGE, 0, 10, 1.8);
  scene.add(screenSpill);
  const fill = new PointLight(0xfff0e0, 0, 9, 2);
  fill.position.set(0, 2.6, 5);
  scene.add(fill);

  // Soft cone of the key light, barely there
  const glow = glowTex();

  /* ---------------- MainScreen ---------------- */
  const SW = 1280, SH = 720;
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = SW; screenCanvas.height = SH;
  const sg = screenCanvas.getContext("2d");
  const screenTex = new CanvasTexture(screenCanvas);
  screenTex.colorSpace = SRGBColorSpace;
  screenTex.anisotropy = 4;
  const logo = new Image();
  logo.src = "/mark-192.png";
  const screen = { power: 0, sweep: -1, near: 0, label: "", sub: "", state: "off", flash: 0 };

  function drawScreen() {
    const g = sg;
    g.globalAlpha = 1;
    g.fillStyle = "#0b0a09"; g.fillRect(0, 0, SW, SH);
    if (screen.power <= 0) { screenTex.needsUpdate = true; return; }
    g.globalAlpha = screen.power;
    const bg = g.createRadialGradient(SW / 2, SH * 0.6, 30, SW / 2, SH * 0.6, SW * 0.75);
    bg.addColorStop(0, `rgba(255,106,61,${0.1 + screen.near * 0.35 + screen.flash * 0.5})`);
    bg.addColorStop(0.55, "rgba(27,26,25,1)");
    bg.addColorStop(1, "rgba(17,16,15,1)");
    g.fillStyle = bg; g.fillRect(0, 0, SW, SH);
    // fine architectural grid
    g.strokeStyle = "rgba(244,239,230,.045)"; g.lineWidth = 1;
    for (let x = 0; x <= SW; x += 64) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, SH); g.stroke(); }
    for (let y = 0; y <= SH; y += 64) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(SW, y + 0.5); g.stroke(); }
    // corner marks
    g.strokeStyle = "rgba(244,239,230,.35)"; g.lineWidth = 2;
    for (const [x, y, dx, dy] of [[40, 40, 1, 1], [SW - 40, 40, -1, 1], [40, SH - 40, 1, -1], [SW - 40, SH - 40, -1, -1]]) {
      g.beginPath(); g.moveTo(x, y + dy * 26); g.lineTo(x, y); g.lineTo(x + dx * 26, y); g.stroke();
    }

    g.textAlign = "center";
    if (screen.state === "target" || screen.state === "open") {
      g.fillStyle = "#FF6A3D";
      g.font = "600 28px Archivo, sans-serif";
      const top = screen.state === "open" ? screen.sub.toUpperCase() : screen.near > 0.55 ? "RELEASE TO OPEN" : "BRING IT TO THE SCREEN";
      g.fillText(top.split("").join(String.fromCharCode(8202)), SW / 2, SH / 2 - 70);
      g.fillStyle = "#F4EFE6";
      g.font = "800 112px Archivo, sans-serif";
      g.fillText(screen.label, SW / 2, SH / 2 + 50);
    } else {
      if (logo.complete && logo.naturalWidth) g.drawImage(logo, SW / 2 - 78, SH / 2 - 190, 156, 156);
      g.fillStyle = "#F4EFE6";
      g.font = "800 84px Archivo, sans-serif";
      g.fillText("NEXFORGE STUDIO", SW / 2, SH / 2 + 66);
      g.fillStyle = "#A8A49E";
      g.font = "500 26px Archivo, sans-serif";
      g.fillText(coarse ? "TAP AN OBJECT TO OPEN IT HERE" : "DRAG AN OBJECT ONTO THIS SCREEN", SW / 2, SH / 2 + 124);
    }
    if (screen.sweep >= 0 && screen.sweep <= 1) {
      const x = -320 + screen.sweep * (SW + 640);
      const sw = g.createLinearGradient(x - 180, 0, x + 180, 0);
      sw.addColorStop(0, "rgba(255,180,150,0)"); sw.addColorStop(0.5, "rgba(255,200,170,.32)"); sw.addColorStop(1, "rgba(255,180,150,0)");
      g.globalCompositeOperation = "lighter";
      g.fillStyle = sw; g.fillRect(0, 0, SW, SH);
      g.globalCompositeOperation = "source-over";
    }
    g.globalAlpha = 1;
    screenTex.needsUpdate = true;
  }

  const screenGroup = new Group();
  const SCW = 5.6, SCH = SCW * (SH / SW);
  const panel = new Mesh(new PlaneGeometry(SCW, SCH), new MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  const frameMat = new MeshStandardMaterial({ color: 0x1b1a19, metalness: 0.85, roughness: 0.28, emissive: ORANGE, emissiveIntensity: 0 });
  const bezel = new Mesh(new BoxGeometry(SCW + 0.14, SCH + 0.14, 0.1), frameMat);
  bezel.position.z = -0.06;
  bezel.castShadow = true;
  const trim = new Mesh(new BoxGeometry(SCW + 0.2, 0.025, 0.12), M.brass);
  trim.position.set(0, -SCH / 2 - 0.085, -0.05);
  const halo = new Sprite(new SpriteMaterial({ map: glow, color: ORANGE, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
  halo.scale.set(SCW * 1.7, SCH * 2.1, 1);
  halo.position.z = -0.25;
  screenGroup.add(halo, bezel, trim, panel);
  scene.add(screenGroup);

  /* ---------------- InteractiveObjects: four pieces of one set ---------------- */
  const loader = new TextureLoader();
  function makeWork() {
    // miniature gallery: three ivory frames with real project screens on a stone slab
    const g = new Group();
    const slab = new Mesh(new BoxGeometry(0.9, 0.05, 0.36), M.stone);
    slab.position.y = -0.24;
    g.add(slab);
    ["/shot-sanskriti-mobile.jpg", "/shot-vaishnavi-mobile.jpg", "/shot-astrodisha-mobile.jpg"].forEach((src, i) => {
      const tex = loader.load(src);
      tex.colorSpace = SRGBColorSpace;
      const f = new Group();
      const frame = new Mesh(new BoxGeometry(0.27, 0.46, 0.03), i === 1 ? M.ivory : M.graphite);
      const pic = new Mesh(new PlaneGeometry(0.23, 0.4), new MeshBasicMaterial({ map: tex, toneMapped: false }));
      pic.position.z = 0.017;
      frame.castShadow = true;
      f.add(frame, pic);
      f.position.set((i - 1) * 0.3, i === 1 ? 0.03 : -0.01, i === 1 ? 0.06 : -0.02);
      f.rotation.y = (1 - i) * 0.32;
      g.add(f);
    });
    const tag = new Mesh(new BoxGeometry(0.9, 0.012, 0.02), M.orange);
    tag.position.set(0, -0.212, 0.17);
    g.add(tag);
    return g;
  }
  function makeWorkshop() {
    // architectural toolbox: ivory case, graphite lid, brass and orange tools
    const g = new Group();
    const body = new Mesh(new BoxGeometry(0.7, 0.3, 0.38), M.ivory);
    body.position.y = -0.12;
    const lid = new Mesh(new BoxGeometry(0.72, 0.05, 0.4), M.graphite);
    lid.geometry.translate(0, 0, 0.2);
    lid.position.set(0, 0.03, -0.19);
    lid.rotation.x = -1.05;
    const handle = new Mesh(new TorusGeometry(0.08, 0.012, 8, 24, Math.PI), M.brass);
    handle.position.set(0, 0.04, -0.37);
    handle.rotation.x = -1.05;
    const pencil = new Mesh(new CylinderGeometry(0.018, 0.018, 0.46, 10), M.orange);
    pencil.position.set(-0.17, 0.1, 0.02); pencil.rotation.z = 0.42;
    const ruler = new Mesh(new BoxGeometry(0.045, 0.44, 0.012), M.brass);
    ruler.position.set(0.04, 0.12, 0.05); ruler.rotation.z = -0.25;
    const sq = new Shape(); sq.moveTo(0, 0); sq.lineTo(0.22, 0); sq.lineTo(0, 0.22); sq.lineTo(0, 0);
    const setSquare = new Mesh(new ShapeGeometry(sq), new MeshStandardMaterial({ color: 0x2a2725, roughness: 0.4, metalness: 0.5, side: DoubleSide }));
    setSquare.position.set(0.13, 0.03, 0.06); setSquare.rotation.z = -0.15;
    for (const m of [body, lid]) m.castShadow = true;
    g.add(body, lid, handle, pencil, ruler, setSquare);
    return g;
  }
  function makeProcess() {
    // a standing timeline: brass ring, four ivory stages, one lit in sequence
    const g = new Group();
    const ring = new Group();
    const band = new Mesh(new TorusGeometry(0.34, 0.022, 14, 72), M.brass);
    ring.add(band);
    const nodes = [];
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 2 - (i / 4) * Math.PI * 2;
      const m = new Mesh(new BoxGeometry(0.11, 0.11, 0.11), M.ivory.clone());
      m.position.set(Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0);
      m.rotation.z = a;
      m.castShadow = true;
      nodes.push(m); ring.add(m);
    }
    const hub = new Mesh(new CylinderGeometry(0.09, 0.09, 0.06, 32), M.graphite);
    hub.rotation.x = Math.PI / 2;
    const foot = new Mesh(new BoxGeometry(0.04, 0.28, 0.04), M.graphite);
    foot.position.y = -0.38;
    ring.position.y = 0.05;
    g.add(ring, hub, foot);
    hub.position.y = 0.05;
    g.userData.ring = ring;
    g.userData.nodes = nodes;
    return g;
  }
  function makeEnvelope() {
    // the project brief: ivory envelope, graphite edge, orange wax seal, a card peeking out
    const g = new Group();
    const body = new Mesh(new BoxGeometry(0.66, 0.42, 0.035), M.ivory);
    const card = new Mesh(new BoxGeometry(0.58, 0.36, 0.01), new MeshStandardMaterial({ color: 0xf8f4ec, roughness: 0.6 }));
    card.position.set(0, 0.1, -0.008);
    const lines = new Mesh(new PlaneGeometry(0.4, 0.012), M.graphite);
    lines.position.set(-0.04, 0.24, -0.002);
    const fs = new Shape();
    fs.moveTo(-0.33, 0.21); fs.lineTo(0.33, 0.21); fs.lineTo(0, -0.03); fs.lineTo(-0.33, 0.21);
    const flap = new Mesh(new ShapeGeometry(fs), new MeshStandardMaterial({ color: 0xe2dacd, roughness: 0.5, side: DoubleSide }));
    flap.position.z = 0.019;
    const edge = new Mesh(new BoxGeometry(0.66, 0.018, 0.04), M.graphite);
    edge.position.y = -0.21;
    const seal = new Mesh(new CylinderGeometry(0.055, 0.055, 0.02, 28), M.orange);
    seal.rotation.x = Math.PI / 2; seal.position.set(0, -0.02, 0.03);
    body.castShadow = true;
    g.add(card, lines, body, flap, edge, seal);
    g.rotation.x = -0.12;
    return g;
  }

  // matching plinth for every object
  const plinthGeo = new CylinderGeometry(0.3, 0.33, 0.62, 48);
  const capGeo = new CylinderGeometry(0.315, 0.315, 0.03, 48);
  const ringGeo = new TorusGeometry(0.317, 0.006, 6, 64);
  function makePlinth() {
    const g = new Group();
    const p = new Mesh(plinthGeo, M.stone);
    p.position.y = 0.31; p.castShadow = true; p.receiveShadow = true;
    const cap = new Mesh(capGeo, M.graphite);
    cap.position.y = 0.635; cap.receiveShadow = true;
    const ring = new Mesh(ringGeo, M.glowLine);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.62;
    g.add(p, cap, ring);
    g.userData.ring = ring;
    return g;
  }

  const makers = { work: makeWork, services: makeWorkshop, process: makeProcess, start: makeEnvelope };
  const objects = ORDER.map((key, i) => {
    const mesh = makers[key]();
    const holder = new Group();
    holder.add(mesh);
    const plinth = makePlinth();
    plinth.userData.ring.material = M.glowLine.clone();
    scene.add(plinth);
    const hit = new Mesh(new SphereGeometry(0.5, 12, 8), new MeshBasicMaterial({ visible: false }));
    holder.add(hit);
    // tall invisible hit area covering the plinth too, so tapping anywhere on the stand works
    const hitP = new Mesh(new CylinderGeometry(0.42, 0.42, 0.7, 12), new MeshBasicMaterial({ visible: false }));
    hitP.position.y = 0.35;
    plinth.add(hitP);
    holder.scale.setScalar(0.001);
    scene.add(holder);
    return {
      key, i, holder, mesh, plinth, hit, hitP,
      home: new Vector3(), pos: new Vector3(), vel: new Vector3(), target: new Vector3(),
      hover: 0, appear: 0, appearT: 0, grabbed: false, entering: false, baseScale: 1,
      label: document.querySelector(`.dest[data-dest="${key}"]`),
    };
  });
  const hitList = objects.flatMap((o) => [o.hit, o.hitP]);

  /* ---------------- CharacterController ---------------- */
  let guide = null;
  const guideSpot = new Vector3();
  let guideFace = 0.3;

  /* ---------------- Dialogue ---------------- */
  const say = section.querySelector(".studio-say");
  const sayText = say && say.querySelector("span");
  let sayTimer = 0, sayFor = 0;
  function speak(text, hold = 3.2) {
    if (!say) return;
    sayText.textContent = text;
    say.classList.add("on");
    sayFor = hold; sayTimer = 0;
  }
  function quiet() { if (say) say.classList.remove("on"); sayFor = 0; }

  /* ---------------- Layout: portrait and landscape are composed separately ---------------- */
  let portrait = false;
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const a = w / h;
    camera.aspect = a;
    portrait = a < 0.9;
    section.classList.toggle("is-portrait", portrait);
    if (portrait) {
      // screen on top, host in front of it, the four plinths as a 2 x 2 set below
      camera.fov = 44;
      const zoom = MathUtils.clamp(0.6 - a, 0, 0.3) * 8;
      camGoal.set(0, 6.9, 10.4 + zoom);
      lookGoal.set(0, 2.3, 0.6);
      screenGroup.position.set(0, 3.75, -3.6);
      screenGroup.scale.setScalar(0.72);
      guideSpot.set(0, 0, -2.2);
      guideFace = 0;
      nSculpt.visible = false;
      const pts = [[-0.84, -0.2], [0.84, -0.2], [-0.84, 3.1], [0.84, 3.1]];
      objects.forEach((o, i) => { o.plinth.position.set(pts[i][0], 0, pts[i][1]); o.plinth.scale.set(1, 0.6, 1); o.baseScale = 1.25; });
    } else {
      // wide shot: sculpture and host on the left, screen as the focal point, the set in an arc in front
      camera.fov = 32;
      const wide = MathUtils.clamp((a - 0.9) / 1.0, 0, 1);
      camGoal.set(-0.2, 2.25, 9.6 - wide * 0.9);
      lookGoal.set(-0.1, 1.72, 0);
      screenGroup.position.set(0.75, 2.75, -3.6);
      screenGroup.scale.setScalar(0.84);
      guideSpot.set(-2.75 - wide * 0.5, 0, -0.55);
      guideFace = 0.42;
      nSculpt.visible = true; nSculpt.position.set(4.7 + wide * 0.9, 0, -4.35); nSculpt.scale.setScalar(0.62); nSculpt.rotation.y = -0.3;
      const span = 1.22 + wide * 0.2;
      objects.forEach((o, i) => {
        const x = 0.75 + (i - 1.5) * span;
        o.plinth.position.set(x, 0, 0.95 - Math.abs(i - 1.5) * 0.28);
        o.plinth.scale.set(1, 1, 1);
        o.baseScale = 1;
      });
    }
    objects.forEach((o) => {
      o.home.set(o.plinth.position.x, o.plinth.scale.y * 0.65 + 0.38, o.plinth.position.z);
      if (!o.grabbed && !o.entering) o.pos.copy(o.home);
      o.target.copy(o.home);
    });
    panel.getWorldPosition(screenSpill.position);
    screenSpill.position.z += 1.2;
    if (!entering && !returning) { camPos.copy(camGoal); camLook.copy(lookGoal); }
    camera.updateProjectionMatrix();
    if (guide && phase !== "walk") guide.root.position.copy(guideSpot);
  }

  /* ---------------- Intro ---------------- */
  const seen = sessionStorage.getItem("nf_intro") === "done";
  const returnKey = sessionStorage.getItem("nf_return");
  sessionStorage.removeItem("nf_return");
  const skipBtn = section.querySelector(".skip-intro");
  let phase = "dark";
  let clock = 0, lights = 0, lightsGoal = 0;
  const timers = [];
  function at(sec, fn) { timers.push({ sec, fn, done: false }); }
  let walking = null;
  let returning = null;

  function finishIntro(instant) {
    sessionStorage.setItem("nf_intro", "done");
    if (skipBtn) skipBtn.hidden = true;
    lightsGoal = 1;
    if (instant) lights = 1;
    if (screen.power < 1) screen.power = 1;
    if (screen.state === "off") screen.state = "idle";
    drawScreen();
    objects.forEach((o) => { o.appearT = 1; if (instant) o.appear = 1; });
    if (guide) {
      walking = null;
      guide.root.visible = true;
      guide.root.position.copy(guideSpot);
      guide.root.rotation.y = guideFace;
      guide.setBase("idle", instant ? 0 : 0.3);
      guide.look.on = true;
    }
    camIntro = 1;
    phase = "ready";
    section.classList.add("studio-ready");
    timers.forEach((t) => (t.done = true));
  }

  // camera starts on a slow wide push-in during the intro
  let camIntro = 1;
  function startIntro() {
    phase = "lights";
    camIntro = 0;
    section.classList.add("studio-intro");
    at(0.3, () => { lightsGoal = 1; });
    at(1.0, () => { screen.power = 0.01; screen.state = "idle"; screen.sweep = 0; });
    at(1.4, () => {
      if (!guide) return;
      phase = "walk";
      guide.root.visible = true;
      walking = walkTo(guide, new Vector3(guideSpot.x - (portrait ? 2.6 : 3.6), 0, guideSpot.z + 1.4), guideSpot, 1.3);
    });
    at(3.9, () => { if (guide) { guide.wave(2.2); speak("Hey! Welcome to NexForge.", 2.4); } });
    at(5.4, () => {
      phase = "ready";
      section.classList.add("studio-ready");
      if (guide) { guide.point(1.6); guide.look.on = true; }
      speak("What would you like to explore?", 4);
      objects.forEach((o) => (o.appearT = 1));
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
  const pointer = { x: 0, y: 0 };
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
    return objects.find((o) => o.hit === hits[0].object || o.hitP === hits[0].object) || null;
  }
  function setHover(o) {
    if (hovered === o) return;
    if (hovered && hovered.label) hovered.label.classList.remove("hot");
    hovered = o;
    if (o) {
      if (o.label) o.label.classList.add("hot");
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
    if (phase !== "ready" || entering) return;
    if (grabbed) {
      if (downAt) moved = Math.max(moved, Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y));
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(dragPlane, hitPoint)) grabbed.target.copy(hitPoint);
      return;
    }
    if (e.pointerType === "mouse") setHover(pick());
  });
  canvas.addEventListener("pointerleave", () => { if (!grabbed) setHover(null); });
  canvas.addEventListener("pointerdown", (e) => {
    if (phase !== "ready" || entering) return;
    setNdc(e);
    const o = pick();
    if (!o) return; // touches outside an object scroll the page as normal
    if (e.pointerType === "mouse") e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    grabbed = o; o.grabbed = true; downAt = { x: e.clientX, y: e.clientY }; downTime = performance.now(); moved = 0;
    hovered = o;
    camera.getWorldDirection(hitPoint);
    dragPlane.setFromNormalAndCoplanarPoint(hitPoint.negate(), o.pos);
    o.target.copy(o.pos);
    if (o.label) o.label.classList.add("hot");
    screen.state = "target"; screen.label = DESTS[o.key].screen; drawScreen();
    if (guide) guide.look.on = true;
    cursorState();
  });
  const release = (e) => {
    if (!grabbed) return;
    const o = grabbed;
    grabbed = null; o.grabbed = false;
    const tap = moved < 10 && performance.now() - downTime < 500;
    if (tap || screen.near > 0.5) enter(o.key);
    else {
      o.target.copy(o.home);
      screen.state = "idle"; drawScreen();
      if (e && e.pointerType !== "mouse") setHover(null);
    }
    cursorState();
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", (e) => {
    // the browser took the gesture for scrolling: put the object back, no navigation
    if (!grabbed) return;
    const o = grabbed; grabbed = null; o.grabbed = false; o.target.copy(o.home);
    screen.state = "idle"; drawScreen(); cursorState();
  });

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

  /* ---------------- Selection -> screen -> camera -> expand ---------------- */
  let entering = null, enterT = 0;
  const flyFrom = new Vector3();
  function enter(key) {
    if (entering) return;
    const d = DESTS[key];
    const o = objects.find((x) => x.key === key);
    entering = { key, o };
    enterT = 0;
    o.entering = true;
    flyFrom.copy(o.pos);
    screen.state = "open"; screen.label = d.screen; screen.sub = d.sub; screen.flash = 0; screen.sweep = 0;
    drawScreen();
    quiet();
    if (guide) { guide.gesture("agree"); guide.point(1.4); }
    sessionStorage.setItem("nf_intro", "done");
    section.classList.add("is-entering");
    if (reduce) { NF.go ? NF.go(d.url, d.tx, { key, instant: true }) : location.assign(d.url); }
  }

  /* ---------------- Loop ---------------- */
  let last = 0, raf = 0, running = false, visible = true, t = 0;
  let frames = 0, sampleStart = 0, adapted = false;
  const tmp = new Vector3(), proj = new Vector3(), wide0 = new Vector3();

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
    last = now;
    t += dt; clock += dt;
    tick(dt);
    renderer.render(scene, camera);
    placeLabels();
    if (!adapted) {
      if (!sampleStart) sampleStart = now;
      frames++;
      if (now - sampleStart > 2500) {
        adapted = true;
        if (frames / ((now - sampleStart) / 1000) < 40 && dpr > 1) { dpr = 1; renderer.setPixelRatio(1); renderer.shadowMap.enabled = false; layout(); }
      }
    }
  }

  function tick(dt) {
    for (const tm of timers) if (!tm.done && clock >= tm.sec) { tm.done = true; tm.fn(); }
    if (walking && walking.step(dt)) { walking = null; phase = phase === "walk" ? "greet" : phase; }
    if (guide && !walking && phase !== "dark" && phase !== "lights") turnTo(guide, guideFace, dt, 3.5);

    // lights
    lights += (lightsGoal - lights) * Math.min(1, dt * 1.5);
    key.intensity = lights * 110;
    hemi.intensity = lights * 0.35;
    rimL.intensity = lights * 1.6;
    rimR.intensity = lights * 0.9;
    fill.intensity = lights * 2.2;
    M.glowLine.opacity = lights * 0.55;
    screenSpill.intensity = screen.power * (6 + screen.near * 18 + screen.flash * 30);

    let redraw = false;
    if (screen.power > 0 && screen.power < 1) { screen.power = Math.min(1, screen.power + dt * 1.4); redraw = true; }
    if (screen.sweep >= 0) { screen.sweep += dt * 0.65; redraw = true; if (screen.sweep > 1.05) screen.sweep = -1; }

    let near = 0;
    if (grabbed) {
      panel.getWorldPosition(screenCenter);
      proj.copy(grabbed.pos).project(camera);
      tmp.copy(screenCenter).project(camera);
      const dist = Math.hypot((proj.x - tmp.x) * camera.aspect, proj.y - tmp.y);
      near = MathUtils.clamp(1 - (dist - 0.18) / 0.8, 0, 1);
      if (near > 0.35) grabbed.target.lerp(screenCenter, (near - 0.35) * 0.07);
    }
    const prevNear = screen.near;
    screen.near += (near - screen.near) * Math.min(1, dt * 8);
    if (Math.abs(prevNear - screen.near) > 0.01) redraw = true;
    frameMat.emissiveIntensity = screen.near * 1.6 + screen.flash * 2.4;
    halo.material.opacity = screen.power * (0.08 + screen.near * 0.4 + screen.flash * 0.8);

    objects.forEach((o, i) => {
      o.appear += (o.appearT - o.appear) * Math.min(1, dt * (2.6 + i * 0.5));
      const want = o === hovered || o.grabbed ? 1 : 0;
      o.hover += (want - o.hover) * Math.min(1, dt * 8);
      if (!o.grabbed && !o.entering) o.target.copy(o.home);
      if (!o.entering) {
        const k = o.grabbed ? 18 : 9, damp = o.grabbed ? 0.72 : 0.8;
        tmp.subVectors(o.target, o.pos).multiplyScalar(k * dt);
        o.vel.add(tmp).multiplyScalar(damp);
        o.pos.add(o.vel);
      }
      const bob = reduce ? 0 : Math.sin(t * 1.2 + i * 1.6) * 0.035;
      o.holder.position.set(o.pos.x, o.pos.y + bob + o.hover * 0.1, o.pos.z);
      if (!o.entering) o.holder.scale.setScalar(Math.max(0.001, o.appear * o.baseScale * (1 + o.hover * 0.1)));
      o.mesh.rotation.y = (reduce ? 0 : Math.sin(t * 0.5 + i) * 0.22) + o.vel.x * 2.5 + o.hover * Math.sin(t * 3) * 0.08;
      o.mesh.rotation.x = -o.vel.y * 2.5;
      o.mesh.rotation.z = -o.vel.x * 3;
      o.plinth.visible = o.appear > 0.02;
      o.plinth.scale.x = o.plinth.scale.z = Math.max(0.001, Math.min(1, o.appear * 1.2));
      o.plinth.userData.ring.material.opacity = (0.25 + o.hover * 0.75) * o.appear;
      if (o.key === "process") {
        o.mesh.userData.ring.rotation.z = reduce ? 0 : -t * 0.45;
        o.mesh.userData.nodes.forEach((n, j) => {
          const on = Math.floor(t * 0.9) % 4 === j;
          n.material.color.lerp(on ? ORANGE : new Color(0xede7dc), Math.min(1, dt * 6));
        });
      }
    });

    // entering: object arcs to the screen, the screen lights, the camera pushes in until the screen fills the view
    if (entering) {
      enterT += dt;
      const o = entering.o;
      panel.getWorldPosition(screenCenter);
      const p = MathUtils.clamp(enterT / 0.7, 0, 1);
      const e = p * p * (3 - 2 * p);
      o.pos.lerpVectors(flyFrom, screenCenter, e);
      o.pos.y += Math.sin(e * Math.PI) * 0.8;
      o.holder.scale.setScalar(Math.max(0.001, o.baseScale * (1 - e * 0.85)));
      o.mesh.rotation.y += dt * 6;
      if (enterT > 0.45) {
        screen.flash = Math.min(1, screen.flash + dt * 1.8);
        redraw = true;
        // distance at which the screen exactly fills the view vertically
        const fit = (SCH * screenGroup.scale.y) / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2));
        const fitW = (SCW * screenGroup.scale.x) / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2)) / camera.aspect;
        camGoal.set(screenCenter.x, screenCenter.y, screenCenter.z + Math.min(fit, fitW) * 0.92);
        lookGoal.copy(screenCenter);
      }
      if (enterT > 1.15 && !entering.left) {
        entering.left = true;
        const d = DESTS[entering.key];
        if (NF.go) NF.go(d.url, d.tx, { key: entering.key }); else location.assign(d.url);
      }
    }

    // returning from a destination: start inside the screen and pull back
    if (returning) {
      returning.t += dt;
      if (returning.t > 0.25 && !returning.released) { returning.released = true; camGoal.copy(wide0); lookGoal.copy(returning.look); }
      screen.flash = Math.max(0, screen.flash - dt * 0.8);
      redraw = true;
      if (returning.t > 1.6) { returning = null; screen.state = "idle"; screen.flash = 0; redraw = true; }
    }

    // camera: intro push-in, gentle parallax when idle
    if (camIntro < 1) camIntro = Math.min(1, camIntro + dt / 5.5);
    const ci = 1 - Math.pow(1 - camIntro, 3);
    const par = reduce || entering || returning ? 0 : 1;
    const speed = entering ? 2.4 : returning ? 1.9 : 2;
    camPos.lerp(camGoal, Math.min(1, dt * speed));
    camLook.lerp(lookGoal, Math.min(1, dt * 3));
    camera.position.set(
      camPos.x + pointer.x * 0.3 * par,
      camPos.y + pointer.y * 0.14 * par + (1 - ci) * 0.9,
      camPos.z + (1 - ci) * 4.5
    );
    camera.lookAt(camLook);

    if (guide) {
      guide.look.tx = entering ? 0.5 : MathUtils.clamp(pointer.x * 0.7 - 0.15, -0.7, 0.7);
      guide.look.ty = MathUtils.clamp(-pointer.y * 0.4, -0.35, 0.25);
      guide.update(dt);
    }

    if (sayFor > 0) { sayTimer += dt; if (sayTimer > sayFor) quiet(); }
    if (redraw) drawScreen();
  }

  function placeLabels() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    objects.forEach((o) => {
      if (!o.label) return;
      proj.copy(o.plinth.position);
      if (portrait) { proj.y = o.home.y - 0.5; proj.z += 0.3; } else proj.y -= 0.02;
      proj.project(camera);
      const x = (proj.x * 0.5 + 0.5) * w, y = (-proj.y * 0.5 + 0.5) * h;
      o.label.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + 6).toFixed(1)}px, 0) translate(-50%, 0)`;
      o.label.style.opacity = entering ? 0 : Math.min(1, o.appear * 1.4).toFixed(2);
    });
    if (guide && say) {
      proj.copy(guide.headPosition());
      proj.y += 0.42;
      proj.project(camera);
      const x = (proj.x * 0.5 + 0.5) * w, y = (-proj.y * 0.5 + 0.5) * h;
      const bw = say.offsetWidth || 200;
      say.style.transform = `translate3d(${MathUtils.clamp(x - 30, 12, w - bw - 12).toFixed(1)}px, ${Math.max(70, y).toFixed(1)}px, 0) translateY(-100%)`;
    }
  }

  function play() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  new ResizeObserver(() => { layout(); if (!running) { renderer.render(scene, camera); placeLabels(); } }).observe(canvas);
  layout();
  drawScreen();
  root.classList.add("studio-live");

  const guideReady = loadCharacter("/models/host.glb", { shadows: !lite, scale: 1.08 })
    .then((g) => {
      guide = g;
      g.root.visible = phase === "walk" || phase === "greet" || phase === "ready";
      g.root.position.copy(guideSpot);
      g.setBase("idle", 0);
      scene.add(g.root);
      if (phase === "ready") { g.root.rotation.y = guideFace; g.look.on = true; }
      return g;
    })
    .catch((e) => { console.warn(e); return null; });

  new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible && !document.hidden ? play() : stop(); }).observe(section);
  document.addEventListener("visibilitychange", () => { document.hidden || !visible ? stop() : play(); });
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    entering = null;
    section.classList.remove("is-entering");
    objects.forEach((o) => { o.entering = false; o.pos.copy(o.home); o.target.copy(o.home); });
    screen.state = "idle"; screen.flash = 0; screen.near = 0; drawScreen();
    layout();
  });
  addEventListener("pagehide", () => { stop(); });

  if (returnKey && DESTS[returnKey] && !reduce) {
    // came back from a destination: begin inside the screen showing where we were, then pull back
    finishIntro(true);
    guideReady.then(() => finishIntro(true));
    wide0.copy(camGoal);
    const look0 = lookGoal.clone();
    panel.getWorldPosition(screenCenter);
    const fit = (SCH * screenGroup.scale.y) / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2));
    camPos.set(screenCenter.x, screenCenter.y, screenCenter.z + fit * 0.9);
    camGoal.copy(camPos);
    camLook.copy(screenCenter); lookGoal.copy(screenCenter);
    screen.state = "open"; screen.label = DESTS[returnKey].screen; screen.sub = "Back in the studio"; screen.flash = 1;
    drawScreen();
    returning = { t: 0, look: look0 };
  } else if (reduce || seen) {
    guideReady.then(() => finishIntro(true));
    finishIntro(true);
    if (seen && !reduce) setTimeout(() => speak("What would you like to explore?", 3), 700);
  } else {
    Promise.race([guideReady, new Promise((r) => setTimeout(r, 2500))]).then(() => {
      if (guide) guide.root.visible = false;
      clock = 0;
      startIntro();
    });
  }
  play();

  window.NFStudio = {
    enter, skip: () => finishIntro(true),
    // screen position of an object (used by automated tests and assistive tooling)
    where(key) {
      const o = objects.find((x) => x.key === key); if (!o) return null;
      const v = o.pos.clone().project(camera), r = canvas.getBoundingClientRect();
      return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, phase };
    },
    screenAt() { const v = screenGroup.position.clone().project(camera), r = canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; },
  };
  document.fonts && document.fonts.ready.then(drawScreen);
  logo.onload = drawScreen;
}
