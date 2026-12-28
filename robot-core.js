/* Robot Dance Party: shared drawing, robot assembly, dance moves and English content.
   Used by robot.html (students / solo play) and robot-teacher.html (class stage). No network code here. */

export const S = 400; // every part is drawn on a 400 x 400 board
export const PARTS = ['head', 'body', 'arm', 'leg'];
export const COLOURS = [
  ['black', '#3A2C25'], ['grey', '#9A948E'], ['red', '#E0533D'], ['orange', '#F28C28'], ['yellow', '#F7CB3B'],
  ['green', '#5DAE5B'], ['blue', '#3D8BD9'], ['purple', '#8E63C9'], ['pink', '#F27BA6'], ['brown', '#8B5A3C']
];
export const SIZES = [7, 15, 30];
export const ERASE = 99;

/* where parts join (in each part's own 400 x 400 board) */
const A = { neck: [200, 30], shL: [50, 85], shR: [350, 85], hipL: [130, 370], hipR: [270, 370], headNeck: [200, 372], top: [200, 30] };
export const GUIDE = {
  head: { box: [40, 40, 320, 300], dots: [[A.headNeck, 'neck']], tip: 'Draw the head inside the box. The neck joins at the dot.' },
  body: { box: [40, 40, 320, 330], dots: [[A.neck, 'neck'], [A.shL, 'arm'], [A.shR, 'arm'], [A.hipL, 'leg'], [A.hipR, 'leg']], tip: 'Fill the box. Arms join at the top corners, legs at the bottom.' },
  arm: { box: [130, 30, 140, 345], dots: [[A.top, 'shoulder']], tip: 'Draw ONE arm hanging down from the shoulder dot. We copy it for the other side.' },
  leg: { box: [125, 30, 150, 345], dots: [[A.top, 'hip']], tip: 'Draw ONE leg going down from the hip dot. We copy it for the other side.' }
};

/* ---------- strokes: {c, w, p:[x,y,x,y…]} packed as "c;w;x,y,…" ---------- */
export const pack = s => `${s.c};${s.w};${s.p.join(',')}`;
export function unpack(t) {
  const [c, w, p] = String(t).split(';'); if (p == null) return null;
  const n = p.split(',').slice(0, 2000).map(v => Math.max(-10, Math.min(S + 10, Math.round(+v) || 0)));
  const ci = +c === ERASE ? ERASE : Math.min(COLOURS.length - 1, Math.max(0, +c | 0));
  return { c: ci, w: Math.min(60, Math.max(3, +w || 7)), p: n.length % 2 ? n.slice(0, -1) : n };
}
export const list = a => (Array.isArray(a) ? a : Object.values(a || {})).filter(v => typeof v === 'string').slice(0, 400);

export function stroke(g, s) {
  const p = s.p; if (!p.length) return; g.save(); g.lineCap = g.lineJoin = 'round';
  if (s.c === ERASE) { g.globalCompositeOperation = 'destination-out'; g.lineWidth = s.w * 2.2; g.strokeStyle = '#000'; }
  else { g.lineWidth = s.w; g.strokeStyle = COLOURS[s.c][1]; }
  g.beginPath(); g.moveTo(p[0], p[1]); if (p.length < 4) g.lineTo(p[0] + .1, p[1]);
  for (let i = 2; i < p.length - 2; i += 2) g.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
  if (p.length >= 4) g.lineTo(p[p.length - 2], p[p.length - 1]); g.stroke(); g.restore();
}
/* one part as its own transparent picture (strokes are stored packed) */
export function partCanvas(packed, px = S) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); g.scale(px / S, px / S);
  for (const t of list(packed)) { const s = unpack(t); if (s) stroke(g, s); } return c;
}
export const hasInk = packed => list(packed).some(t => { const s = unpack(t); return s && s.c !== ERASE && s.p.length; });

