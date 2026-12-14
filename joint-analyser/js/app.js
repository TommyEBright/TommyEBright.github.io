// Joint Moment Analysis: files, setup, the leg view, results, compare, figure, export, and the "go deeper" panes.
import { solve, lowpass, d2, interp, work, BSP, G } from './invdyn.js?v=1.3.1';
import { parseKinematics, parseForce, ROLES, guessRoles } from './parse.js?v=1.3.1';
import { canvasG, svgG, axes, range, padRange, line, band, FONTS, textW } from './draw.js?v=1.3.1';

export const VERSION = '1.3.2';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fx = (x, n) => (x === null || x === undefined || !Number.isFinite(x) ? '–' : x.toFixed(n));
const status = (m) => { $('status').innerHTML = m; };
const UI = FONTS['System UI'];
const JC = { ankle: '#0f766e', knee: '#1d4ed8', hip: '#b91c1c', elbow: '#7c3aed', shoulder: '#d97706' }, JN = { ankle: 'Ankle', knee: 'Knee', hip: 'Hip', elbow: 'Elbow', shoulder: 'Shoulder' }, LEG = ['ankle', 'knee', 'hip'];
let JOINTS = ['ankle', 'knee', 'hip']; // the joints of the trial on screen (the leg, plus the arm when it was marked)
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
const PAL = ['#1d4ed8', '#dc2626', '#059669', '#9333ea', '#d97706', '#0891b2', '#be185d', '#475569'];
const DEF = { mass: '', bsp: 'deleva_m', fc: 6, thr: 20, win: 'stance', units: 'kg', mainVar: 'M', mov: 'auto', plane: 'sagittal', leg: 'auto', view: 'front', mconv: 'ext' };
const PHC = { unweight: '#3b82f6', brake: '#f59e0b', prop: '#10b981', land: '#a855f7' }; // phase colours, as in Force Analysis
const A = { trials: [], cur: -1, set: Object.assign({}, DEF), i: 0, pinned: false, playing: false, tab: 'setup' };
try { const s = JSON.parse(localStorage.getItem('jma-set')); if (s) Object.keys(DEF).forEach((k) => { if (s[k] !== undefined && k !== 'mass') A.set[k] = s[k]; }); } catch (e) { /* ignore */ }
const saveSet = () => { try { localStorage.setItem('jma-set', JSON.stringify(A.set)); } catch (e) { /* ignore */ } };
let uid = 0;
const cur = () => A.trials[A.cur] || null;
const trialLabel = (t) => [t.labels.athlete, t.labels.condition, t.labels.trial ? 'trial ' + t.labels.trial : ''].filter(Boolean).join(', ') || t.name;
function download(name, data, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: type || 'text/csv' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); }
const safe = (s) => String(s || '').trim().replace(/[^\w\-]+/g, '_');
const csvCell = (v) => { const s = v === null || v === undefined || (typeof v === 'number' && !Number.isFinite(v)) ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const toCsv = (rows) => '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');

// ---------- files ----------
const stem = (n) => n.replace(/\.[^.]+$/, '').replace(/[_\-\s.]*(markers?|kinematics?|coords?|coordinates|trc|force|forces|grf|fp|plate)$/i, '').toLowerCase();
function classify(text, name) {
  if (/^PathFileType/i.test(text.trim()) || /\.trc$/i.test(name)) return 'kin';
  if (/^\[Force Data\]/i.test(text.trim()) || /\.forces$/i.test(name)) return 'frc';
  const head = text.slice(0, 4000);
  if (/_x_m\b|_y_m\b/i.test(head)) return 'kin';
  if (/(^|[\s,\t])f[ _]?z(?![a-z])|force[ _]?z|bioware/i.test(head)) return 'frc';
  if (/(^|[,\t\s])[a-z.]+[ _.]x\b/i.test(head)) return 'kin';
  return /force|grf|plate|fp/i.test(name) ? 'frc' : 'kin';
}
function newTrial(base) {
  return { id: 'j' + (++uid), name: base, kin: null, frc: null, map: null, ax: { fwd: 'auto', up: 'auto' }, fm: { plate: 'auto', fwd: -1, up: -1, cop: -1, sF: 'auto', sC: 'auto' }, copX: 0, copY: 0, sync: { mode: 'same', frame: '', ms: 0 }, labels: guessLabels(base), out: null, info: null, err: '' };
}
function guessLabels(base) {
  const parts = base.split(/[_\-\s]+/).filter(Boolean), num = parts.length && /^\d+$/.test(parts[parts.length - 1]) ? parts.pop() : '';
  return { athlete: '', condition: parts.join(' '), trial: num || '1' };
}
function addFile(text, name) {
  const kind = classify(text, name), st = stem(name);
  let t = A.trials.find((q) => stem(q.name) === st && !q[kind]) || A.trials.find((q) => !q[kind] && q[kind === 'kin' ? 'frc' : 'kin'] && A.trials.length === 1 && !q.out);
  if (!t) { t = newTrial(name.replace(/\.[^.]+$/, '').replace(/[_\-\s.]*(markers?|kinematics?|coords?|coordinates|force|forces|grf)$/i, '')); A.trials.push(t); }
  try {
    if (kind === 'kin') { t.kin = { name, text, P: parseKinematics(text, name) }; t.map = guessRoles(Object.keys(t.kin.P.markers)); if (t.kin.P.syncOffset !== null && t.kin.P.syncOffset !== undefined && t.sync.mode === 'same') t.sync = { mode: 'ka', frame: '', ms: 0 }; }
    else { const P = parseForce(text, name); t.frc = { name, text, P }; t.fm.plate = 'auto'; t.fm.fwd = -1; t.fm.up = -1; t.fm.cop = -1; }
    // both legs marked, with no foot markers: almost certainly filmed from the front, so switch to the frontal plane
    if (kind === 'kin') { const nm = Object.keys(t.kin.P.markers); if (A.set.plane === 'sagittal' && nm.some((n) => sideOf(n) === 'L') && nm.some((n) => sideOf(n) === 'R') && !nm.some((n) => /heel|toe|calc|meta/i.test(n))) { A.set.plane = 'frontal'; saveSet(); A.planeAuto = true; } }
  } catch (e) { t.err = name + ': ' + e.message; status('<span class="bad"><strong>' + esc(name) + ':</strong> ' + esc(e.message) + '.</span>'); }
  return t;
}
async function addFiles(list) {
  let last = null;
  for (const f of list) last = addFile(await f.text(), f.name);
  if (last) { A.cur = A.trials.indexOf(last); A.i = 0; process(last); refreshAll(); }
}
$('file').addEventListener('change', function () { addFiles([...this.files]); this.value = ''; });
$('file2').addEventListener('change', function () { addFiles([...this.files]); this.value = ''; });
$('sesNew').addEventListener('click', () => { if (A.trials.length && !confirm('Start a new session? This clears every trial.')) return; A.trials = []; A.cur = -1; refreshAll(); status('New session. Add a trial&rsquo;s marker file and force file.'); });
const LAND_CONTACT = 570; // video frame of foot contact in the drop landing demo
async function demo(k) {
  status('Loading the demo&hellip;');
  try {
    if (A.trials.length && !confirm('Load the demo? It replaces the trials open now.')) return;
    A.trials = [];
    const load = async (f) => { const r = await fetch('demo/' + f); if (!r.ok) throw new Error(f + ' ' + r.status); return addFile(await r.text(), f); };
    if (k === 'land') {
      // a single-leg drop landing (left leg) filmed from the front at 200 Hz, markers tracked from the video, landing on
      // Kistler plate FP2 (BioWare, 1000 Hz). The video and force had separate clocks, so they are lined up at foot contact:
      // the first frame the foot markers slow on landing = the first force sample above 10 N.
      await load('drop_landing_kinematics.csv'); const t = await load('drop_landing_force.txt');
      t.name = 'drop_landing'; t.labels = { athlete: 'Demo', condition: 'Drop landing', trial: '1' }; t.fm.plate = 'FP2'; t.fm.sC = -1; t.sync = { mode: 'contact', frame: String(LAND_CONTACT), ms: '' };
      Object.assign(A.set, { mass: '', bsp: 'deleva_m', fc: 15, thr: 10, mov: 'auto', win: 'stance', plane: 'frontal', leg: 'L', view: 'front', mconv: 'ext' }); A.planeAuto = false; saveSet();
      A.cur = 0; process(t); A.i = t.out ? t.out.c0 : 0;
      refreshAll();
      status('Demo loaded: a single-leg drop landing on the left leg, filmed <strong>from the front</strong> at 200 Hz (markers tracked from the video) onto a force plate at 1000 Hz. Setup is on the <strong>frontal plane</strong> with <strong>external</strong> moments: a positive knee abduction moment is valgus loading. Press <strong>Play</strong>, then look at <strong>3 &middot; Results</strong>.');
      return;
    }
    if (k === 'cmj') {
      // three countermovement jumps (hands on chest): two as normal and one hip-dominant. 200 Hz video, markers tracked
      // from it; each foot on its own Kistler plate (BioWare export, 1000 Hz). The video lags the force slightly, by an
      // amount found by matching the centre of mass from the markers to the one from the force.
      const T = [['cmj1', 'Normal', '1', 15.1], ['cmj2', 'Normal', '2', 14.2], ['cmj_hip', 'Hip-dominant', '1', 28.7]];
      for (const [f, cond, tr, ms] of T) {
        await load(f + '_kinematics.csv'); const t = await load(f + '_force.txt');
        t.name = f; t.labels = { athlete: 'Demo', condition: cond, trial: tr }; t.fm.plate = 'FP3'; t.sync = { mode: 'shift', frame: '', ms };
      }
      A.set.mass = ''; A.set.bsp = 'deleva_m'; A.set.fc = 12; A.set.thr = 20; A.set.plane = 'sagittal'; A.set.mov = 'auto'; A.set.win = 'stance'; A.cur = 0; processAll();
      const t = A.trials[0]; A.i = t.out && t.out.ev.zero >= 0 ? t.out.ev.zero : 0;
      refreshAll();
      status('Demo loaded: three countermovement jumps, left leg filmed at 200 Hz (markers tracked from the video), one foot on each of two force plates at 1000 Hz. Trial 3 used a hip-dominant technique. Press <strong>Play</strong>, then compare the trials in <strong>4 &middot; Compare</strong>.');
      return;
    }
    for (const f of ['walk_kinematics.csv', 'walk_force.csv']) await load(f);
    const t = A.trials[0]; t.name = 'walk'; t.labels = { athlete: 'Demo', condition: 'Walking', trial: '1' };
    A.set.mass = 75; A.set.bsp = 'deleva_m'; A.set.fc = 6; A.set.thr = 20; A.set.plane = 'sagittal'; A.set.mov = 'auto'; A.set.win = 'stance'; A.cur = 0; process(t);
    A.i = t.out ? Math.round(t.out.c0 + (t.out.c1 - t.out.c0) * 0.35) : 0;
    refreshAll();
    status('Demo loaded: walking at a natural speed, right leg, 150 Hz motion capture and a 450 Hz force plate recorded together (BMC repository, Marcos Duarte, CC BY 4.0; 75 kg). Press <strong>Play</strong>, then look at <strong>3 &middot; Results</strong>.');
  } catch (e) { status('<span class="bad">Could not load the demo (' + esc(e.message) + '). Demos need the tool to be opened from a web address, not straight from a file.</span>'); }
}
$('demoSel').addEventListener('change', function () { const k = this.value; this.value = ''; if (k) demo(k); });

