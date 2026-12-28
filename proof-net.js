/* Error Detectives: live room for a class (Live Quiz Firebase project, like the drawing board and Robot Dance Party).
   rooms/<room>: meta {owner, kind:'proof', text, pace:'student'|'teacher', score:'solo'|'class'|'group', groups},
   state {phase, started, current, shown:{line:true}, names, board}, players/<uid> {name, group, on, joined, ans:{line:{k,i,g,w,c}}} */
import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getDatabase, ref, set, get, update, remove, onValue, onDisconnect, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';

const app = initializeApp(firebaseConfig, 'error-detectives'), auth = getAuth(app), db = getDatabase(app);
export const me = () => new Promise((ok, no) => { const off = onAuthStateChanged(auth, u => { if (u) { off(); ok(u.uid); } else signInAnonymously(auth).catch(no); }); });
const R = (room, p = '') => ref(db, `rooms/${room}${p && '/' + p}`);

/* ---------- teacher ---------- */
export async function create(o) {
  const uid = await me(), id = 'p' + Array.from(crypto.getRandomValues(new Uint8Array(9)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
  await set(R(id), { meta: { owner: uid, kind: 'proof', text: o.text, pace: o.pace, score: o.score, groups: o.groups || 0, created: serverTimestamp() },
    state: { phase: 'open', started: false, current: 0, names: false, board: false } });
  return id;
}
export async function watch(room, cb, bad) {
  const uid = await me(); const m = (await get(R(room, 'meta'))).val();
  if (!m || m.owner !== uid || m.kind !== 'proof') { cb(null); return () => {}; }
  const D = { meta: m, state: {}, players: [] }; let raw = {}, block = {}, over = false;
  const go = () => { if (over) return; D.players = Object.keys(raw).filter(k => raw[k] && raw[k].name && !block[k]).map(k => ({ id: k, ...raw[k], name: String(raw[k].name).slice(0, 20) })).sort((a, b) => (+a.joined || 0) - (+b.joined || 0) || (a.id < b.id ? -1 : 1)).slice(0, 60); cb(D); };
  const offs = [onValue(R(room, 'state'), s => { if (!s.exists()) { over = true; return cb(null); } D.state = s.val(); go(); }, bad),
    onValue(R(room, 'blocked'), s => { block = s.val() || {}; go(); }, bad), onValue(R(room, 'players'), s => { raw = s.val() || {}; go(); }, bad)];
  return () => offs.forEach(f => f());
}
export const setState = (room, o) => update(R(room, 'state'), o);
export const kick = async (room, p) => { await set(R(room, 'blocked/' + p), true); await remove(R(room, 'players/' + p)); };
export const close = async room => { await update(R(room, 'state'), { phase: 'ended' }); await new Promise(r => setTimeout(r, 700)); await remove(R(room)); };
export const joinUrl = room => new URL('proof.html?r=' + room, location.href.split(/[?#]/)[0]).href;

/* ---------- student ---------- */
export async function join(room, name, group, cb) {
  const uid = await me(), my = 'players/' + uid;
  const meta = (await get(R(room, 'meta'))).val(), st = (await get(R(room, 'state'))).val();
  if (!meta || meta.kind !== 'proof' || !st || st.phase !== 'open') throw new Error('closed');
  if ((await get(R(room, 'blocked/' + uid))).val()) throw new Error('blocked');
  const old = (await get(R(room, my))).val() || {};
  await update(R(room, my), { name, group: group || old.group || 0, on: true, joined: old.joined || serverTimestamp() });
  onValue(ref(db, '.info/connected'), s => { cb({ net: !!s.val() }); if (s.val()) { onDisconnect(R(room, my + '/on')).set(false); set(R(room, my + '/on'), true).catch(() => {}); } });
  onValue(R(room, 'state'), s => cb({ state: s.val() }));
  onValue(R(room, 'blocked/' + uid), s => s.val() && cb({ blocked: true }));
  return { uid, meta, old, answer: (i, a) => set(R(room, `${my}/ans/${i}`), a) };
}
/* everyone's answers, for the class board on students' screens (read-only) */
export const peers = (room, cb) => onValue(R(room, 'players'), s => cb(s.val() || {}));
export async function groupsTaken(room) { const p = (await get(R(room, 'players'))).val() || {}; const n = {}; for (const v of Object.values(p)) if (v && v.group) n[v.group] = (n[v.group] || 0) + 1; return n; }