/* default parts so a robot always looks like a robot, even before a part is drawn */
function defaultPart(k) {
  const L = (c, w, ...p) => pack({ c, w, p });
  if (k === 'head') return [L(1, 15, 80, 120, 320, 120, 320, 340, 80, 340, 80, 120), L(0, 22, 150, 220, 151, 220), L(0, 22, 250, 220, 251, 220), L(0, 9, 160, 290, 240, 290), L(1, 9, 200, 120, 200, 60), L(2, 26, 200, 55, 201, 55)];
  if (k === 'body') return [L(1, 15, 60, 70, 340, 70, 340, 360, 60, 360, 60, 70), L(6, 20, 160, 170, 161, 170), L(4, 20, 240, 170, 241, 170), L(1, 9, 140, 260, 260, 260)];
  if (k === 'arm') return [L(1, 22, 200, 30, 200, 300), L(1, 13, 180, 300, 175, 350), L(1, 13, 220, 300, 225, 350)];
  return [L(1, 26, 200, 30, 200, 320), L(0, 18, 165, 345, 245, 345)];
}

/* ---------- a robot ready to draw ---------- */
export function makeRobot(parts) {
  const R = {};
  for (const k of PARTS) R[k] = partCanvas(parts && hasInk(parts[k]) ? parts[k] : defaultPart(k), 320);
  return R;
}

/* ---------- dance moves ---------- */
export const MOVES = ['wave', 'jump', 'spin', 'clap', 'kick', 'march', 'nod', 'stretch', 'bow', 'wiggle'];
export const EMOJI = { wave: '👋', jump: '⬆️', spin: '🌀', clap: '👏', kick: '🦵', march: '🥁', nod: '🙂', stretch: '🙆', bow: '🙇', wiggle: '〰️' };
export const DUR = 2.4; // seconds per move
const ease = p => Math.sin(Math.PI * Math.min(1, Math.max(0, p)));

function idle(t, seed) {
  const s = t * 2.2 + seed;
  return { dx: 0, dy: -6 * Math.abs(Math.sin(s)), rot: 0, sx: 1, sy: 1, head: .06 * Math.sin(s * .5), headY: 0, aL: .18 + .06 * Math.sin(s), aR: .18 - .06 * Math.sin(s), lL: .04, lR: .04, uL: 0, uR: 0 };
}
export function pose(t, seed, act) {
  const P = idle(t, seed); if (!act) return P;
  const p = (t - act.t0) / DUR; if (p < 0 || p > 1) return P; const e = ease(p);
  switch (act.v) {
    case 'wave': P.aR = .2 + e * (2.3 + .45 * Math.sin(p * Math.PI * 9)); P.head = .12 * e; break;
    case 'jump': P.dy = -120 * Math.abs(Math.sin(p * Math.PI * 2)); P.aL = P.aR = .2 + e * 1.4; P.lL = P.lR = .04 + .25 * Math.abs(Math.sin(p * Math.PI * 2)); break;
    case 'spin': P.sx = Math.cos(p * Math.PI * 4); P.aL = P.aR = .2 + .9 * e; P.dy = -20 * e; break;
    case 'clap': P.aL = P.aR = .2 + e * (2.55 + .35 * (.5 + .5 * Math.sin(p * Math.PI * 12))); break;
    case 'kick': { const k = Math.abs(Math.sin(p * Math.PI * 2)); P.lR = .04 + 1.15 * k; P.rot = -.1 * k; P.aL = .2 + .7 * e; P.aR = .2 + .3 * e; break; }
    case 'march': { const m = Math.sin(p * Math.PI * 6); P.uL = 45 * Math.max(0, m) * e; P.uR = 45 * Math.max(0, -m) * e; P.aL = .2 + .5 * Math.max(0, -m) * e; P.aR = .2 + .5 * Math.max(0, m) * e; P.dy = -4 * Math.abs(m); break; }
    case 'nod': P.headY = 22 * Math.abs(Math.sin(p * Math.PI * 4)) * e; P.head = 0; break;
    case 'stretch': P.aL = P.aR = .2 + e * 2.85; P.dy = -26 * e; P.sy = 1 + .1 * e; break;
    case 'bow': P.sy = 1 - .3 * e; P.headY = 60 * e; P.aL = P.aR = .2 - .1 * e; P.rot = 0; break;
    case 'wiggle': P.rot = .22 * Math.sin(p * Math.PI * 10) * e; P.dx = 18 * Math.sin(p * Math.PI * 10) * e; P.aL = P.aR = .2 + .7 * e; break;
    case 'oops': P.head = .3 * Math.sin(p * Math.PI * 8) * e; P.aL = P.aR = .05; P.dy = 0; P.sy = 1 - .08 * e; break;
  }
  return P;
}