// ---------- turning the files into the inputs for solve() ----------
function fillGaps(a) {
  const o = Float64Array.from(a), n = o.length; let gaps = 0;
  let first = o.findIndex(Number.isFinite); if (first < 0) return { y: o, gaps: n };
  for (let i = 0; i < first; i++) { o[i] = o[first]; gaps++; }
  for (let i = first + 1; i < n; i++) if (!Number.isFinite(o[i])) { let j = i; while (j < n && !Number.isFinite(o[j])) j++; const a0 = o[i - 1], b0 = j < n ? o[j] : a0; for (let k = i; k < j; k++) o[k] = a0 + (b0 - a0) * (k - i + 1) / (j - i + 1); gaps += j - i; i = j; }
  return { y: o, gaps };
}
const mean = (a) => { let s = 0, n = 0; for (const v of a) if (Number.isFinite(v)) { s += v; n++; } return n ? s / n : NaN; };
function build(t) {
  const FP0 = t.frc.P, list = FP0.plates || [{ id: FP0.plate, g: FP0.guess }];
  if (t.fm.plate === 'auto' && list.length > 1) {
    let best = null;
    for (const pl of list) { try { const r = buildOne(t, pl); const score = (r.info.copOut || 0) + (r.info.footUp > 0.08 ? 5 + r.info.footUp : 0) + (r.info.mlOff > 0.1 ? r.info.mlOff : 0) + (r.info.warn.some((w) => /outside the marker recording/.test(w)) ? 10 : 0) + (r.info.trunc ? 1 : 0); if (!best || score < best.score) best = { r, score }; } catch (e) { /* try the next plate */ } }
    if (best) { best.r.info.notes.push('Plate ' + best.r.info.plate + ' was used: the one under this foot (' + list.length + ' plates were loaded). Change it in Setup.'); return best.r; }
  }
  const pl = list.find((q) => String(q.id) === String(t.fm.plate)) || list.find((q) => q.id === FP0.plate) || list[0];
  return buildOne(t, pl);
}
function buildOne(t, plate) {
  const info = { notes: [], warn: [] };
  const KP = t.kin.P, FP = t.frc.P, M = KP.markers;
  const need = ['hip', 'knee', 'ankle'], miss = need.filter((r) => !t.map[r] || !M[t.map[r]]);
  if (miss.length) throw new Error('Choose the ' + miss.join(', ') + ' marker' + (miss.length > 1 ? 's' : '') + ' in Setup (hip, knee and ankle are the minimum)');
  const frontal = A.set.plane === 'frontal'; info.plane = frontal ? 'frontal' : 'sagittal';
  const has = (r) => !!(t.map[r] && M[t.map[r]]);
  info.footMode = frontal || !has('toe') ? 'none' : (has('heel') && A.set.bsp !== 'winter' ? 'heel' : 'ankleToe');
  if (info.footMode === 'none') info.notes.push(frontal ? 'Frontal plane: the foot is treated as massless, so the ankle moment is the ground force about the ankle marker (the foot is about 1.4% of body mass, so this changes little while it is on the ground).' : 'No toe marker, so the foot is treated as massless: the ankle moment is the ground force about the ankle (small error while the foot is on the ground), and there is no ankle angle or ankle power. Add heel and toe markers for those.');
  else if (info.footMode === 'ankleToe' && A.set.bsp !== 'winter') info.notes.push('No heel marker, so the foot runs from the ankle to the toe (Dempster/Winter foot parameters are used for the foot).');
  if (has('elbow') && has('wrist') && has('shoulder')) info.notes.push('Shoulder, elbow and wrist markers: the arm&rsquo;s joint moments are found too (upper arm, and forearm with the hand; Dempster in Winter, 2009). No outside force acts on the arm, so these come from its own mass and motion only.');
  // axes
  let fwd = 'x', up = 'y';
  if (KP.dims === 3) {
    const H = M[t.map.hip], T = M[t.map.toe] || M[t.map.knee], Hl = M[t.map.heel] || M[t.map.ankle];
    const ups = ['x', 'y', 'z'].map((a) => [a, mean(H[a]) - mean(Hl[a])]).sort((p, q) => q[1] - p[1]);
    up = t.ax.up !== 'auto' ? t.ax.up : ups[0][0];
    const rest = ['x', 'y', 'z'].filter((a) => a !== up).map((a) => [a, Math.abs(mean(T[a]) - mean(Hl[a]))]).sort((p, q) => q[1] - p[1]);
    fwd = t.ax.fwd !== 'auto' && t.ax.fwd !== up ? t.ax.fwd : rest[0][0];
    info.notes.push('3D markers: forwards = ' + fwd.toUpperCase() + ', up = ' + up.toUpperCase() + ' (from the data; change them below if wrong).');
  }
  info.fwd = fwd; info.up = up;
  const m = {}; let gaps = 0;
  ['hip', 'knee', 'ankle', 'heel', 'toe', 'asis', 'psis', 'shoulder', 'elbow', 'wrist'].forEach((r) => { const p = t.map[r] && M[t.map[r]]; if (!p) return; const gx = fillGaps(p[fwd]), gy = fillGaps(p[up]); gaps += gx.gaps; m[r] = { x: gx.y, y: gy.y }; });
  if (gaps) info.notes.push(gaps + ' missing marker positions were filled by straight lines between their neighbours.');
  if (frontal) { delete m.heel; delete m.toe; delete m.asis; delete m.psis; }

  // which way is +x. Sagittal: the way the person faces, from heel (or ankle) to toe; with no toe marker, the way the knee
  // points (it sits in front of the hip-to-ankle line whenever the knee is bent). Frontal: lateral for the chosen leg.
  let face = 1;
  if (frontal) {
    const leg = legOf(t);
    face = (A.set.view === 'front') === (leg === 'L') ? 1 : -1;
    info.notes.push('Frontal plane, ' + (leg === 'L' ? 'left' : 'right') + ' leg, filmed from ' + (A.set.view === 'front' ? 'the front' : 'behind') + ': x is ' + (face > 0 ? 'to the right' : 'to the left') + ' of the picture = lateral for this leg (it assumes x was to the right of the picture when digitised). ' + (A.set.mconv === 'ext' ? 'Moments are shown as <strong>external</strong> moments (as in ACL research): hip and knee abduction (valgus), ankle eversion positive.' : 'Moments are internal: hip and knee abductor, ankle evertor positive.') + ' Angles: hip abduction and knee abduction (valgus) positive.');
  } else if (m.toe) { const back = m.heel || m.ankle; face = mean(Float64Array.from(m.toe.x, (v, i) => v - back.x[i])) >= 0 ? 1 : -1; }
  else {
    let sum = 0; for (let i = 0; i < m.knee.x.length; i++) { const hx = m.hip.x[i], hy = m.hip.y[i], ax2 = m.ankle.x[i], ay = m.ankle.y[i], L = Math.hypot(hx - ax2, hy - ay) || 1; sum += ((m.knee.x[i] - hx) * (ay - hy) - (m.knee.y[i] - hy) * (ax2 - hx)) / L; }
    face = sum <= 0 ? 1 : -1; info.notes.push('No toe marker: the way the participant faces was taken from the way the knee bends (' + (face > 0 ? '+x' : '&minus;x') + ').');
  }
  info.face = face;
  if (face < 0) { Object.values(m).forEach((p) => { p.x = p.x.map((v) => -v); }); if (!frontal) info.notes.push('The participant faces the &minus;' + fwd + ' direction, so everything was mirrored to face forwards.'); }
  const fsK = KP.fs, tK = Float64Array.from(KP.t, (v) => v - KP.t[0]);
  // force columns
  const g = plate.g, cols = FP.cols; info.plate = plate.id;
  const upC = t.fm.up >= 0 && t.fm.plate !== 'auto' ? t.fm.up : g.fz; if (upC < 0) throw new Error('Choose the vertical force column in Setup');
  let fz = Float64Array.from(cols[upC].y, (v) => (Number.isFinite(v) ? v : 0));
  { let s = 0, a = 0; for (const v of fz) { if (Math.abs(v) > a) { a = Math.abs(v); s = Math.sign(v); } } if (s < 0) { fz = fz.map((v) => -v); info.notes.push('Vertical force was negative when loaded, so its sign was flipped.'); } }
  // forwards force: the horizontal column with the bigger range in contact (or the one chosen)
  // the first contact: from the first sample above the threshold to the last one before the force drops below it
  const thr = A.set.thr; let c0 = -1, c1 = -1; for (let i = 0; i < fz.length; i++) if (fz[i] > thr) { c0 = i; break; }
  if (c0 < 0) throw new Error('The vertical force never goes above the contact threshold (' + thr + ' N)');
  c1 = c0; while (c1 + 1 < fz.length && fz[c1 + 1] > thr) c1++;
  let ld = -1; for (let i = c1 + 1; i < fz.length; i++) if (fz[i] > thr) { ld = i; break; } // a second contact (landing)
  // a jump from the plate: the foot is on it when the recording starts, leaves it and (usually) lands again
  const startsOn = c0 <= 1, jumpLike = startsOn && c1 < fz.length - 2, landLike = !startsOn && c1 >= fz.length - 2;
  info.mov = A.set.mov === 'auto' ? (jumpLike ? 'jump' : landLike ? 'landing' : 'stance') : A.set.mov;
  if (A.set.mov === 'auto' && jumpLike) info.notes.push('The foot is on the plate from the start of the recording and then leaves it, so this was analysed as a <strong>jump</strong> (change it in Setup if not).');
  if (A.set.mov === 'auto' && landLike) info.notes.push('The foot lands on the plate and stays on it, so this was analysed as a <strong>landing</strong> (change it in Setup if not).');
  info.trunc = info.mov === 'stance' && (c0 <= 1 || c1 >= fz.length - 2);
  if (info.trunc) info.warn.push('The foot is already on the plate at the start, or still on it at the end, of the force recording, so stance is cut short. If this is a jump from the plate, choose Jump in Setup.');
  info.c0F = c0; info.c1F = c1; info.ldF = ld;
  // every plate's vertical force added up: the whole body's force when each foot is on its own plate
  const plates = FP.plates || [{ id: FP.plate, g: FP.guess }];
  const fzTot = new Float64Array(fz.length);
  plates.forEach((q) => { if (q.g.fz < 0) return; const y = cols[q.g.fz].y; let a = 0, sg = 1; for (const v of y) if (Math.abs(v) > a) { a = Math.abs(v); sg = Math.sign(v); } for (let i = 0; i < fz.length; i++) fzTot[i] += Number.isFinite(y[i]) ? sg * y[i] : 0; });
  info.nPlates = plates.length;
  const rng = (j) => { if (j < 0) return -1; let a = Infinity, b = -Infinity; for (let i = c0; i <= c1; i++) { const v = cols[j].y[i]; if (Number.isFinite(v)) { a = Math.min(a, v); b = Math.max(b, v); } } return b - a; };
  let fwdC = t.fm.plate === 'auto' ? -1 : t.fm.fwd, copC = t.fm.plate === 'auto' ? -1 : t.fm.cop;
  // forwards is the horizontal axis along which the centre of pressure travels most (heel to toe; side to side it barely
  // moves), with the force on that axis. Without centre of pressure columns, the horizontal force with the bigger range.
  if (fwdC < 0) {
    const rx = g.ax >= 0 ? rng(g.ax) : -1, ry = g.ay >= 0 ? rng(g.ay) : -1;
    if (rx > 0 && ry > 0 && g.fx >= 0 && g.fy >= 0) fwdC = ry > rx ? g.fy : g.fx; else fwdC = rng(g.fx) >= rng(g.fy) ? g.fx : g.fy;
    // frontal plane: the other horizontal axis, side to side
    if (frontal && g.fx >= 0 && g.fy >= 0) fwdC = fwdC === g.fx ? g.fy : g.fx;
  }
  if (copC < 0) copC = fwdC === g.fx ? g.ax : fwdC === g.fy ? g.ay : g.ax;
  if (fwdC < 0) throw new Error('Choose the forwards-backwards force column in Setup');
  if (copC < 0) throw new Error('Choose the centre of pressure column in Setup');
  info.fwdC = fwdC; info.copC = copC; info.upC = upC;
  const fxRaw = Float64Array.from(cols[fwdC].y, (v) => (Number.isFinite(v) ? v : 0)), copRaw = cols[copC].y;
  // time on the marker clock
  let off = 0; const frm = t.sync.frame !== '' && Number.isFinite(+t.sync.frame) ? +t.sync.frame : NaN;
  if (t.sync.mode === 'contact' && Number.isFinite(frm)) off = frm / fsK - FP.t[c0];
  else if (t.sync.mode === 'takeoff' && Number.isFinite(frm) && c1 + 1 < fz.length) off = frm / fsK - FP.t[c1 + 1];
  else if (t.sync.mode === 'landing' && Number.isFinite(frm) && ld > 0) off = frm / fsK - FP.t[ld];
  else if (t.sync.mode === 'shift') off = (+t.sync.ms || 0) / 1000;
  else if (t.sync.mode === 'ka' && t.kin.P.syncOffset !== null && t.kin.P.syncOffset !== undefined) off = t.kin.P.syncOffset - FP.t[0]; // Kinematic Analysis counts force time from the file's first sample
  info.offset = off;
  const tF = Float64Array.from(FP.t, (v) => v + off);
  if (info.mov === 'stance' && (tF[c0] < tK[0] - 1e-9 || tF[c1] > tK[tK.length - 1] + 1e-9)) info.warn.push('Part of the foot contact (' + fx(tF[c0], 3) + '&ndash;' + fx(tF[c1], 3) + ' s) is outside the marker recording (0&ndash;' + fx(tK[tK.length - 1], 3) + ' s). Check the lining up in Setup.');
  // centre of pressure direction: the one that puts it under the foot at mid-stance (unless chosen)
  const mid = (tF[c0] + tF[c1]) / 2, iK = Math.max(0, Math.min(tK.length - 1, Math.round(mid * fsK))), iF = Math.round((c0 + c1) / 2);
  // the foot's extent along x: heel (or ankle) to toe; with no toe marker, about 7 cm behind to 20 cm in front of the ankle
  // (sagittal) or 10 cm medial to 3 cm lateral of it (frontal, x lateral)
  const span = (k) => (m.toe ? [(m.heel || m.ankle).x[k], m.toe.x[k]] : frontal ? [m.ankle.x[k] - 0.10, m.ankle.x[k] + 0.03] : [m.ankle.x[k] - 0.07, m.ankle.x[k] + 0.20]);
  const heelX = span(iK)[0], toeX = span(iK)[1];
  const copAtF = (s, j) => { const v = s * copRaw[j] + (+t.copX || 0); return face < 0 ? -v : v; };
  const outAt = (x, k) => { const [h, q] = span(k); return Math.max(0, Math.min(h, q) - 0.05 - x, x - Math.max(h, q) - 0.05); };
  // try both directions over the whole stance (10% to 90%): the right one keeps the COP under the foot as it rolls heel to toe
  const across = (s) => { let sum = 0, n = 0; for (let p = 0.1; p <= 0.9001; p += 0.08) { const j = Math.round(c0 + p * (c1 - c0)), k = Math.round((tF[j]) * fsK); if (k < 0 || k >= tK.length || !Number.isFinite(copRaw[j])) continue; sum += outAt(copAtF(s, j), k); n++; } return n ? sum / n : Infinity; };
  // and in walking, running, cutting and landing the centre of pressure rolls forwards, from the heel towards the toe
  const jA = Math.round(c0 + 0.2 * (c1 - c0)), jB = Math.round(c0 + 0.8 * (c1 - c0)), prog = (s) => copAtF(s, jB) - copAtF(s, jA);
  const e1 = across(1) + (frontal ? 0 : Math.max(0, -prog(1)) * 0.5), e2 = across(-1) + (frontal ? 0 : Math.max(0, -prog(-1)) * 0.5);
  const copAt = (s) => copAtF(s, iF), outside = (x) => outAt(x, iK);
  let sC = t.fm.sC === 'auto' ? (e1 <= e2 ? 1 : -1) : +t.fm.sC;
  // a jump from the plate: just before take-off the person is on their toes, so the centre of pressure must be at the
  // front of the foot, at or beyond the toe marker. That tells the two directions apart even when standing still doesn't.
  let jumpDir = false;
  if (info.mov === 'jump' && t.fm.sC === 'auto' && !frontal) {
    // the target: 3 cm beyond the toe marker, or (no toe marker) about 14 cm in front of the ankle
    const j = Math.max(c0, c1 - Math.round(0.01 * FP.fs)), k = Math.round(tF[j] * fsK);
    if (k >= 0 && k < tK.length && Number.isFinite(copRaw[j])) { const tgt = (m.toe ? m.toe.x[k] + 0.03 : m.ankle.x[k] + 0.14) * (face < 0 ? -1 : 1), d = (q) => Math.abs((face < 0 ? -1 : 1) * copAtF(q, j) - tgt); sC = d(1) <= d(-1) ? 1 : -1; jumpDir = true; info.toeGap = Math.min(d(1), d(-1)); }
  }
  if (t.fm.sC === 'auto' && !jumpDir && Math.abs(e1 - e2) < 0.01 && Math.abs(prog(1)) < 0.02) info.notes.push('The centre of pressure&rsquo;s direction could not be told apart from the data (both ways sit under the foot). Play the trial and check the red arrow moves from the heel to the toe; if not, flip it in Setup.');
  const dOut = Math.min(across(sC), outside(copAt(sC)) + 1);
  info.sC = sC; info.prog = prog(sC); info.copMid = copAt(sC); info.heelX = heelX; info.toeX = toeX; info.copOut = dOut;
  // the foot must be on the ground then, and (3D) the plate must be under it side to side too
  const footUp = (m.toe ? Math.min((m.heel || m.ankle).y[iK], m.toe.y[iK]) : m.ankle.y[iK] - 0.08) - (+t.copY || 0); info.footUp = footUp;
  if (footUp > 0.08) info.warn.push('At mid-stance on the plate the foot is ' + fx(footUp * 100, 0) + ' cm off the ground: this may be the wrong plate (or foot), or the two files are not lined up.');
  if (KP.dims === 3 && plate.g.ay >= 0) { const ml = ['x', 'y', 'z'].find((a) => a !== fwd && a !== up), mk = t.map.heel ? M[t.map.heel] : M[t.map.ankle], mt = M[t.map.toe] || mk; const copML = cols[plate.g.ay].y[iF], footML = (mk[ml][iK] + mt[ml][iK]) / 2; info.mlOff = Math.abs(copML - footML); }
  if (dOut > 0.1) info.warn.push('At mid-stance the centre of pressure is ' + fx(dOut * 100, 0) + ' cm outside the foot (' + (frontal ? 'side to side' : 'heel to toe') + '). Check where the plate is (centre of pressure origin), the plate surface height and the lining up of the two files.');
  const cop = Float64Array.from(copRaw, (v) => { if (!Number.isFinite(v)) return NaN; const w = sC * v + (+t.copX || 0); return face < 0 ? -w : w; });
  // forwards force sign: the force on the person, which must agree with the hip's forwards acceleration
  const fc = A.set.fc, hipA = d2(lowpass(m.hip.x, fc, fsK), 1 / fsK), fxF = lowpass(fxRaw, fc, FP.fs), tq = [], a1 = [], a2 = [];
  for (let i = c0; i <= c1; i += Math.max(1, Math.round(FP.fs / fsK))) { const k = (tF[i]) * fsK; if (k >= 1 && k < tK.length - 2) { const j = Math.floor(k), f = k - j; a1.push(hipA[j] + (hipA[j + 1] - hipA[j]) * f); a2.push(fxF[i]); } }
  const corr = (p, q) => { const mp = mean(p), mq = mean(q); let s = 0, sp = 0, sq = 0; for (let i = 0; i < p.length; i++) { s += (p[i] - mp) * (q[i] - mq); sp += (p[i] - mp) ** 2; sq += (q[i] - mq) ** 2; } return s / Math.sqrt(sp * sq); };
  const r = a1.length > 5 ? corr(a1, a2) : NaN;
  // Kistler BioWare exports give the force ON the plate along the plate's own axes (z down), so the force on the person is
  // the opposite, and its forwards direction is the same way round as the centre of pressure's.
  const bio = FP.bioware;
  let sF = t.fm.sF === 'auto' ? (Number.isFinite(r) && r < 0 ? -1 : 1) : +t.fm.sF;
  if (t.fm.sF === 'auto' && bio) { sF = -sC; info.notes.push('Kistler BioWare file: its horizontal forces act on the plate, along the plate&rsquo;s axes, so the force on the person is ' + (sF < 0 ? 'the opposite of the recorded one' : 'as recorded') + ' (set from the centre of pressure&rsquo;s direction).'); }
  info.sF = sF; info.r = Number.isFinite(r) ? r * sF : NaN;
  if (Number.isFinite(r) && Math.abs(r) < 0.3 && !(bio && t.fm.sF === 'auto')) info.notes.push('The forwards force and the hip&rsquo;s acceleration only agree weakly (r = ' + fx(Math.abs(r), 2) + '), so check the force direction in Setup.');
  void tq;
  return { K: { t: tK, fs: fsK, m }, Fo: { t: tF, fs: FP.fs, fx: Float64Array.from(fxRaw, (v) => v * sF), fz, fzTot, cop, floor: +t.copY || 0 }, info };
}
function processCore(t) {
  t.out = null; t.err = ''; t.info = null;
  if (!t.kin || !t.frc) { t.err = !t.kin ? 'Needs its marker file.' : 'Needs its force file.'; return; }
  const mass = +A.set.mass;
  try {
    const { K, Fo, info } = build(t); t.info = info;
    let mass2 = mass;
    if (!(mass2 > 0) && info.mov === 'jump' && info.nPlates > 1) { const w = weigh(Fo); if (w) { mass2 = +(w.W / G).toFixed(1); info.notes.push('No body mass was typed, so the weighing on the plates (' + fx(mass2, 1) + ' kg, the first ' + fx(w.dur, 1) + ' s, both plates) was used.'); } }
    if (!(mass2 > 0) && info.mov === 'landing') { const w = weighEnd(Fo); if (w) { mass2 = +(w.W / G).toFixed(1); info.notes.push('No body mass was typed, so the standing still at the end of the trial (' + fx(mass2, 1) + ' kg, the last ' + fx(w.dur, 1) + ' s) was used.'); } }
    if (!(mass2 > 0)) { t.err = 'Type the body mass in Setup.'; t.pre = { K, Fo }; return; }
    const bsp = A.set.bsp;
    const R = solve(K, Fo, { mass: mass2, bsp, fc: A.set.fc, thr: A.set.thr, foot: info.footMode, plane: info.plane });
    if (!R.contacts.length) throw new Error('The foot is never on the plate while the markers are recorded. Check the lining up in Setup');
    R.bspUsed = bsp; R.K = K; R.Fo = Fo; R.mov = info.mov;
    const fr = (tt) => Math.max(0, Math.min(R.n - 1, Math.round(tt * K.fs))); R.fr = fr;
    if (R.mov === 'jump') {
      R.jev = jumpEvents(Fo, mass2, info); const E = R.jev;
      // this foot's own take-off and landing (frames) from its contacts
      const cA = R.contacts[0], cB = R.contacts[1];
      R.ev = { onset: E ? fr(Fo.t[E.onset]) : cA[0], vmin: E && E.vmin >= 0 ? fr(Fo.t[E.vmin]) : -1, zero: E && E.zero >= 0 ? fr(Fo.t[E.zero]) : -1, to: cA[1], td: cB ? cB[0] : -1, low2: E && E.low2 >= 0 ? fr(Fo.t[E.low2]) : (cB ? Math.min(R.n - 1, cB[0] + Math.round(0.3 * K.fs)) : -1) };
      if (R.ev.onset >= R.ev.to) R.ev.onset = cA[0];
      const ev = R.ev;
      if (A.set.win === 'land' && ev.td >= 0) { R.c0 = ev.td; R.c1 = Math.max(ev.td + 2, ev.low2); R.wname = 'landing'; R.wlong = 'landing (touchdown to the lowest point)'; }
      else { R.c0 = ev.onset; R.c1 = ev.to; R.wname = 'jump'; R.wlong = 'the jump (start of movement to take-off)'; }
    } else if (R.mov === 'landing') {
      // landing: from foot contact to the knee's deepest bend (side view), or the first 0.3 s (front view, no knee bend seen)
      const cA = R.contacts[0], i0 = cA[0], lim = Math.min(cA[1], i0 + Math.round(0.6 * K.fs)), kn = R.J.knee;
      let i1 = Math.min(cA[1], i0 + Math.round(0.3 * K.fs)), how = 'the first 0.3 s after foot contact';
      if (R.plane !== 'frontal' && kn && kn.ang) { let b = i0; for (let i = i0; i <= lim; i++) if (kn.ang[i] > kn.ang[b]) b = i; if (b > i0 + 2) { i1 = b; how = 'foot contact to the knee&rsquo;s deepest bend'; } }
      R.c0 = i0; R.c1 = Math.max(i0 + 2, i1); R.wname = 'landing'; R.wlong = 'landing (' + how + ')';
    } else {
      const cA = R.contacts[0]; R.c0 = cA[0]; R.c1 = cA[1]; R.wname = 'stance'; R.wlong = 'stance (foot contact to toe-off)';
    }
    // frontal plane, external moments (as in ACL and knee osteoarthritis research): the same size, the opposite sign
    if (R.plane === 'frontal' && A.set.mconv === 'ext') {
      const NM = { hip: ['external abduction', 'external adduction'], knee: ['external abduction', 'external adduction'], ankle: ['external eversion', 'external inversion'], shoulder: ['external adduction', 'external abduction'] };
      R.joints.forEach((j) => { const J = R.J[j]; if (!NM[j]) return; J.M = J.M.map((v) => -v); if (J.Mstatic) J.Mstatic = J.Mstatic.map((v) => -v); J.pos = NM[j][0]; J.neg = NM[j][1]; J.ext = true; });
      R.ext = true;
    }
    t.out = R; t.pre = { K, Fo };
  } catch (e) { t.err = e.message + '.'; }
}
// With several plates and a jump, the tool cannot see from 2D markers which plate the filmed foot is on. Each plate is
// tried, and the one whose joint work best matches the energy the body gains (the work-energy check) is kept.
// Which leg is analysed. With markers named for both sides (e.g. L knee, R knee), Auto tries each leg and keeps the one
// whose foot is over the force plate (its centre of pressure sits under that foot).
const sideOf = (n) => (/^l[._\s-]|left|^l(?=[A-Z])/i.test(n) ? 'L' : /^r[._\s-]|right|^r(?=[A-Z])/i.test(n) ? 'R' : '');
const legOf = (t) => t.leg || (A.set.leg === 'auto' ? 'L' : A.set.leg);
function process(t) {
  const names = t.kin ? Object.keys(t.kin.P.markers) : [], both = names.some((n) => sideOf(n) === 'L') && names.some((n) => sideOf(n) === 'R');
  if (t.kin && !t.mapManual) {
    if (A.set.leg === 'auto' && both && t.frc) {
      const tries = ['L', 'R'].map((s) => { t.leg = s; t.map = guessRoles(names, s); processPlates(t); return { s, map: t.map, out: t.out, info: t.info, err: t.err, d: t.out && t.info ? (t.info.copOut || 0) + (t.info.footUp > 0.08 ? 5 + t.info.footUp : t.info.footUp || 0) + (t.info.mlOff > 0.1 ? t.info.mlOff : 0) : Infinity }; });
      const best = tries.reduce((a, b) => (b.d < a.d ? b : a));
      Object.assign(t, { leg: best.s, map: best.map, out: best.out, info: best.info, err: best.err });
      if (t.info) t.info.notes.unshift('Markers for both legs: the <strong>' + (best.s === 'L' ? 'left' : 'right') + ' leg</strong> was analysed, because its foot is the one on the force plate. Choose the leg in Setup to change it.');
      return;
    }
    t.leg = A.set.leg === 'auto' ? (both ? 'L' : sideOf(names.find((n) => /knee/i.test(n)) || '') || 'L') : A.set.leg;
    t.map = guessRoles(names, both ? t.leg : null);
  } else t.leg = A.set.leg === 'auto' ? (t.leg || 'L') : A.set.leg;
  processPlates(t);
  if (t.info && A.set.plane === 'frontal' && A.set.leg === 'auto' && !both && !sideOf(names.find((n) => /knee/i.test(n)) || '')) t.info.warn.push('Frontal plane: the tool cannot tell from the marker names which leg this is, so it assumed the <strong>left</strong>. Choose the leg in Setup (or name the markers L hip, L knee, and so on).');
}
function processPlates(t) {
  processCore(t);
  const list = t.frc && t.frc.P.plates;
  if (t.fm.plate !== 'auto' || !t.out || t.out.mov !== 'jump' || !list || list.length < 2) return;
  const ratio = () => { if (!t.out) return Infinity; const r = results(t.out).find((x) => /^Check: both/.test(x.name)); return r && Number.isFinite(r.val) ? Math.abs(r.val - 100) : Infinity; };
  const tries = list.map((q) => { t.fm.plate = String(q.id); processCore(t); return { id: q.id, d: ratio(), out: t.out, info: t.info, err: t.err }; });
  t.fm.plate = 'auto';
  const best = tries.reduce((a, b) => (b.d < a.d ? b : a));
  if (!Number.isFinite(best.d)) { processCore(t); return; }
  Object.assign(t, { out: best.out, info: best.info, err: best.err });
  t.info.notes = t.info.notes.filter((n) => !/^Plate .* was used/.test(n));
  t.info.notes.push('Plate <strong>' + esc(String(best.id)) + '</strong> was used for this leg: with it, both legs&rsquo; joint work matches the energy the body gains (how far each plate is from 100%: ' + tries.map((q) => esc(String(q.id)) + ' ' + (Number.isFinite(q.d) ? fx(q.d, 0) + '%' : '&ndash;')).join(', ') + '). Check it in Setup.');
}
const processAll = () => A.trials.forEach(process);
// Weighing on the plates: the mean (and SD) of every plate's vertical force added up, over the first second of
// standing still (shorter if the movement starts sooner).
function weigh(Fo) {
  const F = Fo.fzTot, fs = Fo.fs; if (!F) return null;
  let n = Math.min(F.length, Math.round(1.0 * fs));
  const m0 = (k) => { let s = 0; for (let i = 0; i < k; i++) s += F[i]; return s / k; };
  let W = m0(n); for (let i = 0; i < n; i++) if (Math.abs(F[i] - W) > 0.1 * W) { n = Math.max(Math.round(0.25 * fs), i); break; }
  W = m0(n); let ss = 0; for (let i = 0; i < n; i++) ss += (F[i] - W) ** 2;
  return W > 50 ? { W, sd: Math.sqrt(ss / (n - 1)), n, dur: n / fs } : null;
}
// Weighing at the end of a landing: the last second (or less) of standing still on the plate.
function weighEnd(Fo) {
  const F = Fo.fzTot, fs = Fo.fs; if (!F) return null;
  const N = F.length; let n = Math.min(N, Math.round(1.0 * fs));
  const m0 = (k) => { let s2 = 0; for (let i = N - k; i < N; i++) s2 += F[i]; return s2 / k; };
  let W = m0(n); for (let i = N - 1; i >= N - n; i--) if (Math.abs(F[i] - W) > 0.1 * W) { n = N - 1 - i; break; }
  if (n < Math.round(0.25 * fs)) return null;
  W = m0(n); return W > 50 ? { W, dur: n / fs } : null;
}
// Jump events from the whole body's vertical force (both plates added up), as in Force Analysis: start of movement
// (bodyweight +/- 5 SD, then 30 ms earlier: Owen et al., 2014), the centre of mass velocity (impulse-momentum, integrated
// from the start of movement), peak downward velocity, the lowest point (velocity back to 0), take-off, landing and the
// lowest point after landing. Times are force samples.
function jumpEvents(Fo, mass, info) {
  const w = weigh(Fo); if (!w) return null;
  const F = Fo.fzTot, fs = Fo.fs, thr = A.set.thr, n = F.length, W = w.W, m = W / G;
  const ok = Math.abs(m - mass) / mass < 0.1;
  if (!ok) info.warn.push('The plates weigh the participant at ' + fx(m, 1) + ' kg but the body mass is ' + fx(mass, 1) + ' kg. ' + (info.nPlates > 1 ? 'Check the body mass.' : 'With one foot on one plate, the whole body&rsquo;s velocity (and so the jump&rsquo;s phases and height) cannot be found from the force; only take-off and landing are used.'));
  let TO = -1; for (let i = 0; i < n; i++) if (F[i] < thr) { TO = i; break; }
  if (TO < 0) return null;
  let pk = 0; for (let i = 1; i < TO; i++) if (F[i] > F[pk]) pk = i;
  let iMin = 0; for (let i = 1; i < pk; i++) if (F[i] < F[iMin]) iMin = i;
  let j = iMin; const band = 5 * Math.max(w.sd, 0.5); while (j > 0 && Math.abs(F[j] - W) > band) j--;
  const onset = Math.max(0, j - Math.round(0.03 * fs));
  let LD = -1; for (let i = TO + 1; i < n; i++) if (F[i] > thr) { LD = i; break; }
  const E = { W, m, onset, TO, LD, vmin: -1, zero: -1, low2: -1, ok, weighDur: w.dur };
  if (!ok) return E;
  const v = new Float64Array(n), s = new Float64Array(n);
  for (let i = onset + 1; i < n; i++) { v[i] = v[i - 1] + ((F[i] - W) + (F[i - 1] - W)) / 2 / m / fs; s[i] = s[i - 1] + (v[i] + v[i - 1]) / 2 / fs; }
  let vmin = onset; for (let i = onset; i < TO; i++) if (v[i] < v[vmin]) vmin = i;
  let zero = -1; for (let i = vmin + 1; i <= TO; i++) if (v[i] >= 0) { zero = i; break; }
  let low2 = -1; if (LD > 0) for (let i = LD + 1; i < n; i++) if (v[i] >= 0) { low2 = i; break; }
  Object.assign(E, { v, s, vmin, zero, low2, vTO: v[TO], h: v[TO] * v[TO] / (2 * G), depth: zero >= 0 ? -s[zero] : NaN });
  if (zero < 0) info.warn.push('The centre of mass velocity never got back to zero before take-off, so braking and propulsion could not be split. This usually means the body mass is wrong.');
  return E;
}

