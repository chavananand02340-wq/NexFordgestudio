// The opening set: the Creative Director at his desk, building a site on his monitor.
// The camera pushes into that monitor; its picture turns into the NexForge ident, which is the same frame
// the big media wall shows, so the film can cut from the monitor to the wall and pull back into the studio.
// Local space: he sits at the origin facing +z; the desk and monitor are in front of him.
import {
  Group, Mesh, BoxGeometry, CylinderGeometry, PlaneGeometry, SphereGeometry, MeshStandardMaterial, MeshBasicMaterial,
  PointLight, CanvasTexture, SRGBColorSpace, Vector3, Sprite, SpriteMaterial, AdditiveBlending,
} from "three";
import { walnut, roundRect, glowTex } from "./tex.js";

export function buildDeskSet({ screenCanvas, aspect }) {
  const g = new Group();
  const M = {
    walnut: new MeshStandardMaterial({ color: 0xffffff, map: walnut(), roughness: 0.5, metalness: 0 }),
    black: new MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.35, metalness: 0.5 }),
    graphite: new MeshStandardMaterial({ color: 0x232220, roughness: 0.4, metalness: 0.7 }),
    silver: new MeshStandardMaterial({ color: 0xb9b4ad, roughness: 0.25, metalness: 0.95 }),
    leather: new MeshStandardMaterial({ color: 0x2a201a, roughness: 0.55, metalness: 0 }),
    ivory: new MeshStandardMaterial({ color: 0xe9e3d8, roughness: 0.6, metalness: 0 }),
    orange: new MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.4, metalness: 0.1 }),
  };

  // chair
  const chair = new Group();
  const seat = new Mesh(new BoxGeometry(0.5, 0.07, 0.48), M.leather); seat.position.set(0, 0.43, -0.02);
  const back = new Mesh(new BoxGeometry(0.48, 0.6, 0.06), M.leather); back.position.set(0, 0.8, -0.3); back.rotation.x = -0.1;
  const pole = new Mesh(new CylinderGeometry(0.025, 0.025, 0.34, 12), M.silver); pole.position.set(0, 0.23, -0.02);
  chair.add(seat, back, pole);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = new Mesh(new BoxGeometry(0.03, 0.025, 0.3), M.graphite);
    leg.position.set(Math.sin(a) * 0.15, 0.05, -0.02 + Math.cos(a) * 0.15); leg.rotation.y = a; chair.add(leg);
  }
  g.add(chair);

  // desk
  const DY = 0.74, DZ = 0.7;
  const top = new Mesh(new BoxGeometry(1.5, 0.04, 0.82), M.walnut); top.position.set(0, DY, DZ);
  g.add(top);
  for (const sx of [-1, 1]) {
    const leg = new Mesh(new BoxGeometry(0.04, DY, 0.7), M.graphite); leg.position.set(sx * 0.68, DY / 2, DZ); g.add(leg);
  }

  // monitor (faces him: its screen looks towards -z)
  const MW = 0.7, MH = MW / aspect;
  const mon = new Group();
  const body = new Mesh(new BoxGeometry(MW + 0.03, MH + 0.03, 0.025), M.black);
  const c = document.createElement("canvas"); c.width = 1024; c.height = Math.round(1024 / aspect);
  const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace;
  const panel = new Mesh(new PlaneGeometry(MW, MH), new MeshBasicMaterial({ map: tex, toneMapped: false }));
  panel.position.z = -0.0135; panel.rotation.y = Math.PI;
  const neck = new Mesh(new BoxGeometry(0.05, 0.2, 0.03), M.silver); neck.position.set(0, -MH / 2 - 0.06, 0.03);
  const foot = new Mesh(new BoxGeometry(0.24, 0.012, 0.16), M.silver); foot.position.set(0, -MH / 2 - 0.155, 0.02);
  mon.add(body, panel, neck, foot);
  const MY = DY + 0.02 + 0.155 + MH / 2;
  mon.position.set(0, MY, DZ + 0.3);
  g.add(mon);

  // keyboard, mouse, sketchbook, mug, lamp
  const kb = new Mesh(new BoxGeometry(0.42, 0.014, 0.13), M.ivory); kb.position.set(-0.02, DY + 0.027, DZ - 0.24); g.add(kb);
  const mouse = new Mesh(new SphereGeometry(0.028, 12, 8), M.ivory); mouse.scale.set(1, 0.5, 1.5); mouse.position.set(0.32, DY + 0.03, DZ - 0.22); g.add(mouse);
  const book = new Mesh(new BoxGeometry(0.22, 0.016, 0.3), M.black); book.position.set(-0.5, DY + 0.028, DZ - 0.05); book.rotation.y = 0.25; g.add(book);
  const band = new Mesh(new BoxGeometry(0.012, 0.018, 0.3), M.orange); band.position.set(-0.44, DY + 0.03, DZ - 0.035); band.rotation.y = 0.25; g.add(band);
  const mug = new Mesh(new CylinderGeometry(0.04, 0.036, 0.1, 18), M.ivory); mug.position.set(0.5, DY + 0.07, DZ + 0.02); g.add(mug);
  const lamp = new Group();
  const lb = new Mesh(new CylinderGeometry(0.07, 0.08, 0.02, 20), M.graphite);
  const la = new Mesh(new CylinderGeometry(0.008, 0.008, 0.46, 8), M.graphite); la.position.set(0, 0.23, 0); la.rotation.z = 0.25;
  const shade = new Mesh(new CylinderGeometry(0.03, 0.09, 0.12, 20, 1, true), M.orange); shade.position.set(-0.08, 0.46, 0); shade.rotation.z = 0.7;
  lamp.add(lb, la, shade);
  lamp.position.set(0.62, DY + 0.02, DZ + 0.15);
  g.add(lamp);
  const lampLight = new PointLight(0xffb27a, 2.2, 2.6, 1.6); lampLight.position.set(0.5, DY + 0.42, DZ + 0.1); g.add(lampLight);
  const glow = new Sprite(new SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.55 }));
  glow.scale.set(0.5, 0.5, 1); glow.position.set(0.53, DY + 0.43, DZ + 0.15); g.add(glow);
  // the monitor lights his face
  const monLight = new PointLight(0xffd9c2, 1.4, 1.6, 1.4); monLight.position.set(0, MY, DZ + 0.05); g.add(monLight);

  // monitor picture: a site being built in a design tool, then the NexForge ident (the big wall's own frame)
  const x = c.getContext("2d");
  const W = c.width, H = c.height;
  let t = 0, ident = 0, launchAt = 99;
  function drawUI() {
    x.fillStyle = "#1a1917"; x.fillRect(0, 0, W, H);
    x.fillStyle = "#232220"; x.fillRect(0, 0, W, 40); x.fillRect(0, 40, 170, H); x.fillRect(W - 190, 40, 190, H);
    ["#FF6A3D", "#A8A49E", "#5a5651"].forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(22 + i * 18, 20, 6, 0, 7); x.fill(); });
    x.font = "500 14px Archivo, Arial, sans-serif";
    ["Home", "Hero", "Navigation", "Headline", "Button", "Work", "Footer"].forEach((l, i) => { x.fillStyle = i === 3 ? "#FF6A3D" : "rgba(244,239,230,.5)"; x.fillText(l, 20, 80 + i * 30); });
    // artboard, assembling over time
    const ax = 200, ay = 64, aw = W - 420, ah = H - 96;
    x.fillStyle = "#F4EFE6"; x.fillRect(ax, ay, aw, ah);
    const k = (n) => Math.min(1, Math.max(0, t * 2.2 - n));
    x.globalAlpha = k(0); x.fillStyle = "#11100F"; x.fillRect(ax + 30, ay + 22, 90, 12); x.fillRect(ax + aw - 160, ay + 22, 130, 12);
    x.globalAlpha = k(0.4); x.font = "800 62px Archivo, Arial, sans-serif"; x.fillText("Your idea,", ax + 30, ay + 120);
    x.globalAlpha = k(0.9); x.fillText("forged.", ax + 30, ay + 182);
    // the launch button: the cursor clicks it and the screen bursts
    const bx = ax + 30, by = ay + 210, bw = 170, bh = 46;
    const pressed = t > launchAt && t < launchAt + 0.18;
    x.globalAlpha = k(1.4); x.fillStyle = pressed ? "#d94f25" : "#FF6A3D"; roundRect(x, bx + (pressed ? 3 : 0), by + (pressed ? 2 : 0), bw - (pressed ? 6 : 0), bh - (pressed ? 4 : 0), 23); x.fill();
    x.fillStyle = "#11100F"; x.font = "700 20px Archivo, Arial, sans-serif"; x.fillText("Launch  \u21B5", bx + 34, by + 30);
    x.globalAlpha = k(1.9); x.fillStyle = "#d9d2c6"; for (let i = 0; i < 3; i++) x.fillRect(ax + 30 + i * ((aw - 60) / 3), ay + 280, (aw - 60) / 3 - 14, ah - 300);
    x.globalAlpha = 1;
    // selection box follows the newest block
    const sy = t < 1.3 ? ay + 70 : t < 2 ? ay + 205 : ay + 275;
    x.strokeStyle = "#FF6A3D"; x.lineWidth = 2; x.strokeRect(ax + 24, sy, t < 2 ? 330 : aw - 48, t < 1.3 ? 130 : t < 2 ? 56 : ah - 290);
    // cursor
    let cx = ax + 260 + Math.sin(t * 2.4) * 120, cy = ay + 150 + Math.cos(t * 1.9) * 70;
    const go = Math.min(1, Math.max(0, (t - (launchAt - 0.7)) / 0.6));
    if (go > 0) { const e = go * go * (3 - 2 * go); cx += (bx + 120 - cx) * e; cy += (by + 26 - cy) * e; }
    x.fillStyle = "#11100F"; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 14, cy + 34); x.lineTo(cx + 20, cy + 20); x.lineTo(cx + 34, cy + 16); x.closePath(); x.fill();
    // inspector swatches
    ["#11100F", "#1B1A19", "#F4EFE6", "#A8A49E", "#FF6A3D"].forEach((col, i) => { x.fillStyle = col; roundRect(x, W - 172 + i * 32, 70, 24, 24, 5); x.fill(); });
    x.fillStyle = "rgba(244,239,230,.12)"; for (let i = 0; i < 6; i++) x.fillRect(W - 172, 120 + i * 28, 150, 10);
  }
  function update(dt) {
    t += dt;
    if (t > launchAt + 0.06) ident = Math.min(1, (t - launchAt - 0.06) / 0.22);
    if (ident < 1) drawUI();
    if (ident > 0) {
      x.globalAlpha = ident;
      x.drawImage(screenCanvas, 0, 0, W, H);
      x.globalAlpha = 1;
    }
    // the burst: a hot orange-white bloom from the button
    const bt = t - launchAt;
    if (bt > 0 && bt < 0.6) {
      const r = (bt / 0.6) * W * 1.3, a = 1 - bt / 0.6;
      const gr = x.createRadialGradient(240, H * 0.55, 0, 240, H * 0.55, r);
      gr.addColorStop(0, `rgba(255,244,230,${a})`); gr.addColorStop(0.35, `rgba(255,106,61,${a * 0.85})`); gr.addColorStop(1, "rgba(255,106,61,0)");
      x.fillStyle = gr; x.fillRect(0, 0, W, H);
    }
    tex.needsUpdate = true;
  }

  const toWorld = (v) => g.localToWorld(v.clone());
  return {
    g, update,
    setIdent(v) { ident = v; },
    restart(at = 99) { t = 0; ident = 0; launchAt = at; },
    monitor: { center: new Vector3(0, MY, DZ + 0.3 - 0.0135), w: MW, h: MH },
    toWorld,
  };
}