/* draws a robot standing on (x, y) with height h */
export function drawRobot(g, R, P, x, y, h) {
  const k = h / 520; g.save(); g.translate(x + P.dx * k, y); g.scale(k * P.sx, k);
  const hipY = -150 + P.dy;
  const part = (img, sc, ax, ay) => { g.drawImage(img, -ax * sc, -ay * sc, S * sc, S * sc); };
  // legs (they do not tilt with the body)
  for (const side of [-1, 1]) {
    g.save(); g.translate(side * 35, hipY - (side < 0 ? P.uL : P.uR)); if (side > 0) g.scale(-1, 1);
    g.rotate(side < 0 ? P.lL : P.lR); part(R.leg, .4, 200, 30); g.restore();
  }
  // body, arms and head tilt and squash together around the hips
  g.save(); g.translate(0, hipY); g.rotate(P.rot); g.scale(1, P.sy);
  for (const side of [-1, 1]) { // arms behind the body edges
    g.save(); g.translate(side * 75, -142); if (side > 0) g.scale(-1, 1); g.rotate(side < 0 ? P.aL : P.aR); part(R.arm, .4, 200, 30); g.restore();
  }
  part(R.body, .5, 200, 370);
  g.save(); g.translate(0, -170 + P.headY); g.scale(1, 1 / P.sy); g.rotate(P.head); part(R.head, .45, 200, 372); g.restore();
  g.restore(); g.restore();
}

