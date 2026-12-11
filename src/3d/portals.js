// Four experience portals. One design system: a machined plinth, a split silver arch with a glass light-field,
// and a miniature designed environment inside. Each has its own identity and its own opening transition.
import {
  Group, Mesh, Sprite, Shape, Path, ExtrudeGeometry, PlaneGeometry, BoxGeometry, CylinderGeometry, TorusGeometry, CapsuleGeometry, SphereGeometry,
  ConeGeometry, CircleGeometry, InstancedMesh, Object3D, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, SpriteMaterial,
  Color, Vector3, MathUtils, AdditiveBlending, DoubleSide, PointLight, SRGBColorSpace, TextureLoader,
} from "three";
import { canvasTex, glowTex, walnut, roundRect, loadImage, cover } from "./tex.js";

const ORANGE = new Color(0xff6a3d);
const IVORY = new Color(0xf4efe6);
const ss = MathUtils.smoothstep;
const seg = (p, a, b) => MathUtils.clamp((p - a) / (b - a), 0, 1);
const ease = (x) => x * x * (3 - 2 * x);

export const PORTALS = [
  { key: "work", n: "01", title: "The Showroom", sub: "See our work", line: "Real projects, live sites.", url: "/work", tx: "curtain", accent: 0xf4efe6 },
  { key: "services", n: "02", title: "The Workshop", sub: "What we do", line: "Websites, software, social, brand.", url: "/services", tx: "door", accent: 0xd9b98f },
  { key: "process", n: "03", title: "Four Stages", sub: "How we work", line: "Discover, plan, build, launch.", url: "/process", tx: "sweep", accent: 0xc9c4bd },
  { key: "start", n: "04", title: "The Project Desk", sub: "Start a project", line: "Your brief, on WhatsApp, in two minutes.", url: "/start-project", tx: "envelope", accent: 0xff6a3d },
];

