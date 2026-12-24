// @ts-nocheck -- vendored Moku renderer, typed by renderer.d.ts
// Moku 2.5D renderer (three.js) v2.3, from Mokultur Studio (engine/moku/moku-renderer.js),
// the same renderer the editorial videos use, for the upright Tegak A model.
// Local additions: loadMoku() and Moku#dispose(), so the chat panel can load
// the model on demand and free the GPU context when it closes; posing(), and
// play() stopping the previous hand pose before the next.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const EXPRESSIONS = {
  netral:   { eyes: 'open',    brows: 'normal',  mouth: 'smirk', blush: null },
  senang:   { eyes: 'happy',   brows: 'raised',  mouth: 'smile', blush: 'light' },
  berbinar: { eyes: 'sparkle', brows: 'raised',  mouth: 'smile', blush: 'light' },
  wink:     { eyes: 'wink',    brows: 'normal',  mouth: 'cat',   blush: 'light' },
  bangga:   { eyes: 'half',    brows: 'normal',  mouth: 'smirk', blush: null },
  tsundere: { eyes: 'side',    brows: 'angry',   mouth: 'pout',  blush: 'strong' },
  malu:     { eyes: 'down',    brows: 'worried', mouth: 'wavy',  blush: 'strong' },
  kaget:    { eyes: 'wide',    brows: 'raised',  mouth: 'o',     blush: null },
  berpikir: { eyes: 'up',      brows: 'think',   mouth: 'flat',  blush: null },
  kesal:    { eyes: 'glare',   brows: 'angry',   mouth: 'frown', blush: null },
  sedih:    { eyes: 'sad',     brows: 'worried', mouth: 'frown', blush: null },
  lega:     { eyes: 'closed',  brows: 'normal',  mouth: 'smile', blush: 'light' },
};
const BLINKABLE = new Set(['open', 'half', 'wide', 'side', 'down', 'up', 'sad', 'glare', 'sparkle', 'right']);
const V1_LAYER = { neck: 0, body: 1, face: 2, blush: 3, mouth: 4, eyes: 5, glass29: 6, hair: 7, lines: 8, brows: 9, hand: 10 };
const V1_DEPTH = { face: 0.85, blush: 0.95, mouth: 1.0, eyes: 1.0, glass29: 1.05, hair: 0.7, lines: 0.95, brows: 1.0 };
const V1_HANDCLIPS = { Wave: 'hand', FingerHeart: 'hand' };
const V1_CLIPEXPR = { Wave: 'senang', FingerHeart: 'wink' };
const V1_FRAMES = { bust: [260, 90, 1640, 1338], face: [560, 260, 1360, 1000], widget: [350, 110, 1450, 1268] };
const V1_FRAME_NAMES = { '260,90,1640,1338': 'bust', '210,90,1590,1338': 'bust', '560,260,1360,1000': 'face',
  '350,110,1450,1268': 'widget', '300,110,1400,1268': 'widget' };
