// ProjectDesk: the guide walks to the desk and reacts when the brief is ready.
import { WebGLRenderer, Scene, PerspectiveCamera, Mesh, PlaneGeometry, CircleGeometry, MeshStandardMaterial, MeshBasicMaterial, SpotLight, HemisphereLight, PointLight, Color, Vector3, ACESFilmicToneMapping, SRGBColorSpace, CanvasTexture, PMREMGenerator } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { loadCharacter, walkTo, turnTo } from "./character.js";

const canvas = document.getElementById("desk-gl");
const wrap = document.querySelector(".desk-guide");
const say = document.querySelector(".desk-say");
if (canvas && wrap) {
  try { boot(); } catch (e) { document.documentElement.classList.add("no-webgl"); }
}

function boot() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  const camera = new PerspectiveCamera(30, 1, 0.1, 40);
  camera.position.set(0, 1.25, 5.4);
  camera.lookAt(0, 0.98, 0);
  const lamp = new SpotLight(0xffe2c8, 0, 12, 0.6, 0.7, 1.3);
  lamp.position.set(1.5, 4.5, 2.5);
  lamp.target.position.set(0, 0.6, 0);
  scene.add(lamp, lamp.target, new HemisphereLight(0x3a332c, 0x080706, 0.7));
  const warm = new PointLight(new Color("#FF6A3D"), 4, 6, 2);
  warm.position.set(1.2, 1, 1.5);
  scene.add(warm);
  const shadowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(0,0,0,.6)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new CanvasTexture(c); })();
  const blob = new Mesh(new CircleGeometry(0.6, 32), new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.01;
  scene.add(blob);

  let guide = null, walking = null, t = 0, last = 0, lampOn = 0, running = true, sayFor = 0;
  const spotX = 0;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  function speak(text, hold = 3.5) {
    if (!say) return;
    say.querySelector("span").textContent = text;
    say.classList.add("on");
    sayFor = hold;
  }

  loadCharacter("/models/host.glb", { scale: 1 }).then((g) => {
    guide = g;
    scene.add(g.root);
    if (reduce) { g.root.position.set(spotX, 0, 0); g.setBase("idle", 0); lampOn = 1; }
    else walking = walkTo(g, new Vector3(-2.6, 0, 0.6), new Vector3(spotX, 0, 0), 1.2);
    g.look.on = true;
    wrap.classList.add("live");
  }).catch(() => {});

  let px = 0, py = 0;
  addEventListener("pointermove", (e) => { px = (e.clientX / innerWidth) * 2 - 1; py = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now; t += dt;
    lampOn = Math.min(1, lampOn + dt * 0.9);
    lamp.intensity = lampOn * 60;
    if (guide) {
      if (walking && walking.step(dt)) { walking = null; guide.wave(1.8); speak("Tell me about your project.", 3); }
      if (!walking) turnTo(guide, 0.3, dt, 4);
      guide.look.tx = Math.max(-0.6, Math.min(0.6, px * 0.7));
      guide.look.ty = Math.max(-0.3, Math.min(0.3, -py * 0.4));
      guide.update(dt);
      blob.position.x = guide.root.position.x;
    }
    if (sayFor > 0) { sayFor -= dt; if (sayFor <= 0 && say) say.classList.remove("on"); }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  document.addEventListener("visibilitychange", () => { running = !document.hidden; if (running) { last = 0; requestAnimationFrame(frame); } });

  window.NFDesk = {
    celebrate() { if (guide) { guide.gesture("agree"); guide.wave(1.6); } speak("Great. Let's make it happen.", 5); },
    no() { if (guide) guide.gesture("headShake"); speak("Just a couple more details.", 2.5); },
  };
}
