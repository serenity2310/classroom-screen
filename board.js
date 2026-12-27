/* Drawing board: shared by the student page, the teacher window, and Classroom Screen.
   Uses the Live Quiz Firebase project. Each student can write only to rooms/<room>/players/<own id>. */
import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getDatabase, ref, set, get, update, remove, onValue, onDisconnect, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';

/* its own app name, so the sign-in used by Live Quiz in the same browser is left alone */
const app = initializeApp(firebaseConfig, 'classroom-screen'), auth = getAuth(app), db = getDatabase(app);
export const me = () => new Promise((ok, no) => { const off = onAuthStateChanged(auth, u => { if (u) { off(); ok(u.uid); } else signInAnonymously(auth).catch(no); }); });
const R = (room, p = '') => ref(db, `rooms/${room}${p && '/' + p}`);

export const W = 1000, H = 800;
export const COLOURS = ['#FFFFFF', '#FFE27A', '#FFA9BC', '#8FD0F5', '#A6E3A1', '#FFB37A'];
export const SIZES = [7, 14, 28];
const ERASE = 9;

/* ---------- strokes: "colour;width;x,y,x,y…" ---------- */
export const pack = s => `${s.c};${s.w};${s.p.join(',')}`;
export function unpack(t) {
  const [c, w, p] = String(t).split(';'); if (p == null) return null;
  const n = p.split(',').slice(0, 1600).map(v => Math.max(-20, Math.min(1020, Math.round(+v) || 0)));
  return { c: +c === ERASE ? ERASE : Math.min(5, Math.max(0, +c | 0)), w: Math.min(80, Math.max(3, +w || 7)), p: n.length % 2 ? n.slice(0, -1) : n };
}
const list = o => Object.keys(o || {}).sort((a, b) => a - b).map(k => o[k]).filter(v => typeof v === 'string').slice(0, 600);
const chalk = {};
function ink(ctx, i) {
  if (!chalk[i]) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128), n = parseInt(COLOURS[i].slice(1), 16);
    for (let k = 0; k < d.data.length; k += 4) { d.data[k] = n >> 16; d.data[k + 1] = n >> 8 & 255; d.data[k + 2] = n & 255; const r = Math.random(); d.data[k + 3] = r < .07 ? 90 : 190 + r * 65; } g.putImageData(d, 0, 0); chalk[i] = c; }
  return ctx.createPattern(chalk[i], 'repeat');
}
export function stroke(ctx, s) {
  const p = s.p; if (!p.length) return; ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = s.c === ERASE ? s.w * 2.4 : s.w;
  if (s.c === ERASE) ctx.globalCompositeOperation = 'destination-out'; else ctx.strokeStyle = ink(ctx, s.c);
  ctx.beginPath(); ctx.moveTo(p[0], p[1]); if (p.length < 4) ctx.lineTo(p[0] + .1, p[1]);
  for (let i = 2; i < p.length - 2; i += 2) ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
  if (p.length >= 4) ctx.lineTo(p[p.length - 2], p[p.length - 1]); ctx.stroke(); ctx.restore();
}
export function paint(cv, strokes) { const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.scale(cv.width / W, cv.height / H); for (const s of strokes) stroke(g, s); }

/* one drawing as a picture; clear background for blackboards, a green panel for lighter boards */
export async function picture(raw, { name, solid }) {
  const st = raw.map(unpack).filter(Boolean); if (!st.some(s => s.c !== ERASE)) return null;
  const c = document.createElement('canvas'); c.width = W; c.height = H; paint(c, st);
  let x0 = 0, y0 = 0, x1 = W, y1 = H;
  if (!solid) { const d = c.getContext('2d').getImageData(0, 0, W, H).data; x0 = W; y0 = H; x1 = y1 = 0; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < x0) return null; x0 = Math.max(0, x0 - 24); y0 = Math.max(0, y0 - 24); x1 = Math.min(W, x1 + 24); y1 = Math.min(H, y1 + 24); }
  const cap = name ? 74 : 0, w = Math.max(x1 - x0, name ? 260 : 60), h = Math.max(60, y1 - y0) + cap, o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d');
  if (solid) { g.fillStyle = '#2F5E49'; g.beginPath(); g.roundRect(0, 0, w, h, 30); g.fill(); }
  g.drawImage(c, x0, y0, x1 - x0, y1 - y0, (w - x1 + x0) / 2, 0, x1 - x0, y1 - y0);
  if (name) { g.fillStyle = '#FFFDFA'; g.font = '700 46px Nunito, "Microsoft JhengHei", sans-serif'; g.textAlign = 'center'; g.fillText(name, w / 2, h - 24, w - 16); }
  return { blob: await new Promise(r => o.toBlob(r, 'image/png')), r: w / h };
}