const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const VERT = `
uniform vec2 uAngle; uniform float uSway; uniform float uBreath; uniform float uTime;
uniform float uDepth; uniform float uKind; uniform float uSwayAmt;
uniform vec2 uFace; uniform float uChin; uniform float uBodyBottom; uniform float uBodyH;
varying vec2 vUv;
void main(){
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec2 px = vec2(wp.x, -wp.y) * 1000.0;
  if (uKind < 0.5) {
    float k = clamp((uBodyBottom - px.y) / uBodyH, 0.0, 1.0);
    wp.y += uBreath * k * 0.0032;
  } else if (uKind < 1.5) {
    vec2 d = px - uFace;
    float f = exp(-dot(d, d) / (340.0 * 340.0));
    vec2 off = uAngle * uDepth * f * 10.0;
    float h = clamp((px.y - (uChin - 225.0)) / 480.0, 0.0, 1.0);
    float side = smoothstep(170.0, 260.0, abs(px.x - (uFace.x - 10.0)));
    off.x += uSwayAmt * side * pow(h, 1.4) * (uSway * 14.0 + sin(uTime * 1.3 + px.y * 0.012) * 1.4);
    wp.x += off.x * 0.001; wp.y += off.y * 0.001;
  }
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const FRAG = `
uniform sampler2D uMap; varying vec2 vUv;
void main(){ vec4 c = texture2D(uMap, vUv); if (c.a < 0.003) discard; gl_FragColor = c;
#include <colorspace_fragment>
}`;

export class Moku {
  constructor(canvas, gltf, frame) {
    this.canvas = canvas; this.frame = frame;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    const [x0, y0, x1, y1] = Array.isArray(frame) ? frame : V1_FRAMES.bust;
    this.camera = new THREE.OrthographicCamera(x0 / 1000, x1 / 1000, -y0 / 1000, -y1 / 1000, -10, 10);
    this.root = gltf.scene; this.scene.add(this.root);
    let metaNode = null; gltf.scene.traverse((o) => { if (!metaNode && o.userData && o.userData.character) metaNode = o; });
    const meta = this.meta = (metaNode || gltf.scene.getObjectByName('Moku') || gltf.scene).userData || {};
    const LAYER = { ...V1_LAYER, ...(meta.layerOrder || {}) };
    const DEPTH = { ...V1_DEPTH, ...(meta.depth || {}) };
    const SWAY = new Set(meta.swayLayers || ['hair', 'lines']);
    this.handClips = meta.handClips || V1_HANDCLIPS;
    this.clipExpr = meta.clipExpr || V1_CLIPEXPR;
    this.talkShapes = (meta.mouths && meta.mouths.talk) || ['talk_a', 'talk_e', 'talk_o'];
    // frame: an array [x0,y0,x1,y1], or a preset name ('bust' | 'face' | 'widget') read from the model.
    // Callers written for v1 pass v1 preset arrays; on a model with its own presets those are mapped by name.
    const frames = meta.frames || {};
    const want = typeof this.frame === 'string' ? this.frame : V1_FRAME_NAMES[String(this.frame)];
    if (want && frames[want]) this.frame = frames[want];
    else if (typeof this.frame === 'string') this.frame = V1_FRAMES[this.frame] || V1_FRAMES.bust;
    { const [a, b, c, d] = this.frame; Object.assign(this.camera, { left: a / 1000, right: c / 1000, top: -b / 1000, bottom: -d / 1000 }); this.camera.updateProjectionMatrix(); }
    const sh = meta.shader || { faceCenter: [925, 640], chinY: 985, bodyBottom: 1338, bodyTop: 682 };
    this.u = { uAngle: { value: new THREE.Vector2() }, uSway: { value: 0 }, uBreath: { value: 0 }, uTime: { value: 0 },
      uFace: { value: new THREE.Vector2(...sh.faceCenter) }, uChin: { value: sh.chinY }, uBodyBottom: { value: sh.bodyBottom }, uBodyH: { value: sh.bodyBottom - sh.bodyTop } };
    this.face = this.root.getObjectByName('Face');
    this.head = this.root.getObjectByName('Head_Pivot');
    this.hand = this.root.getObjectByName('Hand_Pivot');
    this.body = this.root.getObjectByName('Body_Pivot');
    this.rest = {};
    for (const n of [this.head, this.hand, this.body]) this.rest[n.name] = { p: n.position.clone(), q: n.quaternion.clone(), s: n.scale.clone() };
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      const key = o.name.split('_')[0];
      const layer = LAYER[key] ?? LAYER[o.name] ?? 5;
      const kind = (key === 'body' || key === 'neck') ? 0 : key === 'hand' ? 3 : 1;
      o.material = new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { ...this.u, uMap: { value: o.material.map }, uDepth: { value: DEPTH[key] ?? DEPTH[o.name] ?? 1 }, uKind: { value: kind },
          uSwayAmt: { value: SWAY.has(key) ? 1 : 0 } },
      });
      o.renderOrder = layer * 10; o.frustumCulled = false;
    });
    for (const m of this.face.children) m.scale.setScalar(1);
    // outfits: every body mesh listed in meta.outfits; only one is visible
    this.outfits = meta.outfits || null;
    if (this.outfits) for (const n of Object.values(this.outfits)) { const o = this.root.getObjectByName(n); if (o) o.scale.setScalar(1); }
    this.setOutfit(Object.keys(this.outfits || {})[0]);
    // hands: one mesh per clip (v1 has a single "hand")
    this.hands = this.hand.children.filter((c) => c.isMesh || c.children.length);
    for (const h of this.hands) if (!h.userData.k) h.userData.k = h.scale.x || 1;
    this.showHand(null);
    this.mixer = new THREE.AnimationMixer(this.root);
    this.clips = {};
    for (const c of gltf.animations) {
      const body = c.tracks.filter((t) => /^(Head_Pivot|Hand_Pivot|Body_Pivot)\./.test(t.name));
      this.clips[c.name] = new THREE.AnimationClip(c.name, c.duration, body);
    }
    this.expr = 'netral'; this.blinkEyes = null; this.talkMouth = null; this.tempExpr = null; this.lip = null;
    this.angle = new THREE.Vector2(); this.target = new THREE.Vector2(); this.sway = 0; this.swayV = 0;
    this.nextBlink = 1.5 + Math.random() * 2; this.talkUntil = 0; this.nextMouth = 0;
    this.t = 0; this.follow = true;
    this.applyFace();
    this.resize();
  }
  resize() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.renderer.setSize(r.width, r.height, false);
    const [x0, y0, x1, y1] = this.frame;
    const fw = x1 - x0, fh = y1 - y0, ca = r.width / r.height, fa = fw / fh;
    let L = x0, R = x1, T = y0, B = y1;
    if (ca > fa) { const w = fh * ca, cx = (x0 + x1) / 2; L = cx - w / 2; R = cx + w / 2; }
    else { const h = fw / ca; T = y1 - h; }
    Object.assign(this.camera, { left: L / 1000, right: R / 1000, top: -T / 1000, bottom: -B / 1000 });
    this.camera.updateProjectionMatrix();
  }
  setOutfit(key) {
    if (!this.outfits) return;
    const want = this.outfits[key] || Object.values(this.outfits)[0];
    for (const n of Object.values(this.outfits)) { const o = this.root.getObjectByName(n); if (o) o.visible = n === want; }
    this.outfit = key;
    if (this.hands) this.showHand(this.handShown);      // sleeves follow the outfit
  }
  showHand(meshName) {
    this.handShown = meshName || null;
    // tegakA-2: hand_<pose>__<outfit> holds the sleeve for that outfit; others use the plain mesh
    const suf = (this.meta.handOutfits || {})[this.outfit];
    const want = meshName && suf && this.hands.some((h) => h.name === `${meshName}__${suf}`) ? `${meshName}__${suf}` : meshName;
    for (const h of this.hands) h.visible = want ? h.name === want : false;
  }
  setExpression(name) { if (!EXPRESSIONS[name]) return; this.expr = name; this.tempExpr = null; this.applyFace(); }
  setMouth(shape) { this.lip = shape; }               // lip-sync hook: 'talk_a' | ... | 'closed' | null
  flash(name, seconds) { this.tempExpr = { name, until: this.t + seconds }; this.applyFace(); }
  current() { return this.tempExpr ? this.tempExpr.name : this.expr; }
  applyFace() {
    const ex = EXPRESSIONS[this.current()];
    const st = { eyes: this.blinkEyes || ex.eyes, brows: ex.brows, mouth: this.lip || this.talkMouth || ex.mouth, blush: ex.blush };
    for (const m of this.face.children) {
      const [cat, ...rest] = m.name.split('_'); const s = rest.join('_');
      m.visible = st[cat] === s;
    }
  }
  play(name) {
    if (name === 'Blink') { this.blink(); return; }
    if (name === 'Talk') { this.talk(2.2); return; }
    const clip = this.clips[name]; if (!clip) return;
    const a = this.mixer.clipAction(clip);
    if (this.handClips[name]) {
      // one hand pose at a time (site addition): two would blend their Hand_Pivot tracks
      if (this.handAction && this.handAction !== a) this.handAction.stop();
      this.handAction = a;
      this.showHand(this.handClips[name]); this.handUntil = this.t + clip.duration;
    }
    a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = false; a.play();
    if (this.clipExpr[name]) this.flash(this.clipExpr[name], clip.duration - 0.2);
  }
  talk(seconds) { this.talkUntil = this.t + seconds; }
  /** True while a hand pose is on screen (site addition). */
  posing() { return Boolean(this.handShown && this.handUntil !== undefined && this.t < this.handUntil); }
  blink() { this.blinkStart = this.t; }
  update(dt) {
    this.t += dt; const t = this.t;
    if (this.tempExpr && t > this.tempExpr.until) { this.tempExpr = null; }
    const eyes = EXPRESSIONS[this.current()].eyes;
    if (t > this.nextBlink && this.blinkStart === undefined) { this.blinkStart = t; this.nextBlink = t + 2.4 + Math.random() * 3.6; }
    let be = null;
    if (this.blinkStart !== undefined) {
      const k = t - this.blinkStart;
      if (BLINKABLE.has(eyes)) be = k < 0.05 ? 'half' : k < 0.13 ? 'closed' : k < 0.19 ? 'half' : null;
      if (k >= 0.19) this.blinkStart = undefined;
    }
    this.blinkEyes = be;
    if (t < this.talkUntil && !this.lip) {
      if (t > this.nextMouth) {
        const opts = [...this.talkShapes, this.talkShapes[0], 'smirk'];
        let m; do { m = opts[(Math.random() * opts.length) | 0]; } while (m === this.talkMouth);
        this.talkMouth = m; this.nextMouth = t + 0.08 + Math.random() * 0.1;
      }
    } else this.talkMouth = null;
    this.applyFace();
    const drift = reduceMotion ? new THREE.Vector2() : new THREE.Vector2(Math.sin(t * 0.37) * 0.22 + Math.sin(t * 0.91) * 0.06, Math.cos(t * 0.29) * 0.14);
    if (this.handShown && this.handUntil !== undefined && t > this.handUntil) this.showHand(null);
    // while a hand touches the face (tegakA-3 poses), keep the head almost still so fingers stay on the cheek/chin
    const hold = this.handShown && this.handUntil !== undefined ? 0.15 : 1;
    const tgt = (this.follow && !reduceMotion ? this.target.clone() : new THREE.Vector2()).add(drift).multiplyScalar(hold);
    if (t < this.talkUntil) tgt.y += Math.sin(t * 9) * 0.08;
    const prevX = this.angle.x;
    this.angle.lerp(tgt, Math.min(1, dt * 3.5));
    const force = -(this.angle.x - prevX) / Math.max(dt, 1e-3) * 0.35;
    this.swayV += (-28 * this.sway - 5 * this.swayV + force * 28) * dt;
    this.sway += this.swayV * dt;
    this.sway = Math.max(-1.2, Math.min(1.2, this.sway));
    const breath = reduceMotion ? 0 : (Math.sin(t * Math.PI * 2 / 4.2) * 0.5 + 0.5);
    this.u.uAngle.value.copy(this.angle); this.u.uSway.value = this.sway; this.u.uBreath.value = breath; this.u.uTime.value = t;
    if (this.base) { this.head.position.copy(this.base.p); this.head.quaternion.copy(this.base.q); }
    this.mixer.update(dt);
    this.base = { p: this.head.position.clone(), q: this.head.quaternion.clone() };
    this.head.position.y += breath * 0.0035;
    const roll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -this.angle.x * 0.035 + this.sway * 0.004);
    this.head.quaternion.multiply(roll);
    if (!this.skipRender) this.renderer.render(this.scene, this.camera);   // skipRender: simulasi jalan, gambar dilewati (render-moku --ranges)
  }
  dispose() {
    this.mixer.stopAllAction();
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry?.dispose();
      o.material?.uniforms?.uMap?.value?.dispose();
      o.material?.dispose();
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

/** Fetches the .glb and puts Moku on `canvas`, framed on `frame` ([x0, y0, x1, y1] in illustration px, or a preset name). */
export async function loadMoku(canvas, url, frame) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Moku model: HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  const gltf = await new Promise((ok, fail) => new GLTFLoader().parse(buf, '', ok, fail));
  return new Moku(canvas, gltf, frame);
}