/* ---------- levels and English ---------- */
export const LEVELS = { j: 'P4–P5', m: 'P6', s: 'S1–S2' };
const pick = (a, r) => a[Math.floor(r() * a.length)];
export function rng(seed) { let x = (seed >>> 0) || 1; return () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; }
const NUM = ['one', 'two', 'three', 'four', 'five'];
const col = r => pick(['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'grey'], r);

/* each part's task: short sentences students tick off one by one */
export function tasks(level, seed) {
  const r = rng(seed), T = {};
  const shape = pick(['square', 'round', 'triangle', 'rectangle'], r), eyes = 1 + Math.floor(r() * 3), ant = 1 + Math.floor(r() * 2);
  const mouth = pick(['smiling', 'zigzag', 'straight'], r), eyeShape = pick(['round', 'square'], r);
  if (level === 'j') T.head = [`Draw a ${shape} head.`, `Colour it ${col(r)}.`, `Give it ${NUM[eyes - 1]} ${eyeShape} eye${eyes > 1 ? 's' : ''}.`, `Add ${NUM[ant - 1]} ${ant > 1 ? 'antennae' : 'antenna'} on top.`];
  else if (level === 'm') T.head = [`Draw a ${pick(['square', 'oval', 'triangle', 'rectangle'], r)} head and colour it ${col(r)}.`, `It has ${NUM[eyes]} eyes and a ${mouth} mouth.`, `Put ${ant > 1 ? 'two antennae' : 'an antenna'} on top of its head.`];
  else T.head = [`Your robot's head is shaped like a ${pick(['triangle', 'diamond', 'hexagon', 'rectangle'], r)}.`, `Give it ${eyes === 1 ? 'a single eye in the centre' : `${NUM[eyes]} eyes in a row`} and a ${mouth} mouth beneath ${eyes === 1 ? 'it' : 'them'}.`, `Attach ${pick(['a pair of bolts on either side', 'a spinning propeller on top', 'two curly antennae on top'], r)}.`];

  const bShape = pick(['square', 'rectangle', 'round'], r), btn = 2 + Math.floor(r() * 3), bc = col(r);
  if (level === 'j') T.body = [`Draw a big ${bShape} body.`, `Colour it ${bc}.`, `Draw ${NUM[btn - 1]} buttons on it.`];
  else if (level === 'm') T.body = [`Draw a ${bc} body with a screen in the middle.`, `Add ${NUM[btn - 1]} buttons under the screen.`, `Decorate it with ${pick(['stripes', 'spots', 'stars', 'hearts'], r)}.`];
  else T.body = [`Draw a body that is ${pick(['wider than it is tall', 'taller than it is wide'], r)}.`, `In the middle, there should be ${pick(['a heart-shaped light', 'a screen showing a smiley face', 'a round speaker'], r)}.`, `Add ${NUM[btn - 1]} ${pick(['flashing', 'square', 'colourful'], r)} buttons and ${pick(['a row of bolts along the bottom', 'stripes across the top', 'a small door with a handle'], r)}.`];

  const end = pick(level === 's' ? ['a claw', 'a hook', 'a three-fingered hand', 'a little rocket'] : ['a hand', 'a claw', 'a hook'], r), ac = col(r);
  if (level === 'j') T.arm = [`Draw a ${pick(['long', 'short'], r)} arm.`, `Colour it ${ac}.`, `Give it ${end} at the end.`];
  else if (level === 'm') T.arm = [`Draw a ${pick(['long, thin', 'short, thick', 'bendy'], r)} ${ac} arm.`, `It has ${end} at the end.`, `Add ${pick(['stripes', 'two bolts', 'a wristband'], r)} to it.`];
  else T.arm = [`Draw a ${pick(['jointed', 'stretchy', 'segmented'], r)} arm made of ${pick(['three', 'four'], r)} parts.`, `Instead of a hand, it ends in ${end}.`, `Colour each part ${pick(['a different colour', `${ac} and grey`], r)}.`];

  const foot = pick(level === 'j' ? ['a big foot', 'a wheel', 'a boot'] : ['a wheel', 'a spring', 'a heavy boot', 'a rocket'], r), lc = col(r);
  if (level === 'j') T.leg = [`Draw a ${pick(['long', 'short', 'thick'], r)} leg.`, `Colour it ${lc}.`, `Put ${foot} at the bottom.`];
  else if (level === 'm') T.leg = [`Draw a ${lc} leg with a ${pick(['round', 'square'], r)} knee.`, `At the bottom, draw ${foot}.`, `Add ${pick(['stripes', 'spots', 'a bolt'], r)} on the leg.`];
  else T.leg = [`Design a leg that ${pick(['bends at the knee', 'looks like a spring', 'is made of metal tubes'], r)}.`, `Instead of a foot, give it ${foot}.`, `Make sure it is ${pick(['longer than the arm', 'as thick as the arm', 'mostly ' + lc], r)}.`];
  return T;
}

export const WORDS = {
  head: [['head', '頭'], ['eye', '眼睛'], ['mouth', '嘴巴'], ['antenna / antennae', '天線'], ['bolt', '螺絲釘'], ['propeller', '螺旋槳']],
  body: [['body', '身體'], ['button', '按鈕'], ['screen', '屏幕'], ['stripes', '條紋'], ['spots', '圓點'], ['speaker', '揚聲器']],
  arm: [['arm', '手臂'], ['hand', '手'], ['claw', '爪'], ['hook', '鉤'], ['wristband', '手腕帶'], ['joint', '關節']],
  leg: [['leg', '腿'], ['knee', '膝蓋'], ['foot / feet', '腳'], ['wheel', '輪子'], ['spring', '彈簧'], ['boot', '靴子']]
};

/* dance clues: P4–P5 commands, P6 simple meanings, S1–S2 definitions */
export const CLUE = {
  wave: ['Wave your hand!', 'Say hello to everyone with your hand.', 'Move your hand from side to side to greet someone.'],
  jump: ['Jump!', 'Push off the floor with both feet.', 'Spring into the air so that both feet leave the ground.'],
  spin: ['Spin around!', 'Turn around in a circle.', 'Rotate quickly on the spot.'],
  clap: ['Clap your hands!', 'Hit your hands together.', 'Strike your palms together to make a sound.'],
  kick: ['Kick your leg!', 'Hit a ball with your foot.', 'Swing one leg forward sharply, as if striking a ball.'],
  march: ['March like a soldier!', 'Walk on the spot and lift your knees high.', 'Step in a steady rhythm, lifting each knee in turn.'],
  nod: ['Nod your head!', 'Move your head up and down to say yes.', 'Lower and raise your head to show that you agree.'],
  stretch: ['Stretch your arms up!', 'Reach your arms up high to the sky.', 'Extend your arms as high as they can go.'],
  bow: ['Bow!', 'Bend forward to say thank you.', 'Bend from the waist to thank the audience.'],
  wiggle: ['Wiggle your body!', 'Move your body from side to side quickly.', 'Make small, quick movements from side to side.']
};
export const clue = (v, level) => CLUE[v][{ j: 0, m: 1, s: 2 }[level] ?? 0];
/* S1–S2 two-step commands, e.g. 'First jump, then spin.' */
export const seqClue = (a, b, level) => level === 's' ? `First ${CLUE[a][2].replace(/[.!]$/, '').replace(/^./, c => c.toLowerCase())}. Then ${CLUE[b][2].replace(/^./, c => c.toLowerCase())}` : `First ${a}, then ${b}!`;

/* ---------- voice (British English if the device has it) ---------- */
let voice;
export const canSpeak = 'speechSynthesis' in window;
export function speak(text, rate = .92) {
  if (!canSpeak) return; const s = speechSynthesis; s.cancel();
  if (!voice) { const v = s.getVoices(); voice = v.find(x => /en-GB/i.test(x.lang) && /female|libby|sonia|hazel|serena|kate/i.test(x.name)) || v.find(x => /en-GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)); }
  const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; if (voice) u.voice = voice; u.rate = rate; s.speak(u);
}
if (canSpeak) speechSynthesis.onvoiceschanged = () => { voice = null; };

/* ---------- a simple dance beat made in the browser (no music files) ---------- */
export function beat() {
  let ac, timer, step = 0, next = 0; const bpm = 112, dt = 60 / bpm / 2;
  const tone = (t, f, d, type = 'sine', v = .25, slide) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); };
  const hat = t => { const b = ac.createBuffer(1, ac.sampleRate * .05, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'highpass'; f.frequency.value = 7000; g.gain.value = .12; s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start(t); };
  const bass = [55, 55, 65.4, 55, 73.4, 55, 65.4, 82.4], mel = [440, 0, 523, 0, 587, 523, 0, 392, 440, 0, 523, 0, 659, 587, 523, 0];
  const tick = () => { while (next < ac.currentTime + .15) { const i = step % 16; if (i % 4 === 0) tone(next, 120, .25, 'sine', .5, 40); if (i % 4 === 2) hat(next); if (i % 8 === 4) tone(next, 200, .12, 'triangle', .15, 120);
      if (i % 2 === 0) tone(next, bass[(step >> 1) % 8], .22, 'triangle', .18); if (mel[i]) tone(next, mel[i], .16, 'square', .035); step++; next += dt; } };
  return { get on() { return !!timer; }, start() { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); next = ac.currentTime + .05; timer = setInterval(tick, 40); }, stop() { clearInterval(timer); timer = null; } };
}
export const blip = (() => { let ac; return ok => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(ok ? 660 : 220, t); o.frequency.exponentialRampToValueAtTime(ok ? 1320 : 140, t + .18); g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .3); } catch (e) {} }; })();