// ---------- discrete results ----------
const kg = (R) => (A.set.units === 'kg' ? (R && R.mass) || +A.set.mass : 1);
function win(R) { return A.set.win === 'all' ? [0, R.n - 1] : [R.c0, R.c1]; }
function peak(y, i0, i1, sgn) { let b = -1, v = -Infinity; for (let i = i0; i <= i1; i++) { const q = sgn * y[i]; if (Number.isFinite(q) && q > v) { v = q; b = i; } } return b < 0 ? { v: NaN, i: -1 } : { v: sgn * v, i: b }; }
// why a joint has no power: the angle needs a segment on each side of it
function noPow(R, j) {
  if (j === 'ankle') return R.plane === 'frontal' ? 'Not found in the frontal plane: the foot has no markers seen from the front, so its angle is unknown.' : 'Needs heel and toe (or just toe) markers, because ankle power uses the foot&rsquo;s angular velocity.';
  if (j === 'hip') return 'Needs pelvis (ASIS and PSIS) or shoulder markers, because hip power uses the thigh&rsquo;s angular velocity <em>relative to the pelvis or trunk</em>.';
  return 'Not available.';
}
function results(R) {
  if (R.mov === 'jump') return jumpResults(R);
  const [i0, i1] = [R.c0, R.c1], m = R.mass, pct = (i) => (i - i0) / (i1 - i0) * 100, rows = [], W0 = R.wname, GRP = R.mov === 'landing' ? 'Landing' : 'Stance';
  const add = (grp, name, val, unit, how, extra) => rows.push(Object.assign({ grp, name, val, unit, how }, extra || {}));
  const ct = R.tOff - R.tOn;
  if (R.mov !== 'landing') add('Stance', 'Contact time', ct, 's', 'Toe-off &minus; foot contact = ' + fx(R.tOff, 3) + ' &minus; ' + fx(R.tOn, 3) + ' = ' + fx(ct, 3) + ' s (force above ' + A.set.thr + ' N).');
  const peakGRF = peak(R.grf.y, i0, i1, 1);
  add(GRP, 'Peak vertical ground reaction force', peakGRF.v / (m * G), '× BW', fx(peakGRF.v, 0) + ' N &divide; (' + m + ' kg &times; 9.81) at ' + fx(pct(peakGRF.i), 0) + '% of ' + W0 + ' (filtered at ' + R.fcForce + ' Hz, so lower than the raw peak).');
  if (R.mov === 'landing') add(GRP, 'Time to peak vertical force', R.t[peakGRF.i] - R.t[i0], 's', 'From foot contact to the peak vertical force. Shorter means a stiffer landing.');
  R.joints.forEach((j) => {
    const J = R.J[j], N = JN[j];
    const ext = peak(J.M, i0, i1, 1), flx = peak(J.M, i0, i1, -1);
    const posN = J.pos, negN = J.neg;
    add(N, 'Peak ' + posN + ' moment', Math.max(0, ext.v) / m, 'N·m/kg', fx(ext.v, 1) + ' N&middot;m &divide; ' + m + ' kg, at ' + fx(pct(ext.i), 0) + '% of ' + W0 + '.', { abs: ext.v, absU: 'N·m', at: pct(ext.i) });
    add(N, 'Peak ' + negN + ' moment', flx.v < 0 ? -flx.v / m : 0, 'N·m/kg', flx.v < 0 ? fx(-flx.v, 1) + ' N&middot;m &divide; ' + m + ' kg, at ' + fx(pct(flx.i), 0) + '% of ' + W0 + ' (shown as a positive number).' : 'The net moment never goes ' + negN + ' in ' + W0 + '.', { abs: -flx.v, absU: 'N·m', at: pct(flx.i) });
    if (J.Pw) {
      const gen = peak(J.Pw, i0, i1, 1), abs = peak(J.Pw, i0, i1, -1), W = work(J.Pw, i0, i1, R.dt);
      add(N, 'Peak power generation', Math.max(0, gen.v) / m, 'W/kg', 'Biggest positive value of moment &times; angular velocity: ' + fx(gen.v, 0) + ' W at ' + fx(pct(gen.i), 0) + '% of ' + W0 + '.', { at: pct(gen.i) });
      add(N, 'Peak power absorption', Math.max(0, -abs.v) / m, 'W/kg', 'Most negative value: ' + fx(abs.v, 0) + ' W at ' + fx(pct(abs.i), 0) + '% of ' + W0 + ' (shown as a positive number).', { at: pct(abs.i) });
      add(N, 'Positive work (generated)', W.pos / m, 'J/kg', 'Area under the positive parts of the power curve: ' + fx(W.pos, 1) + ' J.');
      add(N, 'Negative work (absorbed)', -W.neg / m, 'J/kg', 'Area under the negative parts of the power curve: ' + fx(W.neg, 1) + ' J (shown as a positive number).');
    } else add(N, 'Power and work', NaN, '', noPow(R, j));
    if (J.ang) {
      add(N, cap(J.angPos) + ' at foot contact', J.ang[i0], '°', 'Joint angle at the first frame of ' + W0 + ' (' + J.angPos + ' +, ' + J.angNeg + ' &minus;).');
      const pk = peak(J.ang, i0, i1, 1);
      add(N, 'Peak ' + J.angPos + ' in ' + W0, pk.v, '°', 'At ' + fx(pct(pk.i), 0) + '% of ' + W0 + '.');
    }
  });
  if (R.support) { const sp = peak(R.support, i0, i1, 1);
    add('Whole leg', 'Peak support moment', sp.v / m, 'N·m/kg', 'Ankle + knee + hip extensor moments (Winter, 1980): ' + fx(sp.v, 1) + ' N&middot;m at ' + fx(pct(sp.i), 0) + '% of ' + W0 + '.'); }
  return rows;
}

