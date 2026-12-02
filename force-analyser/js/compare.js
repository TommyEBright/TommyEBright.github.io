// Compare trials: a table of results for every trial with group means, overlaid curves and whole-session exports.
import { A, $, esc, download, trialLabel } from './state.js?v=2.7.3';
import { buildData } from './parse.js?v=2.7.3';
import { analyse, JUMP_SHORT, eventUnion, eventIndexAny } from './analyse.js?v=2.7.3';
import { setFigure } from './figbuild.js?v=2.7.3';
import { computeVars, display } from './vars.js?v=2.7.3';
import { meanSD, resample } from './maths.js?v=2.7.3';
import { Chart, frame, axes, line, range } from './plot.js?v=2.7.3';
import { toCsv, plain } from './results.js?v=2.7.3';
import { analyseGeneric, TYPE_SHORT } from './generic.js?v=2.7.3';

const PAL = ['#2563eb', '#be185d', '#0f766e', '#d97706', '#7c3aed', '#0891b2', '#65a30d', '#dc2626', '#475569', '#c026d3'];
const DEFAULT = { slj: ['vh', 'tov', 'toang', 'himp', 'hpf', 'ptot'], walk: ['w0_ct', 'w0_p1', 'w0_p2', 'w0_lr', 'w0_pimp', 'w0_bimp'], run: ['w0_ct', 'w0_act', 'w0_imp', 'w0_lr'], land: ['w0_pk', 'w0_tp', 'w0_lr', 'w0_tts'], iso: ['w0_pk', 'w0_npk', 'w0_rpk', 'w0_f100', 'w0_f200', 'w0_rfd100', 'w0_pret'], any: ['w0_dur', 'w0_pk', 'w0_mean', 'w0_imp'], cmj: ['jh_tov', 'jh_ft', 'ttt', 'rsimod', 'depth', 'prop_imp', 'pp'], sj: ['jh_tov', 'jh_ft', 'prop_mf', 'prop_imp', 'pp', 'rfd100'], dj: ['rsi', 'gct', 'jh_ft', 'jh_tov', 'vtd', 'pif'] };
const cache = new Map();
let chosen = null, chosenFor = null, chart = null, data = null, cdata = [], fam = 'jump', evKinds = ['cmj'], groupTouched = false, wasMixed = false;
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
  if (g === 'none') return 'All trials';
  if (g === 'type') return nm(kind(t));
  if (g === 'typeath') return nm(kind(t)) + ' · ' + (L.athlete || '(no participant)');
  if (g === 'athlete') return L.athlete || '(no participant)';
  if (g === 'condition') return L.condition || '(no condition)';
  return (L.athlete || '(no participant)') + ' · ' + (L.condition || '(no condition)');
}