/* ---------- drawing board for one part ---------- */
export function board(cv, bg, onChange) {
  const g = cv.getContext('2d'), b = bg.getContext('2d'); let st = [], cur = null, col = 6, size = 1, part = 'head', locked = false;
  const fit = () => { const px = Math.round(cv.clientWidth * (devicePixelRatio || 1)); if (px && cv.width !== px) { cv.width = cv.height = bg.width = bg.height = px; guide(); paint(); } };
  const guide = () => { const k = bg.width / S, G = GUIDE[part]; b.setTransform(k, 0, 0, k, 0, 0); b.clearRect(0, 0, S, S); b.setLineDash([10, 9]); b.lineWidth = 3; b.strokeStyle = 'rgba(196,85,42,.35)';
    b.beginPath(); b.roundRect(...G.box, 30); b.stroke(); b.setLineDash([]);
    for (const [[x, y], label] of G.dots) { b.fillStyle = '#C4552A'; b.beginPath(); b.arc(x, y, 9, 0, 7); b.fill(); b.fillStyle = 'rgba(196,85,42,.75)'; b.font = '700 18px Nunito, sans-serif'; b.textAlign = 'center'; b.fillText(label, x + (x < 120 ? 34 : x > 280 ? -34 : 0), y < 200 ? y + (x < 120 || x > 280 ? 6 : 34) : y - 18); } };
  const paint = () => { const k = cv.width / S; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, S, S); for (const s of st) stroke(g, s); if (cur) stroke(g, cur); };
  const at = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * S), Math.round((e.clientY - r.top) / r.height * S)]; };
  cv.addEventListener('pointerdown', e => { if (locked || e.button > 0) return; cv.setPointerCapture(e.pointerId); cur = { c: col, w: col === ERASE ? SIZES[size] : SIZES[size], p: at(e) }; paint(); e.preventDefault(); });
  cv.addEventListener('pointermove', e => { if (!cur) return; const [x, y] = at(e), p = cur.p; if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 3) return; if (p.length < 3990) p.push(x, y); paint(); });
  const end = () => { if (!cur) return; st.push(cur); cur = null; paint(); onChange(st.map(pack)); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('lostpointercapture', end);
  new ResizeObserver(fit).observe(cv);
  return {
    load(p, packed) { part = p; st = list(packed).map(unpack).filter(Boolean); guide(); paint(); },
    colour(i) { col = i; }, size(i) { size = i; }, lock(v) { locked = v; },
    undo() { st.pop(); paint(); onChange(st.map(pack)); }, clear() { st = []; paint(); onChange([]); }
  };
}

