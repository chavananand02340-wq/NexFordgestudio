// CharacterController: the NexForge studio host.
// Model: the Mixamo "X Bot" mannequin (as shipped in the three.js examples), re-materialled at runtime
// as an ivory ceramic figure with graphite joints and a small NexForge-orange emblem.
// Clips in the file: idle, walk, agree, headShake. Wave and point are procedural layers on the arm bones.
import {
  AnimationMixer, LoopOnce, Color, MathUtils, Vector3, Mesh, CylinderGeometry, MeshStandardMaterial, MeshPhysicalMaterial,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const ORANGE = new Color("#FF6A3D");

export async function loadCharacter(url, { shadows = false, scale = 1 } = {}) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const root = gltf.scene;
  root.scale.setScalar(scale);

  const skin = new MeshPhysicalMaterial({ color: 0xe9e3d8, roughness: 0.42, metalness: 0.02, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.4, sheenColor: new Color(0xfff4e6) });
  const joint = new MeshStandardMaterial({ color: 0x24211f, roughness: 0.32, metalness: 0.75 });
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = shadows;
    o.frustumCulled = false;
    o.material = /Joints/i.test(o.material.name) ? joint : skin;
  });

  const bones = {};
  root.traverse((o) => { if (o.isBone) bones[o.name.replace(/^mixamorig:?/, "")] = o; });

  // Small orange emblem on the chest: the studio's mark on the host's "uniform"
  if (bones.Spine2) {
    const badge = new Mesh(new CylinderGeometry(4.2, 4.2, 1.2, 28), new MeshStandardMaterial({ color: ORANGE, emissive: ORANGE, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.2 }));
    badge.rotation.x = Math.PI / 2;
    badge.position.set(7, 9, 12.5); // bone space (centimetres): upper left chest
    bones.Spine2.add(badge);
  }

  const mixer = new AnimationMixer(root);
  const clips = {};
  for (const c of gltf.animations) clips[c.name] = mixer.clipAction(c);
  for (const n of ["agree", "headShake"]) if (clips[n]) { clips[n].setLoop(LoopOnce, 1); clips[n].clampWhenFinished = true; }

  let base = null, once = null;
  function setBase(name, fade = 0.35) {
    const next = clips[name];
    if (!next || base === next) return;
    next.reset().setEffectiveWeight(1).fadeIn(fade).play();
    if (base) base.fadeOut(fade);
    base = next;
  }
  function gesture(name, fade = 0.3) {
    const a = clips[name];
    if (!a) return Promise.resolve();
    return new Promise((resolve) => {
      if (once) once.fadeOut(0.15);
      once = a;
      a.reset().setEffectiveWeight(1).fadeIn(fade).play();
      if (base) base.fadeOut(fade);
      const done = (e) => {
        if (e.action !== a) return;
        mixer.removeEventListener("finished", done);
        a.fadeOut(0.4);
        if (base) base.reset().fadeIn(0.4).play();
        once = null;
        resolve();
      };
      mixer.addEventListener("finished", done);
    });
  }

  // Procedural arm layers, blended on top of the clip pose
  const layers = { wave: { w: 0, goal: 0, t: 0 }, point: { w: 0, goal: 0 } };
  let waveTimer = 0;
  function wave(seconds = 2.2) { layers.wave.goal = 1; layers.wave.t = 0; waveTimer = seconds; }
  let pointTimer = 0;
  function point(seconds = 1.8) { layers.point.goal = 1; pointTimer = seconds; }

  const look = { x: 0, y: 0, tx: 0, ty: 0, on: false };

  function update(dt) {
    mixer.update(dt);
    // timers
    if (waveTimer > 0) { waveTimer -= dt; if (waveTimer <= 0) layers.wave.goal = 0; }
    if (pointTimer > 0) { pointTimer -= dt; if (pointTimer <= 0) layers.point.goal = 0; }
    for (const k in layers) { const L = layers[k]; L.w += (L.goal - L.w) * Math.min(1, dt * 5); }

    const W = layers.wave.w;
    if (W > 0.001 && bones.RightArm) {
      layers.wave.t += dt;
      const s = Math.sin(layers.wave.t * 9);
      const e = MathUtils.smoothstep(W, 0, 1);
      bones.RightArm.rotation.z += -1.15 * e;
      bones.RightArm.rotation.x += -0.25 * e;
      bones.RightForeArm.rotation.z += (-1.45 + s * 0.28) * e;
      if (bones.RightHand) bones.RightHand.rotation.x += s * 0.15 * e;
    }
    const P = layers.point.w;
    if (P > 0.001 && bones.LeftArm) {
      const e = MathUtils.smoothstep(P, 0, 1);
      bones.LeftArm.rotation.z += 1.05 * e;
      bones.LeftArm.rotation.x += -0.35 * e;
      bones.LeftForeArm.rotation.z += 0.25 * e;
    }

    // head tracking on top of the animation
    const k = Math.min(1, dt * 4);
    look.x += ((look.on ? look.tx : 0) - look.x) * k;
    look.y += ((look.on ? look.ty : 0) - look.y) * k;
    if (bones.Head) { bones.Head.rotation.y += look.x * 0.55; bones.Head.rotation.x += look.y * 0.25; }
    if (bones.Neck) bones.Neck.rotation.y += look.x * 0.2;
  }

  const worldHead = new Vector3();
  function headPosition() {
    if (bones.Head) bones.Head.getWorldPosition(worldHead); else root.getWorldPosition(worldHead).y += 1.6;
    return worldHead;
  }

  function dispose() {
    mixer.stopAllAction();
    root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); } });
    skin.dispose(); joint.dispose();
  }

  return { root, setBase, gesture, wave, point, update, look, headPosition, clips, dispose };
}

// Walk a character from one point to another, facing the direction of travel.
export function walkTo(ch, from, to, speed = 1.25) {
  ch.root.position.copy(from);
  ch.root.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
  ch.setBase("walk", 0.2);
  const dist = from.distanceTo(to);
  const dur = dist / speed;
  let t = 0;
  return {
    step(dt) {
      t = Math.min(dur, t + dt);
      const p = t / dur;
      const e = p < 0.85 ? p : 0.85 + (1 - Math.pow(1 - (p - 0.85) / 0.15, 2)) * 0.15;
      ch.root.position.lerpVectors(from, to, e);
      if (p > 0.82) ch.setBase("idle", 0.45);
      return p >= 1;
    },
  };
}

export function turnTo(ch, targetY, dt, rate = 5) {
  const d = MathUtils.euclideanModulo(targetY - ch.root.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
  ch.root.rotation.y += d * Math.min(1, dt * rate);
  return Math.abs(d) < 0.02;
}
