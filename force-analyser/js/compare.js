// Compare trials: pick trials, put them in groups (participant, condition, left vs right...), draw them on one graph
// (every trial, group means, mean ± SD) between any two events, then a table of results with group means and session exports.
import { A, $, esc, download, trialLabel, persist } from './state.js?v=2.10.0';
import { buildData } from './parse.js?v=2.10.0';
import { analyse, JUMP_SHORT, eventUnion, eventIndexAny } from './analyse.js?v=2.10.0';
import { drawCompare, saveCompare, sendToFigure } from './figbuild.js?v=2.10.0';
import { computeVars, display } from './vars.js?v=2.10.0';
import { meanSD, resample } from './maths.js?v=2.10.0';
import { toCsv, plain } from './results.js?v=2.10.0';
import { analyseGeneric, TYPE_SHORT } from './generic.js?v=2.10.0';

const PAL = ['#2563eb', '#be185d', '#0f766e', '#d97706', '#7c3aed', '#0891b2', '#65a30d', '#dc2626', '#475569', '#c026d3'];
const DEFAULT = { slj: ['vh', 'tov', 'toang', 'himp', 'hpf', 'ptot'], walk: ['w0_ct', 'w0_p1', 'w0_p2', 'w0_lr', 'w0_pimp', 'w0_bimp'], run: ['w0_ct', 'w0_act', 'w0_imp', 'w0_lr'], land: ['w0_pk', 'w0_tp', 'w0_lr', 'w0_tts'], iso: ['w0_pk', 'w0_npk', 'w0_rpk', 'w0_f100', 'w0_f200', 'w0_rfd100', 'w0_pret'], any: ['w0_dur', 'w0_pk', 'w0_mean', 'w0_imp'], cmj: ['jh_tov', 'jh_ft', 'ttt', 'rsimod', 'depth', 'prop_imp', 'pp'], sj: ['jh_tov', 'jh_ft', 'prop_mf', 'prop_imp', 'pp', 'rfd100'], dj: ['rsi', 'gct', 'jh_ft', 'jh_tov', 'vtd', 'brk_pf'], hop: ['rsi105', 'ct5', 'ft5', 'jh5', 'rsi_best', 'rsi_all'], res: ['brk_pfnet', 'brk_rel', 'tpf', 'rfd_avg', 'prfd', 'rfd50', 'vmin', 'depth', 'brk_t', 'brk_imp'] };
const cache = new Map();
let chosen = null, chosenFor = null, data = null, cdata = [], fam = 'jump', evKinds = ['cmj'], groupTouched = false, show = 'all', R0 = null;
const pick = {}; // trial id -> ticked or not (every trial is ticked until the student unticks it)
const isJump = (t) => !t.set.type || t.set.type === 'jump';
const kind = (t) => (isJump(t) ? t.set.jump : t.set.type), nm = (k) => TYPE_SHORT[k] || JUMP_SHORT[k] || k;
const ticked = (t) => pick[t.id] !== false;

