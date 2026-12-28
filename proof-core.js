/* Error Detectives: proofreading game core (no network code).
   A passage is written one numbered line per text line. Each mistake goes in braces:
     {tale => tail}        change a word
     {^ => a}              a missing word (add 'a' here)
     {was => }             an extra word (delete it)
     {learn => learning / to learn}   more than one accepted answer
   A line with no braces has no mistake. Lines starting with '#' give the title, e.g. '# The bilby (P6)'. */

export const SETS = [
  { id: 'bilby', text: `# The bilby (P6)
The bilby is a small animal with large pointy {ear => ears}
and a banded {tale => tail}. They have long pointed snouts
and silky blue-grey fur. Their {bodys => bodies} range in size from
29 cm up to 55 cm. They have tails which {is => are} almost as
long as their bodies. The males are usually twice as {bigger => big}
as the females. They weigh up {too => to} 2.5 kg. They have very
strong front legs and claws which they {uses => use} for burrowing
and {diging => digging} for food. The bilby has poor vision but
{there => their} hearing is very good.` },
  { id: 'spider', text: `# Peter Parker (P6)
Peter Parker lives in New York, {which => where} his aunt has a small
apartment. He is a diligent student and good {in => at} science.
One day, he {^ => was} bitten by a spider. The next morning, after he
woke up, he {finds => found} that he had incredible superhuman
power. He can {climbed => climb} walls and shoot webs from his
wrist. Since his uncle {die => died}, he decided to use his power to
help the needy. Do you know {whose => who} Peter Parker is?` }
];

const clean = w => String(w).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9'\-]+/g, '');

/* ---------- reading a passage ---------- */
export function parse(text) {
  const out = { title: 'Proofreading', lines: [], none: false };
  for (const raw of String(text).replace(/\r/g, '').split('\n')) {
    const s = raw.trim(); if (!s) continue;
    if (s.startsWith('#')) { out.title = s.replace(/^#+\s*/, ''); continue; }
    const groups = [];
    const marked = s.replace(/\{([^}]*)\}/g, (m, g) => { const [a, b = ''] = g.split('=>'); groups.push({ from: a.trim(), to: b.split('/').map(x => x.trim()) }); return ` \u0001${groups.length - 1}\u0001 `; });
    // tokens: words shown on screen; a group can hold one word, several words or none (^)
    const toks = []; let mistake = null;
    for (const piece of marked.split(/\s+/).filter(Boolean)) {
      const m = piece.match(/^\u0001(\d+)\u0001$/);
      if (m) { const gp = groups[+m[1]]; const words = gp.from === '^' ? [] : gp.from.split(/\s+/);
        mistake = { at: toks.length, n: words.length, to: gp.to }; words.forEach(w => toks.push(w)); continue; }
      // punctuation stuck to a group, e.g. '\u00010\u0001.' was split by the spaces we added
      if (/^[.,!?;:'")]+$/.test(piece) && toks.length) { toks[toks.length - 1] += piece; continue; }
      toks.push(piece);
    }
    if (!mistake) out.none = true;
    // accepted corrected lines (word lists, cleaned)
    const base = toks.map(clean);
    const good = mistake ? mistake.to.map(t => [...base.slice(0, mistake.at), ...t.split(/\s+/).filter(Boolean).map(clean), ...base.slice(mistake.at + mistake.n)].filter(Boolean).join(' ')) : [base.join(' ')];
    out.lines.push({ toks, good, key: mistake ? describeKey(toks, mistake) : '✓ (no mistake)' });
  }
  return out;
}
function describeKey(toks, m) {
  const to = m.to.filter(Boolean);
  if (m.n === 0) return `add '${to.join(' / ')}' (${toks[m.at - 1] ? 'after ' + clean(toks[m.at - 1]) : 'before ' + clean(toks[m.at])})`;
  if (!to.length) return `delete '${clean(toks.slice(m.at, m.at + m.n).join(' '))}'`;
  return `${clean(toks.slice(m.at, m.at + m.n).join(' '))} → ${to.join(' / ')}`;
}

/* ---------- a student's answer for one line ----------
   {k:'c', i, w} change token i to w   {k:'a', g, w} add w in gap g (before token g)
   {k:'d', i} delete token i             {k:'n'} no mistake */
export function apply(line, a) {
  const t = line.toks.map(clean);
  if (!a || a.k === 'n') return t.join(' ');
  const w = String(a.w || '').trim().split(/\s+/).map(clean).filter(Boolean);
  if (a.k === 'c') t.splice(a.i, 1, ...w);
  else if (a.k === 'a') t.splice(a.g, 0, ...w);
  else if (a.k === 'd') t.splice(a.i, 1);
  return t.filter(Boolean).join(' ');
}
export const isRight = (line, a) => !!a && line.good.includes(apply(line, a));
/* the same mistake found in different ways counts as the same choice in the class report */
export function label(line, a) {
  if (!a) return '';
  if (a.k === 'n') return '✓ no mistake';
  const w = String(a.w || '').trim();
  if (a.k === 'c') return `${clean(line.toks[a.i])} → ${w}`;
  if (a.k === 'd') return `delete '${clean(line.toks[a.i])}'`;
  return `add '${w}' ${a.g > 0 ? 'after ' + clean(line.toks[a.g - 1]) : 'before ' + clean(line.toks[0])}`;
}
/* where the student pointed (for counting): change/delete → token, add → gap */
export const spot = a => !a ? '' : a.k === 'n' ? 'n' : a.k === 'a' ? 'g' + a.g : 't' + a.i;

/* ---------- 'How sure are you?' scoring ---------- */
export const SURE = [50, 80, 100];
export const points = (ok, c) => ok ? { 50: 1, 80: 2, 100: 3 }[c] || 1 : { 50: 0, 80: -1, 100: -2 }[c] || 0;
export const MAX = 3;
export function total(set, ans) { let s = 0; for (const [i, a] of Object.entries(ans || {})) { const L = set.lines[+i]; if (L && a) s += points(isRight(L, a), a.c); } return s; }

/* ---------- sounds ---------- */
export const blip = (() => { let ac; return ok => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(ok ? 660 : 220, t); o.frequency.exponentialRampToValueAtTime(ok ? 1320 : 140, t + .18); g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .3); } catch (e) {} }; })();
export const fanfare = () => { try { const ac = new (window.AudioContext || window.webkitAudioContext)(); [523, 659, 784, 1047].forEach((f, i) => { const t = ac.currentTime + i * .13, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .4); }); } catch (e) {} };

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
