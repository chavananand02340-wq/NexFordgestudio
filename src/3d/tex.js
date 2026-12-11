// Procedural textures for the studio: everything is drawn at runtime, so the scene ships no image files
// apart from the real project screenshots.
import { CanvasTexture, SRGBColorSpace, RepeatWrapping, LinearSRGBColorSpace } from "three";

export function canvasTex(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  draw(g, w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = srgb ? SRGBColorSpace : LinearSRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 4;
  return t;
}

// deterministic noise so the room looks the same on every visit
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function speckle(g, w, h, seed, n, alpha, light) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, s = r() * 2.2 + 0.4;
    g.fillStyle = light ? `rgba(255,248,236,${r() * alpha})` : `rgba(0,0,0,${r() * alpha})`;
    g.fillRect(x, y, s, s);
  }
}
function clouds(g, w, h, seed, n, alpha) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = (0.05 + r() * 0.22) * w;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const dark = r() > 0.5;
    gr.addColorStop(0, dark ? `rgba(0,0,0,${alpha})` : `rgba(255,246,230,${alpha * 0.6})`);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

// Polished concrete floor panel (one 2.4 m panel per repeat), with a fine seam on two edges
export function concreteFloor() {
  const color = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#242220"; g.fillRect(0, 0, w, h);
    clouds(g, w, h, 7, 26, 0.05);
    speckle(g, w, h, 11, 9000, 0.12, false);
    speckle(g, w, h, 12, 2500, 0.08, true);
    g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
    g.fillStyle = "rgba(255,240,220,.05)"; g.fillRect(0, 2, w, 1); g.fillRect(2, 0, 1, h);
  }, { repeat: [14, 14] });
  const rough = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#7a7a7a"; g.fillRect(0, 0, w, h);
    clouds(g, w, h, 21, 40, 0.25);
    speckle(g, w, h, 22, 3000, 0.25, true);
  }, { srgb: false, repeat: [14, 14] });
  return { color, rough };
}

// Mineral plaster for the walls
export function plaster(base = "#1e1c1a", seed = 3) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    clouds(g, w, h, seed, 70, 0.1);
    speckle(g, w, h, seed + 1, 5000, 0.12, false);
    speckle(g, w, h, seed + 2, 1500, 0.05, true);
  }, { repeat: [4, 2] });
}

// Walnut veneer
export function walnut() {
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = "#4a3426"; g.fillRect(0, 0, w, h);
    const r = rng(5);
    for (let i = 0; i < 90; i++) {
      const x = r() * w, wd = 0.6 + r() * 2.4;
      g.strokeStyle = r() > 0.5 ? `rgba(20,10,4,${0.1 + r() * 0.25})` : `rgba(255,210,160,${0.03 + r() * 0.06})`;
      g.lineWidth = wd;
      g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y * 0.02 + i) * 3 + Math.sin(y * 0.003 + i * 2) * 8, y);
      g.stroke();
    }
  });
}

export function glowTex(inner = "rgba(255,220,190,1)", mid = "rgba(255,150,100,.35)", outer = "rgba(255,106,61,0)") {
  return canvasTex(128, 128, (g) => {
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, inner); grd.addColorStop(0.35, mid); grd.addColorStop(1, outer);
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  });
}

// A vertical light wash for walls (uplight)
export function washTex() {
  return canvasTex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0);
    gr.addColorStop(0, "rgba(255,214,170,.9)"); gr.addColorStop(0.25, "rgba(255,190,140,.35)"); gr.addColorStop(1, "rgba(255,170,120,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sx = g.createLinearGradient(0, 0, w, 0);
    sx.addColorStop(0, "rgba(0,0,0,1)"); sx.addColorStop(0.5, "rgba(0,0,0,0)"); sx.addColorStop(1, "rgba(0,0,0,1)");
    g.globalCompositeOperation = "destination-out"; g.fillStyle = sx; g.fillRect(0, 0, w, h);
  });
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

export function loadImage(src) {
  return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}

// draw an image to cover a rect (object-fit: cover), anchored at the top
export function cover(g, img, x, y, w, h, anchorY = 0) {
  if (!img) { g.fillStyle = "#24211f"; g.fillRect(x, y, w, h); return; }
  const s = Math.max(w / img.width, h / img.height);
  const sw = w / s, sh = h / s;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) * anchorY, sw, sh, x, y, w, h);
}