/* ---------- teacher side ---------- */
export async function create() {
  const uid = await me(), id = 'd' + Array.from(crypto.getRandomValues(new Uint8Array(9)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
  await set(R(id, 'meta'), { owner: uid, kind: 'draw', created: serverTimestamp() });
  await set(R(id, 'state'), { phase: 'open', lock: false, show: false, names: true }); return id;
}
export async function watch(room, cb, bad) {
  const uid = await me(), D = { players: [], state: {}, mine: false }; let raw = {}, block = {}, over = false;
  const m = (await get(R(room, 'meta'))).val(); if (!m || m.owner !== uid) { cb(null); return () => {}; } D.mine = true;
  const go = () => { if (over) return; D.players = Object.keys(raw).filter(k => raw[k] && raw[k].name && !block[k]).map(k => ({ id: k, name: String(raw[k].name).slice(0, 20), done: !!raw[k].done, on: raw[k].on !== false, joined: +raw[k].joined || 0, s: list(raw[k].s) })).sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1)).slice(0, 60); cb(D); };
  const offs = [onValue(R(room, 'state'), s => { if (!s.exists()) { over = true; return cb(null); } D.state = s.val(); go(); }, bad), onValue(R(room, 'blocked'), s => { block = s.val() || {}; go(); }, bad), onValue(R(room, 'players'), s => { raw = s.val() || {}; go(); }, bad)];
  return () => offs.forEach(f => f());
}
export const setState = (room, o) => update(R(room, 'state'), o);
export const wipe = (room, p) => update(R(room, 'players/' + p), { s: null, done: false });
export const kick = async (room, p) => { await set(R(room, 'blocked/' + p), true); await remove(R(room, 'players/' + p)); };
export const close = async room => { await update(R(room, 'state'), { phase: 'ended' }); await new Promise(r => setTimeout(r, 700)); await remove(R(room)); };
export const joinUrl = room => new URL('draw.html?r=' + room, location.href.split(/[?#]/)[0]).href;
export async function qr(text, px) {
  if (!window.qrcode) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'qrcode.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const q = window.qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(), c = document.createElement('canvas'), k = Math.max(3, Math.ceil(px / (n + 8))); c.width = c.height = k * (n + 8); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.width); g.fillStyle = '#3A2C25';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 4) * k, (y + 4) * k, k, k); c.className = 'qr'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'QR code to join the drawing board'); return c;
}
/* live panels, one for each student; only a panel that changed is painted again */
export function panels(box, acts) {
  const P = new Map();
  return D => { const live = new Set(D.players.map(p => p.id)); for (const [k, v] of P) if (!live.has(k)) { v.el.remove(); P.delete(k); }
    box.style.setProperty('--n', Math.max(2, Math.ceil(Math.sqrt(D.players.length * 1.15))));
    D.players.forEach((p, i) => { let v = P.get(p.id);
      if (!v) { const el = document.createElement('div'), cv = document.createElement('canvas'), ft = document.createElement('div'), nm = document.createElement('span'); el.className = 'pan'; cv.width = 500; cv.height = 400; ft.className = 'pf'; nm.className = 'pn'; ft.append(nm); v = { el, cv, nm, sig: '', bs: [] };
        for (const [label, title, fn] of acts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.title = title; b.onclick = () => fn(v.p); ft.append(b); v.bs.push([b, title]); } el.append(cv, ft); P.set(p.id, v); }
      v.p = p; if (box.children[i] !== v.el) box.insertBefore(v.el, box.children[i] || null);
      const names = D.state.names !== false || box.dataset.names === 'always'; v.nm.textContent = (names ? p.name : 'Student ' + (i + 1)) + (p.done ? ' ✓' : ''); v.bs.forEach(([b, t]) => b.setAttribute('aria-label', `${t}: ${names ? p.name : 'student ' + (i + 1)}`)); v.el.classList.toggle('off', !p.on); v.el.classList.toggle('fin', p.done);
      const sig = p.s.length + ':' + p.s.reduce((n, s) => n + s.length, 0) + ':' + (p.s[p.s.length - 1] || '').slice(-14); if (sig !== v.sig) { v.sig = sig; paint(v.cv, p.s.map(unpack).filter(Boolean)); } }); };
}

/* ---------- student side ---------- */
export async function join(room, name, cb) {
  const uid = await me(), my = 'players/' + uid, st = await get(R(room, 'state')); if (!st.exists() || st.val().phase !== 'open') throw new Error('closed');
  if ((await get(R(room, 'blocked/' + uid))).val()) throw new Error('blocked');
  const old = (await get(R(room, my))).val(); await update(R(room, my), { name, on: true, joined: old && old.joined || serverTimestamp() }); onDisconnect(R(room, my + '/on')).set(false);
  onValue(ref(db, '.info/connected'), s => { cb({ net: !!s.val() }); if (s.val()) { onDisconnect(R(room, my + '/on')).set(false); set(R(room, my + '/on'), true).catch(() => {}); } });
  onValue(R(room, 'state'), s => cb({ state: s.val() })); onValue(R(room, 'blocked/' + uid), s => s.val() && cb({ blocked: true })); onValue(R(room, my + '/s'), s => cb({ s: s.val() || {} })); onValue(R(room, my + '/done'), s => cb({ done: !!s.val() }));
  return { put: (k, v) => set(R(room, `${my}/s/${k}`), v), clear: () => set(R(room, my + '/s'), null), done: v => set(R(room, my + '/done'), v) };
}
export { ERASE };