// Results for a jump from the plate: the whole jump from the force (both plates), then each joint's moments, powers and
// work in each phase, and how the work is shared between the joints (Hubley and Wells, 1983).
function jumpResults(R) {
  const m = R.mass, ev = R.ev, E = R.jev, rows = [], dt = R.dt, ms = (a, b) => (b - a) / R.Fo.fs;
  const add = (grp, name, val, unit, how, extra) => rows.push(Object.assign({ grp, name, val, unit, how }, extra || {}));
  const tt = (i) => fx(R.t[i], 3) + ' s', ok = E && E.ok && ev.zero >= 0;
  if (E && E.ok) {
    add('Jump', 'Jump height (from take-off velocity)', E.h, 'm', 'Take-off velocity&sup2; &divide; (2 &times; 9.81) = ' + fx(E.vTO, 2) + '&sup2; &divide; 19.62 = ' + fx(E.h, 3) + ' m. The velocity comes from the force on both plates (impulse&ndash;momentum), as in Force Analysis.');
    add('Jump', 'Take-off velocity', E.vTO, 'm/s', 'The centre of mass velocity at take-off, from the net vertical impulse after the start of movement &divide; mass (' + fx(E.m, 1) + ' kg from the weighing).');
    add('Jump', 'Time to take-off', ms(E.onset, E.TO), 's', 'Take-off &minus; start of movement (bodyweight &plusmn; 5 SD, minus 30 ms; Owen et al., 2014).');
    if (ok) {
      add('Jump', 'Braking duration', ms(E.vmin, E.zero), 's', 'From the peak downward velocity to the lowest point (velocity back to zero).');
      add('Jump', 'Propulsion duration', ms(E.zero, E.TO), 's', 'From the lowest point to take-off.');
      add('Jump', 'Countermovement depth', E.depth, 'm', 'How far the centre of mass dropped, from the force (velocity integrated again).');
    }
  } else add('Jump', 'Jump height', NaN, '', 'Needs both feet on force plates (each on its own) so the whole body&rsquo;s force is known.');
  const W = (Pw, a, b) => (a >= 0 && b > a ? work(Pw, a, b, dt) : { pos: NaN, neg: NaN });
  const share = {}, tot = { prop: 0, ecc: 0, land: 0 }, allLeg = () => LEG.every((q) => share[q]);
  R.joints.forEach((j) => { const Pw = R.J[j].Pw; if (!Pw) return; share[j] = { prop: W(Pw, ev.zero, ev.to).pos, ecc: W(Pw, ev.onset, ev.zero).neg, land: W(Pw, ev.td, ev.low2).neg }; if (!LEG.includes(j)) return; tot.prop += share[j].prop; tot.ecc += share[j].ecc; tot.land += share[j].land; });
  R.joints.forEach((j) => {
    const J = R.J[j], N = JN[j], posN = J.pos, angN = cap(J.angPos), legJ = LEG.includes(j);
    const pk = peak(J.M, ev.onset, ev.to, 1);
    add(N, 'Peak ' + posN + ' moment', pk.v / m, 'N·m/kg', fx(pk.v, 1) + ' N&middot;m &divide; ' + fx(m, 1) + ' kg, at ' + tt(pk.i) + ' (between the start of movement and take-off).', { abs: pk.v, absU: 'N·m' });
    if (J.ang && ev.zero >= 0) add(N, angN + ' at the lowest point', J.ang[ev.zero], '°', 'Joint angle when the centre of mass is lowest (' + tt(ev.zero) + ').');
    if (J.Pw) {
      if (ok) {
        const ab = peak(J.Pw, ev.vmin, ev.zero, -1), gen = peak(J.Pw, ev.zero, ev.to, 1);
        add(N, 'Peak power absorption (braking)', Math.max(0, -ab.v) / m, 'W/kg', 'Most negative moment &times; angular velocity while braking: ' + fx(ab.v, 0) + ' W at ' + tt(ab.i) + ' (shown as a positive number).');
        add(N, 'Peak power generation (propulsion)', Math.max(0, gen.v) / m, 'W/kg', 'Biggest positive value during propulsion: ' + fx(gen.v, 0) + ' W at ' + tt(gen.i) + '.');
        add(N, 'Negative work, unweighting and braking', -share[j].ecc / m, 'J/kg', 'Area under the negative parts of the power curve from the start of movement to the lowest point: ' + fx(share[j].ecc, 1) + ' J (shown as a positive number). Energy the muscles absorb as the body goes down.');
        add(N, 'Positive work, propulsion', share[j].prop / m, 'J/kg', 'Area under the positive parts of the power curve from the lowest point to take-off: ' + fx(share[j].prop, 1) + ' J.');
        if (legJ && allLeg()) add(N, 'Share of the positive work in propulsion', share[j].prop / tot.prop * 100, '%', fx(share[j].prop, 1) + ' J of the ' + fx(tot.prop, 1) + ' J done by the ankle, knee and hip together (Hubley and Wells, 1983). Shows which joint drives the jump.');
      }
      if (ev.td >= 0 && ev.low2 > ev.td) {
        const pl = peak(J.M, ev.td, ev.low2, 1);
        add(N, 'Peak ' + posN + ' moment, landing', pl.v / m, 'N·m/kg', fx(pl.v, 1) + ' N&middot;m at ' + tt(pl.i) + ' (touchdown to the lowest point).');
        add(N, 'Negative work, landing', -share[j].land / m, 'J/kg', 'Energy absorbed from touchdown to the lowest point: ' + fx(share[j].land, 1) + ' J (shown as a positive number).');
        if (legJ && allLeg()) add(N, 'Share of the energy absorbed in landing', share[j].land / tot.land * 100, '%', fx(share[j].land, 1) + ' J of the ' + fx(tot.land, 1) + ' J absorbed by the ankle, knee and hip together.');
      }
    } else add(N, 'Power and work', NaN, '', noPow(R, j));
  });
  if (R.support) { const sp = peak(R.support, ev.onset, ev.to, 1);
    add('Whole leg', 'Peak support moment', sp.v / m, 'N·m/kg', 'Ankle + knee + hip extensor moments (Winter, 1980): ' + fx(sp.v, 1) + ' N&middot;m at ' + tt(sp.i) + '.'); }
  if (ok && R.plane !== 'frontal' && LEG.every((q) => share[q])) {
    let net = 0; LEG.forEach((j) => { const q = W(R.J[j].Pw, ev.zero, ev.to); net += q.pos + q.neg; });
    add('Whole leg', 'Positive work in propulsion, ankle + knee + hip', tot.prop / m, 'J/kg', 'This leg&rsquo;s three joints together.');
    const dE = 0.5 * E.m * E.vTO ** 2 + E.m * G * (E.s[E.TO] - E.s[E.zero]);
    add('Whole leg', 'Check: energy gained by the body in propulsion', dE / m, 'J/kg', 'Kinetic + potential energy gained by the centre of mass from the lowest point to take-off, from the force: &frac12; m v&sup2; + m g &Delta;h = ' + fx(dE, 0) + ' J. If both legs did the same as this one, their joints did ' + fx(2 * net, 0) + ' J of net work (' + fx(2 * net / dE * 100, 0) + '% of it). Close to 100% means the markers, force, calibration and lining up agree; the rest is the arms, trunk and differences between the legs.', { pct: 2 * net / dE * 100 });
    add('Whole leg', 'Check: both legs’ joint work ÷ energy gained', 2 * net / dE * 100, '%', 'See the row above. Assumes the other leg did the same work as this one.');
  }
  return rows;
}

