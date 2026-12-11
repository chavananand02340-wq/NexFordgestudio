// The NexForge Creative Director: the studio's host character.
// models/host.glb is a stylised human avatar restyled for NexForge (olive jacket, charcoal waistcoat, ivory shirt,
// charcoal felt hat, ivory sneakers, NexForge-orange lapel pin). Its clips were retargeted from Mixamo motion and
// baked into the file: idle, walk, agree, headShake, wave, welcome, present, point.
// On top of the clips this controller layers the things that make him feel alive: breathing, blinking,
// eye saccades, head and eye tracking, and a smile.
import { AnimationMixer, LoopOnce, MathUtils, Vector3, Quaternion, Euler, Object3D, MeshPhysicalMaterial, Color, Mesh, PlaneGeometry, MeshBasicMaterial, CanvasTexture, SRGBColorSpace } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const ONCE = ["agree", "headShake", "wave", "welcome", "present", "point"];

export async function loadCharacter(url, { shadows = false, scale = 1 } = {}) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const root = new Object3D();
  const model = gltf.scene;
  model.scale.setScalar(scale);
  root.add(model);

  const morphs = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = shadows;
    o.receiveShadow = false;
    o.frustumCulled = false;
    if (o.material) o.material = realMaterial(o.material);
    if (o.morphTargetDictionary && o.morphTargetDictionary.mouthSmile !== undefined) morphs.push(o);
  });

  // a soft contact shadow under his feet: grounds him on phones, where real shadows are off
  const blob = new Mesh(new PlaneGeometry(1.1, 0.8), new MeshBasicMaterial({ map: contactTex(), transparent: true, depthWrite: false, opacity: 0.85 }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.004; blob.renderOrder = 1;
  root.add(blob);

  const bones = {};
  model.traverse((o) => { if (o.isBone) bones[o.name.replace(/^mixamorig:?/, "")] = o; });

  const mixer = new AnimationMixer(model);
  const clips = {};
  for (const c of gltf.animations) {
    const a = mixer.clipAction(c);
    if (ONCE.includes(c.name)) { a.setLoop(LoopOnce, 1); a.clampWhenFinished = true; }
    clips[c.name] = a;
  }

  let base = null, once = null, onceDone = null;
  function setBase(name, fade = 0.35) {
    const next = clips[name];
    if (!next || base === next) return;
    next.reset().setEffectiveWeight(1).fadeIn(fade).play();
    if (base && !once) base.fadeOut(fade);
    else if (base) base.stop();
    base = next;
    if (once) next.setEffectiveWeight(0);
  }
  function gesture(name, fade = 0.35) {
    const a = clips[name];
    if (!a) return Promise.resolve();
    return new Promise((resolve) => {
      if (once && once !== a) { once.fadeOut(0.25); if (onceDone) onceDone(); }
      once = a;
      a.reset().setEffectiveWeight(1).fadeIn(fade).play();
      if (base) base.fadeOut(fade);
      const done = (e) => {
        if (e && e.action !== a) return;
        mixer.removeEventListener("finished", done);
        if (once === a) {
          a.fadeOut(0.45);
          if (base) base.reset().setEffectiveWeight(1).fadeIn(0.45).play();
          once = null;
        }
        onceDone = null;
        resolve();
      };
      onceDone = () => { mixer.removeEventListener("finished", done); resolve(); };
      mixer.addEventListener("finished", done);
    });
  }
  const wave = () => gesture("wave");
  const point = () => gesture("present");

  // ---------- life layers ----------
  const look = { x: 0, y: 0, tx: 0, ty: 0, on: false, world: null };
  const eyes = { x: 0, y: 0, sx: 0, sy: 0, next: 1.2 };
  const blink = { t: 0, next: 2.4, v: 0 };
  let smileGoal = 0.15, smileV = 0, time = 0;
  const tmpV = new Vector3(), headW = new Vector3(), q = new Quaternion(), e = new Euler();

  function smile(v) { smileGoal = v; }
  function lookAtWorld(v) { look.world = v ? v.clone() : null; }

  // ---------- seated pose: an additive layer over the idle clip (legs folded, hands on the keyboard) ----------
  const SIT = (globalThis.__SIT = globalThis.__SIT || {
    drop: 0.47,
    LeftUpLeg: [-1.57, 0, 0], RightUpLeg: [-1.57, 0, 0],
    LeftLeg: [1.57, 0, 0], RightLeg: [1.57, 0, 0],
    LeftFoot: [-0.1, 0, 0], RightFoot: [-0.1, 0, 0],
    LeftArm: [0, 0, 0], RightArm: [0, 0, 0],
    LeftForeArm: [0, 0, 1.6], RightForeArm: [0, 0, -1.6],
    Spine: [0.08, 0, 0],
  });
  let sitV = 0, sitGoal = 0, typing = 0, armsV = 0, armsGoal = 0;
  const sq = new Quaternion(), se = new Euler();
  // v: how seated (0 standing, 1 seated); arms: hands on the keyboard (0 lets a gesture use the arms)
  function sit(v, arms = v, instant = false) {
    sitGoal = v; armsGoal = arms; typing = arms ? 1 : 0;
    if (instant) { sitV = v; armsV = arms; }
  }
  function applySit(dt) {
    sitV += (sitGoal - sitV) * Math.min(1, dt * 4);
    armsV += (armsGoal - armsV) * Math.min(1, dt * 5);
    if (Math.abs(sitGoal - sitV) < 0.002) sitV = sitGoal;
    model.position.y = -SIT.drop * sitV;
    if (sitV <= 0.001) return;
    for (const n in SIT) {
      const b = bones[n], a = SIT[n];
      if (!b || !Array.isArray(a)) continue;
      let [x, y, z] = a;
      const w = /Arm|Hand/.test(n) ? sitV * armsV : sitV;
      if (w <= 0.001) continue;
      if (typing && /ForeArm/.test(n)) z += Math.sin(time * 9 + (n[0] === "L" ? 0 : 1.7)) * 0.06 * Math.max(0, Math.sin(time * 1.3)); // little keystrokes
      se.set(x * w, y * w, z * w);
      b.quaternion.multiply(sq.setFromEuler(se));
    }
  }

  function update(dt) {
    time += dt;
    mixer.update(dt);
    applySit(dt);

    // breathing: a slow rise of the chest and shoulders on top of the clip
    const br = Math.sin(time * 1.7);
    if (bones.Spine1) bones.Spine1.rotation.x -= br * 0.012;
    if (bones.Spine2) bones.Spine2.rotation.x -= br * 0.01;
    if (bones.LeftShoulder) bones.LeftShoulder.rotation.z += br * 0.012;
    if (bones.RightShoulder) bones.RightShoulder.rotation.z -= br * 0.012;

    // where to look: a world point (a portal, the visitor) or a screen-space offset
    let tx = look.tx, ty = look.ty;
    if (look.world && bones.Head) {
      bones.Head.getWorldPosition(headW);
      tmpV.copy(look.world).sub(headW);
      root.getWorldQuaternion(q);
      tmpV.applyQuaternion(q.invert());
      tx = MathUtils.clamp(Math.atan2(tmpV.x, tmpV.z), -1.1, 1.1);
      ty = MathUtils.clamp(-Math.atan2(tmpV.y, Math.hypot(tmpV.x, tmpV.z)), -0.45, 0.4);
    }
    const k = Math.min(1, dt * 3.2);
    look.x += ((look.on ? tx : 0) - look.x) * k;
    look.y += ((look.on ? ty : 0) - look.y) * k;
    if (bones.Neck) { bones.Neck.rotation.y += look.x * 0.3; bones.Neck.rotation.x += look.y * 0.25; }
    if (bones.Head) { bones.Head.rotation.y += look.x * 0.42; bones.Head.rotation.x += look.y * 0.35; }

    // eyes lead the head, with small saccades
    eyes.next -= dt;
    if (eyes.next <= 0) { eyes.next = 0.8 + Math.random() * 2.2; eyes.sx = (Math.random() - 0.5) * 0.16; eyes.sy = (Math.random() - 0.5) * 0.08; }
    const ex = MathUtils.clamp((look.on ? tx - look.x : 0) * 0.9 + eyes.sx, -0.45, 0.45);
    const ey = MathUtils.clamp((look.on ? ty - look.y : 0) * 0.8 + eyes.sy, -0.25, 0.25);
    eyes.x += (ex - eyes.x) * Math.min(1, dt * 18);
    eyes.y += (ey - eyes.y) * Math.min(1, dt * 18);

    // blinks: quick close, slower open; sometimes a double blink
    blink.t += dt;
    if (blink.t > blink.next) { blink.t = 0; blink.next = Math.random() < 0.2 ? 0.28 : 2.2 + Math.random() * 3.4; }
    const bt = blink.t;
    blink.v = bt < 0.07 ? bt / 0.07 : bt < 0.2 ? 1 - (bt - 0.07) / 0.13 : 0;
    for (const n of ["LeftEye", "RightEye"]) {
      const b = bones[n];
      if (!b) continue;
      b.rotation.y = eyes.x;
      b.rotation.x = eyes.y;
      b.scale.set(1, Math.max(0.08, 1 - blink.v * 0.92), 1);
    }

    smileV += (smileGoal - smileV) * Math.min(1, dt * 4);
    for (const m of morphs) m.morphTargetInfluences[m.morphTargetDictionary.mouthSmile] = smileV;
  }

  const worldHead = new Vector3();
  function headPosition() {
    if (bones.Head) bones.Head.getWorldPosition(worldHead); else root.getWorldPosition(worldHead).y += 1.65;
    return worldHead;
  }

  function dispose() {
    mixer.stopAllAction();
    model.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  }

  return { root, model, bones, setBase, gesture, wave, point, smile, lookAtWorld, update, look, headPosition, clips, dispose, sit, get seated() { return sitV; } };
}

// Walk a character from one point to another, facing the direction of travel, easing into a stop.
export function walkTo(ch, from, to, speed = 1.15) {
  ch.root.position.copy(from);
  ch.root.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
  ch.setBase("walk", 0.25);
  const dist = from.distanceTo(to);
  const dur = dist / speed + 0.35;
  let t = 0, settled = false;
  return {
    step(dt) {
      t = Math.min(dur, t + dt);
      const p = t / dur;
      // constant pace, then a soft deceleration over the last steps
      const e = p < 0.8 ? p * 1.06 : 0.848 + (1 - Math.pow(1 - (p - 0.8) / 0.2, 2)) * 0.152;
      ch.root.position.lerpVectors(from, to, Math.min(1, e));
      if (p > 0.84 && !settled) { settled = true; ch.setBase("idle", 0.55); }
      return p >= 1;
    },
  };
}

export function turnTo(ch, targetY, dt, rate = 5) {
  const d = MathUtils.euclideanModulo(targetY - ch.root.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
  ch.root.rotation.y += d * Math.min(1, dt * rate);
  return Math.abs(d) < 0.02;
}

// Physically based materials: skin with a soft sheen (reads as skin, not plastic), wool-like cloth, glossy eyes.
function realMaterial(m) {
  const n = m.name || "";
  const p = new MeshPhysicalMaterial({
    name: n, map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap,
    color: m.color, roughness: m.roughness, metalness: 0, transparent: m.transparent, side: m.side,
    alphaTest: m.alphaTest, envMapIntensity: 0.85,
  });
  if (m.normalMap) p.normalScale.copy(m.normalScale);
  if (/Skin|Body/.test(n)) {
    Object.assign(p, { roughness: 0.5, specularIntensity: 0.5, sheen: 0.18, sheenRoughness: 0.45, envMapIntensity: 0.9 });
    p.sheenColor = new Color(0xd88a72); // a warm scatter at grazing angles, like light through skin
  } else if (/Eye/.test(n)) {
    Object.assign(p, { roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3 });
  } else if (/Teeth/.test(n)) {
    Object.assign(p, { roughness: 0.35, envMapIntensity: 0.5 });
  } else if (/Outfit|Headwear/.test(n)) {
    Object.assign(p, { roughness: Math.max(0.72, m.roughness), sheen: 0.55, sheenRoughness: 0.8, envMapIntensity: 0.5, specularIntensity: 0.35 });
    p.sheenColor = new Color(/Footwear/.test(n) ? 0x8a8780 : 0x5c5a54); // fabric fuzz catching the light
  }
  m.dispose();
  return p;
}

function contactTex() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, "rgba(0,0,0,0.7)"); r.addColorStop(0.45, "rgba(0,0,0,0.35)"); r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}
