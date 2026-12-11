// NexForge hero: a chrome "digital forge" sculpture around a glowing core.
// Source file. Bundle with: npm run build:3d  (writes forge.js in the repo root)
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Points, Sprite,
  IcosahedronGeometry, TorusGeometry, OctahedronGeometry, TetrahedronGeometry, BoxGeometry, BufferGeometry,
  EdgesGeometry, LineSegments, LineBasicMaterial, Float32BufferAttribute,
  MeshStandardMaterial, MeshPhysicalMaterial, PointsMaterial, SpriteMaterial, CanvasTexture,
  PointLight, DirectionalLight, AmbientLight, PMREMGenerator, ACESFilmicToneMapping, SRGBColorSpace,
  AdditiveBlending, Color, MathUtils, Vector3, Euler, Quaternion,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const canvas = document.getElementById("forge");
const hero = document.querySelector(".hero3d");
const root = document.documentElement;

if (canvas && hero) {
  try { start(); } catch (e) { root.classList.add("no-webgl"); }
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,190,150,1)");
  grd.addColorStop(0.25, "rgba(255,106,61,.55)");
  grd.addColorStop(1, "rgba(255,106,61,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function start() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 760px)").matches;
  const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;

  const renderer = new WebGLRenderer({ canvas, antialias: !small, alpha: true, powerPreference: "high-performance" });
  let dpr = Math.min(devicePixelRatio || 1, small || weak ? 1.5 : 2);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const camera = new PerspectiveCamera(34, 1, 0.1, 100);
  const ORANGE = new Color("#FF6A3D");

  const rig = new Group();
  const spin = new Group();
  rig.add(spin);
  scene.add(rig);

  // Materials
  const chrome = new MeshPhysicalMaterial({ color: 0xf2eee8, metalness: 1, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 });
  const darkMetal = new MeshPhysicalMaterial({ color: 0x2b2622, metalness: 1, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const hot = new MeshStandardMaterial({ color: 0x1a0700, emissive: ORANGE, emissiveIntensity: 1.15, roughness: 0.35, metalness: 0.2, flatShading: true });

  // Energy core + cage
  const core = new Mesh(new IcosahedronGeometry(0.82, 2), hot);
  spin.add(core);
  const cage = new LineSegments(
    new EdgesGeometry(new IcosahedronGeometry(1.18, 1)),
    new LineBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.35 })
  );
  spin.add(cage);
  const tex = glowTexture();
  const halo = new Sprite(new SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, blending: AdditiveBlending, depthWrite: false }));
  halo.scale.setScalar(4.2);
  halo.material.opacity = 0.8;
  spin.add(halo);
  const coreLight = new PointLight(ORANGE, 38, 14, 2);
  spin.add(coreLight);

  // Gyroscope rings
  const ringA = new Mesh(new TorusGeometry(2.05, 0.085, 40, 220), chrome);
  const ringB = new Mesh(new TorusGeometry(2.65, 0.05, 32, 220), darkMetal);
  const ringC = new Mesh(new TorusGeometry(1.6, 0.13, 6, 6), chrome); // hexagonal, faceted
  ringA.rotation.set(1.1, 0.3, 0);
  ringB.rotation.set(0.2, 1.2, 0.4);
  ringC.rotation.set(0.6, -0.5, 0);
  spin.add(ringA, ringB, ringC);

  // Forged blades: slabs arranged radially, like an exploded forge
  const blades = new Group();
  const bladeGeo = new BoxGeometry(0.95, 0.06, 0.32);
  const bladeCount = small ? 6 : 9;
  for (let i = 0; i < bladeCount; i++) {
    const m = new Mesh(bladeGeo, i % 3 === 0 ? chrome : darkMetal);
    const a = (i / bladeCount) * Math.PI * 2;
    m.position.set(Math.cos(a) * 3.35, Math.sin(a * 2) * 0.35, Math.sin(a) * 3.35);
    m.rotation.set(0.3 * Math.sin(a * 3), -a, 0.5);
    blades.add(m);
  }
  blades.rotation.x = 0.35;
  spin.add(blades);

  // Orbiting shards (instanced)
  const shardN = small || weak ? 14 : 28;
  const shardsA = new InstancedMesh(new OctahedronGeometry(0.22, 0), chrome, Math.ceil(shardN / 2));
  const shardsB = new InstancedMesh(new TetrahedronGeometry(0.26, 0), darkMetal, Math.floor(shardN / 2));
  spin.add(shardsA, shardsB);
  const shardData = [];
  for (let i = 0; i < shardN; i++) {
    shardData.push({
      r: 3.3 + Math.random() * 1.7,
      a: Math.random() * Math.PI * 2,
      y: (Math.random() - 0.5) * 3.2,
      v: (0.08 + Math.random() * 0.14) * (Math.random() < 0.5 ? -1 : 1),
      s: 0.5 + Math.random() * 1.1,
      rot: new Euler(Math.random() * 6, Math.random() * 6, 0),
      rv: 0.3 + Math.random() * 0.8,
    });
  }
  const dummy = new Object3D();

  // Embers
  const emberN = small || weak ? 160 : 520;
  const pos = new Float32Array(emberN * 3);
  const vel = new Float32Array(emberN);
  const seed = (i) => {
    const a = Math.random() * Math.PI * 2, r = 0.6 + Math.random() * 4.6;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = -3.5 + Math.random() * 7;
    pos[i * 3 + 2] = Math.sin(a) * r;
    vel[i] = 0.15 + Math.random() * 0.5;
  };
  for (let i = 0; i < emberN; i++) seed(i);
  const emberGeo = new BufferGeometry();
  emberGeo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  const embers = new Points(emberGeo, new PointsMaterial({
    size: small ? 0.07 : 0.055, map: tex, color: 0xffa27a, transparent: true, opacity: 0.85,
    blending: AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  }));
  rig.add(embers);

  // Studio lighting
  const key = new DirectionalLight(0xfff1e6, 2.4); key.position.set(-5, 6, 6);
  const rim = new DirectionalLight(0x9fb2ff, 1.6); rim.position.set(6, -2, -6);
  const fill = new AmbientLight(0x2a221c, 1.2);
  scene.add(key, rim, fill);

  // Layout: sculpture sits right of the headline on wide screens, behind it on phones
  let baseX = 0, baseY = 0, baseZ = 12;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const wide = w / h > 1.15;
    baseX = wide ? Math.min(4.4, (w / h) * 2.5) : 0;
    baseY = wide ? 0.1 : 2.1;
    baseZ = wide ? 13 : 20;
    camera.position.set(0, 0, baseZ);
    camera.updateProjectionMatrix();
    if (!running) render(0);
  }

  // Input
  let mx = 0, my = 0, tx = 0, ty = 0, scrollP = 0;
  addEventListener("pointermove", (e) => {
    tx = (e.clientX / innerWidth) * 2 - 1;
    ty = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });
  const onScroll = () => {
    const h = hero.offsetHeight || innerHeight;
    scrollP = Math.min(1, Math.max(0, scrollY / h));
    hero.style.setProperty("--hp", scrollP.toFixed(3));
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  let t = 0;
  const q = new Quaternion();
  function render(dt) {
    t += dt;
    mx += (tx - mx) * Math.min(1, dt * 2.5);
    my += (ty - my) * Math.min(1, dt * 2.5);

    rig.position.set(baseX + mx * 0.25, baseY + scrollP * 2.4 - my * 0.15, -scrollP * 3);
    rig.rotation.set(my * 0.25 + scrollP * 0.6, mx * 0.45, 0);

    spin.rotation.y = t * 0.12;
    ringA.rotation.z = t * 0.5;
    ringA.rotation.x = 1.1 + Math.sin(t * 0.4) * 0.15;
    ringB.rotation.x = 0.2 + t * 0.32;
    ringC.rotation.y = -0.5 - t * 0.45;
    blades.rotation.y = -t * 0.18;
    cage.rotation.set(t * 0.2, t * 0.27, 0);
    core.rotation.set(-t * 0.3, t * 0.4, 0);
    const pulse = 1 + Math.sin(t * 2.2) * 0.045;
    core.scale.setScalar(pulse);
    halo.scale.setScalar(4.2 * (0.95 + Math.sin(t * 2.2) * 0.06));
    coreLight.intensity = 34 + Math.sin(t * 2.2) * 6;

    let ia = 0, ib = 0;
    for (let i = 0; i < shardData.length; i++) {
      const d = shardData[i];
      const a = d.a + t * d.v;
      dummy.position.set(Math.cos(a) * d.r, d.y + Math.sin(t * 0.6 + i) * 0.25, Math.sin(a) * d.r);
      dummy.rotation.set(d.rot.x + t * d.rv, d.rot.y + t * d.rv * 0.7, 0);
      dummy.scale.setScalar(d.s);
      dummy.updateMatrix();
      if (i % 2 === 0) shardsA.setMatrixAt(ia++, dummy.matrix); else shardsB.setMatrixAt(ib++, dummy.matrix);
    }
    shardsA.instanceMatrix.needsUpdate = true;
    shardsB.instanceMatrix.needsUpdate = true;

    if (dt) {
      for (let i = 0; i < emberN; i++) {
        pos[i * 3 + 1] += vel[i] * dt;
        pos[i * 3] += Math.sin(t + i) * 0.002;
        if (pos[i * 3 + 1] > 3.8) { seed(i); pos[i * 3 + 1] = -3.5; }
      }
      emberGeo.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  // Loop, paused when the hero is off screen or the tab is hidden
  let running = false, visible = true, last = 0, raf = 0;
  let frames = 0, sampleStart = 0, adapted = false;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    render(dt);
    // Adaptive quality: drop resolution once if the device struggles
    if (!adapted) {
      if (!sampleStart) sampleStart = now;
      frames++;
      if (now - sampleStart > 2000) {
        adapted = true;
        if (frames / ((now - sampleStart) / 1000) < 40 && dpr > 1) { dpr = 1; renderer.setPixelRatio(1); resize(); }
      }
    }
  }
  function play() { if (running || reduce) return; running = true; last = 0; raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  new ResizeObserver(resize).observe(canvas);
  resize();
  render(0);
  root.classList.add("forge-ready");

  if (!reduce) {
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible && !document.hidden ? play() : stop(); }).observe(hero);
    document.addEventListener("visibilitychange", () => { document.hidden || !visible ? stop() : play(); });
    play();
  } else {
    // Reduced motion: a still, posed frame
    t = 6; render(0);
  }
}