/* ---------- a dancing stage: robots in rows, each with its own current move ---------- */
export function stage(cv, opts = {}) {
  const g = cv.getContext('2d'), list = []; let t0 = performance.now(), raf;
  const fit = () => { const d = devicePixelRatio || 1, w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; } };
  const frame = () => { fit(); const t = (performance.now() - t0) / 1000, W = cv.width, H = cv.height, d = devicePixelRatio || 1; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    const n = list.length; if (n) { const lab = opts.names ? 30 * d : 8 * d, top = (opts.top || 0) * d; let cols = 1, h = 0;
      for (let c = 1; c <= n; c++) { const hh = Math.min((H - top) / Math.ceil(n / c) - lab - 10 * d, W / c / .75) * .9; if (hh > h) { h = hh; cols = c; } }
      const rows = Math.ceil(n / cols), cw = W / cols, rh = (H - top) / rows;
      list.forEach((r, i) => { const c = i % cols, ro = Math.floor(i / cols), inRow = ro === rows - 1 ? n - ro * cols : cols, off = (cols - inRow) * cw / 2, x = off + c * cw + cw / 2, y = top + ro * rh + rh - lab;
        g.fillStyle = 'rgba(74,59,50,.10)'; g.beginPath(); g.ellipse(x, y, h * .22, h * .035, 0, 0, 7); g.fill();
        if (r.act && t - r.act.t0 > DUR) { r.act = r.queue && r.queue.length ? { v: r.queue.shift(), t0: t } : null; }
        drawRobot(g, r.R, pose(t, r.seed, r.act), x, y, h);
        if (opts.names && r.name) { g.fillStyle = '#4A3B32'; g.font = `800 ${Math.round(17 * d)}px Nunito, "Microsoft JhengHei", sans-serif`; g.textAlign = 'center'; g.fillText(r.name + (r.mark || ''), x, y + 24 * d, cw - 10); }
        else if (r.mark) { g.font = `${Math.round(22 * d)}px sans-serif`; g.textAlign = 'center'; g.fillText(r.mark, x, y + 24 * d); }
        r.box = [x - cw / 2, top + ro * rh, cw, rh].map(v => v / d); }); }
    raf = requestAnimationFrame(frame); };
  frame();
  const now = () => (performance.now() - t0) / 1000;
  return {
    set(items) { list.length = 0; list.push(...items); },
    items: list,
    dance(r, v, then) { r.act = { v, t0: now() }; r.queue = then ? [...then] : []; },
    all(v, then) { list.forEach(r => this.dance(r, v, then)); },
    names(v) { opts.names = v; },
    hit(x, y) { return list.find(r => r.box && x >= r.box[0] && x < r.box[0] + r.box[2] && y >= r.box[1] && y < r.box[1] + r.box[3]); },
    stop() { cancelAnimationFrame(raf); }
  };
}