export function buildPortals({ lite, envMap }) {
  const M = {
    plinth: new MeshStandardMaterial({ color: 0x1e1d1b, roughness: 0.3, metalness: 0.75 }),
    plinthTop: new MeshStandardMaterial({ color: 0x2b2926, roughness: 0.45, metalness: 0.2 }),
    silver: new MeshStandardMaterial({ color: 0xc9c4bc, roughness: 0.22, metalness: 1 }),
    graphite: new MeshStandardMaterial({ color: 0x222120, roughness: 0.35, metalness: 0.6 }),
    black: new MeshStandardMaterial({ color: 0x0d0d0c, roughness: 0.25, metalness: 0.4 }),
    ivory: new MeshPhysicalMaterial({ color: 0xeee7db, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    paper: new MeshStandardMaterial({ color: 0xf6f1e8, roughness: 0.85, side: DoubleSide }),
    brass: new MeshStandardMaterial({ color: 0xc19a6b, roughness: 0.28, metalness: 1 }),
    walnut: new MeshStandardMaterial({ color: 0xffffff, map: walnut(), roughness: 0.5 }),
    glass: new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.12, clearcoat: 1, depthWrite: false }),
    orange: new MeshStandardMaterial({ color: 0xff6a3d, emissive: ORANGE, emissiveIntensity: 0.25, roughness: 0.4 }),
  };
  const glow = glowTex();
  const fieldTex = canvasTex(256, 384, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h * 0.62, 10, w / 2, h * 0.62, h * 0.62);
    gr.addColorStop(0, "rgba(255,236,214,1)"); gr.addColorStop(0.45, "rgba(255,190,150,.35)"); gr.addColorStop(1, "rgba(255,160,120,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  // ---------- shared pieces ----------
  const AW = 1.2, AH = 1.72, AT = 0.07; // arch outer width, height, profile
  function archHalf(sign) {
    // half of a round-topped arch, as a solid profile, mirrored for the other side
    const r = AW / 2, s = new Shape();
    const ir = r - AT, straight = AH - r;
    s.moveTo(0, AH); s.absarc(0, straight, r, Math.PI / 2, Math.PI, false); s.lineTo(-r, 0); s.lineTo(-ir, 0); s.lineTo(-ir, straight);
    s.absarc(0, straight, ir, Math.PI, Math.PI / 2, true); s.lineTo(0, AH);
    const geo = new ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 28 });
    geo.translate(0, 0, -0.03);
    const m = new Mesh(geo, M.silver);
    if (sign > 0) m.scale.x = -1;
    m.castShadow = !lite;
    return m;
  }
  function makeShell(def) {
    const g = new Group();
    const plinth = new Mesh(new CylinderGeometry(0.66, 0.7, 0.16, 64), M.plinth);
    plinth.position.y = 0.08; plinth.castShadow = !lite; plinth.receiveShadow = true;
    const top = new Mesh(new CylinderGeometry(0.6, 0.6, 0.012, 64), M.plinthTop);
    top.position.y = 0.166; top.receiveShadow = true;
    const ringMat = new MeshBasicMaterial({ color: def.accent, transparent: true, opacity: 0.15, toneMapped: false });
    const ring = new Mesh(new TorusGeometry(0.635, 0.006, 6, 96), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.162;
    // engraved numeral on the plinth face
    const num = canvasTex(128, 64, (c, w, h) => { c.fillStyle = "rgba(244,239,230,.75)"; c.font = "600 34px Archivo, Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(def.n, w / 2, h / 2 + 2); });
    const numM = new Mesh(new PlaneGeometry(0.16, 0.08), new MeshBasicMaterial({ map: num, transparent: true, opacity: 0.6, depthWrite: false }));
    numM.position.set(0, 0.08, 0.705);
    const arch = new Group();
    const L = archHalf(-1), R = archHalf(1);
    arch.add(L, R);
    arch.position.set(0, 0.17, -0.34);
    // glass light-field inside the arch
    const fieldMat = new MeshBasicMaterial({ map: fieldTex, color: def.accent, transparent: true, opacity: 0.05, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
    const field = new Mesh(new PlaneGeometry(AW - AT * 2, AH - 0.02), fieldMat);
    field.position.set(0, AH / 2, -0.01);
    arch.add(field);
    const halo = new Sprite(new SpriteMaterial({ map: glow, color: def.accent, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
    halo.scale.set(2.2, 2.4, 1); halo.position.set(0, 0.95, -0.5);
    g.add(halo, plinth, top, ring, numM, arch);
    const stage = new Group(); stage.position.y = 0.17;
    g.add(stage);
    return { g, plinth, ring, arch, L, R, field, halo, stage };
  }

  // ---------- 01 THE SHOWROOM: floating exhibition display with real project screens ----------
  function showroom(shell) {
    const st = shell.stage;
    const d = new Group();
    st.add(d);
    // a glass-and-metal display: two slim posts carrying a floating browser window
    for (const x of [-0.42, 0.42]) {
      const post = new Mesh(new CylinderGeometry(0.008, 0.008, 1.0, 8), M.silver);
      post.position.set(x, 0.5, -0.06); d.add(post);
    }
    const shelf = new Mesh(new BoxGeometry(0.98, 0.014, 0.3), M.glass);
    shelf.position.set(0, 0.3, 0.02); d.add(shelf);
    const shelfLed = new Mesh(new BoxGeometry(0.94, 0.006, 0.01), new MeshBasicMaterial({ color: 0xfff1e0, toneMapped: false }));
    shelfLed.position.set(0, 0.296, 0.17); d.add(shelfLed);

    const win = new Group();
    const browserTex = canvasTex(1024, 640, (g, w, h) => { g.fillStyle = "#151412"; g.fillRect(0, 0, w, h); });
    const bw = 0.86, bh = bw * 0.625;
    const frame = new Mesh(new BoxGeometry(bw + 0.03, bh + 0.03, 0.02), M.graphite);
    const view = new Mesh(new PlaneGeometry(bw, bh), new MeshBasicMaterial({ map: browserTex, toneMapped: false }));
    view.position.z = 0.0105;
    win.add(frame, view);
    win.position.set(0, 0.86, -0.04);
    d.add(win);
    // fill the browser with real project screens, laid out like a responsive preview board
    Promise.all(["/shot-sanskriti-mobile.jpg", "/shot-vaishnavi-mobile.jpg", "/shot-astrodisha-mobile.jpg", "/shot-beast-mobile.jpg"].map(loadImage)).then((imgs) => {
      const c = browserTex.image, g = c.getContext("2d"), w = c.width, h = c.height;
      g.fillStyle = "#151412"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#211f1c"; g.fillRect(0, 0, w, 54);
      ["#FF6A3D", "#A8A49E", "#5a5651"].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(30 + i * 24, 27, 7, 0, Math.PI * 2); g.fill(); });
      g.fillStyle = "#2c2a27"; roundRect(g, 120, 14, w - 240, 26, 13); g.fill();
      g.fillStyle = "rgba(244,239,230,.5)"; g.font = "500 15px Archivo, Arial, sans-serif"; g.textAlign = "center"; g.fillText("nexforge.studio / work", w / 2, 32);
      const cw = 212, gap = 30, x0 = (w - (cw * 4 + gap * 3)) / 2;
      imgs.forEach((img, i) => {
        const x = x0 + i * (cw + gap), y = 86 + (i % 2) * 26;
        g.save(); roundRect(g, x, y, cw, h - 110 - (i % 2) * 26, 14); g.clip(); cover(g, img, x, y, cw, h - 110, 0); g.restore();
        g.strokeStyle = "rgba(244,239,230,.12)"; g.lineWidth = 2; roundRect(g, x, y, cw, h - 110 - (i % 2) * 26, 14); g.stroke();
      });
      browserTex.needsUpdate = true;
    });
    // two phones floating in front, each showing a real project
    const phones = [];
    const loader = new TextureLoader();
    [["/shot-scc-mobile.jpg", -0.44, 0.33], ["/shot-foreverhandy-mobile.jpg", 0.44, -0.33]].forEach(([src, x, ry]) => {
      const p = new Group();
      const body = new Mesh(new BoxGeometry(0.2, 0.41, 0.018), M.black);
      const t = loader.load(src); t.colorSpace = SRGBColorSpace;
      const scr = new Mesh(new PlaneGeometry(0.184, 0.39), new MeshBasicMaterial({ map: t, toneMapped: false }));
      scr.position.z = 0.0095;
      p.add(body, scr);
      p.position.set(x, 0.56, 0.2); p.rotation.y = ry;
      p.userData.home = p.position.clone(); p.userData.ry = ry;
      d.add(p); phones.push(p);
    });
    return {
      focus: new Vector3(0, 0.17 + 0.86, -0.04),
      idle(t, dt, h) {
        win.position.y = 0.86 + Math.sin(t * 1.1) * 0.012 + h * 0.03;
        phones.forEach((p, i) => { p.position.y = p.userData.home.y + Math.sin(t * 1.3 + i * 2) * 0.02 + h * 0.04; p.rotation.y = p.userData.ry * (1 - h * 0.3) + Math.sin(t * 0.7 + i) * 0.05; });
      },
      // portal expansion and exhibition reveal: the phones part, the browser comes forward and opens up
      anim(p) {
        const a = ease(seg(p, 0, 0.55)), b = ease(seg(p, 0.25, 1));
        phones.forEach((ph, i) => {
          const s = i ? 1 : -1;
          ph.position.x = ph.userData.home.x + s * a * 0.55;
          ph.position.z = ph.userData.home.z + a * 0.2;
          ph.rotation.y = ph.userData.ry + s * a * 0.5;
        });
        win.scale.setScalar(1 + b * 0.6);
        win.position.z = -0.04 + b * 0.45;
        shell.L.position.x = -a * 0.12; shell.R.position.x = a * 0.12;
      },
      focusMesh: view,
    };
  }

  // ---------- 02 THE WORKSHOP: a creative workstation with live design software ----------
  function workshop(shell) {
    const d = new Group(); shell.stage.add(d);
    const top = new Mesh(new BoxGeometry(0.98, 0.035, 0.46), M.walnut);
    top.position.set(0, 0.6, 0.02); top.castShadow = !lite; top.receiveShadow = true;
    d.add(top);
    for (const s of [-1, 1]) {
      const leg = new Mesh(new BoxGeometry(0.03, 0.6, 0.4), M.graphite);
      leg.position.set(s * 0.44, 0.3, 0.02); d.add(leg);
    }
    // monitor with a design tool on it
    const uiTex = canvasTex(1024, 620, (g, w, h) => {
      g.fillStyle = "#1a1917"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#232220"; g.fillRect(0, 0, w, 44); g.fillRect(0, 44, 190, h); g.fillRect(w - 220, 44, 220, h);
      ["#FF6A3D", "#A8A49E", "#5a5651"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(24 + i * 20, 22, 6, 0, 7); g.fill(); });
      g.fillStyle = "rgba(244,239,230,.55)"; g.font = "500 15px Archivo, Arial, sans-serif";
      ["Frame / Home", "Hero", "Navigation", "Headline", "Button", "Gallery", "Footer"].forEach((l, i) => { g.fillStyle = i === 3 ? "#FF6A3D" : "rgba(244,239,230,.5)"; g.fillText(l, 22, 86 + i * 34); });
      // artboard
      g.fillStyle = "#F4EFE6"; g.fillRect(230, 76, 554, 500);
      g.fillStyle = "#11100F"; g.font = "800 72px Archivo, Arial, sans-serif"; g.fillText("Forge", 268, 196); g.fillText("ideas.", 268, 266);
      g.fillStyle = "#FF6A3D"; roundRect(g, 268, 300, 170, 50, 25); g.fill();
      g.fillStyle = "#F4EFE6"; g.font = "600 20px Archivo, Arial, sans-serif"; g.fillText("Start a project", 284, 332);
      g.fillStyle = "#d9d2c6"; g.fillRect(268, 384, 478, 160);
      g.strokeStyle = "#FF6A3D"; g.lineWidth = 3; g.strokeRect(262, 140, 260, 140);
      g.fillStyle = "#FF6A3D"; [[262, 140], [522, 140], [262, 280], [522, 280]].forEach(([x, y]) => g.fillRect(x - 5, y - 5, 10, 10));
      // inspector
      g.fillStyle = "rgba(244,239,230,.5)"; g.fillText("Fill", w - 196, 90);
      ["#11100F", "#1B1A19", "#F4EFE6", "#A8A49E", "#FF6A3D"].forEach((c, i) => { g.fillStyle = c; roundRect(g, w - 196 + i * 36, 104, 28, 28, 6); g.fill(); });
      g.fillStyle = "rgba(244,239,230,.5)"; g.fillText("Type  Archivo 800", w - 196, 170);
      g.fillStyle = "rgba(244,239,230,.12)"; for (let i = 0; i < 6; i++) g.fillRect(w - 196, 196 + i * 30, 170, 12);
    });
    const mon = new Group();
    const mbody = new Mesh(new BoxGeometry(0.66, 0.4, 0.02), M.black);
    const mscr = new Mesh(new PlaneGeometry(0.635, 0.384), new MeshBasicMaterial({ map: uiTex, toneMapped: false }));
    mscr.position.z = 0.0105;
    const neck = new Mesh(new BoxGeometry(0.04, 0.16, 0.02), M.silver); neck.position.set(0, -0.26, -0.03);
    const foot = new Mesh(new BoxGeometry(0.2, 0.01, 0.12), M.silver); foot.position.set(0, -0.335, -0.01);
    mon.add(mbody, mscr, neck, foot);
    mon.position.set(0, 0.955, -0.08);
    d.add(mon);
    // tablet and pen, keyboard
    const tab = new Mesh(new BoxGeometry(0.26, 0.008, 0.18), M.black); tab.position.set(0.28, 0.622, 0.13); tab.rotation.y = -0.25; d.add(tab);
    const tabScr = new Mesh(new PlaneGeometry(0.24, 0.16), new MeshBasicMaterial({ color: 0x2a2724 })); tabScr.rotation.x = -Math.PI / 2; tabScr.position.set(0.28, 0.627, 0.13); tabScr.rotation.z = -0.25; d.add(tabScr);
    const pen = new Mesh(new CylinderGeometry(0.006, 0.006, 0.17, 8), M.orange); pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.6; pen.position.set(0.3, 0.635, 0.13); d.add(pen);
    const kb = new Mesh(new BoxGeometry(0.34, 0.01, 0.1), M.ivory); kb.position.set(-0.08, 0.622, 0.15); d.add(kb);
    // floating interface pieces: palette, type, bezier
    const chips = [];
    const chipDefs = [
      (g, w, h) => { ["#11100F", "#1B1A19", "#F4EFE6", "#A8A49E", "#FF6A3D"].forEach((c, i) => { g.fillStyle = c; roundRect(g, 14 + i * 46, 30, 38, 68, 8); g.fill(); }); },
      (g, w, h) => { g.fillStyle = "#F4EFE6"; g.font = "800 84px Archivo, Arial, sans-serif"; g.textAlign = "center"; g.fillText("Aa", w / 2, 98); },
      (g, w, h) => { g.strokeStyle = "#F4EFE6"; g.lineWidth = 4; g.beginPath(); g.moveTo(26, 100); g.bezierCurveTo(70, 10, 180, 130, 230, 30); g.stroke(); g.strokeStyle = "#FF6A3D"; g.lineWidth = 2; g.beginPath(); g.moveTo(26, 100); g.lineTo(70, 10); g.moveTo(230, 30); g.lineTo(180, 130); g.stroke(); g.fillStyle = "#FF6A3D"; [[70, 10], [180, 130]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }); },
    ];
    chipDefs.forEach((fn, i) => {
      const t = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "rgba(27,26,25,.92)"; roundRect(g, 2, 2, w - 4, h - 4, 18); g.fill(); g.strokeStyle = "rgba(244,239,230,.25)"; g.lineWidth = 2; roundRect(g, 2, 2, w - 4, h - 4, 18); g.stroke(); fn(g, w, h); });
      const m = new Mesh(new PlaneGeometry(0.26, 0.13), new MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, side: DoubleSide }));
      const ang = (i - 1) * 0.55;
      m.userData.home = new Vector3(Math.sin(ang) * 0.36, 1.32 + (i === 1 ? 0.06 : 0), 0.05 + Math.cos(ang) * 0.06);
      m.position.copy(m.userData.home); m.rotation.y = -ang * 0.6;
      d.add(m); chips.push(m);
    });
    // desk lamp
    const lamp = new Group();
    const lbase = new Mesh(new CylinderGeometry(0.05, 0.05, 0.012, 24), M.graphite);
    const arm = new Mesh(new CylinderGeometry(0.006, 0.006, 0.34, 8), M.graphite); arm.position.set(0.05, 0.16, 0); arm.rotation.z = -0.3;
    const head = new Mesh(new ConeGeometry(0.05, 0.07, 24, 1, true), M.graphite); head.position.set(0.11, 0.33, 0); head.rotation.z = 2.4;
    const bulb = new Mesh(new SphereGeometry(0.018, 12, 8), new MeshBasicMaterial({ color: 0xffe2c2, toneMapped: false })); bulb.position.set(0.125, 0.315, 0);
    lamp.add(lbase, arm, head, bulb);
    lamp.position.set(-0.4, 0.623, -0.08);
    d.add(lamp);
    return {
      focus: new Vector3(0, 0.17 + 0.955, -0.08),
      idle(t, dt, h) {
        chips.forEach((c, i) => { c.position.y = c.userData.home.y + Math.sin(t * 1.2 + i * 1.9) * 0.025 + h * 0.05; c.rotation.z = Math.sin(t * 0.8 + i) * 0.04; });
      },
      // mechanical architecture opens: the arch splits and slides apart, the workstation comes forward
      anim(p) {
        const a = ease(seg(p, 0, 0.5)), b = ease(seg(p, 0.3, 1));
        shell.L.position.x = -a * 0.55; shell.R.position.x = a * 0.55;
        shell.L.rotation.y = a * 0.5; shell.R.rotation.y = -a * 0.5;
        chips.forEach((c, i) => { c.position.x = c.userData.home.x + (i - 1) * a * 0.6; c.position.y = c.userData.home.y + a * 0.35; c.material.opacity = 1 - b; });
        mon.scale.setScalar(1 + b * 0.5); mon.position.z = -0.08 + b * 0.35;
      },
      focusMesh: mscr,
    };
  }

  // ---------- 03 FOUR STAGES: an engineered circular timeline that unfolds ----------
  function stages(shell) {
    const d = new Group(); shell.stage.add(d);
    const C = new Vector3(0, 0.86, 0);
    const ring = new Mesh(new TorusGeometry(0.44, 0.03, 18, 96), M.silver);
    ring.position.copy(C);
    const inner = new Mesh(new TorusGeometry(0.33, 0.006, 8, 96), M.brass);
    inner.position.copy(C);
    // 60 machined ticks
    const ticks = new InstancedMesh(new BoxGeometry(0.004, 0.03, 0.01), M.silver, 60);
    const o = new Object3D();
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; o.position.set(Math.cos(a) * 0.385, Math.sin(a) * 0.385, 0); o.rotation.z = a + Math.PI / 2; o.scale.y = i % 15 === 0 ? 2 : 1; o.updateMatrix(); ticks.setMatrixAt(i, o.matrix); }
    const tickG = new Group(); tickG.add(ticks); tickG.position.copy(C);
    // centre disc that names the active stage
    const names = ["Discovery", "Planning", "Design & build", "Launch"];
    const discTex = canvasTex(256, 256, () => {});
    let shown = -1;
    function paintDisc(i) {
      if (shown === i) return; shown = i;
      const g = discTex.image.getContext("2d");
      g.clearRect(0, 0, 256, 256);
      g.fillStyle = "#151413"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
      g.fillStyle = "#FF6A3D"; g.font = "800 66px Archivo, Arial, sans-serif"; g.textAlign = "center"; g.fillText(String(i + 1).padStart(2, "0"), 128, 128);
      g.fillStyle = "#F4EFE6"; g.font = "600 24px Archivo, Arial, sans-serif"; g.fillText(names[i], 128, 172);
      discTex.needsUpdate = true;
    }
    paintDisc(0);
    const disc = new Mesh(new CircleGeometry(0.24, 48), new MeshBasicMaterial({ map: discTex, transparent: true, toneMapped: false }));
    disc.position.copy(C); disc.position.z = 0.01;
    // the four stage lights
    const nodes = [];
    const nodeGeo = new CapsuleGeometry(0.034, 0.05, 6, 14);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 2 - (i / 4) * Math.PI * 2;
      const m = new Mesh(nodeGeo, new MeshStandardMaterial({ color: 0xeee7db, emissive: ORANGE, emissiveIntensity: 0, roughness: 0.35, metalness: 0.2 }));
      m.userData.ring = new Vector3(C.x + Math.cos(a) * 0.44, C.y + Math.sin(a) * 0.44, 0.03);
      m.userData.line = new Vector3(-0.48 + i * 0.32, C.y, 0.06);
      m.userData.rz = a + Math.PI / 2;
      m.position.copy(m.userData.ring); m.rotation.z = m.userData.rz;
      d.add(m); nodes.push(m);
    }
    const line = new Mesh(new BoxGeometry(1, 0.008, 0.008), new MeshBasicMaterial({ color: ORANGE, toneMapped: false }));
    line.position.set(0, C.y, 0.06); line.scale.x = 0.001; d.add(line);
    // stand
    const stem = new Mesh(new BoxGeometry(0.03, 0.42, 0.03), M.graphite); stem.position.set(0, 0.21, 0);
    const base = new Mesh(new BoxGeometry(0.4, 0.02, 0.14), M.graphite); base.position.set(0, 0.01, 0);
    d.add(ring, inner, tickG, disc, stem, base);
    let active = 0, open = 0;
    return {
      focus: new Vector3(0, 0.17 + 0.86, 0.04),
      idle(t, dt, h) {
        if (open < 0.01) {
          const i = Math.floor(t * 0.7) % 4;
          if (i !== active) { active = i; paintDisc(i); }
        }
        tickG.rotation.z = -t * 0.15;
        inner.rotation.z = t * 0.3;
        nodes.forEach((n, j) => {
          const on = (j === active ? 1 : j < active ? 0.25 : 0) + h * 0.3;
          n.material.emissiveIntensity += (on * 2.2 - n.material.emissiveIntensity) * Math.min(1, dt * 6);
        });
      },
      // the circle unfolds into a straight timeline
      anim(p) {
        open = p;
        const a = ease(seg(p, 0.05, 0.75));
        ring.scale.setScalar(Math.max(0.001, 1 - a)); inner.scale.setScalar(Math.max(0.001, 1 - a)); tickG.scale.setScalar(Math.max(0.001, 1 - a * 1.2));
        disc.material.opacity = 1 - ease(seg(p, 0, 0.4));
        nodes.forEach((n, j) => {
          const k = ease(seg(p, 0.05 + j * 0.06, 0.7 + j * 0.06));
          n.position.lerpVectors(n.userData.ring, n.userData.line, k);
          n.rotation.z = MathUtils.lerp(n.userData.rz, Math.PI / 2, k);
          if (p > 0) n.material.emissiveIntensity = 1.2 + k * 1.6;
        });
        line.scale.x = Math.max(0.001, ease(seg(p, 0.45, 0.95)) * 0.98);
        shell.L.position.x = -a * 0.1; shell.R.position.x = a * 0.1;
      },
      focusMesh: disc,
    };
  }

  // ---------- 04 THE PROJECT DESK: a writing desk, a sealed brief and a warm lamp ----------
  function desk(shell) {
    const d = new Group(); shell.stage.add(d);
    const top = new Mesh(new BoxGeometry(0.92, 0.035, 0.46), M.ivory);
    top.position.set(0, 0.58, 0.02); top.castShadow = !lite; top.receiveShadow = true;
    d.add(top);
    for (const [x, z] of [[-0.42, -0.17], [0.42, -0.17], [-0.42, 0.21], [0.42, 0.21]]) {
      const leg = new Mesh(new CylinderGeometry(0.012, 0.009, 0.58, 10), M.brass);
      leg.position.set(x, 0.29, z); d.add(leg);
    }
    // the brief: a document sheet on the desk
    const docTex = canvasTex(256, 340, (g, w, h) => {
      g.fillStyle = "#f6f1e8"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#11100F"; g.font = "800 22px Archivo, Arial, sans-serif"; g.fillText("PROJECT BRIEF", 22, 44);
      g.fillStyle = "#FF6A3D"; g.fillRect(22, 56, 40, 4);
      g.fillStyle = "rgba(17,16,15,.22)"; for (let i = 0; i < 11; i++) g.fillRect(22, 88 + i * 20, i % 3 === 2 ? 120 : 210, 6);
    });
    const doc = new Mesh(new PlaneGeometry(0.22, 0.29), new MeshStandardMaterial({ map: docTex, roughness: 0.9 }));
    doc.rotation.x = -Math.PI / 2; doc.rotation.z = 0.18; doc.position.set(-0.22, 0.599, 0.06); d.add(doc);
    const pen = new Mesh(new CylinderGeometry(0.007, 0.007, 0.16, 10), M.black); pen.rotation.z = Math.PI / 2; pen.rotation.y = -0.5; pen.position.set(-0.05, 0.606, 0.12); d.add(pen);
    const nib = new Mesh(new ConeGeometry(0.007, 0.025, 10), M.brass); nib.rotation.z = -Math.PI / 2; nib.position.set(0.035, 0.606, 0.165); nib.rotation.y = -0.5; d.add(nib);
    // the envelope, standing on a brass holder, facing the visitor
    const env = new Group();
    const EW = 0.4, EH = 0.26;
    const back = new Mesh(new BoxGeometry(EW, EH, 0.012), M.paper);
    const letterTex = canvasTex(256, 168, (g, w, h) => { g.fillStyle = "#fbf8f2"; g.fillRect(0, 0, w, h); g.fillStyle = "#11100F"; g.font = "800 24px Archivo, Arial, sans-serif"; g.fillText("Let's build it.", 20, 48); g.fillStyle = "rgba(17,16,15,.2)"; for (let i = 0; i < 4; i++) g.fillRect(20, 72 + i * 20, 200 - i * 30, 6); });
    const letter = new Mesh(new PlaneGeometry(EW - 0.04, EH - 0.03), new MeshStandardMaterial({ map: letterTex, roughness: 0.85, side: DoubleSide }));
    letter.position.set(0, 0, 0.004);
    const front = new Mesh(new PlaneGeometry(EW, EH * 0.62), M.paper);
    front.position.set(0, -EH * 0.19, 0.0085);
    const flapShape = new Shape(); flapShape.moveTo(-EW / 2, 0); flapShape.lineTo(EW / 2, 0); flapShape.lineTo(0, -EH * 0.58); flapShape.lineTo(-EW / 2, 0);
    const flapGeo = new ExtrudeGeometry(flapShape, { depth: 0.002, bevelEnabled: false });
    const flap = new Mesh(flapGeo, new MeshStandardMaterial({ color: 0xe9e1d3, roughness: 0.8, side: DoubleSide }));
    const hinge = new Group(); hinge.position.set(0, EH / 2, 0.009); hinge.add(flap);
    const seal = new Mesh(new CylinderGeometry(0.03, 0.03, 0.012, 28), M.orange);
    seal.rotation.x = Math.PI / 2; seal.position.set(0, -EH * 0.58 + 0.02, 0.006);
    flap.add(seal);
    env.add(back, letter, front, hinge);
    env.position.set(0.12, 0.78, -0.04); env.rotation.x = -0.18;
    const holder = new Mesh(new BoxGeometry(0.3, 0.02, 0.06), M.brass); holder.position.set(0.12, 0.607, -0.02);
    d.add(env, holder);
    // warm lamp
    const lamp = new Group();
    const lb = new Mesh(new CylinderGeometry(0.055, 0.06, 0.015, 24), M.brass);
    const stem = new Mesh(new CylinderGeometry(0.006, 0.006, 0.42, 8), M.brass); stem.position.y = 0.21;
    const shade = new Mesh(new ConeGeometry(0.09, 0.09, 32, 1, true), new MeshStandardMaterial({ color: 0x1e1d1b, roughness: 0.4, metalness: 0.6, side: DoubleSide }));
    shade.position.set(0, 0.44, 0);
    const bulbMat = new MeshBasicMaterial({ color: 0xffd9b0, toneMapped: false });
    const bulb = new Mesh(new SphereGeometry(0.025, 14, 10), bulbMat); bulb.position.set(0, 0.405, 0);
    lamp.add(lb, stem, shade, bulb);
    lamp.position.set(0.36, 0.598, -0.12);
    d.add(lamp);
    const lampGlow = new Sprite(new SpriteMaterial({ map: glow, color: 0xffc08a, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false }));
    lampGlow.scale.set(0.7, 0.7, 1); lampGlow.position.set(0.36, 0.99, -0.12); d.add(lampGlow);
    const pool = new Mesh(new CircleGeometry(0.34, 32), new MeshBasicMaterial({ map: glow, color: 0xffb67a, transparent: true, opacity: 0.4, blending: AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(0.15, 0.6, 0.02); d.add(pool);
    let lampLight = null;
    if (!lite) { lampLight = new PointLight(0xffb27a, 1.2, 1.6, 2); lampLight.position.set(0.36, 0.98, -0.08); d.add(lampLight); }
    return {
      focus: new Vector3(0.12, 0.17 + 0.8, -0.04),
      idle(t, dt, h) {
        const f = 1 + Math.sin(t * 2.3) * 0.02 + h * 0.4;
        lampGlow.material.opacity = 0.5 * f; pool.material.opacity = 0.35 * f;
        if (lampLight) lampLight.intensity = 1.2 * f;
        env.position.y = 0.78 + h * 0.04;
      },
      // the envelope opens and the brief rises out of it towards the visitor
      anim(p) {
        const a = ease(seg(p, 0, 0.4)), b = ease(seg(p, 0.3, 0.75)), c = ease(seg(p, 0.6, 1));
        hinge.rotation.x = -a * 2.6;
        env.rotation.x = -0.18 * (1 - a);
        letter.position.y = b * 0.2;
        letter.position.z = 0.004 + c * 0.25;
        letter.scale.setScalar(1 + c * 0.8);
        lampGlow.material.opacity = 0.5 + p * 0.8;
        if (lampLight) lampLight.intensity = 1.2 + p * 3;
      },
      focusMesh: letter,
    };
  }

  const makers = { work: showroom, services: workshop, process: stages, start: desk };
  return PORTALS.map((def) => {
    const shell = makeShell(def);
    const inner = makers[def.key](shell);
    // generous invisible hit volume: the whole portal is one target
    const hit = new Mesh(new BoxGeometry(1.4, 2.1, 1.4), new MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.0;
    shell.g.add(hit);
    shell.g.scale.setScalar(0.001);
    return {
      ...def, ...shell, ...inner, hit,
      hover: 0, hoverGoal: 0, lit: 0, litGoal: 0, appear: 0, appearGoal: 0, open: 0, dim: 0,
      update(t, dt) {
        this.hover += (this.hoverGoal - this.hover) * Math.min(1, dt * 7);
        this.lit += (this.litGoal - this.lit) * Math.min(1, dt * 3);
        this.appear += (this.appearGoal - this.appear) * Math.min(1, dt * 3.2);
        const s = Math.max(0.001, ease(Math.min(1, this.appear)));
        this.g.scale.setScalar(s * (this.baseScale || 1));
        const h = this.hover * (1 - this.dim);
        inner.idle(t, dt, h);
        this.ring.material.opacity = (0.15 + this.lit * 0.35 + h * 0.5 + this.open * 0.5) * (1 - this.dim * 0.8);
        this.field.material.opacity = (0.04 + this.lit * 0.08 + h * 0.22 + this.open * 0.6) * (1 - this.dim * 0.8);
        this.halo.material.opacity = (this.lit * 0.05 + h * 0.18 + this.open * 0.35) * (1 - this.dim);
        this.stage.position.y = 0.17 + h * 0.03;
        if (this.open > 0.0001 || this._wasOpen) { inner.anim(this.open); this._wasOpen = this.open > 0.0001; }
      },
    };
  });
}
