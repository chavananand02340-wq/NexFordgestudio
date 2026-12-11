// WelcomeCharacter: "Forge", the studio guide.
// Model: RobotExpressive by Tomás Laulhé (CC0), restyled in NexForge colours.
import { AnimationMixer, LoopOnce, Color, MathUtils, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const ORANGE = new Color("#FF6A3D");

export async function loadCharacter(url, { shadows = false } = {}) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const root = gltf.scene;
  root.scale.setScalar(0.42);

  // Restyle: black studio outfit, graphite joints, orange accents
  const mats = {};
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = shadows;
    o.frustumCulled = false;
    const m = o.material;
    if (mats[m.name]) { o.material = mats[m.name]; return; }
    if (m.name === "Main") { m.color.set("#1a1816"); m.metalness = 0.55; m.roughness = 0.3; }
    else if (m.name === "Grey") { m.color.set("#3b3632"); m.metalness = 0.7; m.roughness = 0.38; }
    else { m.color.set("#0b0a09"); m.emissive = ORANGE.clone(); m.emissiveIntensity = 0.06; m.metalness = 0.2; m.roughness = 0.45; }
    mats[m.name] = m;
  });
  // Orange detail: hands and feet glow softly, like work gloves and soles
  root.traverse((o) => {
    if (o.isMesh && /^(Hand|Foot)\./.test(o.name)) {
      o.material = mats.Grey.clone();
      o.material.color.set("#FF6A3D");
      o.material.emissive = ORANGE.clone();
      o.material.emissiveIntensity = 0.25;
      o.material.metalness = 0.3;
      o.material.roughness = 0.4;
    }
  });

  const mixer = new AnimationMixer(root);
  const clips = {};
  for (const c of gltf.animations) clips[c.name] = mixer.clipAction(c);
  for (const n of ["Wave", "ThumbsUp", "Yes", "No", "Jump"]) {
    if (!clips[n]) continue;
    clips[n].setLoop(LoopOnce, 1);
    clips[n].clampWhenFinished = true;
  }

  let base = null; // looping state: Idle or Walking
  let once = null;
  function setBase(name, fade = 0.35) {
    const next = clips[name];
    if (!next || base === next) return;
    next.reset().setEffectiveWeight(1).fadeIn(fade).play();
    if (base) base.fadeOut(fade);
    base = next;
  }
  function gesture(name, fade = 0.25) {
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
        a.fadeOut(0.35);
        if (base) base.reset().fadeIn(0.35).play();
        once = null;
        resolve();
      };
      mixer.addEventListener("finished", done);
    });
  }

  let head = null, neck = null;
  root.traverse((o) => {
    if (o.isBone && o.name === "Head") head = o;
    if (o.isBone && o.name === "Neck") neck = o;
  });
  const look = { x: 0, y: 0, tx: 0, ty: 0, on: false };

  // Face screen: the "Black" visor gets a faint orange glow that pulses like breathing
  const visor = mats.Black;

  function update(dt, t) {
    mixer.update(dt);
    // Head tracking on top of the animation
    const k = Math.min(1, dt * 4);
    look.x += ((look.on ? look.tx : 0) - look.x) * k;
    look.y += ((look.on ? look.ty : 0) - look.y) * k;
    if (head) { head.rotation.y += look.x * 0.6; head.rotation.x += look.y * 0.25; }
    if (neck) neck.rotation.y += look.x * 0.2;
    if (visor) visor.emissiveIntensity = 0.06 + Math.sin(t * 1.6) * 0.03;
  }

  const worldHead = new Vector3();
  function headPosition() {
    if (head) head.getWorldPosition(worldHead); else root.getWorldPosition(worldHead).y += 1.5;
    return worldHead;
  }

  return { root, setBase, gesture, update, look, headPosition, clips };
}

// Walk a character from one x to another, facing the direction of travel.
export function walkTo(ch, from, to, speed = 1.35) {
  const dir = Math.sign(to.x - from.x) || 1;
  ch.root.position.copy(from);
  ch.root.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
  ch.setBase("Walking", 0.2);
  const dist = from.distanceTo(to);
  const dur = dist / speed;
  let t = 0;
  return {
    step(dt) {
      t = Math.min(dur, t + dt);
      const p = t / dur;
      // ease out over the last 15% so the stop feels natural
      const e = p < 0.85 ? p : 0.85 + (1 - Math.pow(1 - (p - 0.85) / 0.15, 2)) * 0.15;
      ch.root.position.lerpVectors(from, to, e);
      return p >= 1;
    },
  };
}

export function turnTo(ch, targetY, dt, rate = 5) {
  const d = MathUtils.euclideanModulo(targetY - ch.root.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
  ch.root.rotation.y += d * Math.min(1, dt * rate);
  return Math.abs(d) < 0.02;
}