export function renderCompare() {
  const msg = $('cmpMsg'), body = $('cmpBody'), all0 = A.session.trials;
  // any trials can be compared (e.g. a CMJ against an SJ, or a DJ against an SJ); the student ticks the ones they want
  const kindsAll = [...new Set(all0.map(kind))];
  $('cmpKinds').innerHTML = kindsAll.length > 1 ? '<span class="muted">Tick all:</span>' + kindsAll.map((k) => '<button type="button" class="btn small ghost" data-kall="' + k + '">' + esc(nm(k)) + '</button>').join('') + '<button type="button" class="btn small ghost" data-kall="*">Every trial</button><button type="button" class="btn small ghost" data-kall="-">None</button>' : '';
  $('cmpPick').innerHTML = all0.map((t) => '<button type="button" class="chip' + (ticked(t) ? ' active' : '') + '" data-tp="' + t.id + '">' + esc(trialLabel(t)) + (kindsAll.length > 1 ? ' (' + esc(nm(kind(t))) + ')' : '') + '</button>').join('');
  $('cmpKinds').querySelectorAll('[data-kall]').forEach((b) => b.addEventListener('click', () => { const k = b.getAttribute('data-kall'); all0.forEach((t) => { pick[t.id] = k === '*' || kind(t) === k; }); renderCompare(); }));
  $('cmpPick').querySelectorAll('[data-tp]').forEach((b) => b.addEventListener('click', () => { const id = b.getAttribute('data-tp'); pick[id] = !ticked(all0.find((t) => t.id === id)); renderCompare(); }));
  const T = all0.filter(ticked), kinds = [...new Set(T.map(kind))], mixed = kinds.length > 1;
  if (T.length < 2) { msg.innerHTML = (all0.length > 1 ? 'Tick two or more trials to compare them. ' : 'Add two or more trials to compare them (e.g. several trials from one participant, one from each, or a CMJ and a squat jump). ') + 'Label each trial with a participant and condition in the session table at the top.'; body.classList.add('hide'); data = null; return; }
  // different types: show each type as its own group, unless the student has chosen how to group
  if (mixed && !wasMixed && !groupTouched) $('cmpGroup').value = 'type';
  wasMixed = mixed;
  const gv = $('cmpGroup').value;
  msg.innerHTML = mixed && gv !== 'type' && gv !== 'typeath' ? '<p class="muted">These trials are different types (' + kinds.map(nm).join(', ') + '). Group by <strong>Trial type</strong> so each type gets its own mean &plusmn; SD.</p>' : '';
  body.classList.remove('hide');
  data = T.map((t) => Object.assign({ t, g: groupOf(t) }, analyseTrial(t)));
  // curves: jumps line up at their events; other data (walking, isometrics...) at their first window. The two cannot share one time axis.
  const curJ = A.S ? isJump(A.S) : true, hasJ = data.some((d) => isJump(d.t)), hasG = data.some((d) => !isJump(d.t));
  fam = (curJ ? hasJ : !hasG) ? 'jump' : 'gen';
  cdata = data.filter((d) => isJump(d.t) === (fam === 'jump'));
  const gen = fam === 'gen';
  evKinds = gen ? [] : [...new Set(cdata.map((d) => d.t.set.jump))];
  $('cmpEvWrap').classList.toggle('hide', gen); $('cmpEvWrap2').classList.toggle('hide', gen); $('cmpFig').parentNode.classList.toggle('hide', gen);
  if (!gen) { fillEvents(); [...$('cmpVar').options].forEach((o) => { o.hidden = false; }); }
  [...$('cmpVar').options].forEach((o) => { o.hidden = gen && o.value !== 'F'; }); if (gen) $('cmpVar').value = 'F';
  $('cmpAlign').options[0].textContent = gen ? 'Lined up at the start of the first window (seconds)' : 'Seconds, lined up at the second event';
  $('cmpAlign').options[1].hidden = gen; if (gen && $('cmpAlign').value === 'from') $('cmpAlign').value = 'to';
  const kk = kinds.join(',');
  if (chosenFor !== kk) { chosen = null; chosenFor = kk; }
  // metric chips
  const all = [];
  data.forEach((d) => d.V.forEach((v) => { if (!(v.level > A.level) && !all.find((x) => x.key === v.key)) all.push(v); }));
  if (!chosen) chosen = new Set(kinds.flatMap((k) => DEFAULT[k] || []).concat(kinds.some((k) => DEFAULT[k]) ? [] : DEFAULT.cmj));
  $('cmpMetrics').innerHTML = all.map((v) => '<button type="button" class="chip' + (chosen.has(v.key) ? ' active' : '') + '" data-m="' + v.key + '">' + (v.short || v.name) + '</button>').join('');
  $('cmpMetrics').querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { const k = b.getAttribute('data-m'); if (chosen.has(k)) chosen.delete(k); else chosen.add(k); renderCompare(); }));
  if (!all.some((v) => chosen.has(v.key))) chosen = new Set(all.filter((v) => v.key1).slice(0, 5).map((v) => v.key));
  const cols = all.filter((v) => chosen.has(v.key));
  // table
  const groups = [...new Set(data.map((d) => d.g))];
  let h = '<table><thead><tr><th>Trial</th>' + (mixed ? '<th>Type</th>' : '') + '<th>Group</th>' + cols.map((c) => { const d = display(c.type, c.value, A.units, data[0].R.ok ? data[0].R : { m: 1, BW: 1 }); return '<th>' + (c.short || c.name) + ' <span class="muted">(' + d.unit + ')</span></th>'; }).join('') + '</tr></thead><tbody>';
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
  if (chart) { chart.resize(); chart.render(); }
  legend(groups);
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
  return [ch.includes(f) ? f : ch.includes('onset') ? 'onset' : ch[0], ch.includes(t) ? t : 'to'];
}
function fillEvents() {
  const ch = evList(), keep = evSel();
  ['cmpFrom', 'cmpTo'].forEach((id, j) => { $(id).innerHTML = ch.map(([k, l]) => '<option value="' + k + '"' + (k === keep[j] ? ' selected' : '') + '>' + l + '</option>').join(''); });
}
function curves() {
  const v = $('cmpVar').value, mode = $('cmpAlign').value;
  const out = [];
  cdata.forEach((d) => {
    const c = curveOf(d, v); if (!c) return;
    if (mode === 'norm') {
      const n = c.b - c.a; if (n < 3) return;
      const x = [], y = []; for (let i = c.a; i <= c.b; i++) { x.push((i - c.a) / n * 100); y.push(c.y(i)); }
      const xs = Array.from({ length: 101 }, (_, j) => j);
      out.push({ d, x: xs, y: resample(x, y, xs) });
    } else {
      const a = Math.max(0, c.a - Math.round(0.1 * c.fs)), b = Math.min(c.R.n - 1, c.b + Math.round(0.05 * c.fs));
      const al = c.align !== undefined ? c.align : c.b; const x = [], y = []; for (let i = a; i <= b; i++) { x.push((i - al) / c.fs); y.push(c.y(i)); }
      out.push({ d, x, y });
    }
  });
  return out;
}
function groupMeans(cs) {
  const mode = $('cmpAlign').value, groups = [...new Set(data.map((d) => d.g))];
  return groups.map((g, gi) => {
    const mem = cs.filter((c) => c.d.g === g); if (!mem.length) return null;
    let xs;
    if (mode === 'norm') xs = Array.from({ length: 101 }, (_, j) => j);
    else { const lo = Math.max(...mem.map((c) => c.x[0])), hi = Math.min(...mem.map((c) => c.x[c.x.length - 1])); const n = Math.max(2, Math.round((hi - lo) * 1000)); xs = Array.from({ length: n + 1 }, (_, j) => lo + (hi - lo) * j / n); }
    const Y = mem.map((c) => (mode === 'norm' ? c.y : resample(c.x, c.y, xs)));
    const m = xs.map((_, j) => meanSD(Y.map((y) => y[j])));
    return { g, col: PAL[gi % PAL.length], x: xs, m: m.map((q) => q.m), lo: m.map((q) => (Number.isFinite(q.s) ? q.m - q.s : q.m)), hi: m.map((q) => (Number.isFinite(q.s) ? q.m + q.s : q.m)), n: mem.length };
  }).filter(Boolean);
}
function drawCmp(ctx, w, h) {
  if (!data) return null;
  const cs = curves(); if (!cs.length) return null;
  const gm = groupMeans(cs);
  const v = $('cmpVar').value, mode = $('cmpAlign').value;
  const xs = cs.flatMap((c) => [c.x[0], c.x[c.x.length - 1]]);
  const yr = range(cs.map((c) => c.y).concat(gm.map((g) => g.lo), gm.map((g) => g.hi)), 0, 1e7, [0], 0.06);
  const fr = frame(w, h, mode === 'norm' ? 0 : Math.min(...xs), mode === 'norm' ? 100 : Math.max(...xs), yr[0], yr[1]);
  const ylab = { F: A.units === 'Nkg' ? 'Force (N/kg)' : A.units === 'BW' ? 'Force (bodyweights)' : 'Force (N)', a: 'Acceleration (m/s²)', v: 'Velocity (m/s)', s: 'Displacement (cm)', P: A.units === 'N' ? 'Power (W)' : 'Power (W/kg)' }[v];
  const evn = fam === 'gen' ? null : evNames();
  const r0 = cdata.find((d) => d.R.ok && d.R.generic), g0 = fam === 'gen' && r0 ? r0.R.windows[0] : null;
  axes(ctx, fr, { ylab, xlab: g0 ? (mode === 'norm' ? '% of ' + g0.name.replace(/ \d+$/, '').toLowerCase() + ' (first window of each trial)' : 'Time from the start of the first window (s)') : mode === 'norm' ? 'Time (% of ' + evn[0] + ' to ' + evn[1] + ')' : 'Time from ' + (mode === 'from' ? evn[0] : evn[1]) + ' (s)' });
  if ($('cmpTrials').checked) cs.forEach((c) => { const gi = gm.findIndex((g) => g.g === c.d.g); line(ctx, fr, c.x, c.y, { col: PAL[gi % PAL.length], width: 1.2, alpha: 0.45 }); });
  gm.forEach((g) => {
    if (g.n > 1) { ctx.save(); ctx.globalAlpha = 0.14; ctx.fillStyle = g.col; ctx.beginPath(); g.x.forEach((x, j) => (j ? ctx.lineTo(fr.X(x), fr.Y(g.hi[j])) : ctx.moveTo(fr.X(x), fr.Y(g.hi[j])))); for (let j = g.x.length - 1; j >= 0; j--) ctx.lineTo(fr.X(g.x[j]), fr.Y(g.lo[j])); ctx.closePath(); ctx.fill(); ctx.restore(); }
    line(ctx, fr, g.x, g.m, { col: g.col, width: 3 });
  });
  return fr;
}
function legend(groups) {
  $('cmpLegend').innerHTML = '<div class="legend">' + groups.map((g, gi) => '<span><span class="cmpkey" style="border-color:' + PAL[gi % PAL.length] + '"></span>' + esc(g) + ' (mean' + (data.filter((d) => d.g === g).length > 1 ? ' &plusmn; SD' : '') + ')</span>').join('') + '</div>';
  const off = data.length - cdata.length, offTxt = off ? ' ' + off + ' ticked trial' + (off > 1 ? 's are' : ' is') + ' in the table but not the curves: ' + (fam === 'gen' ? 'jumps' : 'walking, isometric and other non-jump trials') + ' cannot share a time axis with ' + (fam === 'gen' ? 'these trials' : 'jumps') + '.' : '';
  if (fam === 'gen') { $('cmpNormInfo').textContent = 'The first window of each trial (e.g. its first contact), ' + ($('cmpAlign').value === 'norm' ? 'stretched or squashed to 0–100% (101 points) so trials of different lengths can be averaged point by point.' : 'lined up at its start. The thick line is the group mean.') + offTxt; return; }
  const [nA, nB] = evNames();
  const miss = cdata.filter((d) => d.R.ok && !curveOf(d, 'F')).length;
  $('cmpNormInfo').textContent = ($('cmpAlign').value === 'norm'
    ? 'Each trial from ' + nA + ' to ' + nB + ' is stretched or squashed to 0–100% (101 points), so trials of different lengths can be averaged point by point.'
    : 'Each trial from ' + nA + ' to ' + nB + ' in seconds, lined up so that ' + ($('cmpAlign').value === 'from' ? nA : nB) + ' is at 0 s. The thick line is the group mean (where every trial has data).')
    + (miss ? ' ' + miss + ' trial' + (miss > 1 ? 's do' : ' does') + ' not have both events and ' + (miss > 1 ? 'are' : 'is') + ' left out.' : '') + offTxt;
}
function evNames() { const ch = Object.fromEntries(evList()); return evSel().map((k) => (ch[k] || '').replace(/ \(.*\)$/, '').toLowerCase()); }