// ---------- canvas helper ----------
function canvasIn(el, h) {
  el.classList.add('cwrap');
  let cv = el.querySelector('canvas.cbase'), ov = el.querySelector('canvas.cover');
  if (!cv) { cv = document.createElement('canvas'); cv.className = 'cbase'; ov = document.createElement('canvas'); ov.className = 'cover'; el.appendChild(cv); el.appendChild(ov); }
  const w = Math.max(60, Math.floor(el.clientWidth)), dpr = Math.min(3, window.devicePixelRatio || 1);
  [cv, ov].forEach((c) => { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px'; });
  el.style.height = h + 'px';
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  const octx = ov.getContext('2d'); octx.setTransform(dpr, 0, 0, dpr, 0, 0); octx.clearRect(0, 0, w, h);
  return { w, h, ctx, octx, ov };
}
function series(R, v, j) { // y values of a variable for a joint (or GRF), in display units
  const s = kg(R);
  if (v === 'M') return R.J[j].M.map((x) => x / s);
  if (v === 'Ms') return R.J[j].Mstatic ? R.J[j].Mstatic.map((x) => x / s) : null;
  if (v === 'P') return R.J[j].Pw ? R.J[j].Pw.map((x) => x / s) : null;
  if (v === 'ang') return R.J[j].ang;
  return null;
}
const unitOf = (v) => (v === 'M' ? (A.set.units === 'kg' ? 'N·m/kg' : 'N·m') : v === 'P' ? (A.set.units === 'kg' ? 'W/kg' : 'W') : v === 'ang' ? '°' : A.set.units === 'kg' ? '× BW' : 'N');
const VNAME = { M: 'Net joint moment', P: 'Joint power', ang: 'Joint angle', grf: 'Ground reaction force' };
const VSUB = { M: 'plantarflexor / extensor +', P: 'generation +, absorption −', ang: 'ankle dorsiflexion, knee and hip flexion +', grf: '' };

// ---------- the main graph ----------
// the part of the trial the main graph and the leg show
function mainWin(R) {
  if (A.set.win === 'all') return [0, R.n - 1];
  const k = (s) => Math.round(s * R.K.fs);
  if (R.mov === 'jump') { const e = R.ev, end = e.low2 >= 0 ? e.low2 : e.to; return [Math.max(0, e.onset - k(0.25)), Math.min(R.n - 1, end + k(0.25))]; }
  return [Math.max(0, R.c0 - k(0.1)), Math.min(R.n - 1, R.c1 + k(0.1))];
}
// where frame i is: a phase of the jump, or % of stance
function whereAt(R, i) {
  if (R.mov === 'jump') {
    const e = R.ev;
    if (i < e.onset) return 'standing still'; if (e.vmin >= 0 && i < e.vmin) return 'unweighting'; if (e.zero >= 0 && i < e.zero) return 'braking'; if (i <= e.to) return 'propulsion';
    if (e.td < 0 || i < e.td) return 'flight'; if (e.low2 >= 0 && i <= e.low2) return 'landing'; return 'after landing';
  }
  if (R.mov === 'landing') return i < R.c0 ? 'in the air' : i <= R.c1 ? fx((i - R.c0) / (R.c1 - R.c0) * 100, 0) + '% of the landing' : 'after the landing';
  return R.on[i] ? fx((i - R.c0) / (R.c1 - R.c0) * 100, 0) + '% of stance' : (i < R.c0 ? 'before contact' : 'after toe-off');
}
const wLab = (R) => '% of ' + ((R || (cur() && cur().out) || { wname: 'stance' }).wname);
let mainFr = null;
function drawMain() {
  const t = cur(), R = t && t.out; if (!R) return;
  const el = $('mainChart'), c = canvasIn(el, Math.max(300, Math.min(400, el.clientWidth * 0.5)));
  const g = canvasG(c.ctx, UI), v = A.set.mainVar, [w0, w1] = mainWin(R);
  const x = R.t, S = [];
  if (v === 'grf') { const s = A.set.units === 'kg' ? R.mass * G : 1; S.push({ y: R.grf.y.map((q) => q / s), c: '#1d4ed8', l: 'Vertical' }, { y: R.grf.x.map((q) => q / s), c: '#dc2626', l: 'Forwards (+) / backwards (−)' }); }
  else JOINTS.forEach((j) => { const y = series(R, v, j); if (y) S.push({ y, c: JC[j], l: JN[j] }); const ms = v === 'M' && series(R, 'Ms', j); if (ms) S.push({ y: ms, c: JC[j], l: '', dash: [5, 4], thin: true }); });
  const vis = S.map((s) => ({ y: Array.from(s.y.slice(w0, w1 + 1)) }));
  const yr = padRange(range(vis, 'y'), 0.08), xr = [x[w0], x[w1]];
  const L = 64, T = 30, Wd = c.w - L - 14, H = c.h - T - 46;
  const ax = axes(g, L, T, Wd, H, xr, yr, { grid: true, zero: true, xlab: 'Time (s)', ylab: VNAME[v] + ' (' + unitOf(v) + ')', fs: 12 });
  const shade = (a, b, col, lab) => { if (a < 0 || b <= a) return; const x0 = ax.sx(Math.max(xr[0], R.t[a])), x1 = ax.sx(Math.min(xr[1], R.t[b])); if (x1 <= x0) return; g.rect(x0, T, x1 - x0, H, { fill: col, alpha: 0.12 }); if (lab && x1 - x0 > 30) g.text(lab, (x0 + x1) / 2, T + H - 6, { size: 10.5, anchor: 'middle', fill: '#475569' }); };
  if (R.mov === 'jump') { const e = R.ev; shade(e.onset, e.vmin, PHC.unweight, 'Unweighting'); shade(e.vmin, e.zero, PHC.brake, 'Braking'); shade(e.zero, e.to, PHC.prop, 'Propulsion'); shade(e.td, e.low2, PHC.land, 'Landing'); }
  else R.contacts.forEach(([a, b]) => shade(a, b, '#1d4ed8', ''));
  g.clip(L, T, Wd, H);
  S.forEach((s) => line(g, x, s.y, ax.sx, ax.sy, { stroke: s.c, lw: s.thin ? 1.2 : 2.2, dash: s.dash, alpha: s.thin ? 0.75 : 1 }));
  g.unclip();
  let lx = L; S.filter((s) => s.l).forEach((s) => { g.path([lx, 14, lx + 18, 14], { stroke: s.c, lw: 3 }); g.text(s.l, lx + 23, 14, { size: 12, base: 'middle', bold: true, fill: '#1f2a33' }); lx += textW(s.l, 12, UI, true) + 44; });
  if (v === 'M') { g.path([lx, 14, lx + 18, 14], { stroke: '#64748b', lw: 1.2, dash: [5, 4] }); g.text('GRF × moment arm only', lx + 23, 14, { size: 11.5, base: 'middle', fill: '#5b6770' }); }
  g.text(v === 'M' && R.plane === 'frontal' ? (R.ext ? 'external: hip and knee abduction (valgus), ankle eversion +' : 'internal: hip, knee abductor; ankle evertor +') : v === 'ang' && R.plane === 'frontal' ? 'hip abduction, knee abduction (valgus) +' : VSUB[v], L + Wd, T + 12, { size: 11, anchor: 'end', fill: '#5b6770' });
  mainFr = { ax, L, T, W: Wd, H, c, w0, w1 };
  drawCursor();
}
function drawCursor() {
  const t = cur(), R = t && t.out; if (!R || !mainFr) return;
  const { ax, T, H, c } = mainFr, o = c.octx; o.clearRect(0, 0, c.w, c.h);
  const i = Math.max(0, Math.min(R.n - 1, A.i)), X = ax.sx(R.t[i]);
  o.strokeStyle = A.pinned ? '#111827' : '#64748b'; o.setLineDash(A.pinned ? [] : [4, 3]); o.beginPath(); o.moveTo(X, T); o.lineTo(X, T + H); o.stroke(); o.setLineDash([]);
  drawStick(); readout(); if (A.tab === 'segment') renderSegment();
  $('scrub').value = String(i);
}
function hookMain() {
  const el = $('mainChart');
  const at = (e) => { const t = cur(), R = t && t.out; if (!R || !mainFr) return -1; const r = el.getBoundingClientRect(), tt = mainFr.ax.xr[0] + (e.clientX - r.left - mainFr.L) / mainFr.W * (mainFr.ax.xr[1] - mainFr.ax.xr[0]); return Math.max(mainFr.w0, Math.min(mainFr.w1, Math.round(tt * R.K.fs))); };
  el.addEventListener('mousemove', (e) => { if (A.pinned || A.playing) return; const i = at(e); if (i >= 0) { A.i = i; drawCursor(); } });
  el.addEventListener('click', (e) => { const i = at(e); if (i < 0) return; A.pinned = !A.pinned || i !== A.i; A.i = i; drawCursor(); });
  document.addEventListener('keydown', (e) => { if (!A.pinned || /input|select|textarea/i.test(e.target.tagName)) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const R = cur() && cur().out; if (!R) return; A.i = Math.max(0, Math.min(R.n - 1, A.i + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 10 : 1))); drawCursor(); e.preventDefault(); } });
}
// ---------- the leg (stick figure, ground reaction force, joint moments as arcs) ----------
function drawStick() {
  const t = cur(), R = t && t.out; if (!R) return;
  const el = $('stick'), c = canvasIn(el, mainFr ? mainFr.c.h : 340), ctx = c.ctx, P = R.P, i = A.i;
  const [w0, w1] = mainFr ? [mainFr.w0, mainFr.w1] : [R.c0, R.c1];
  // world window: everything in the shown window, equal scale
  let x0 = Infinity, x1 = -Infinity, y1 = -Infinity; const fl = R.grf.floor;
  ['hip', 'knee', 'ankle', 'heel', 'toe', 'asis', 'psis', 'shoulder'].forEach((k) => { const p = P[k]; if (!p) return; for (let q = w0; q <= w1; q++) { x0 = Math.min(x0, p.x[q]); x1 = Math.max(x1, p.x[q]); y1 = Math.max(y1, p.y[q]); } });
  const y0 = fl - 0.08; y1 += 0.12; x0 -= 0.15; x1 += 0.15;
  const sc = Math.min((c.w - 16) / (x1 - x0), (c.h - 16) / (y1 - y0)), ox = (c.w - (x1 - x0) * sc) / 2, oy = c.h - 8;
  const X = (x) => ox + (x - x0) * sc, Y = (y) => oy - (y - y0) * sc;
  // floor and plate
  ctx.fillStyle = '#e2e8f0'; ctx.fillRect(0, Y(fl), c.w, c.h - Y(fl));
  const cpAll = []; for (let q = R.c0; q <= R.c1; q++) if (Number.isFinite(R.grf.cop[q])) cpAll.push(R.grf.cop[q]);
  if (cpAll.length) { const a = Math.min(...cpAll) - 0.1, b = Math.max(...cpAll) + 0.1; ctx.fillStyle = '#94a3b8'; ctx.fillRect(X(a), Y(fl) - 1, (b - a) * sc, 5); }
  ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, Y(fl)); ctx.lineTo(c.w, Y(fl)); ctx.stroke();
  // ghost trail of the foot
  ctx.globalAlpha = 0.18; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1;
  for (let q = w0; q <= w1; q += Math.max(1, Math.round((w1 - w0) / 12))) { ctx.beginPath(); ['hip', 'knee', 'ankle', P.heel ? 'heel' : 'ankle', P.toe ? 'toe' : 'ankle', 'ankle'].forEach((k, j) => { const p = P[k]; if (j) ctx.lineTo(X(p.x[q]), Y(p.y[q])); else ctx.moveTo(X(p.x[q]), Y(p.y[q])); }); ctx.stroke(); }
  ctx.globalAlpha = 1;
  // segments
  const seg = (a, b, col, w) => { if (!P[a] || !P[b]) return; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X(P[a].x[i]), Y(P[a].y[i])); ctx.lineTo(X(P[b].x[i]), Y(P[b].y[i])); ctx.stroke(); };
  seg('hip', 'shoulder', '#94a3b8', 5); seg('asis', 'psis', '#94a3b8', 5);
  seg('hip', 'knee', '#334155', 7); seg('knee', 'ankle', '#334155', 6);
  if (P.heel) { seg('ankle', 'heel', '#334155', 5); seg('heel', 'toe', '#334155', 5); } seg('ankle', 'toe', '#334155', 5);
  seg('shoulder', 'elbow', '#64748b', 5); seg('elbow', 'wrist', '#64748b', 4);
  // centres of mass
  Object.values(R.seg).filter((s) => s.m > 0).forEach((s) => { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X(s.cm.x[i]), Y(s.cm.y[i]), 4, 0, 7); ctx.fill(); ctx.stroke(); });
  // joint moments as arcs: size by magnitude, arrow shows the way the moment turns the segment below
  JOINTS.forEach((j) => {
    const p = P[j]; const M = R.J[j].M[i]; if (!Number.isFinite(M)) return;
    const onDist = M * (R.J[j].sgn || 1); // anticlockwise moment on the segment below the joint
    const r = Math.max(6, Math.min(60, Math.sqrt(Math.abs(M) / R.mass) * 30)), cx = X(p.x[i]), cy = Y(p.y[i]);
    ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 2.5; ctx.beginPath();
    const a0 = -Math.PI * 0.15, a1 = Math.PI * 1.15; ctx.arc(cx, cy, r, a0, a1, false); ctx.stroke();
    // arrow head: anticlockwise on screen = increasing angle in canvas is clockwise, so flip
    const end = onDist > 0 ? a0 : a1, dir = onDist > 0 ? -1 : 1; const ex = cx + r * Math.cos(end), ey = cy + r * Math.sin(end);
    const tx = -Math.sin(end) * dir, ty = Math.cos(end) * dir; ctx.fillStyle = '#7c3aed'; ctx.beginPath(); ctx.moveTo(ex + tx * 9, ey + ty * 9); ctx.lineTo(ex - ty * 5, ey + tx * 5); ctx.lineTo(ex + ty * 5, ey - tx * 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fill();
  });
  // ground reaction force from the centre of pressure (1 body weight = 0.5 m)
  if (R.on[i] && Number.isFinite(R.grf.cop[i])) {
    const bx = X(R.grf.cop[i]), by = Y(fl), k = 0.5 / (R.mass * G) * sc, ex = bx + R.grf.x[i] * k, ey = by - R.grf.y[i] * k;
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
    const an = Math.atan2(ey - by, ex - bx); ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - 11 * Math.cos(an - 0.4), ey - 11 * Math.sin(an - 0.4)); ctx.lineTo(ex - 11 * Math.cos(an + 0.4), ey - 11 * Math.sin(an + 0.4)); ctx.closePath(); ctx.fill();
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(220,38,38,.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(bx, by); const L = 3; ctx.lineTo(bx + (ex - bx) * L, by + (ey - by) * L); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(bx, by, 4.5, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#334155'; ctx.font = '600 12px ' + UI; ctx.fillText(fx(R.t[i], 3) + ' s, ' + whereAt(R, i), 8, 18);
}
function readout() {
  const t = cur(), R = t && t.out; if (!R) { $('readout').innerHTML = ''; return; }
  const i = A.i, s = kg(R), u = unitOf('M'), up = unitOf('P');
  $('readout').innerHTML = '<span class="muted">' + fx(R.t[i], 3) + ' s</span> &nbsp; ' + JOINTS.map((j) => '<span style="color:' + JC[j] + '">' + JN[j] + '</span> ' + fx(R.J[j].M[i] / s, 2) + ' ' + u + (R.J[j].Pw ? ', ' + fx(R.J[j].Pw[i] / s, 2) + ' ' + up : '') + (R.J[j].ang ? ', ' + fx(R.J[j].ang[i], 0) + '&deg;' : '')).join(' &nbsp;|&nbsp; ')
    + (R.on[i] ? ' &nbsp;|&nbsp; GRF ' + fx(R.grf.y[i] / (R.mass * G), 2) + ' BW up, ' + fx(R.grf.x[i] / (R.mass * G), 2) + ' BW forwards' : '');
}
function keyStats() {
  const t = cur(), R = t && t.out; if (!R) { $('keyStats').innerHTML = ''; return; }
  const rows = results(R), pick = (g, n) => rows.find((r) => r.grp === g && r.name === n);
  const S = R.mov === 'jump' ? [['Jump', 'Jump height (from take-off velocity)'], ['Ankle', 'Share of the positive work in propulsion'], ['Knee', 'Share of the positive work in propulsion'], ['Hip', 'Share of the positive work in propulsion'], ['Knee', 'Peak extensor moment'], ['Hip', 'Peak extensor moment']]
    : R.plane === 'frontal' ? (R.ext ? [['Knee', 'Peak external abduction moment'], ['Knee', 'Abduction (valgus) at foot contact'], ['Knee', 'Peak abduction (valgus) in ' + R.wname], ['Hip', 'Peak external adduction moment']] : [['Hip', 'Peak abductor moment'], ['Knee', 'Peak abductor moment'], ['Knee', 'Peak adductor moment'], ['Knee', 'Peak abduction (valgus) in ' + R.wname]]).concat(R.mov === 'landing' ? [['Landing', 'Peak vertical ground reaction force'], ['Landing', 'Time to peak vertical force']] : [['Stance', 'Contact time']])
    : R.mov === 'landing' ? [['Knee', 'Flexion at foot contact'], ['Knee', 'Peak flexion in landing'], ['Knee', 'Peak extensor moment'], ['Knee', 'Peak power absorption'], ['Landing', 'Peak vertical ground reaction force'], ['Landing', 'Time to peak vertical force']]
    : [['Ankle', 'Peak plantarflexor moment'], ['Knee', 'Peak extensor moment'], ['Hip', 'Peak extensor moment'], ['Ankle', 'Peak power generation'], ['Knee', 'Peak power absorption'], ['Stance', 'Contact time']];
  $('keyStats').innerHTML = S.map(([g, n]) => { const r = pick(g, n); return r ? '<div class="stat"><span>' + g + ': ' + n.replace('Peak ', 'peak ').replace('Share of the positive work in propulsion', 'share of the push&rsquo;s work').replace(' (from take-off velocity)', '') + '</span><strong>' + fx(r.val, r.unit === 's' || r.unit === 'm' ? 3 : r.unit === '%' ? 0 : 2) + '</strong> <small style="display:inline">' + r.unit + '</small></div>' : ''; }).join('');
}

// ---------- session table and trial bar ----------
function renderSession() {
  const T = A.trials;
  $('sesCount').textContent = T.length ? '(' + T.length + ' trial' + (T.length > 1 ? 's' : '') + ')' : '';
  if (!T.length) { $('sesTab').innerHTML = '<tbody><tr><td class="muted">No trials yet.</td></tr></tbody>'; return; }
  let h = '<thead><tr><th>#</th><th>Markers</th><th>Force</th><th>Participant</th><th>Condition</th><th>Trial</th><th>Status</th><th></th></tr></thead><tbody>';
  T.forEach((t, k) => {
    h += '<tr' + (k === A.cur ? ' class="cur"' : '') + '><td>' + (k + 1) + '</td><td class="small">' + (t.kin ? esc(t.kin.name) : '<label class="btn small ghost filebtn">Add<input type="file" data-addk="' + k + '" data-kind="kin"></label>') + '</td><td class="small">' + (t.frc ? esc(t.frc.name) : '<label class="btn small ghost filebtn">Add<input type="file" data-addk="' + k + '" data-kind="frc"></label>') + '</td>'
      + ['athlete', 'condition', 'trial'].map((f) => '<td><input type="text" class="mini" data-k="' + k + '" data-f="' + f + '" value="' + esc(t.labels[f] || '') + '"' + (f === 'trial' ? ' style="width:3.5rem"' : '') + '></td>').join('')
      + '<td class="small">' + (t.out ? '<span style="color:var(--good)">&#10003; ready</span>' : '<span class="bad">' + esc(t.err || '') + '</span>') + '</td><td><button class="btn small ghost" data-open="' + k + '">Open</button> <button class="btn small ghost" data-del="' + k + '" title="Remove">&times;</button></td></tr>';
  });
  $('sesTab').innerHTML = h + '</tbody>';
  $('sesTab').querySelectorAll('[data-f]').forEach((el) => el.addEventListener('change', function () { T[+this.dataset.k].labels[this.dataset.f] = this.value; renderTrialBar(); if (A.tab === 'compare') renderCompare(); }));
  $('sesTab').querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => { A.cur = +b.dataset.open; A.i = cur().out ? cur().out.c0 : 0; refreshAll(); }));
  $('sesTab').querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { T.splice(+b.dataset.del, 1); A.cur = Math.min(A.cur, T.length - 1); refreshAll(); }));
  $('sesTab').querySelectorAll('[data-addk]').forEach((inp) => inp.addEventListener('change', async function () { const f = this.files[0]; if (!f) return; const t = T[+this.dataset.addk], txt = await f.text(); try { if (this.dataset.kind === 'kin') { t.kin = { name: f.name, text: txt, P: parseKinematics(txt, f.name) }; t.map = guessRoles(Object.keys(t.kin.P.markers)); } else { const P = parseForce(txt, f.name); t.frc = { name: f.name, text: txt, P }; t.fm.plate = 'auto'; t.fm.up = -1; t.fm.fwd = -1; t.fm.cop = -1; } } catch (e) { status('<span class="bad">' + esc(f.name) + ': ' + esc(e.message) + '</span>'); } process(t); A.cur = +this.dataset.addk; refreshAll(); }));
}
function renderTrialBar() {
  const el = $('trialBar'), T = A.trials; if (T.length < 2) { el.innerHTML = ''; return; }
  const k = A.cur;
  el.innerHTML = '<div class="tb-row"><span class="tb-lab">Trial</span><button type="button" class="btn small ghost" id="tbPrev"' + (k > 0 ? '' : ' disabled') + '>&lsaquo;</button><select id="tbSel" class="mini">' + T.map((t, i) => '<option value="' + i + '"' + (i === k ? ' selected' : '') + '>' + (i + 1) + '. ' + esc(trialLabel(t)) + '</option>').join('') + '</select><button type="button" class="btn small ghost" id="tbNext"' + (k < T.length - 1 ? '' : ' disabled') + '>&rsaquo;</button><span class="muted small">' + (k + 1) + ' of ' + T.length + '</span></div>';
  const go = (j) => { A.cur = j; A.i = cur().out ? cur().out.c0 : 0; refreshAll(); };
  $('tbSel').addEventListener('change', function () { go(+this.value); });
  $('tbPrev').addEventListener('click', () => go(k - 1)); $('tbNext').addEventListener('click', () => go(k + 1));
}