function key(t) { return t.id + '|' + JSON.stringify(t.set) + '|' + JSON.stringify(t.map) + '|' + t.fs; }
export function analyseTrial(t) {
  const k = key(t); if (cache.has(k)) return cache.get(k);
  let out;
  try { const D = buildData(t.P, t.map, t.fs); const gen = t.set.type && t.set.type !== 'jump'; const R = gen ? analyseGeneric(D, t.set, t.set.axes || A.axes) : analyse(D, t.set); out = { D, R, V: R.ok ? (gen ? R.V : computeVars(R, t.set)) : [] }; }
  catch (e) { out = { R: { ok: false, error: e.message }, V: [] }; }
  cache.set(k, out); if (cache.size > 200) cache.delete(cache.keys().next().value);
  return out;
}
function groupOf(t) {
  const g = $('cmpGroup').value, L = t.labels;
  if (g === 'trial') return trialLabel(t);
  if (g === 'all') return 'All trials';
  if (g === 'own') return L.group || '(no group)';
  if (g === 'type') return nm(kind(t));
  if (g === 'typeath') return nm(kind(t)) + ' · ' + (L.athlete || '(no participant)');
  if (g === 'athlete') return L.athlete || '(no participant)';
  if (g === 'condition') return L.condition || '(no condition)';
  return (L.athlete || '(no participant)') + ' · ' + (L.condition || '(no condition)');
}
const GROUPS = [['trial', 'Each trial on its own'], ['all', 'All together (one mean)'], ['own', 'My own groups (e.g. left vs right)'], ['athlete', 'Participant'], ['condition', 'Condition'], ['both', 'Participant and condition'], ['type', 'Trial type (e.g. CMJ vs SJ)'], ['typeath', 'Trial type and participant']];
const SHOW = [['each', 'Every trial'], ['mean', 'Group means'], ['meansd', 'Group means ± SD'], ['all', 'Every trial + group mean ± SD']];
// a group from the file name or labels: left or right (L/R, lft/rgt, dominant...), else the condition
function guessGroup(t) {
  const s = ' ' + (t.name || '').replace(/\.[^.]+$/, '') + ' ' + (t.labels.condition || '') + ' ';
  if (/(^|[^a-z])(left|lft|lt|l)(?=[^a-z]|$)/i.test(s)) return 'Left';
  if (/(^|[^a-z])(right|rgt|rt|r)(?=[^a-z]|$)/i.test(s)) return 'Right';
  if (/non.?dom/i.test(s)) return 'Non-dominant';
  if (/(^|[^a-z])dom/i.test(s)) return 'Dominant';
  return t.labels.condition || '';
}
// sensible grouping until the student chooses one
function autoGroup(T) {
  const uniq = (f) => new Set(T.map(f)).size;
  if (T.some((t) => t.labels.group)) return 'own';
  if (uniq(kind) > 1) return 'type';
  if (uniq((t) => t.labels.condition || '') > 1) return uniq((t) => t.labels.athlete || '') > 1 ? 'both' : 'condition';
  if (uniq((t) => t.labels.athlete || '') > 1) return 'athlete';
  return 'all';
}
const chipsOf = (attr, list, cur) => list.map(([k, l]) => '<button type="button" class="chip' + (k === cur ? ' active' : '') + '" ' + attr + '="' + k + '" aria-pressed="' + (k === cur) + '">' + l + '</button>').join('');

function ownEditor(T) {
  const el = $('cmpOwn'), on = $('cmpGroup').value === 'own';
  el.classList.toggle('hide', !on); if (!on) return;
  const names = [...new Set(T.map((t) => t.labels.group).filter(Boolean))];
  el.innerHTML = '<p class="small" style="margin:0 0 .3rem"><strong>Type a group name for each trial.</strong> Trials with the same name go together, e.g. <em>Left</em> for the three left-leg jumps and <em>Right</em> for the three right-leg ones.</p>'
    + '<div class="row tight"><span class="muted small">Fill in from:</span><button type="button" class="btn small ghost" data-gf="guess">File names (left / right) or condition</button><button type="button" class="btn small ghost" data-gf="condition">Condition</button><button type="button" class="btn small ghost" data-gf="athlete">Participant</button><button type="button" class="btn small ghost" data-gf="clear">Clear</button></div>'
    + '<datalist id="cmpGroupNames">' + names.concat(['Left', 'Right'].filter((x) => !names.includes(x))).map((n) => '<option value="' + esc(n) + '">').join('') + '</datalist>'
    + '<div class="owngrid">' + T.map((t) => '<span class="tn" title="' + esc(t.name) + '">' + esc(trialLabel(t)) + ' <span class="muted">(' + esc(nm(kind(t))) + ')</span></span><input type="text" class="mini" list="cmpGroupNames" data-og="' + t.id + '" value="' + esc(t.labels.group || '') + '" placeholder="group name" aria-label="Group for ' + esc(trialLabel(t)) + '">').join('') + '</div>';
  el.querySelectorAll('[data-og]').forEach((i) => i.addEventListener('change', function () { const t = T.find((x) => x.id === this.getAttribute('data-og')); t.labels.group = this.value.trim(); persist(); renderCompare(); }));
  el.querySelectorAll('[data-gf]').forEach((b) => b.addEventListener('click', () => { const k = b.getAttribute('data-gf'); T.forEach((t) => { t.labels.group = k === 'clear' ? '' : k === 'guess' ? guessGroup(t) : (t.labels[k] || ''); }); persist(); renderCompare(); }));
}