// ---------- exports ----------
function nmOf(t) { return t.set.type && t.set.type !== 'jump' ? TYPE_SHORT[t.set.type] : JUMP_SHORT[t.set.jump]; }
function sessionCsv() {
  const lay = $('cmpLayout').value;
  const keys = []; data.forEach((d) => d.V.forEach((v) => { if (!keys.find((k) => k.key === v.key)) keys.push(v); }));
  if (lay === 'wide') {
    const head = ['participant', 'condition', 'trial', 'file', 'type'].concat(keys.map((k) => plain(k.short || k.name) + ' (' + plain(display(k.type, 1, A.units, { m: 1, BW: 1 }).unit) + ')'));
    const rows = [head];
    data.forEach((d) => rows.push([d.t.labels.athlete, d.t.labels.condition, d.t.labels.trial, d.t.name, nmOf(d.t)].concat(keys.map((k) => { const v = d.V.find((x) => x.key === k.key); return v ? display(v.type, v.value, A.units, d.R).val.replace('&ndash;', '') : ''; }))));
    return toCsv(rows);
  }
  const rows = [['participant', 'condition', 'trial', 'file', 'type', 'group', 'variable', 'value', 'units']];
  data.forEach((d) => d.V.forEach((v) => { const x = display(v.type, v.value, A.units, d.R); rows.push([d.t.labels.athlete, d.t.labels.condition, d.t.labels.trial, d.t.name, nmOf(d.t), plain(v.group), plain(v.name), x.val.replace('&ndash;', ''), plain(x.unit)]); }));
  return toCsv(rows);
}
function normCsv() {
  if (fam === 'gen') {
    const rows = [['participant', 'condition', 'trial', 'file', 'type', 'window', 'percent', 'force_' + A.units]];
    cdata.forEach((d) => { const c = d.R.ok && curveOf(d, 'F'); if (!c) return; const n = c.b - c.a; if (n < 2) return; for (let j = 0; j <= 100; j++) { const x = c.a + n * j / 100, i = Math.floor(x), f = x - i; rows.push([d.t.labels.athlete, d.t.labels.condition, d.t.labels.trial, d.t.name, nmOf(d.t), d.R.windows[0].name, j, (c.y(i) + (c.y(Math.min(d.R.n - 1, i + 1)) - c.y(i)) * f).toFixed(3)]); } });
    return toCsv(rows);
  }
  const e0 = evSel();
  const rows = [['participant', 'condition', 'trial', 'file', 'type', 'percent_' + e0[0] + '_to_' + e0[1], 'force_' + A.units, 'velocity_m_s', 'displacement_cm', 'power_' + (A.units === 'N' ? 'W' : 'W_kg')]];
  cdata.forEach((d) => {
    if (!d.R.ok) return;
    if (!curveOf(d, 'F')) return;
    const ys = ['F', 'v', 's', 'P'].map((v) => { const c = curveOf(d, v); const n = c.b - c.a, x = [], y = []; for (let i = c.a; i <= c.b; i++) { x.push((i - c.a) / n * 100); y.push(c.y(i)); } return resample(x, y, Array.from({ length: 101 }, (_, j) => j)); });
    for (let j = 0; j <= 100; j++) rows.push([d.t.labels.athlete, d.t.labels.condition, d.t.labels.trial, d.t.name, nmOf(d.t), j, ys[0][j].toFixed(3), ys[1][j].toFixed(4), ys[2][j].toFixed(2), ys[3][j].toFixed(2)]);
  });
  return toCsv(rows);
}