// ---------- setup ----------
function renderSetup() {
  const t = cur(), S = A.set;
  $('mass').value = S.mass; $('mass').placeholder = !S.mass && t && t.out ? 'from the plates: ' + fx(t.out.mass, 1) : ''; $('bsp').value = S.bsp; $('fc').value = S.fc; $('thr').value = S.thr; $('units').value = S.units; $('mainVar').value = S.mainVar; $('win').value = S.win;
  const B = BSP[t && t.out ? t.out.bspUsed : S.bsp];
  $('bspInfo').innerHTML = 'Foot ' + (B.foot.m * 100).toFixed(2) + '%, shank ' + (B.shank.m * 100).toFixed(2) + '%, thigh ' + (B.thigh.m * 100).toFixed(2) + '% of body mass' + (t && t.out ? ' (' + fx(t.out.seg.foot.m, 2) + ', ' + fx(t.out.seg.shank.m, 2) + ' and ' + fx(t.out.seg.thigh.m, 2) + ' kg)' : '') + '.' + (t && t.out && t.out.bspUsed !== S.bsp ? ' <span class="bad">No heel marker, so Dempster (Winter) parameters are used: their foot runs from the ankle to the toe.</span>' : '');
  if (!t || !t.kin) { $('mapBox').innerHTML = '<p class="muted">Add a marker file.</p>'; $('axBox').innerHTML = ''; }
  else {
    const names = Object.keys(t.kin.P.markers);
    $('mapBox').innerHTML = '<table class="maptab">' + ROLES.map(([k, l]) => '<tr><td>' + l + '</td><td><select class="mini" data-role="' + k + '"><option value="">&ndash; none &ndash;</option>' + names.map((n) => '<option' + (t.map[k] === n ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></td></tr>').join('') + '</table>'
      + '<p class="muted small">' + esc(t.kin.P.note || (names.length + ' markers, ' + fx(t.kin.P.fs, 0) + ' Hz')) + (t.kin.P.units !== 'm' ? ', units ' + esc(t.kin.P.units) : '') + '.</p>';
    $('mapBox').querySelectorAll('[data-role]').forEach((s) => s.addEventListener('change', function () { t.map[this.dataset.role] = this.value; t.mapManual = true; recompute(); }));
    const I = t.info || {};
    $('axBox').innerHTML = (t.kin.P.dims === 3 ? '<div class="row"><div><label>Forwards axis</label><select class="mini" id="axF">' + ['auto', 'x', 'y', 'z'].map((a) => '<option value="' + a + '"' + (t.ax.fwd === a ? ' selected' : '') + '>' + (a === 'auto' ? 'From the data' + (I.fwd ? ' (' + I.fwd.toUpperCase() + ')' : '') : a.toUpperCase()) + '</option>').join('') + '</select></div><div><label>Up axis</label><select class="mini" id="axU">' + ['auto', 'x', 'y', 'z'].map((a) => '<option value="' + a + '"' + (t.ax.up === a ? ' selected' : '') + '>' + (a === 'auto' ? 'From the data' + (I.up ? ' (' + I.up.toUpperCase() + ')' : '') : a.toUpperCase()) + '</option>').join('') + '</select></div></div>' : '<p class="muted" style="margin:.2rem 0">2D markers: x forwards, y up.</p>')
      + (I.notes && I.notes.length ? '<ul class="small">' + I.notes.map((n) => '<li>' + n + '</li>').join('') + '</ul>' : '');
    if ($('axF')) { $('axF').addEventListener('change', function () { t.ax.fwd = this.value; recompute(); }); $('axU').addEventListener('change', function () { t.ax.up = this.value; recompute(); }); }
  }
  if (!t || !t.frc) $('forceBox').innerHTML = '<p class="muted">Add a force file.</p>';
  else {
    const C = t.frc.P.cols, I = t.info || {}, opt = (sel) => C.map((c, j) => '<option value="' + j + '"' + (j === sel ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('');
    const PL = t.frc.P.plates || [];
    $('forceBox').innerHTML = (PL.length > 1 ? '<div class="row"><div><label>Force plate</label><select class="mini" id="fmPlate"><option value="auto">The one under this foot' + (I.plate !== undefined ? ' (plate ' + esc(I.plate) + ')' : '') + '</option>' + PL.map((q) => '<option value="' + esc(q.id) + '"' + (String(t.fm.plate) === String(q.id) ? ' selected' : '') + '>Plate ' + esc(q.id) + ' (peak ' + Math.round(q.max) + ' N)</option>').join('') + '</select></div></div>' : '') + '<div class="row"><div><label>Vertical force</label><select class="mini" data-fm="up">' + opt(I.upC !== undefined ? I.upC : t.fm.up) + '</select></div><div><label>Forwards&ndash;backwards force</label><select class="mini" data-fm="fwd"><option value="-1">From the data</option>' + opt(t.fm.fwd >= 0 ? t.fm.fwd : -2) + '</select></div><div><label>Its centre of pressure</label><select class="mini" data-fm="cop"><option value="-1">From the data</option>' + opt(t.fm.cop >= 0 ? t.fm.cop : -2) + '</select></div></div>'
      + '<div class="row"><div><label>Force direction</label><select class="mini" data-fs="sF"><option value="auto">From the hip&rsquo;s acceleration' + (I.sF ? (I.sF > 0 ? ' (as recorded)' : ' (flipped)') : '') + '</option><option value="1">As recorded</option><option value="-1">Flipped</option></select></div><div><label>Centre of pressure direction</label><select class="mini" data-fs="sC"><option value="auto">So it sits under the foot' + (I.sC ? (I.sC > 0 ? ' (as recorded)' : ' (flipped)') : '') + '</option><option value="1">As recorded</option><option value="-1">Flipped</option></select></div></div>'
      + '<p class="muted small">' + C.length + ' force columns, ' + fx(t.frc.P.fs, 0) + ' Hz' + (t.frc.P.note ? '. ' + esc(t.frc.P.note) : '') + (I.fwdC !== undefined ? '. Using <strong>' + esc(C[I.fwdC].name) + '</strong> (forwards), <strong>' + esc(C[I.upC].name) + '</strong> (vertical) and <strong>' + esc(C[I.copC].name) + '</strong> (centre of pressure).' : '') + '</p>';
    $('forceBox').querySelector('[data-fs="sF"]').value = String(t.fm.sF); $('forceBox').querySelector('[data-fs="sC"]').value = String(t.fm.sC);
    $('forceBox').querySelectorAll('[data-fm]').forEach((s) => s.addEventListener('change', function () { if (t.fm.plate === 'auto') t.fm.plate = I.plate; t.fm[this.dataset.fm] = +this.value; recompute(); }));
    if ($('fmPlate')) $('fmPlate').addEventListener('change', function () { t.fm.plate = this.value; t.fm.up = -1; t.fm.fwd = -1; t.fm.cop = -1; recompute(); });
    $('forceBox').querySelectorAll('[data-fs]').forEach((s) => s.addEventListener('change', function () { t.fm[this.dataset.fs] = this.value === 'auto' ? 'auto' : +this.value; recompute(); }));
  }
  $('mov').value = S.mov; $('plane').value = S.plane; $('leg').value = S.leg; $('view').value = S.view; $('mconv').value = S.mconv || 'ext';
  document.querySelectorAll('.fronly').forEach((e) => e.classList.toggle('hide', S.plane !== 'frontal'));
  $('planeNote').innerHTML = (S.plane === 'frontal' && A.planeAuto ? '<strong>Switched to the frontal plane</strong> because the markers are for both legs with no foot markers (a front view). Change it here if that is wrong. ' : '') + (S.plane === 'frontal' ? 'Frontal plane: markers on the front (or back) of the hip, knee and ankle joint centres; shoulder for the hip angle; shoulder, elbow and wrist for the arm. Uses the side-to-side force and centre of pressure. For landings, external moments are shown by default: a positive knee abduction moment is valgus loading, the ACL risk marker. Treat the results with care: the leg also turns out of this plane, and joint centres are hard to see from the front.' : 'Markers needed: hip, knee and ankle. Add heel and toe for the foot (ankle angle and power), shoulder or pelvis for the hip angle and power, and elbow and wrist for the arm.');
  if (t) {
    $('copX').value = t.copX; $('copY').value = t.copY; $('syncMode').value = t.sync.mode; $('syncFrame').value = t.sync.frame; $('syncMs').value = t.sync.ms || 0;
    const fm = { contact: 'Marker frame where the foot first touches the plate', takeoff: 'Marker frame where the foot leaves the plate', landing: 'Marker frame where the foot lands again' };
    $('syncFrameWrap').classList.toggle('hide', !fm[t.sync.mode]); $('syncMsWrap').classList.toggle('hide', t.sync.mode !== 'shift'); if (fm[t.sync.mode]) $('syncFrameLab').textContent = fm[t.sync.mode];
  }
  renderCheck();
}
function renderCheck() {
  const t = cur(), el = $('checkBox');
  if (!t || !t.info) { el.innerHTML = '<p class="muted">Shown once both files are in.</p>'; return; }
  const I = t.info, ok = (b) => (b ? '<span style="color:var(--good)">&#10003;</span>' : '<span class="bad">&#9888;</span>');
  let h = '<ul class="checks">';
  const FR = I.plane === 'frontal';
  if (FR) h += '<li>' + ok(I.copOut <= 0.1) + ' Halfway through the contact the centre of pressure is at x = ' + fx(I.copMid, 3) + ' m (side to side), ' + (I.copOut > 0 ? fx(I.copOut * 100, 0) + ' cm away from under the ankle marker: check the lining up and the centre of pressure origin.' : 'under the foot.') + '</li>';
  else h += '<li>' + ok(I.copOut <= 0.1) + ' ' + (I.mov === 'jump' ? 'Halfway through the first contact' : 'At mid-stance') + ' the centre of pressure is at x = ' + fx(I.copMid, 3) + ' m; the foot runs from ' + fx(Math.min(I.heelX, I.toeX), 3) + ' (heel) to ' + fx(Math.max(I.heelX, I.toeX), 3) + ' m (toe)' + (I.copOut > 0 ? ': ' + fx(I.copOut * 100, 0) + ' cm outside it (more than 5 cm past the heel or toe).' : '. It sits under the foot.') + '</li>';
  if (Number.isFinite(I.prog) && I.mov !== 'jump' && !FR) h += '<li>' + ok(I.prog > -0.02) + ' From 20% to 80% of stance the centre of pressure moves ' + fx(Math.abs(I.prog) * 100, 0) + ' cm ' + (I.prog >= 0 ? 'forwards (heel towards toe, as expected for walking, running and landing).' : 'backwards: unusual, so check its direction.') + '</li>';
  if (I.mov === 'jump') h += '<li>Forwards force direction: ' + (t.frc.P.bioware && t.fm.sF === 'auto' ? 'set from the Kistler BioWare convention (forces on the plate).' : 'in a jump the hips move back while the trunk leans forwards, so the hip&rsquo;s acceleration is a poor guide.') + ' Check it with the energy row at the bottom of 3 &middot; Results: both legs&rsquo; joint work should be close to the energy the body gains (about 90&ndash;110%).</li>';
  else if (Number.isFinite(I.r)) h += '<li>' + ok(I.r > 0.3) + ' Forwards force against the hip&rsquo;s forwards acceleration: r = ' + fx(I.r, 2) + (I.r > 0.3 ? ' (they agree, so the force acts on the person in the right direction).' : ' (weak or negative: check the force direction).') + '</li>';
  if (t.sync.mode !== 'same') h += '<li>Force moved ' + (I.offset >= 0 ? 'later' : 'earlier') + ' by ' + fx(Math.abs(I.offset) * 1000, 1) + ' ms' + (t.sync.mode === 'shift' ? '' : t.sync.mode === 'ka' ? ', as lined up in Kinematic Analysis' : ' to line up with marker frame ' + esc(t.sync.frame)) + '.</li>';
  if (I.mov === 'jump' && I.nPlates > 1) h += '<li>' + ok(true) + ' Jump: the whole body&rsquo;s force is the ' + I.nPlates + ' plates added up; plate <strong>' + esc(I.plate) + '</strong> is used for this leg. With 2D markers the tool cannot see which plate the filmed foot is on, so check it: play the trial and the red arrow should sit under this foot, moving to the toes before take-off.</li>';
  (I.warn || []).forEach((w) => { h += '<li><span class="bad">&#9888;</span> ' + w + '</li>'; });
  h += '</ul><p class="muted small">' + (FR ? 'Then play the trial: the red arrow (the ground reaction force) should sit under the foot. If the knee moves inwards while the arrow passes outside it, that is the valgus loading the knee abduction moment measures.' : I.mov === 'jump' ? 'Then play the trial: the red arrow (the ground reaction force) should stay under the foot, move to the toes just before take-off, and land under the forefoot.' : 'Then play the trial: the red arrow (the ground reaction force) should start under the heel at foot contact and leave from the toe.') + '</p>';
  el.innerHTML = h;
}
function recompute() { const t = cur(); if (t) process(t); refreshAll(true); }
$('mass').addEventListener('change', function () { A.set.mass = +this.value || ''; processAll(); refreshAll(true); });
$('bsp').addEventListener('change', function () { A.set.bsp = this.value; saveSet(); processAll(); refreshAll(true); });
$('fc').addEventListener('change', function () { A.set.fc = Math.max(1, +this.value || 6); saveSet(); processAll(); refreshAll(true); });
$('fcPre').addEventListener('change', function () { if (!this.value) return; A.set.fc = +this.value; this.value = ''; saveSet(); processAll(); refreshAll(true); });
$('thr').addEventListener('change', function () { A.set.thr = Math.max(1, +this.value || 20); saveSet(); processAll(); refreshAll(true); });
$('copX').addEventListener('change', function () { const t = cur(); if (t) { t.copX = +this.value || 0; recompute(); } });
$('copY').addEventListener('change', function () { const t = cur(); if (t) { t.copY = +this.value || 0; recompute(); } });
$('syncMode').addEventListener('change', function () { const t = cur(); if (t) { t.sync.mode = this.value; recompute(); } });
$('syncFrame').addEventListener('change', function () { const t = cur(); if (t) { t.sync.frame = this.value; recompute(); } });
$('syncMs').addEventListener('change', function () { const t = cur(); if (t) { t.sync.ms = +this.value || 0; recompute(); } });
$('mov').addEventListener('change', function () { A.set.mov = this.value; saveSet(); processAll(); refreshAll(true); });
['plane', 'leg', 'view', 'mconv'].forEach((k) => $(k).addEventListener('change', function () { A.set[k] = this.value; saveSet(); if (k === 'plane') A.planeAuto = false; A.trials.forEach((t) => { t.fm.fwd = -1; t.fm.cop = -1; if (k === 'leg') t.mapManual = false; }); processAll(); refreshAll(true); }));
$('units').addEventListener('change', function () { A.set.units = this.value; saveSet(); refreshAll(true); });
$('mainVar').addEventListener('change', function () { A.set.mainVar = this.value; saveSet(); drawMain(); });
$('win').addEventListener('change', function () { A.set.win = this.value; saveSet(); processAll(); refreshAll(true); });

// ---------- events ----------
function renderEvents() {
  const t = cur(), R = t && t.out;
  $('win').innerHTML = R && R.mov === 'jump' ? '<option value="stance">The jump: start of movement to take-off</option><option value="land">Landing: touchdown to the lowest point</option><option value="all">The whole recording</option>'
    : R && R.mov === 'landing' ? '<option value="stance">The landing: ' + esc(R.wlong.replace(/^landing \(|\)$/g, '')) + '</option><option value="all">The whole recording</option>'
    : '<option value="stance">Stance: foot contact to toe-off</option><option value="all">The whole recording (swing too, where only the segments&rsquo; own motion acts)</option>';
  $('win').value = A.set.win === 'land' && !(R && R.mov === 'jump') ? 'stance' : A.set.win;
  $('evLead').innerHTML = R && R.mov === 'jump' ? 'A jump from the plate. The start of movement and the phases come from the <strong>whole body&rsquo;s</strong> vertical force (every plate added up), exactly as in Force Analysis; this foot&rsquo;s take-off and landing come from its own plate.' : R && R.mov === 'landing' ? 'A landing onto the plate. Foot contact is the first sample above the contact threshold; the results use ' + R.wlong.replace(/^landing /, 'the landing ') + '.' : 'Foot contact and toe-off come from the force platform: the first and last samples above the contact threshold. The results use the time between them (stance).';
  if (!R) { $('evTab').innerHTML = '<tbody><tr><td class="muted">Needs a trial with both files.</td></tr></tbody>'; return; }
  let L;
  if (R.mov === 'jump') { const e = R.ev; L = [['Start of movement', e.onset], ['Peak downward velocity (end of unweighting)', e.vmin], ['Lowest point, velocity = 0 (end of braking)', e.zero], ['Take-off (this foot)', e.to], ['Landing (this foot)', e.td], ['Lowest point after landing', e.low2]]; }
  else if (R.mov === 'landing') L = [['Foot contact', R.c0], ['End of the landing', R.c1]];
  else L = [['Foot contact', R.c0], ['Toe-off', R.c1]];
  $('evTab').innerHTML = '<thead><tr><th>Event</th><th>Time (s)</th><th>Marker frame</th><th></th></tr></thead><tbody>'
    + L.filter((q) => q[1] >= 0).map(([n, f]) => '<tr><td>' + n + '</td><td class="num">' + fx(R.t[f], 3) + '</td><td class="num">' + f + '</td><td><button class="btn small ghost" data-go="' + f + '">Show</button></td></tr>').join('')
    + (R.mov === 'jump' ? '' : '<tr><td>' + cap(R.wname) + '</td><td class="num">' + fx(R.t[R.c1] - R.t[R.c0], 3) + ' s</td><td class="num">' + (R.c1 - R.c0 + 1) + ' frames</td><td></td></tr>') + '</tbody>';
  $('evTab').querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { A.i = +b.dataset.go; A.pinned = true; drawCursor(); }));
}

// ---------- results ----------
function renderResults() {
  const t = cur(), R = t && t.out;
  if (!R) { $('resTab').innerHTML = '<p class="muted">' + esc(t ? t.err : 'Add a trial.') + '</p>'; $('curveGrid').innerHTML = ''; return; }
  const rows = results(R); let h = '<table class="restab"><thead><tr><th>Result</th><th class="num">Value</th><th>Units</th><th></th></tr></thead><tbody>', grp = '';
  rows.forEach((r, k) => {
    if (r.grp !== grp) { grp = r.grp; h += '<tr class="grp"><td colspan="4"><span class="sw" style="background:' + (JC[grp.toLowerCase()] || '#475569') + '"></span>' + esc(grp) + '</td></tr>'; }
    h += '<tr><td>' + esc(r.name) + '</td><td class="num"><strong>' + fx(r.val, r.unit === 's' ? 3 : r.unit === '°' ? 1 : 2) + '</strong></td><td>' + esc(r.unit) + '</td><td><button class="btn small ghost" data-how="' + k + '">&#9432; How?</button></td></tr><tr class="how hide" id="how' + k + '"><td colspan="4">' + r.how + '</td></tr>';
  });
  $('resTab').innerHTML = h + '</tbody></table>';
  $('curveNote').innerHTML = 'Over ' + R.wlong + ', as 0&ndash;100%. Dashed: the quick estimate from the ground reaction force and its moment arm only, ignoring the segments&rsquo; own mass and motion.';
  $('resTab').querySelectorAll('[data-how]').forEach((b) => b.addEventListener('click', () => $('how' + b.dataset.how).classList.toggle('hide')));
  // curve grid: rows angle, moment, power; columns ankle, knee, hip
  const el = $('curveGrid'); el.innerHTML = '';
  ['ang', 'M', 'P'].forEach((v) => JOINTS.forEach((j) => { const d = document.createElement('div'); d.className = 'cbox'; el.appendChild(d); smallCurve(d, R, v, j); }));
}
function norm101(R, y) { const out = new Float64Array(101), i0 = R.c0, i1 = R.c1; for (let p = 0; p <= 100; p++) { const q = i0 + (i1 - i0) * p / 100, a = Math.floor(q), f = q - a; out[p] = a + 1 <= i1 ? y[a] + (y[a + 1] - y[a]) * f : y[i1]; } return out; }
const PCT = Float64Array.from({ length: 101 }, (_, i) => i);
function smallCurve(el, R, v, j, sets) {
  const c = canvasIn(el, 200), g = canvasG(c.ctx, UI);
  const L = 52, T = 24, W = c.w - L - 10, H = c.h - T - 38;
  let lines = [];
  if (sets) lines = sets;
  else { const y = series(R, v, j); if (!y) { g.text(JN[j] + ' ' + (v === 'P' ? 'power' : 'angle') + ': needs pelvis or shoulder markers', 8, 40, { size: 12, fill: '#5b6770' }); return; } lines.push({ y: norm101(R, y), c: JC[j], lw: 2.2 }); if (v === 'M') lines.push({ y: norm101(R, series(R, 'Ms', j)), c: JC[j], lw: 1.2, dash: [5, 4] }); }
  const yr = padRange(range(lines.map((l) => ({ y: l.y, lo: l.lo, hi: l.hi })), 'y', true), 0.1);
  const ax = axes(g, L, T, W, H, [0, 100], yr, { grid: true, zero: true, xlab: wLab(R), fs: 11 });
  lines.forEach((l) => { if (l.lo) band(g, PCT, l.lo, l.hi, ax.sx, ax.sy, { fill: l.c, alpha: 0.15 }); });
  lines.forEach((l) => line(g, PCT, l.y, ax.sx, ax.sy, { stroke: l.c, lw: l.lw || 2, dash: l.dash }));
  g.text(JN[j] + ' ' + (v === 'M' ? 'moment' : v === 'P' ? 'power' : 'angle') + ' (' + unitOf(v) + ')', L, 14, { size: 12, bold: true, fill: '#1f2a33' });
}

// ---------- compare ----------
function groups() { const G0 = {}; A.trials.forEach((t) => { if (!t.out) return; const k = t.labels.condition || 'No condition'; (G0[k] = G0[k] || []).push(t); }); return G0; }
function renderCompare() {
  const ok = A.trials.filter((t) => t.out);
  $('cmpMsg').innerHTML = ok.length ? ok.length + ' trial' + (ok.length > 1 ? 's' : '') + ' ready. Trials with the same <strong>condition</strong> (in Your files) are averaged together.' : 'Add trials (with both files) to compare them.';
  $('cmpBody').classList.toggle('hide', !ok.length); if (!ok.length) return;
  const v = $('cmpVar').value, each = $('cmpShow').value === 'each', G0 = groups(), keys = Object.keys(G0), el = $('cmpGrid'); el.innerHTML = '';
  JOINTS.forEach((j) => {
    const d = document.createElement('div'); d.className = 'cbox'; el.appendChild(d);
    const sets = [];
    keys.forEach((k, gi) => {
      const C = G0[k].map((t) => { const y = series(t.out, v, j); return y ? norm101(t.out, y) : null; }).filter(Boolean); if (!C.length) return;
      if (each) C.forEach((y) => sets.push({ y, c: PAL[gi % PAL.length], lw: 1.4 }));
      else { const m = new Float64Array(101), lo = new Float64Array(101), hi = new Float64Array(101); for (let p = 0; p <= 100; p++) { const a = C.map((y) => y[p]), mu = a.reduce((s, q) => s + q, 0) / a.length, sd = a.length > 1 ? Math.sqrt(a.reduce((s, q) => s + (q - mu) ** 2, 0) / (a.length - 1)) : 0; m[p] = mu; lo[p] = mu - sd; hi[p] = mu + sd; } sets.push({ y: m, lo, hi, c: PAL[gi % PAL.length], lw: 2.2 }); }
    });
    if (sets.length) smallCurve(d, null, v, j, sets);
  });
  const key = document.createElement('div'); key.className = 'cmpkey'; key.innerHTML = keys.map((k, gi) => '<span><i style="background:' + PAL[gi % PAL.length] + '"></i>' + esc(k) + ' (' + G0[k].length + ')</span>').join(''); el.appendChild(key);
  // table
  const R0 = results(ok[0].out), names = R0.filter((r) => Number.isFinite(r.val) || r.unit).map((r) => r.grp + '|' + r.name);
  let h = '<table class="restab"><thead><tr><th>Result</th><th>Units</th>' + keys.map((k) => '<th class="num">' + esc(k) + '</th>').join('') + '</tr></thead><tbody>';
  names.forEach((nm) => {
    const [grp, n] = nm.split('|'), unit = (R0.find((r) => r.grp === grp && r.name === n) || {}).unit || '';
    if (!unit) return;
    h += '<tr><td>' + esc(grp) + ': ' + esc(n.charAt(0).toLowerCase() + n.slice(1)) + '</td><td>' + esc(unit) + '</td>' + keys.map((k) => { const a = G0[k].map((t) => (results(t.out).find((r) => r.grp === grp && r.name === n) || {}).val).filter(Number.isFinite); if (!a.length) return '<td class="num">–</td>'; const mu = a.reduce((s, q) => s + q, 0) / a.length, sd = a.length > 1 ? Math.sqrt(a.reduce((s, q) => s + (q - mu) ** 2, 0) / (a.length - 1)) : NaN, d = unit === 's' ? 3 : unit === '°' ? 1 : 2; return '<td class="num">' + fx(mu, d) + (Number.isFinite(sd) ? ' <span class="muted small">&plusmn; ' + fx(sd, d) + '</span>' : '') + '</td>'; }).join('') + '</tr>';
  });
  $('cmpTab').innerHTML = h + '</tbody></table><p class="muted small">Mean &plusmn; SD of the trials in each condition.</p>';
}
$('cmpVar').addEventListener('change', renderCompare); $('cmpShow').addEventListener('change', renderCompare);
$('cmpCsv').addEventListener('click', () => {
  const ok = A.trials.filter((t) => t.out); if (!ok.length) return;
  const rows = [['participant', 'condition', 'trial', 'file', 'group', 'result', 'value', 'unit']];
  ok.forEach((t) => results(t.out).forEach((r) => rows.push([t.labels.athlete, t.labels.condition, t.labels.trial, t.kin.name, r.grp, r.name, Number.isFinite(r.val) ? +r.val.toFixed(4) : '', r.unit])));
  download('joint_moments_session_results.csv', toCsv(rows));
});
$('cmpNorm').addEventListener('click', () => {
  const ok = A.trials.filter((t) => t.out); if (!ok.length) return;
  const head = ['percent_' + ok[0].out.wname], cols = [];
  ok.forEach((t) => JOINTS.forEach((j) => ['ang', 'M', 'P'].forEach((v) => { const y = series(t.out, v, j); if (!y) return; head.push(safe(trialLabel(t)) + '_' + j + '_' + (v === 'ang' ? 'angle_deg' : v === 'M' ? 'moment_' + safe(unitOf('M')) : 'power_' + safe(unitOf('P')))); cols.push(norm101(t.out, y)); })));
  const rows = [head]; for (let p = 0; p <= 100; p++) rows.push([p].concat(cols.map((c) => +c[p].toFixed(4))));
  download('joint_moments_session_curves.csv', toCsv(rows));
});

// ---------- figure ----------
function figureDraw(g, Wd, Hd, font, fsz) {
  const rowsV = $('fgRows').value.split(','), cond = $('fgWhat').value === 'cond', stat = $('fgStatic').value === '1';
  const t = cur(), R = t && t.out, G0 = groups(), keys = Object.keys(G0);
  const lp = 70, top = 34 + (cond ? fsz * 1.6 : 0), cw = (Wd - lp - 20) / 3, rh = (Hd - top - 10) / rowsV.length;
  g.rect(0, 0, Wd, Hd, { fill: '#ffffff' });
  if (cond) { let x = lp; keys.forEach((k, gi) => { g.path([x, 18, x + 22, 18], { stroke: PAL[gi % PAL.length], lw: 3 }); g.text(k, x + 28, 18, { size: fsz * 0.95, base: 'middle', fill: '#111827' }); x += textW(k, fsz * 0.95, font) + 60; }); }
  rowsV.forEach((v, ri) => JOINTS.forEach((j, ci) => {
    const X = lp + ci * cw + (ci ? 18 : 0), Y = top + ri * rh, W = cw - 26, H = rh - fsz * 3.2;
    let sets = [];
    if (cond) keys.forEach((k, gi) => { const C = G0[k].map((q) => { const y = series(q.out, v, j); return y ? norm101(q.out, y) : null; }).filter(Boolean); if (!C.length) return; const m = new Float64Array(101), lo = new Float64Array(101), hi = new Float64Array(101); for (let p = 0; p <= 100; p++) { const a = C.map((y) => y[p]), mu = a.reduce((s, q) => s + q, 0) / a.length, sd = a.length > 1 ? Math.sqrt(a.reduce((s, q) => s + (q - mu) ** 2, 0) / (a.length - 1)) : 0; m[p] = mu; lo[p] = mu - sd; hi[p] = mu + sd; } sets.push({ y: m, lo, hi, c: PAL[gi % PAL.length], lw: 2 }); });
    else if (R) { const y = series(R, v, j); if (y) { sets.push({ y: norm101(R, y), c: '#111827', lw: 2 }); if (stat && v === 'M') sets.push({ y: norm101(R, series(R, 'Ms', j)), c: '#6b7280', lw: 1.3, dash: [6, 4] }); } }
    if (!sets.length) { g.text('needs pelvis or shoulder markers', X + 8, Y + H / 2, { size: fsz * 0.85, fill: '#6b7280' }); return; }
    const yr = padRange(range(sets.map((s) => ({ y: s.y, lo: s.lo, hi: s.hi })), 'y', true), 0.08);
    const ax = axes(g, X, Y + fsz * 1.4, W, H, [0, 100], yr, { zero: true, fs: fsz, xlab: ri === rowsV.length - 1 ? wLab(R) : '', ylab: ci === 0 ? (v === 'M' ? 'Moment' : v === 'P' ? 'Power' : 'Angle') + ' (' + unitOf(v) + ')' : '' });
    sets.forEach((s) => { if (s.lo) band(g, PCT, s.lo, s.hi, ax.sx, ax.sy, { fill: s.c, alpha: 0.18 }); });
    sets.forEach((s) => line(g, PCT, s.y, ax.sx, ax.sy, { stroke: s.c, lw: s.lw, dash: s.dash }));
    if (ri === 0) g.text(JN[j], X + W / 2, Y + fsz * 0.6, { size: fsz * 1.05, bold: true, anchor: 'middle', fill: '#111827' });
  }));
}
function renderFigure() {
  const el = $('figBox'), w = Math.max(600, el.clientWidth || 900), rowsN = $('fgRows').value.split(',').length, h = 70 + rowsN * 230;
  el.innerHTML = '<canvas></canvas>'; const cv = el.querySelector('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = w * dpr; cv.height = h * dpr; cv.style.width = '100%'; cv.style.maxWidth = w + 'px';
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); figureDraw(canvasG(ctx, FONTS[$('fgFont').value]), w, h, FONTS[$('fgFont').value], +$('fgSize').value);
  const cond = $('fgWhat').value === 'cond', t = cur(), R = t && t.out, v = $('fgRows').value;
  $('fgCap').value = 'Figure X. ' + (v.includes('ang') ? 'Joint angles, net' : 'Net') + ' joint moments' + (v.includes('P') ? ' and powers' : '') + ' at the ankle, knee and hip over ' + (R && R.mov === 'jump' ? (R.wname === 'landing' ? 'the landing (0% = touchdown, 100% = lowest point)' : 'the jump (0% = start of movement, 100% = take-off)') : R && R.mov === 'landing' ? R.wlong.replace('(', '(0% = ').replace(' to ', ', 100% = ') : 'stance (0% = foot contact, 100% = toe-off)') + (cond ? ', mean ± SD of the trials in each condition' : R ? ', ' + trialLabel(t) : '') + '. Moments are ' + (R && R.ext ? 'external (frontal plane: hip and knee abduction, ankle eversion positive)' : 'internal') + ' and normalised to body mass' + (A.set.units === 'kg' ? '' : ' (here shown in absolute units)') + '; plantarflexor and extensor moments, and power generation, are positive. Marker and force data were low-pass filtered at ' + A.set.fc + ' Hz (4th order zero-lag Butterworth), with ' + BSP[R ? R.bspUsed : A.set.bsp].name + ' segment parameters.' + ($('fgStatic').value === '1' ? ' Dashed lines: ground reaction force × moment arm only.' : '');
}
['fgRows', 'fgWhat', 'fgStatic', 'fgFont', 'fgSize'].forEach((id) => $(id).addEventListener('change', renderFigure));
$('fgPng').addEventListener('click', () => { const w = 1800, rowsN = $('fgRows').value.split(',').length, h = Math.round((70 + rowsN * 230) * w / 900); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d'); ctx.scale(2, 2); figureDraw(canvasG(ctx, FONTS[$('fgFont').value]), w / 2, h / 2, FONTS[$('fgFont').value], +$('fgSize').value); cv.toBlob((b) => download('joint_moments_figure.png', b)); });
$('fgSvg').addEventListener('click', () => { const w = 900, rowsN = $('fgRows').value.split(',').length, h = 70 + rowsN * 230, font = FONTS[$('fgFont').value], g = svgG(w, h, font, '#ffffff'); figureDraw(g, w, h, font, +$('fgSize').value); download('joint_moments_figure.svg', g.done(), 'image/svg+xml'); });

// ---------- export ----------
$('xCont').addEventListener('click', () => {
  const t = cur(), R = t && t.out; if (!R) return;
  const head = ['frame', 'time_s', 'percent_' + R.wname, 'phase', 'on_plate', 'GRF_forwards_N', 'GRF_vertical_N', 'COP_forwards_m'];
  JOINTS.forEach((j) => head.push(j + '_angle_deg', j + '_angular_velocity_deg_s', j + '_moment_Nm', j + '_moment_Nm_per_kg', j + '_moment_GRF_only_Nm', j + '_power_W', j + '_power_W_per_kg'));
  ['foot', 'shank', 'thigh'].forEach((s) => head.push(s + '_proximal_joint_force_x_N', s + '_proximal_joint_force_y_N'));
  const rows = [head];
  for (let i = 0; i < R.n; i++) {
    const r = [i, +R.t[i].toFixed(5), i >= R.c0 && i <= R.c1 ? +((i - R.c0) / (R.c1 - R.c0) * 100).toFixed(2) : '', R.mov === 'jump' ? whereAt(R, i) : (R.on[i] ? 'stance' : ''), R.on[i] ? 1 : 0, +R.grf.x[i].toFixed(2), +R.grf.y[i].toFixed(2), Number.isFinite(R.grf.cop[i]) ? +R.grf.cop[i].toFixed(4) : ''];
    JOINTS.forEach((j) => { const J = R.J[j]; r.push(J.ang ? +J.ang[i].toFixed(2) : '', J.w ? +(J.w[i] * 180 / Math.PI).toFixed(2) : '', +J.M[i].toFixed(3), +(J.M[i] / R.mass).toFixed(4), Number.isFinite(J.Mstatic[i]) ? +J.Mstatic[i].toFixed(3) : '', J.Pw ? +J.Pw[i].toFixed(3) : '', J.Pw ? +(J.Pw[i] / R.mass).toFixed(4) : ''); });
    ['foot', 'shank', 'thigh'].forEach((s) => r.push(+R.R[s].Fx[i].toFixed(2), +R.R[s].Fy[i].toFixed(2)));
    rows.push(r);
  }
  download(safe(trialLabel(t)) + '_joint_moments_continuous.csv', toCsv(rows));
});
function resCsv() { const t = cur(), R = t && t.out; if (!R) return; const rows = [['group', 'result', 'value', 'unit']]; results(R).forEach((r) => rows.push([r.grp, r.name, Number.isFinite(r.val) ? +r.val.toFixed(4) : '', r.unit])); download(safe(trialLabel(t)) + '_joint_moments_results.csv', toCsv(rows)); }
$('xRes').addEventListener('click', resCsv); $('resCsv').addEventListener('click', resCsv);
$('xProj').addEventListener('click', () => {
  const P = { app: 'Joint Moment Analysis', version: VERSION, set: A.set, cur: A.cur, trials: A.trials.map((t) => ({ name: t.name, labels: t.labels, map: t.map, ax: t.ax, fm: t.fm, copX: t.copX, copY: t.copY, sync: t.sync, kin: t.kin && { name: t.kin.name, text: t.kin.text }, frc: t.frc && { name: t.frc.name, text: t.frc.text } })) };
  download('joint_moments_project.json', JSON.stringify(P), 'application/json');
});
$('projIn').addEventListener('change', async function () {
  const f = this.files[0]; this.value = ''; if (!f) return;
  try {
    const P = JSON.parse(await f.text()); if (!P.trials) throw new Error('not a Joint Moment Analysis project');
    A.set = Object.assign({}, DEF, P.set); A.trials = P.trials.map((q) => { const t = Object.assign(newTrial(q.name), { labels: q.labels, ax: q.ax, fm: q.fm, copX: q.copX, copY: q.copY, sync: q.sync }); if (q.kin) t.kin = { name: q.kin.name, text: q.kin.text, P: parseKinematics(q.kin.text, q.kin.name) }; if (q.frc) t.frc = { name: q.frc.name, text: q.frc.text, P: parseForce(q.frc.text, q.frc.name) }; t.map = q.map || (t.kin ? guessRoles(Object.keys(t.kin.P.markers)) : null); return t; });
    A.cur = Math.min(P.cur || 0, A.trials.length - 1); processAll(); refreshAll(); status('Project opened: ' + A.trials.length + ' trial' + (A.trials.length > 1 ? 's' : '') + '.');
  } catch (e) { status('<span class="bad">Could not open that project file (' + esc(e.message) + ').</span>'); }
});

// ---------- go deeper: segment by segment ----------
function renderSegment() {
  const t = cur(), R = t && t.out, el = $('segBox'); if (!R) { el.innerHTML = '<p class="muted">Needs a trial with both files.</p>'; return; }
  const i = A.i, n2 = (v) => fx(v, 2), n1 = (v) => fx(v, 1), sg = (v, d) => (v < 0 ? '&minus;' + fx(-v, d) : fx(v, d));
  const vec = (x, y, d) => '(' + sg(x, d) + ', ' + sg(y, d) + ')';
  let h = '<p><strong>Frame ' + i + '</strong>, ' + fx(R.t[i], 3) + ' s, ' + whereAt(R, i) + (R.on[i] ? '' : ' (foot not on the plate: the ground force is zero)') + '. x forwards, y up, anticlockwise +. Forces in N, distances in m, moments in N&middot;m.</p><div class="segcols">';
  const order = ['foot', 'shank', 'thigh'], below = { foot: 'the ground (at the centre of pressure)', shank: 'the foot (at the ankle)', thigh: 'the shank (at the knee)' }, joint = { foot: 'ankle', shank: 'knee', thigh: 'hip' };
  let Fdx = R.on[i] ? R.grf.x[i] : 0, Fdy = R.on[i] ? R.grf.y[i] : 0, rdx = R.on[i] ? R.grf.cop[i] : NaN, rdy = R.grf.floor, Md = 0;
  order.forEach((s) => {
    const S = R.seg[s], Rs = R.R[s], cmx = S.cm.x[i], cmy = S.cm.y[i], ax = S.ax[i], ay = S.ay[i], al = S.al[i];
    const jt = joint[s], J = R.J[jt], dM = Rs.terms.distal[i], pM = Rs.terms.proximal[i], Ia = Rs.terms.inertia[i];
    h += '<div class="segcard"><h4>' + s.charAt(0).toUpperCase() + s.slice(1) + ' &rarr; ' + jt + '</h4>'
      + '<p class="small">m = ' + n2(S.m) + ' kg, I = ' + fx(S.I, 4) + ' kg&middot;m&sup2;, centre of mass ' + vec(cmx, cmy, 3) + ', a = ' + vec(ax, ay, 2) + ' m/s&sup2;, &alpha; = ' + n1(al) + ' rad/s&sup2;</p>'
      + '<p class="small">Force from ' + below[s] + ': F<sub>d</sub> = ' + vec(Fdx, Fdy, 1) + (s === 'foot' ? '' : ', moment M<sub>d</sub> = ' + sg(Md, 1)) + '</p>'
      + '<div class="eqs"><div>F<sub>p,x</sub> = m a<sub>x</sub> &minus; F<sub>d,x</sub> = ' + n2(S.m) + ' &times; ' + sg(ax, 2) + ' &minus; ' + sg(Fdx, 1) + ' = <b>' + sg(Rs.Fx[i], 1) + '</b></div>'
      + '<div>F<sub>p,y</sub> = m (a<sub>y</sub> + g) &minus; F<sub>d,y</sub> = ' + n2(S.m) + ' &times; (' + sg(ay, 2) + ' + 9.81) &minus; ' + sg(Fdy, 1) + ' = <b>' + sg(Rs.Fy[i], 1) + '</b></div>'
      + '<div>M<sub>p</sub> = I&alpha; &minus; (r<sub>d</sub> &minus; r<sub>cm</sub>) &times; F<sub>d</sub> &minus; (r<sub>p</sub> &minus; r<sub>cm</sub>) &times; F<sub>p</sub> &minus; M<sub>d</sub><br>= ' + sg(Ia, 2) + ' &minus; ' + (dM < 0 ? '(' + sg(dM, 1) + ')' : sg(dM, 1)) + ' &minus; ' + (pM < 0 ? '(' + sg(pM, 1) + ')' : sg(pM, 1)) + ' &minus; ' + (Md < 0 ? '(' + sg(Md, 1) + ')' : sg(Md, 1)) + ' = <b>' + sg(Rs.M[i], 1) + '</b></div></div>'
      + '<p class="small">Anticlockwise on the ' + s + ' = ' + (jt === 'knee' ? '<strong>extensor</strong>' : jt === 'ankle' ? '<strong>dorsiflexor</strong>' : '<strong>flexor</strong>') + ' at the ' + jt + '. So the ' + jt + ' moment is <b>' + sg(J.M[i], 1) + ' N&middot;m</b> (' + (J.M[i] >= 0 ? (jt === 'ankle' ? 'plantarflexor' : 'extensor') : (jt === 'ankle' ? 'dorsiflexor' : 'flexor')) + '), ' + sg(J.M[i] / R.mass, 2) + ' N&middot;m/kg. Inertia term I&alpha; is ' + fx(Math.abs(Ia) / Math.max(1e-9, Math.abs(Rs.M[i])) * 100, 0) + '% of the size of the answer.</p></div>';
    Fdx = -Rs.Fx[i]; Fdy = -Rs.Fy[i]; rdx = S.prox.x[i]; rdy = S.prox.y[i]; Md = -Rs.M[i];
  });
  h += '</div><p class="muted small">Newton&rsquo;s third law links the cards: the force and moment the foot feels at the ankle are equal and opposite to what the shank feels there, and so on up the leg. r<sub>d</sub> is where F<sub>d</sub> acts, r<sub>p</sub> the joint at the top of the segment.</p>';
  void rdx; void rdy; el.innerHTML = h;
}

// ---------- go deeper: filtering ----------
function renderFilter() {
  const t = cur(), R = t && t.out; if (!R || !t.pre) { $('flNote').innerHTML = '<p class="muted">Needs a trial with both files.</p>'; return; }
  const fcm = +$('flFc').value || A.set.fc, j = $('flJoint').value; $('flFcOut').textContent = fcm + ' Hz';
  const mass = R.mass, opts = { mass, bsp: R.bspUsed, thr: A.set.thr };
  const same = solve(t.pre.K, t.pre.Fo, Object.assign({}, opts, { fc: fcm })), raw = solve(t.pre.K, t.pre.Fo, Object.assign({}, opts, { fc: fcm, fcForce: 0 }));
  const el = $('flChart'), c = canvasIn(el, 300), g = canvasG(c.ctx, UI), s = kg(R);
  const mk = (Q) => norm101(R, Q.J[j].M.map((v) => v / s));
  const a = mk(same), b = mk(raw);
  const yr = padRange(range([{ y: a }, { y: b }], 'y'), 0.08), L = 64, T = 30, W = c.w - L - 14, H = c.h - T - 46;
  const ax = axes(g, L, T, W, H, [0, 100], yr, { grid: true, zero: true, xlab: wLab(R), ylab: JN[j] + ' moment (' + unitOf('M') + ')', fs: 12 });
  line(g, PCT, b, ax.sx, ax.sy, { stroke: '#dc2626', lw: 1.6 }); line(g, PCT, a, ax.sx, ax.sy, { stroke: '#111827', lw: 2.4 });
  g.path([L, 14, L + 18, 14], { stroke: '#111827', lw: 3 }); g.text('Markers and force both ' + fcm + ' Hz (matched)', L + 23, 14, { size: 12, base: 'middle', bold: true, fill: '#1f2a33' });
  const x2 = L + 50 + textW('Markers and force both ' + fcm + ' Hz (matched)', 12, UI, true); g.path([x2, 14, x2 + 18, 14], { stroke: '#dc2626', lw: 3 }); g.text('Markers ' + fcm + ' Hz, force not filtered', x2 + 23, 14, { size: 12, base: 'middle', bold: true, fill: '#1f2a33' });
  const d = a.map((v, k) => Math.abs(v - b[k])), dmax = Math.max(...d.slice(0, 21)), at = d.indexOf(dmax);
  $('flNote').innerHTML = (R.mov === 'jump' && R.wname !== 'landing' ? '<div class="tip"><p>There is no impact in the push of a jump, so the two lines differ little. Choose <strong>Landing</strong> in 2 &middot; Events to see the artefact the impact causes.</p></div>' : '') + '<div class="tip"><p><strong>Look at the first 20% of ' + R.wname + '.</strong> With the force unfiltered, the impact as the foot lands is kept in the force but smoothed out of the marker accelerations, so the two no longer describe the same motion. The difference is ' + fx(dmax, 2) + ' ' + unitOf('M') + ' at ' + at + '% of ' + R.wname + ' here, and it is an artefact, not a real moment. Change the markers&rsquo; cut-off: lower smooths more but rounds off real changes; higher keeps more detail and more noise. Whatever you choose, use the same for the force and report it.</p></div>';
}
$('flFc').addEventListener('input', renderFilter); $('flJoint').addEventListener('change', renderFilter);

// ---------- tabs and refresh ----------
document.querySelectorAll('.tab[data-t]').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.t)));
function showTab(k) {
  A.tab = k;
  document.querySelectorAll('.tab[data-t]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.t === k)));
  document.querySelectorAll('.pane[data-p]').forEach((p) => p.classList.toggle('hide', p.dataset.p !== k));
  renderTab();
}
function renderTab() {
  const k = A.tab;
  if (k === 'setup') renderSetup(); else if (k === 'events') renderEvents(); else if (k === 'results') renderResults(); else if (k === 'compare') renderCompare(); else if (k === 'figure') renderFigure(); else if (k === 'segment') renderSegment();
  else if (k === 'filter') { if (!$('flFc').value || +$('flFc').dataset.set !== 1) { $('flFc').value = A.set.fc; $('flFc').dataset.set = 1; } renderFilter(); }
}
function refreshAll() {
  const t = cur(), R = t && t.out;
  JOINTS = R && R.joints ? R.joints : LEG;
  renderSession(); renderTrialBar();
  $('empty').classList.toggle('hide', !!(t));
  $('viewWrap').classList.toggle('hide', !R);
  $('trialName').textContent = t ? '(' + trialLabel(t) + ')' : '';
  $('warnBox').innerHTML = t && t.info && t.info.warn && t.info.warn.length ? '<div class="warn">' + t.info.warn.map((w) => '<p>&#9888; ' + w + '</p>').join('') + '</div>' : '';
  if (R) { $('scrub').max = String(R.n - 1); if (A.i > R.n - 1 || A.i < 0) A.i = R.c0; drawMain(); keyStats(); }
  else { $('readout').innerHTML = ''; $('keyStats').innerHTML = ''; if (t && t.err) status('<span class="bad">' + esc(t.err) + '</span>'); }
  renderTab();
}
// play / scrub
let raf = 0, last = 0;
$('scrub').addEventListener('input', function () { A.i = +this.value; A.pinned = true; drawCursor(); });
$('play').addEventListener('click', () => {
  const R = cur() && cur().out; if (!R) return;
  if (A.playing) { A.playing = false; cancelAnimationFrame(raf); $('play').innerHTML = '&#9654; Play'; return; }
  A.playing = true; $('play').innerHTML = '&#10073;&#10073; Pause'; last = performance.now();
  const [w0, w1] = mainFr ? [mainFr.w0, mainFr.w1] : [R.c0, R.c1]; if (A.i >= w1 || A.i < w0) A.i = w0;
  let acc = A.i;
  const step = (now) => { if (!A.playing) return; acc += (now - last) / 1000 * R.K.fs * +$('speed').value; last = now; if (acc > w1) acc = w0; A.i = Math.round(acc); drawCursor(); raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step);
});
// cite
$('citeBtn').addEventListener('click', () => {
  const v = VERSION.split('.').slice(0, 2).join('.'), url = 'https://tommyebright.github.io/joint-analyser/', today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  $('citeApa').textContent = 'Bright, T. E. (2026). Joint Moment Analysis (Version ' + v + ') [Computer software]. Plymouth Marjon University. ' + url;
  $('citeHarvard').textContent = 'Bright, T.E. (2026) Joint Moment Analysis (Version ' + v + ') [Computer program]. Plymouth Marjon University. Available at: ' + url + ' (Accessed: ' + today + ').';
  $('citeBib').textContent = '@software{bright_joint_moment_analysis_2026,\n  author = {Bright, Thomas E.},\n  title = {Joint Moment Analysis},\n  version = {' + v + '},\n  year = {2026},\n  publisher = {Plymouth Marjon University},\n  url = {' + url + '}\n}';
  $('citeDlg').showModal();
});
$('citeClose').addEventListener('click', () => $('citeDlg').close());
document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => { navigator.clipboard.writeText($(b.dataset.copy).textContent).then(() => { b.textContent = 'Copied'; }, () => {}); }));
window.addEventListener('resize', () => { if (cur() && cur().out) { drawMain(); if (A.tab === 'results') renderResults(); if (A.tab === 'compare') renderCompare(); if (A.tab === 'filter') renderFilter(); } });
$('ver').textContent = 'v' + VERSION; $('verFoot').textContent = VERSION;
hookMain(); refreshAll();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.__JMA = A; window.__JMAres = (R) => results(R).map((r) => ({ grp: r.grp, name: r.name, val: r.val, unit: r.unit }));
// Arriving from Kinematic Analysis ("Open in Joint Moment Analysis"): its marker coordinates and force file are waiting in
// this site's browser storage. Load them as a new trial, then clear them.
function idbTake(key) {
  return new Promise((res) => {
    let rq; try { rq = indexedDB.open('marjon-handoff', 1); } catch (e) { res(null); return; }
    rq.onupgradeneeded = () => rq.result.createObjectStore('h');
    rq.onerror = () => res(null);
    rq.onsuccess = () => { const db = rq.result, tx = db.transaction('h', 'readwrite'), st = tx.objectStore('h'), g = st.get(key); g.onsuccess = () => { st.delete(key); }; tx.oncomplete = () => { db.close(); res(g.result || null); }; tx.onerror = () => { db.close(); res(null); }; };
  });
}
(async () => {
  if (new URLSearchParams(location.search).get('from') !== 'kinematic') return;
  history.replaceState(null, '', location.pathname);
  const h = await idbTake('jma');
  if (!h || Date.now() - h.at > 10 * 60 * 1000) { status('<span class="bad">Nothing was waiting from Kinematic Analysis (it is only kept for 10 minutes). Send it again, or add the files here.</span>'); return; }
  try {
    const t = addFile(h.kinText, h.kinName); if (h.frcText) addFile(h.frcText, h.frcName);
    if (h.labels) t.labels = Object.assign({ athlete: '', condition: '', trial: '' }, h.labels);
    A.cur = A.trials.indexOf(t); processAll(); refreshAll(); showTab('setup');
    status('From Kinematic Analysis: <strong>' + esc(h.kinName) + '</strong>' + (h.frcText ? ' and its force file' + (t.kin.P.syncOffset !== null && t.kin.P.syncOffset !== undefined ? ', lined up as you did there' : ' (not lined up yet: do it in Setup)') : ' (add the force file with Add files)') + '. Now check Setup: body mass, which plate the filmed foot was on, and where the plate is in the video&rsquo;s coordinates.');
  } catch (e) { status('<span class="bad">Could not read what Kinematic Analysis sent (' + esc(e.message) + ').</span>'); }
})();