// presets for the part of the jump to draw (only those whose events every ticked jump type has)
const PRESETS = [['onset', 'to', 'Start of movement to take-off'], ['vmin', 'to', 'Braking and propulsion'], ['zero', 'to', 'Propulsion only'], ['onset', 'le', 'Whole jump, including landing'], ['ld', 'le', 'Landing'], ['onset', 'end', 'Start of movement to force settled'], ['minF', 'pkF', 'Lowest force to peak force'], ['vmin', 'zero', 'Braking'], ['ld', 'end', 'All the hops']];
function presets() {
  const ks = evList().map((x) => x[0]), cur = evSel(), dj = evKinds.length === 1 && evKinds[0] === 'dj';
  $('cmpPresets').innerHTML = PRESETS.filter(([a, b]) => ks.includes(a) && ks.includes(b)).map(([a, b, l]) => {
    const hop = evKinds.includes('hop'), res = evKinds.includes('res');
    if ((a === 'minF' || (a === 'vmin' && b === 'zero')) && !res) return '';
    const lab = dj && a === 'onset' ? (b === 'to' ? 'Touchdown to take-off (contact)' : 'Touchdown to end of landing') : hop && b === 'end' ? (a === 'onset' ? 'The whole test (start to the last hop take-off)' : 'All the hops (landing from the first jump to the last take-off)') : hop && a === 'onset' && b === 'to' ? 'The first jump (start to take-off)' : l;
    const act = cur[0] === a && cur[1] === b;
    return '<button type="button" class="chip' + (act ? ' active' : '') + '" data-pre="' + a + '|' + b + '">' + lab + '</button>';
  }).join('');
  $('cmpPresets').querySelectorAll('[data-pre]').forEach((b) => b.addEventListener('click', () => { const [x, y] = b.getAttribute('data-pre').split('|'); $('cmpFrom').value = x; $('cmpTo').value = y; renderCompare(); }));
}
function timeChips() {
  const gen = fam === 'gen', [a, b] = gen ? ['the start of the first window', 'the end of the first window'] : evNames(), cur = $('cmpAlign').value;
  const L = [['from', 'Seconds, 0 s at ' + a], ['to', 'Seconds, 0 s at ' + b], ['norm', 'Time-normalised (0–100%)']];
  $('cmpTimeChips').innerHTML = chipsOf('data-ta', L, cur);
  $('cmpTimeChips').querySelectorAll('[data-ta]').forEach((x) => x.addEventListener('click', () => { $('cmpAlign').value = x.getAttribute('data-ta'); renderCompare(); }));
  $('cmpPad').classList.toggle('hide', cur === 'norm');
}
export function renderCompare() {
  const msg = $('cmpMsg'), body = $('cmpBody'), all0 = A.session.trials;
  // any trials can be compared (e.g. a CMJ against an SJ, or left against right); the student ticks the ones they want
  const kindsAll = [...new Set(all0.map(kind))];
  $('cmpKinds').innerHTML = kindsAll.length > 1 ? '<span class="muted">Tick all:</span>' + kindsAll.map((k) => '<button type="button" class="btn small ghost" data-kall="' + k + '">' + esc(nm(k)) + '</button>').join('') + '<button type="button" class="btn small ghost" data-kall="*">Every trial</button><button type="button" class="btn small ghost" data-kall="-">None</button>' : '';
  $('cmpPick').innerHTML = all0.map((t) => '<button type="button" class="chip' + (ticked(t) ? ' active' : '') + '" data-tp="' + t.id + '">' + esc(trialLabel(t)) + (kindsAll.length > 1 ? ' (' + esc(nm(kind(t))) + ')' : '') + '</button>').join('');
  $('cmpKinds').querySelectorAll('[data-kall]').forEach((b) => b.addEventListener('click', () => { const k = b.getAttribute('data-kall'); all0.forEach((t) => { pick[t.id] = k === '*' || kind(t) === k; }); renderCompare(); }));
  $('cmpPick').querySelectorAll('[data-tp]').forEach((b) => b.addEventListener('click', () => { const id = b.getAttribute('data-tp'); pick[id] = !ticked(all0.find((t) => t.id === id)); renderCompare(); }));
  const T = all0.filter(ticked), kinds = [...new Set(T.map(kind))], mixed = kinds.length > 1;
  if (T.length < 2) { msg.innerHTML = (all0.length > 1 ? 'Tick two or more trials to compare them. ' : 'Add two or more trials to compare them (e.g. three left-leg and three right-leg jumps, several trials from one participant, or a CMJ and a squat jump). ') + 'Labelling each trial with a participant and condition in the session table at the top makes grouping quicker.'; body.classList.add('hide'); data = null; return; }
  msg.innerHTML = '';
  if (!groupTouched) $('cmpGroup').value = autoGroup(T);
  const gv = $('cmpGroup').value;
  $('cmpGroupChips').innerHTML = chipsOf('data-gb', GROUPS.filter(([k]) => mixed || (k !== 'type' && k !== 'typeath')), gv);
  $('cmpGroupChips').querySelectorAll('[data-gb]').forEach((b) => b.addEventListener('click', () => {
    const k = b.getAttribute('data-gb'); groupTouched = true; $('cmpGroup').value = k;
    if (k === 'own' && !T.some((t) => t.labels.group)) { T.forEach((t) => { t.labels.group = guessGroup(t); }); persist(); }
    renderCompare();
  }));
  ownEditor(T);
  if (mixed && gv !== 'type' && gv !== 'typeath' && gv !== 'own' && gv !== 'trial') msg.innerHTML = '<p class="muted">These trials are different types (' + kinds.map(nm).join(', ') + '). Group by <strong>Trial type</strong> so each type gets its own mean &plusmn; SD.</p>';
  body.classList.remove('hide');
  data = T.map((t) => Object.assign({ t, g: groupOf(t) }, analyseTrial(t)));
  // curves: jumps line up at their events; other data (walking, isometrics...) at their first window. The two cannot share one time axis.
  const curJ = A.S ? isJump(A.S) : true, hasJ = data.some((d) => isJump(d.t)), hasG = data.some((d) => !isJump(d.t));
  fam = (curJ ? hasJ : !hasG) ? 'jump' : 'gen';
  cdata = data.filter((d) => isJump(d.t) === (fam === 'jump'));
  const gen = fam === 'gen';
  evKinds = gen ? [] : [...new Set(cdata.map((d) => d.t.set.jump))];
  $('cmpEvBox').classList.toggle('hide', gen);
  if (!gen) { fillEvents(); presets(); }
  [...$('cmpVar').options].forEach((o) => { o.hidden = gen && o.value !== 'F'; }); if (gen) $('cmpVar').value = 'F';
  $('cmpUnits').value = A.units; $('cmpUnits').disabled = $('units').disabled;
  $('cmpShow').innerHTML = chipsOf('data-sh', SHOW.map(([k, l]) => [k, gv === 'trial' || gv === 'all' ? l.replace('Group means', 'Mean').replace('group mean', 'mean') : l]), show);
  $('cmpShow').querySelectorAll('[data-sh]').forEach((b) => b.addEventListener('click', () => { show = b.getAttribute('data-sh'); drawGraph(); $('cmpShow').querySelectorAll('[data-sh]').forEach((x) => { const a = x === b; x.classList.toggle('active', a); x.setAttribute('aria-pressed', a); }); }));
  timeChips();
  const kk = kinds.join(',');
  if (chosenFor !== kk) { chosen = null; chosenFor = kk; }
  // metric chips
  const all = [];
  data.forEach((d) => d.V.forEach((v) => { if (!(v.level > A.level) && !v.hop && !all.find((x) => x.key === v.key)) all.push(v); })); // each hop's own values are in the session CSV
  if (!chosen) chosen = new Set(kinds.flatMap((k) => DEFAULT[k] || []).concat(kinds.some((k) => DEFAULT[k]) ? [] : DEFAULT.cmj));
  $('cmpMetrics').innerHTML = all.map((v) => '<button type="button" class="chip' + (chosen.has(v.key) ? ' active' : '') + '" data-m="' + v.key + '">' + (v.short || v.name) + '</button>').join('');
  $('cmpMetrics').querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { const k = b.getAttribute('data-m'); if (chosen.has(k)) chosen.delete(k); else chosen.add(k); renderCompare(); }));
  if (!all.some((v) => chosen.has(v.key))) chosen = new Set(all.filter((v) => v.key1).slice(0, 5).map((v) => v.key));
  const cols = all.filter((v) => chosen.has(v.key));
  // table
  const groups = [...new Set(data.map((d) => d.g))];
  let h = '<table><thead><tr><th>Trial</th>' + (mixed ? '<th>Type</th>' : '') + '<th>Group</th>' + cols.map((c) => { const d = display(c.type, c.value, A.units, data[0].R.ok ? data[0].R : { m: 1, BW: 1 }); return '<th>' + (c.short || c.name) + (d.unit ? ' <span class="muted">(' + d.unit + ')</span>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>';
  groups.forEach((g, gi) => {
    const rows = data.filter((d) => d.g === g);
    rows.forEach((d) => {
      h += '<tr><td>' + esc(trialLabel(d.t)) + (d.R.ok ? '' : ' <span class="bad">(' + esc(d.R.error || 'error') + ')</span>') + '</td>' + (mixed ? '<td>' + esc(nm(kind(d.t))) + '</td>' : '') + '<td><span class="swatch" style="background:' + PAL[gi % PAL.length] + '"></span>' + esc(g) + '</td>'
        + cols.map((c) => { const v = d.V.find((x) => x.key === c.key); return '<td class="num">' + (v ? display(v.type, v.value, A.units, d.R).val : '') + '</td>'; }).join('') + '</tr>';
    });
    if (rows.length > 1) {
      h += '<tr class="grp"><td colspan="' + (mixed ? 3 : 2) + '"><strong>' + esc(g) + ': mean &plusmn; SD</strong> (n = ' + rows.length + ')</td>' + cols.map((c) => {
        const vals = rows.map((d) => { const v = d.V.find((x) => x.key === c.key); return v ? display(v.type, v.value, A.units, d.R).num : NaN; });
        const s = meanSD(vals); const dp = (display(c.type, c.value, A.units, rows[0].R).val.split('.')[1] || '').length;
        return '<td class="num"><strong>' + (s.n ? s.m.toFixed(dp) + (s.n > 1 ? ' &plusmn; ' + s.s.toFixed(dp) : '') : '') + '</strong></td>';
      }).join('') + '</tr>';
    }
  });
  $('cmpTab').innerHTML = h + '</tbody></table>';
  drawGraph();
}

// ---------- the graph: drawn by the figure builder, so the preview is exactly what is saved ----------
const COLBY = { trial: 'trial', all: 'all', own: 'own', athlete: 'athlete', condition: 'condition', both: 'both', type: 'jump', typeath: 'typeath' };
function figOver() {
  const mode = $('cmpAlign').value, e = evSel(), trials = {};
  A.session.trials.forEach((t) => { trials[t.id] = cdata.some((d) => d.t === t); });
  const num = (id, d) => { const v = parseFloat($(id).value); return v >= 0 ? v : d; };
  return { sig: $('cmpVar').value, sig2: 'none', gsig: 'tot', gsig2: 'none', from: e[0], to: e[1], gfrom: '', gto: '', tmode: mode === 'norm' ? 'norm' : 'raw', anchor: mode === 'from' ? 'from' : 'to', ganchor: mode === 'to' ? 'to' : 'from',
    pre: num('cmpPre', 0.1), post: num('cmpPost', 0.05), colourBy: COLBY[$('cmpGroup').value] || 'trial', units: A.units, trials,
    on: { each: show === 'each' || show === 'all', mean: show !== 'each', sd: show === 'meansd' || show === 'all' } };
}
function drawGraph() {
  if (!data) return;
  const r = cdata.find((d) => d.R.ok); R0 = r ? r.R : null;
  $('cmpFigMsg').innerHTML = R0 ? drawCompare($('cmpCv'), figOver(), R0) : '<span class="bad">None of these trials could be analysed.</span>';
  info();
}
function info() {
  const off = data.length - cdata.length, offTxt = off ? ' ' + off + ' ticked trial' + (off > 1 ? 's are' : ' is') + ' in the table but not the graph: ' + (fam === 'gen' ? 'jumps' : 'walking, isometric and other non-jump trials') + ' cannot share a time axis with ' + (fam === 'gen' ? 'these trials' : 'jumps') + '.' : '';
  const norm = $('cmpAlign').value === 'norm';
  if (fam === 'gen') { $('cmpNormInfo').textContent = 'The first window of each trial (e.g. its first contact), ' + (norm ? 'stretched or squashed to 0–100% (101 points) so trials of different lengths can be averaged point by point.' : 'in seconds.') + offTxt; return; }
  const [nA, nB] = evNames();
  $('cmpNormInfo').textContent = (norm
    ? 'Each trial from ' + nA + ' to ' + nB + ' is stretched or squashed to 0–100% (101 points), so trials of different lengths can be averaged point by point.'
    : 'Each trial from ' + nA + ' to ' + nB + ' in seconds, lined up so that ' + ($('cmpAlign').value === 'from' ? nA : nB) + ' is at 0 s. Means and SDs are drawn only where every trial in the group has data.') + offTxt;
}

// ---------- curves ----------
function curveOf(d, v) {
  const R = d.R; if (!R.ok) return null;
  if (R.generic) {
    const w = R.windows[0]; if (!w) return null;
    const c = R.ch.find((x) => x.id === w.ch) || R.ch[0], k = R.BW > 0 ? (A.units === 'Nkg' ? R.m : A.units === 'BW' ? R.BW : 1) : 1;
    return { a: w.i0, b: w.i1, align: w.i0, y: (i) => c.y[i] / k, fs: R.fs, R };
  }
  const k = v === 'F' ? (A.units === 'Nkg' ? R.m : A.units === 'BW' ? R.BW : 1) : v === 'P' ? (A.units === 'N' ? 1 : R.m) : v === 's' ? 0.01 : 1;
  const src = { F: R.F, a: R.a, v: R.v, s: R.s, P: R.P }[v];
  const ev = evSel(), a = eventIndexAny(R, ev[0]), b = eventIndexAny(R, ev[1]);
  if (a < 0 || b <= a) return null;
  return { a, b, align: $('cmpAlign').value === 'from' ? a : b, y: (i) => src[i] / k, fs: R.fs, R };
}
// the two events chosen for the curves (defaults: start of movement, or touchdown, to take-off), from the events of every jump type shown
const evList = () => eventUnion(evKinds.length ? evKinds : ['cmj']);
function evSel() {
  const ch = evList().map((x) => x[0]), f = $('cmpFrom').value, t = $('cmpTo').value;
  const tDef = evKinds.length && evKinds.every((k) => k === 'res' || k === 'hop') ? 'end' : ch.includes('to') ? 'to' : ch[ch.length - 1];
  return [ch.includes(f) ? f : ch.includes('onset') ? 'onset' : ch[0], ch.includes(t) ? t : tDef];
}
function fillEvents() {
  const ch = evList(), keep = evSel();
  ['cmpFrom', 'cmpTo'].forEach((id, j) => { $(id).innerHTML = ch.map(([k, l]) => '<option value="' + k + '"' + (k === keep[j] ? ' selected' : '') + '>' + l + '</option>').join(''); });
}
function evNames() { const ch = Object.fromEntries(evList()); return evSel().map((k) => (ch[k] || '').replace(/ \(.*\)$/, '').toLowerCase()); }

// ---------- exports ----------
function nmOf(t) { return t.set.type && t.set.type !== 'jump' ? TYPE_SHORT[t.set.type] : JUMP_SHORT[t.set.jump]; }
function sessionCsv() {
  const lay = $('cmpLayout').value;
  const keys = []; data.forEach((d) => d.V.forEach((v) => { if (!keys.find((k) => k.key === v.key)) keys.push(v); }));
  if (lay === 'wide') {
    const head = ['participant', 'condition', 'group', 'trial', 'file', 'type'].concat(keys.map((k) => plain(k.short || k.name) + (display(k.type, 1, A.units, { m: 1, BW: 1 }).unit ? ' (' + plain(display(k.type, 1, A.units, { m: 1, BW: 1 }).unit) + ')' : '')));
    const rows = [head];
    data.forEach((d) => rows.push([d.t.labels.athlete, d.t.labels.condition, d.g, d.t.labels.trial, d.t.name, nmOf(d.t)].concat(keys.map((k) => { const v = d.V.find((x) => x.key === k.key); return v ? display(v.type, v.value, A.units, d.R).val.replace('&ndash;', '') : ''; }))));
    return toCsv(rows);
  }
  const rows = [['participant', 'condition', 'group', 'trial', 'file', 'type', 'variable_group', 'variable', 'value', 'units']];
  data.forEach((d) => d.V.forEach((v) => { const x = display(v.type, v.value, A.units, d.R); rows.push([d.t.labels.athlete, d.t.labels.condition, d.g, d.t.labels.trial, d.t.name, nmOf(d.t), plain(v.group), plain(v.name), x.val.replace('&ndash;', ''), plain(x.unit)]); }));
  return toCsv(rows);
}
function normCsv() {
  if (fam === 'gen') {
    const rows = [['participant', 'condition', 'group', 'trial', 'file', 'type', 'window', 'percent', 'force_' + A.units]];
    cdata.forEach((d) => { const c = d.R.ok && curveOf(d, 'F'); if (!c) return; const n = c.b - c.a; if (n < 2) return; for (let j = 0; j <= 100; j++) { const x = c.a + n * j / 100, i = Math.floor(x), f = x - i; rows.push([d.t.labels.athlete, d.t.labels.condition, d.g, d.t.labels.trial, d.t.name, nmOf(d.t), d.R.windows[0].name, j, (c.y(i) + (c.y(Math.min(d.R.n - 1, i + 1)) - c.y(i)) * f).toFixed(3)]); } });
    return toCsv(rows);
  }
  const e0 = evSel();
  const rows = [['participant', 'condition', 'group', 'trial', 'file', 'type', 'percent_' + e0[0] + '_to_' + e0[1], 'force_' + A.units, 'velocity_m_s', 'displacement_cm', 'power_' + (A.units === 'N' ? 'W' : 'W_kg')]];
  cdata.forEach((d) => {
    if (!d.R.ok) return;
    if (!curveOf(d, 'F')) return;
    const ys = ['F', 'v', 's', 'P'].map((v) => { const c = curveOf(d, v); const n = c.b - c.a, x = [], y = []; for (let i = c.a; i <= c.b; i++) { x.push((i - c.a) / n * 100); y.push(c.y(i)); } return resample(x, y, Array.from({ length: 101 }, (_, j) => j)); });
    for (let j = 0; j <= 100; j++) rows.push([d.t.labels.athlete, d.t.labels.condition, d.g, d.t.labels.trial, d.t.name, nmOf(d.t), j, ys[0][j].toFixed(3), ys[1][j].toFixed(4), ys[2][j].toFixed(2), ys[3][j].toFixed(2)]);
  });
  return toCsv(rows);
}

export function initCompare() {
  ['cmpVar', 'cmpFrom', 'cmpTo'].forEach((id) => $(id).addEventListener('change', renderCompare));
  ['cmpPre', 'cmpPost'].forEach((id) => $(id).addEventListener('change', drawGraph));
  $('cmpUnits').addEventListener('change', function () { const u = $('units'); u.value = this.value; u.dispatchEvent(new Event('change')); renderCompare(); });
  $('cmpPng').addEventListener('click', () => { if (data && R0) saveCompare('png', figOver(), R0); });
  $('cmpSvg').addEventListener('click', () => { if (data && R0) saveCompare('svg', figOver(), R0); });
  $('cmpFig').addEventListener('click', () => {
    if (!data || !R0) return;
    const o = figOver(); sendToFigure(o);
    // the Figure builds on the open trial, so open one of these trials if something else is open
    if (!A.S || !o.trials[A.S.id]) { const k = A.session.trials.findIndex((t) => o.trials[t.id]); if (k >= 0) A.fn.openTrial(k); }
    A.fn.showTab('figure');
  });
  $('cmpCalc').addEventListener('click', renderCompare);
  $('cmpDiscCsv').addEventListener('click', () => { if (!data) renderCompare(); download('session_results.csv', new Blob([sessionCsv()], { type: 'text/csv' })); });
  $('cmpNormCsv').addEventListener('click', () => { if (!data) renderCompare(); download('session_time_normalised.csv', new Blob([normCsv()], { type: 'text/csv' })); });
}