export function initCompare() {
  chart = new Chart($('cCmp'), { height: 340, draw: drawCmp });
  $('cmpGroup').addEventListener('change', () => { groupTouched = true; });
  ['cmpGroup', 'cmpVar', 'cmpAlign', 'cmpTrials', 'cmpFrom', 'cmpTo'].forEach((id) => $(id).addEventListener('change', renderCompare));
  $('cmpFig').addEventListener('click', () => {
    if (!data || fam === 'gen') return;
    const e = evSel(), mode = $('cmpAlign').value, g = $('cmpGroup').value;
    // send the same trials across, including other jump types
    const trials = {}; A.session.trials.filter(isJump).forEach((t) => { trials[t.id] = cdata.some((d) => d.t === t); });
    // the Figure builds on the open trial, so open one of these jumps if something else (e.g. an IMTP) is open
    if (!A.S || !trials[A.S.id]) { const k = A.session.trials.findIndex((t) => trials[t.id]); if (k >= 0) A.fn.openTrial(k); }
    setFigure({ type: 'trials', sig: $('cmpVar').value, from: e[0], to: e[1], tmode: mode === 'norm' ? 'norm' : 'raw', anchor: mode === 'from' ? 'from' : 'to', colourBy: g === 'none' ? 'trial' : g === 'type' || g === 'typeath' ? 'jump' : g, units: A.units, trials });
    A.fig.on.each = $('cmpTrials').checked;
    A.fn.showTab('figure');
  });
  $('cmpCalc').addEventListener('click', renderCompare);
  $('cmpDiscCsv').addEventListener('click', () => { if (!data) renderCompare(); download('session_results.csv', new Blob([sessionCsv()], { type: 'text/csv' })); });
  $('cmpNormCsv').addEventListener('click', () => { if (!data) renderCompare(); download('session_time_normalised.csv', new Blob([normCsv()], { type: 'text/csv' })); });
}
