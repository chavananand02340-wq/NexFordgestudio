// The NexForge studio: an architectural production space built around one cinematic media wall.
// Polished concrete floor, mineral-plaster walls, a deep recessed screen bay with hidden cove light,
// receding portal frames for depth, a walnut slat wall and a stage dais for the host.
import {
  Group, Mesh, InstancedMesh, Object3D, Sprite, PlaneGeometry, BoxGeometry, CylinderGeometry, TorusGeometry, CircleGeometry, RingGeometry,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, SpriteMaterial, CanvasTexture, SRGBColorSpace, Color,
  AdditiveBlending, SpotLight, PointLight, HemisphereLight, DirectionalLight, MathUtils,
} from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { concreteFloor, plaster, walnut, glowTex, washTex, canvasTex, roundRect } from "./tex.js";

export const PALETTE = { charcoal: 0x11100f, graphite: 0x1b1a19, ivory: 0xf4efe6, silver: 0xa8a49e, orange: 0xff6a3d };
const ORANGE = new Color(PALETTE.orange);

export function buildEnvironment({ scene, renderer, lite }) {
  const env = new Group();
  scene.add(env);

  const M = {
    metal: new MeshStandardMaterial({ color: 0x2a2825, roughness: 0.32, metalness: 0.85 }),
    darkMetal: new MeshStandardMaterial({ color: 0x161514, roughness: 0.4, metalness: 0.7 }),
    silver: new MeshStandardMaterial({ color: 0xb8b3ac, roughness: 0.28, metalness: 0.95 }),
    bronze: new MeshStandardMaterial({ color: 0x9c7b5c, roughness: 0.3, metalness: 0.9 }),
    plaster: new MeshStandardMaterial({ color: 0xffffff, map: plaster("#1f1d1b", 3), roughness: 0.92, metalness: 0 }),
    plasterLight: new MeshStandardMaterial({ color: 0xffffff, map: plaster("#2b2825", 9), roughness: 0.9, metalness: 0 }),
    stone: new MeshStandardMaterial({ color: 0x262422, roughness: 0.5, metalness: 0.1 }),
    walnut: new MeshStandardMaterial({ color: 0xffffff, map: walnut(), roughness: 0.55, metalness: 0 }),
    cove: new MeshBasicMaterial({ color: 0xffe6cc, toneMapped: false }),
    coveOr: new MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.8, toneMapped: false }),
  };

  /* ---------- Floor: polished concrete with a soft real reflection on capable devices ---------- */
  const fl = concreteFloor();
  const floorMat = new MeshStandardMaterial({ color: 0xffffff, map: fl.color, roughnessMap: fl.rough, roughness: 0.62, metalness: 0.1, envMapIntensity: 0.4 });
  let reflector = null;
  if (!lite) {
    reflector = new Reflector(new PlaneGeometry(34, 34), {
      textureWidth: Math.min(1024, innerWidth * 0.6), textureHeight: Math.min(1024, innerHeight * 0.6), color: 0x5a5753,
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.y = -0.002;
    env.add(reflector);
    floorMat.transparent = true;
    floorMat.opacity = 0.86;
    floorMat.depthWrite = true;
  }
  const floor = new Mesh(new PlaneGeometry(34, 34), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  env.add(floor);

  /* ---------- Media wall: deep recessed bay with the screen set into it ---------- */
  const WZ = -6.2; // wall face
  const BAY = { w: 7.3, h: 4.15, y0: 0.62, d: 0.9 };
  const wall = new Group();
  const wallH = 9;
  const side = (BAY.w / 2);
  const leftW = new Mesh(new BoxGeometry(14, wallH, 0.4), M.plaster);
  leftW.position.set(-side - 7, wallH / 2, WZ - 0.2);
  const rightW = leftW.clone(); rightW.position.x = side + 7;
  const lintel = new Mesh(new BoxGeometry(BAY.w, wallH - BAY.y0 - BAY.h, 0.4), M.plaster);
  lintel.position.set(0, BAY.y0 + BAY.h + (wallH - BAY.y0 - BAY.h) / 2, WZ - 0.2);
  const sill = new Mesh(new BoxGeometry(BAY.w, BAY.y0, 0.4), M.plaster);
  sill.position.set(0, BAY.y0 / 2, WZ - 0.2);
  // inside of the bay
  const bayBack = new Mesh(new PlaneGeometry(BAY.w, BAY.h), M.darkMetal);
  bayBack.position.set(0, BAY.y0 + BAY.h / 2, WZ - BAY.d);
  const bayTop = new Mesh(new PlaneGeometry(BAY.w, BAY.d), M.plasterLight);
  bayTop.rotation.x = Math.PI / 2; bayTop.position.set(0, BAY.y0 + BAY.h, WZ - BAY.d / 2);
  const bayBot = new Mesh(new PlaneGeometry(BAY.w, BAY.d), M.stone);
  bayBot.rotation.x = -Math.PI / 2; bayBot.position.set(0, BAY.y0, WZ - BAY.d / 2);
  const bayL = new Mesh(new PlaneGeometry(BAY.d, BAY.h), M.plasterLight);
  bayL.rotation.y = Math.PI / 2; bayL.position.set(-BAY.w / 2, BAY.y0 + BAY.h / 2, WZ - BAY.d / 2);
  const bayR = bayL.clone(); bayR.rotation.y = -Math.PI / 2; bayR.position.x = BAY.w / 2;
  // hidden cove light running round the inside lip of the bay
  const coveT = new Mesh(new BoxGeometry(BAY.w - 0.1, 0.014, 0.014), M.cove);
  coveT.position.set(0, BAY.y0 + BAY.h - 0.03, WZ - 0.12);
  const coveB = coveT.clone(); coveB.position.y = BAY.y0 + 0.03;
  const coveSideGeo = new BoxGeometry(0.014, BAY.h - 0.1, 0.014);
  const coveL = new Mesh(coveSideGeo, M.cove); coveL.position.set(-BAY.w / 2 + 0.03, BAY.y0 + BAY.h / 2, WZ - 0.12);
  const coveR = coveL.clone(); coveR.position.x = BAY.w / 2 - 0.03;
  // bronze reveal on the wall face
  const revealGeoH = new BoxGeometry(BAY.w + 0.16, 0.05, 0.06), revealGeoV = new BoxGeometry(0.05, BAY.h + 0.16, 0.06);
  const rT = new Mesh(revealGeoH, M.bronze); rT.position.set(0, BAY.y0 + BAY.h + 0.055, WZ + 0.02);
  const rB = new Mesh(revealGeoH, M.bronze); rB.position.set(0, BAY.y0 - 0.055, WZ + 0.02);
  const rL = new Mesh(revealGeoV, M.bronze); rL.position.set(-BAY.w / 2 - 0.055, BAY.y0 + BAY.h / 2, WZ + 0.02);
  const rR = rL.clone(); rR.position.x = BAY.w / 2 + 0.055;
  wall.add(leftW, rightW, lintel, sill, bayBack, bayTop, bayBot, bayL, bayR, coveT, coveB, coveL, coveR, rT, rB, rL, rR);
  for (const m of [leftW, rightW, lintel, sill, bayL, bayR, bayBot]) m.receiveShadow = true;

  // studio wordmark set into the lintel, like signage cut into stone
  const sign = canvasTex(1024, 96, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = "rgba(244,239,230,.82)";
    g.font = "600 44px Archivo, 'Helvetica Neue', Arial, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    const txt = "N E X F O R G E     S T U D I O";
    g.fillText(txt, w / 2, h / 2);
  });
  const signMesh = new Mesh(new PlaneGeometry(3.2, 0.3), new MeshBasicMaterial({ map: sign, transparent: true, opacity: 0.7, depthWrite: false }));
  signMesh.position.set(0, BAY.y0 + BAY.h + 0.55, WZ + 0.01);
  wall.add(signMesh);
  env.add(wall);

  /* ---------- The screen: a cinematic display set into the bay ---------- */
  const SW = 1600, SH = 900;
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = SW; screenCanvas.height = SH;
  const screenTex = new CanvasTexture(screenCanvas);
  screenTex.colorSpace = SRGBColorSpace;
  screenTex.anisotropy = 4;
  const SCW = 6.4, SCH = SCW * (SH / SW);
  const screen = new Group();
  const panel = new Mesh(new PlaneGeometry(SCW, SCH), new MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  const bezel = new Mesh(new BoxGeometry(SCW + 0.08, SCH + 0.08, 0.08), new MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.3, metalness: 0.6 }));
  bezel.position.z = -0.045;
  screen.add(bezel, panel);
  screen.position.set(0, BAY.y0 + BAY.h / 2, WZ - BAY.d + 0.12);
  env.add(screen);

  // the screen's light spilling into the bay and onto the floor
  const glow = glowTex("rgba(255,190,150,.9)", "rgba(255,120,70,.25)", "rgba(255,106,61,0)");
  const spillSprite = new Sprite(new SpriteMaterial({ map: glow, transparent: true, opacity: 0.0, blending: AdditiveBlending, depthWrite: false }));
  spillSprite.scale.set(SCW * 1.5, SCH * 1.4, 1);
  spillSprite.position.set(0, screen.position.y, WZ - BAY.d + 0.05);
  env.add(spillSprite);
  const floorPool = new Mesh(new PlaneGeometry(9, 5), new MeshBasicMaterial({ map: glow, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
  floorPool.rotation.x = -Math.PI / 2; floorPool.position.set(0, 0.004, WZ + 1.6);
  env.add(floorPool);

  /* ---------- Receding portal frames, walnut slat wall, column uplights ---------- */
  const frames = new Group();
  const frameZ = [-4.4, -1.6, 1.2];
  const colGeo = new BoxGeometry(0.34, 7, 0.34);
  const beamGeo = new BoxGeometry(1, 0.34, 0.34);
  const wash = washTex();
  frameZ.forEach((z, i) => {
    for (const s of [-1, 1]) {
      const x = s * (5.4 + i * 0.25);
      const col = new Mesh(colGeo, M.metal);
      col.position.set(x, 3.5, z);
      col.castShadow = !lite; col.receiveShadow = true;
      frames.add(col);
      // base uplight: a warm wash that climbs the column
      const up = new Mesh(new PlaneGeometry(0.9, 3.2), new MeshBasicMaterial({ map: wash, transparent: true, opacity: 0.32, blending: AdditiveBlending, depthWrite: false }));
      up.position.set(x, 1.6, z + 0.18);
      frames.add(up);
      const ledG = new Mesh(new BoxGeometry(0.3, 0.02, 0.06), M.cove);
      ledG.position.set(x, 0.02, z + 0.22);
      frames.add(ledG);
    }
    const beam = new Mesh(beamGeo, M.metal);
    beam.scale.x = 2 * (5.4 + i * 0.25);
    beam.position.set(0, 7, z);
    frames.add(beam);
  });
  env.add(frames);

  // walnut slat wall running along the left, and a graphite one on the right
  const slatGeo = new BoxGeometry(0.06, 6.2, 0.1);
  const slatCount = 44;
  const slatsL = new InstancedMesh(slatGeo, M.walnut, slatCount);
  const slatsR = new InstancedMesh(slatGeo, M.metal, slatCount);
  const d = new Object3D();
  for (let i = 0; i < slatCount; i++) {
    d.position.set(-7.4, 3.1, WZ + 0.5 + i * 0.14);
    d.rotation.y = Math.PI / 2;
    d.updateMatrix(); slatsL.setMatrixAt(i, d.matrix);
    d.position.x = 7.4; d.updateMatrix(); slatsR.setMatrixAt(i, d.matrix);
  }
  slatsL.receiveShadow = slatsR.receiveShadow = true;
  env.add(slatsL, slatsR);
  const sideBackL = new Mesh(new PlaneGeometry(14, 9), M.plaster);
  sideBackL.rotation.y = Math.PI / 2; sideBackL.position.set(-7.5, 4.5, 0);
  const sideBackR = sideBackL.clone(); sideBackR.rotation.y = -Math.PI / 2; sideBackR.position.x = 7.5;
  env.add(sideBackL, sideBackR);

  /* ---------- Stage dais for the host ---------- */
  const dais = new Group();
  const daisTop = new Mesh(new CylinderGeometry(2.3, 2.34, 0.09, 96), new MeshStandardMaterial({ color: 0x1c1b19, roughness: 0.35, metalness: 0.5 }));
  daisTop.position.y = 0.045; daisTop.receiveShadow = true;
  const daisRing = new Mesh(new TorusGeometry(2.18, 0.008, 6, 160), M.coveOr);
  daisRing.rotation.x = Math.PI / 2; daisRing.position.y = 0.092;
  const daisEdge = new Mesh(new TorusGeometry(2.32, 0.012, 6, 160), M.silver);
  daisEdge.rotation.x = Math.PI / 2; daisEdge.position.y = 0.088;
  dais.add(daisTop, daisRing, daisEdge);
  dais.position.set(0, 0, -2.2);
  env.add(dais);

  /* ---------- Lights ---------- */
  const hemi = new HemisphereLight(0x9a8f82, 0x0a0908, 0);
  const key = new SpotLight(0xffeedd, 0, 30, 0.42, 0.75, 1.2);
  key.position.set(-3.2, 8.5, 5.5);
  key.target.position.set(0, 0.9, -2.2);
  key.castShadow = !lite;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02;
  key.shadow.camera.near = 2; key.shadow.camera.far = 20;
  const rim = new DirectionalLight(0xffc9a8, 0);
  rim.position.set(4, 5, -6);
  const cool = new DirectionalLight(0xc8d3e6, 0);
  cool.position.set(-6, 3, -2);
  const screenLight = new PointLight(0xffb896, 0, 14, 1.6);
  screenLight.position.set(0, 2.6, WZ + 1.4);
  const fill = new PointLight(0xfff1e2, 0, 12, 2);
  fill.position.set(1.5, 4.2, 5);
  env.add(hemi, key, key.target, rim, cool, screenLight, fill);

  const state = { lights: 0, coves: 0 };
  function setLights(v) {
    state.lights = v;
    key.intensity = v * 150;
    hemi.intensity = v * 0.4;
    rim.intensity = v * 1.4;
    cool.intensity = v * 0.35;
    fill.intensity = v * 1.3;
    M.cove.color.setRGB(0.62 * v, 0.5 * v, 0.38 * v);
    M.coveOr.opacity = 0.75 * v;
    signMesh.material.opacity = 0.65 * v;
    frames.children.forEach((c) => { if (c.material && c.material.blending === AdditiveBlending) c.material.opacity = 0.3 * v; });
  }
  function setScreenGlow(power, accent = 0) {
    screenLight.intensity = power * (5 + accent * 10);
    spillSprite.material.opacity = power * (0.16 + accent * 0.25);
    floorPool.material.opacity = power * (0.12 + accent * 0.2);
  }
  setLights(0);

  return {
    env, floor, reflector, dais, sign: signMesh, key, screen, panel, screenCanvas, screenTex, SCW, SCH, setLights, setScreenGlow, M,
    resizeReflector(w, h) { if (reflector) reflector.getRenderTarget().setSize(Math.min(1024, w * 0.6), Math.min(1024, h * 0.6)); },
  };
}

/* ---------- Screen content: identity, generative motion, and the focus states ---------- */
export function screenPainter(canvas, tex) {
  const g = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const logo = new Image();
  logo.src = "/mark-192.png";
  const s = { power: 0, focus: null, focusV: 0, flash: 0, sweep: -1, t: 0 };
  const ACC = { work: "#F4EFE6", services: "#D9B98F", process: "#A8A49E", start: "#FF6A3D" };

  function draw() {
    const t = s.t;
    g.globalAlpha = 1;
    g.fillStyle = "#070706"; g.fillRect(0, 0, W, H);
    if (s.power <= 0.001) { tex.needsUpdate = true; return; }
    g.globalAlpha = Math.min(1, s.power);
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#161513"); bg.addColorStop(1, "#0e0d0c");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    // slow generative contour field: the "forge" of ideas
    g.lineWidth = 1.4;
    for (let i = 0; i < 22; i++) {
      const y0 = H * (0.18 + i * 0.03);
      g.strokeStyle = i === 11 ? `rgba(255,106,61,${0.55 + s.flash * 0.3})` : `rgba(244,239,230,${0.035 + (i % 4 === 0 ? 0.03 : 0)})`;
      g.lineWidth = i === 11 ? 2.2 : 1.2;
      g.beginPath();
      for (let x = 0; x <= W; x += 20) {
        const y = y0 + Math.sin(x * 0.004 + t * 0.35 + i * 0.4) * 38 + Math.sin(x * 0.011 - t * 0.22 + i) * 14 + Math.cos(i * 0.7 + t * 0.15) * 20;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
    // vignette
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, W * 0.7);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.7)");
    g.fillStyle = vg; g.fillRect(0, 0, W, H);

    // frame marks
    g.strokeStyle = "rgba(244,239,230,.28)"; g.lineWidth = 2;
    for (const [x, y, dx, dy] of [[48, 48, 1, 1], [W - 48, 48, -1, 1], [48, H - 48, 1, -1], [W - 48, H - 48, -1, -1]]) {
      g.beginPath(); g.moveTo(x, y + dy * 30); g.lineTo(x, y); g.lineTo(x + dx * 30, y); g.stroke();
    }
    g.fillStyle = "rgba(244,239,230,.42)";
    g.font = "500 22px Archivo, Arial, sans-serif";
    g.textAlign = "left"; g.fillText("NEXFORGE / STUDIO", 90, 98);
    g.textAlign = "right"; g.fillText("NASHIK, INDIA", W - 90, 98);

    g.textAlign = "center";
    const fv = s.focusV;
    // identity
    if (fv < 0.99) {
      g.globalAlpha = Math.min(1, s.power) * (1 - fv);
      if (logo.complete && logo.naturalWidth) g.drawImage(logo, W / 2 - 70, H / 2 - 190, 140, 140);
      g.fillStyle = "#F4EFE6";
      g.font = "800 104px Archivo, Arial, sans-serif";
      g.fillText("NEXFORGE STUDIO", W / 2, H / 2 + 62);
      g.fillStyle = "#A8A49E";
      g.font = "500 28px Archivo, Arial, sans-serif";
      g.fillText("WEBSITES  ·  SOFTWARE  ·  SOCIAL  ·  BRAND", W / 2, H / 2 + 126);
    }
    if (s.focus && fv > 0.01) {
      g.globalAlpha = Math.min(1, s.power) * fv;
      const f = s.focus;
      g.fillStyle = ACC[f.key] || "#FF6A3D";
      g.font = "600 30px Archivo, Arial, sans-serif";
      g.fillText(`${f.n}  /  ${f.sub.toUpperCase()}`, W / 2, H / 2 - 74);
      g.fillStyle = "#F4EFE6";
      g.font = "800 132px Archivo, Arial, sans-serif";
      g.fillText(f.title.toUpperCase(), W / 2, H / 2 + 56);
      g.fillStyle = "#A8A49E";
      g.font = "500 30px Archivo, Arial, sans-serif";
      g.fillText(f.line, W / 2, H / 2 + 120);
    }
    if (s.sweep >= 0 && s.sweep <= 1) {
      const x = -400 + s.sweep * (W + 800);
      const sw = g.createLinearGradient(x - 220, 0, x + 220, 0);
      sw.addColorStop(0, "rgba(255,200,170,0)"); sw.addColorStop(0.5, "rgba(255,214,190,.28)"); sw.addColorStop(1, "rgba(255,200,170,0)");
      g.globalAlpha = 1;
      g.globalCompositeOperation = "lighter";
      g.fillStyle = sw; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "source-over";
    }
    if (s.flash > 0) {
      g.globalAlpha = s.flash * 0.55;
      g.fillStyle = "#FFB89A"; g.fillRect(0, 0, W, H);
    }
    g.globalAlpha = 1;
    tex.needsUpdate = true;
  }
  return { s, draw, logo };
}
