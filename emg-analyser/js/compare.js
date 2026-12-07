// Step 4, Compare: every task file in the session side by side. Left vs right, muscle vs muscle, exercise vs exercise
// (or participant vs participant), as bars with every rep shown, a table (asymmetry or muscle ratios), and average waveforms.
import { A, $, esc, muscle, muscleKeys, toCsv, download, trialLabel, SET, W, SIDE_COL } from './state.js?v=1.6.4';
import { Chart, frame, axes, line } from './plot.js?v=1.6.4';
import { analyse, curveBursts, burstTxt } from './emg.js?v=1.6.4';
import { compute, resultRows, mean, sd, bothOn } from './results.js?v=1.6.4';

let barChart = null, wfChart = null;
const f = (v, n) => (Number.isFinite(v) ? v.toFixed(n) : '&ndash;');
const GCOL = ['#1d4ed8', '#be185d', '#0f766e', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#65a30d', '#475569', '#ea580c'];
const METRICS = { mean: 'Mean', peak: 'Peak', iemg: 'iEMG' };

function groupKey(t) {
  const g = A.cmpGroup || 'condition', L = t.labels || {};
  return g === 'condition' ? (L.condition || 'No exercise label') : g === 'athlete' ? (L.athlete || 'No participant label') : g === 'both' ? [L.athlete || '?', L.condition || '?'].join(' · ') : 'All trials';
}

// Every task trial's analysis: per muscle, the values of each rep (or the whole trial if no reps).
export function sessionData() {
  const out = [];
  A.session.trials.forEach((t) => {
    if (t.role === 'mvic') return;
    const R = analyse(t); if (!R.ok) return;
    const type = R.reps.length ? 'reps' : 'whole', C = compute(R, type);
    const per = {};
    R.pr.ch.forEach((c, k) => {
      per[c.key] = { normed: !!R.N[k], mean: C.st.map((s) => s[k].mean), peak: C.st.map((s) => s[k].peak), iemg: C.st.map((s) => s[k].iemg), wf: C.wf && !C.wf[k].none ? C.wf[k] : null };
    });
    out.push({ t, R, type, n: C.W.length, per, unit: R.ni.unit, group: groupKey(t), len: R.reps.length ? mean(R.reps.map((r) => (r.i1 - r.i0) / R.fs)) : NaN, cyclic: R.cycles });
  });
  return out;
}

// ---------- the comparison: every value is one muscle in one file, described by four things ----------
// side (L or R, from the muscle name or the file), muscle (BF, ST...), exercise and participant.
// "Left vs right" puts left and right next to each other for every exercise and muscle; "Muscle vs muscle" puts the
// muscles next to each other for every exercise and side; and so on. Within one participant each bar is the mean
// of every rep; with several participants it is the mean of the participants' means (so each person counts once).
const FAC = { side: 'Left vs right', muscle: 'Muscle vs muscle', exercise: 'Exercise vs exercise', participant: 'Participant vs participant' };
const FNAME = { side: 'side', muscle: 'muscle', exercise: 'exercise', participant: 'participant' };
const SIDE_L = { L: 'Left', R: 'Right', '': 'Side not set' };
function obsList(D) {
  const out = [];
  D.forEach((d) => Object.keys(d.per).forEach((k) => {
    const p = d.per[k], m = muscle(k), L = d.t.labels || {};
    out.push({ d, k, p, side: m.side || L.side || '', muscle: m.base || m.short, exercise: L.condition || 'No exercise label', participant: L.athlete || 'No participant label' });
  }));
  return out;
}
function levels(O, f) {
  const v = []; O.forEach((o) => { if (!v.includes(o[f])) v.push(o[f]); });
  if (f === 'side') return ['L', 'R', ''].filter((x) => v.includes(x));
  return v;
}
const lvName = (f, v) => (f === 'side' ? SIDE_L[v] : v);
function lvCol(f, v, j) {
  if (f === 'side') return SIDE_COL[v];
  if (f === 'muscle') { const k = muscleKeys().find((q) => (muscle(q).base || muscle(q).short) === v && muscle(q).side !== 'L') || muscleKeys().find((q) => (muscle(q).base || muscle(q).short) === v); return k ? muscle(k).col : GCOL[j % GCOL.length]; }
  return GCOL[j % GCOL.length];
}
// mean and SD of the reps (one participant), or of the participants' means (several)
function stat(obs, metric) {
  const byP = {}; obs.forEach((o) => { (byP[o.participant] = byP[o.participant] || []).push(o); });
  const P = Object.values(byP).map((L) => { const v = [].concat(...L.map((o) => o.p[metric])).filter(Number.isFinite); return { m: mean(v), s: sd(v), n: v.length, v }; }).filter((q) => q.n);
  if (!P.length) return null;
  if (P.length === 1) return Object.assign({ of: 'reps' }, P[0]);
  const v = P.map((q) => q.m); return { m: mean(v), s: sd(v), n: v.length, v, of: 'participants' };
}
function curveStat(obs) {
  const byP = {}; obs.forEach((o) => { if (o.p.wf) (byP[o.participant] = byP[o.participant] || []).push(...o.p.wf.curves); });
  const P = Object.values(byP).filter((c) => c.length); if (!P.length) return null;
  const avg = (C) => { const m = new Float64Array(101), s = new Float64Array(101); for (let j = 0; j < 101; j++) { const v = C.map((c) => c[j]); m[j] = mean(v); s[j] = C.length > 1 ? sd(v) : 0; } return { m, s, n: C.length }; };
  return P.length === 1 ? avg(P[0]) : avg(P.map((C) => avg(C).m));
}
// x groups: every combination of the other factors that has more than one level (participants are pooled)
function pivot(O, F, metric) {
  const xf = ['exercise', 'muscle', 'side'].filter((f) => f !== F && levels(O, f).length > 1);
  if (F !== 'participant' && F !== 'exercise' && levels(O, 'exercise').length === 1 && !xf.length) xf.push('exercise');
  const LV = levels(O, F), xs = [];
  O.forEach((o) => { const key = xf.map((f) => o[f]); if (!xs.some((x) => x.key.join('\u0001') === key.join('\u0001'))) xs.push({ key, obs: [] }); });
  const ord = (f, v) => levels(O, f).indexOf(v);
  xs.sort((a, b) => { for (let j = 0; j < xf.length; j++) { const d = ord(xf[j], a.key[j]) - ord(xf[j], b.key[j]); if (d) return d; } return 0; });
  xs.forEach((x) => {
    x.label = x.key.map((v, j) => lvName(xf[j], v)).join(' · ') || 'All';
    x.cells = LV.map((l) => { const obs = O.filter((o) => o[F] === l && xf.every((f, j) => o[f] === x.key[j])); return { obs, st: stat(obs, metric) }; });
  });
  return { xf, LV, xs };
}

export function renderCompare() {
  const el = $('cmpBox');
  const D = sessionData();
  if (!D.length) { el.innerHTML = '<p class="muted">Add task trials (and their MVICs) to compare them. Label each file&rsquo;s <strong>exercise</strong> and <strong>side</strong> in the file list (Step 1) so they can be grouped.</p>'; return; }
  const unit = D[0].unit, metric = A.cmpMetric || 'mean', w = W();
  const Oall = obsList(D), O = Oall.filter((o) => o.p.normed || unit === 'µV'), dropped = Oall.length - O.length;
  const avail = Object.keys(FAC).filter((f) => levels(O, f).length > 1 && !(f === 'side' && !levels(O, 'side').filter(Boolean).length));
  let F = A.cmpView; if (!avail.includes(F)) F = avail[0] || 'exercise'; A.cmpView = F;
  const PV = pivot(O, F, metric), lvl = PV.LV, nP = levels(O, 'participant').length;
  const unitM = metric === 'iemg' ? unit + '·s' : unit;
  let h = '<div class="cmpbar"><span class="lab inl">Compare</span><span class="chips">' + (avail.length ? avail : ['exercise']).map((f) => '<button type="button" class="chip' + (f === F ? ' active' : '') + '" data-view="' + f + '" aria-pressed="' + (f === F) + '">' + FAC[f] + '</button>').join('') + '</span>'
    + '<label class="inline" for="cmpMetric" style="margin:0 0 0 .6rem">Value</label><select id="cmpMetric" class="mini" style="width:auto">' + Object.entries(METRICS).map(([v, l]) => '<option value="' + v + '"' + (metric === v ? ' selected' : '') + '>' + l + ' (' + (v === 'iemg' ? unit + '·s' : unit) + ')</option>').join('') + '</select></div>';
  if (!avail.length) h += '<p class="muted">Every file has the same exercise, side and muscle. Label them in the file list (Step 1) to compare them.</p>';
  if (dropped) h += '<p class="inlinewarn">&#9888; ' + dropped + ' muscle' + (dropped > 1 ? 's' : '') + ' left out: no ' + (SET().norm === 'ref' ? 'reference trial' : 'MVIC') + ' yet, so ' + (dropped > 1 ? 'they are' : 'it is') + ' still in µV.</p>';
  if (D.some((d) => d.type === 'whole')) h += '<p class="inlinewarn">&#9888; ' + D.filter((d) => d.type === 'whole').map((d) => esc(trialLabel(d.t))).join(', ') + ': no ' + w.many + ' marked, so the whole file is used (rest included, which lowers the mean). Mark the ' + w.many + ' in Step 2.</p>';
  h += '<h3>' + METRICS[metric] + ' ' + esc(unitM) + ': ' + FAC[F].toLowerCase() + '</h3><div id="cBar" class="chartbox"></div>'
    + '<p class="muted small">Bars: mean &plusmn; SD ' + (nP > 1 ? 'of the participants&rsquo; means (each dot is one participant)' : 'of the ' + w.many + ' (each dot is one ' + w.one + ')') + '.' + '</p>';
  if (metric === 'iemg') h += '<p class="inlinewarn">&#9888; iEMG grows with time as well as effort, so longer ' + w.many + ' score higher. Compare the <strong>mean</strong> unless the ' + w.many + ' last the same time.</p>';
  if (F === 'side' && lvl.filter(Boolean).length >= 2) h += asymHtml(O, metric, unitM, nP);
  else if (F === 'muscle') h += tableHtml(PV, F, unitM) + ratioHtml(O, metric, nP);
  else h += tableHtml(PV, F, unitM);
  h += caveat(F, unit, nP);
  // waveforms
  h += '<h3>Average ' + w.one + '</h3><div class="row tight"><label class="inline" for="cmpPanel" style="margin:0">Show</label><select id="cmpPanel" class="mini" style="width:auto">' + PV.xs.map((x, j) => '<option value="' + j + '"' + ((A.cmpPanel | 0) === j ? ' selected' : '') + '>' + esc(x.label) + '</option>').join('') + '</select><span class="muted small">every ' + w.one + ' stretched to 0&ndash;100%, mean &plusmn; SD</span></div><div id="cCmpWf" class="chartbox"></div><div class="legend" id="cmpLeg"></div>';
  // the old views, for anyone who needs them
  h += '<details class="more" id="cmpMore"' + (A.cmpMoreOpen ? ' open' : '') + '><summary>Every file, and timing and co-contraction</summary><div id="cmpMoreBox"></div></details>';
  h += '<h3>Download</h3><div class="row tight"><button class="btn small accent" id="cmpPiv" type="button">This comparison (CSV)</button><button class="btn small" id="cmpWide" type="button">One row per file (CSV)</button><button class="btn small" id="cmpLong" type="button">Every result, one per row (CSV)</button><button class="btn small" id="cmpWfCsv" type="button">Average waveforms (CSV)</button></div>'
    + '<p class="muted">Every file has participant, exercise, side and muscle columns, so you can filter and group them in Excel, R or SPSS.</p>';
  el.innerHTML = h;
  if ((A.cmpPanel | 0) >= PV.xs.length) A.cmpPanel = 0;
  el.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { A.cmpView = b.getAttribute('data-view'); A.cmpPanel = 0; renderCompare(); }));
  $('cmpMetric').addEventListener('change', function () { A.cmpMetric = this.value; renderCompare(); });
  $('cmpPanel').addEventListener('change', function () { A.cmpPanel = +this.value; wfChart.render(); legend(); });
  if ($('ratA')) [['ratA', 'cmpRatA'], ['ratB', 'cmpRatB']].forEach(([id, k]) => $(id).addEventListener('change', function () { A[k] = this.value; renderCompare(); }));
  barChart = new Chart($('cBar'), { height: (ww) => Math.max(280, Math.min(380, ww * 0.4)), draw: (ctx, ww, hh) => drawPivot(ctx, ww, hh, PV, F, metric, unit) });
  wfChart = new Chart($('cCmpWf'), { height: (ww) => Math.max(240, Math.min(340, ww * 0.36)), draw: (ctx, ww, hh) => drawPanelWf(ctx, ww, hh, PV, F, unit) });
  const legend = () => { const x = PV.xs[A.cmpPanel | 0]; $('cmpLeg').innerHTML = x ? lvl.map((l, j) => { const c = curveStat(x.cells[j].obs); return c ? '<span><i class="key" style="border-color:' + lvCol(F, l, j) + '"></i>' + esc(lvName(F, l)) + ' <span class="muted small">(' + c.n + ')</span></span>' : ''; }).join('') : ''; };
  legend();
  const more = $('cmpMore'); more.addEventListener('toggle', () => { A.cmpMoreOpen = more.open; if (more.open && !$('cmpMoreBox').innerHTML) renderMore(D); });
  if (more.open) renderMore(D);
  const keys = muscleKeys().filter((k) => D.some((d) => d.per[k]));
  $('cmpPiv').addEventListener('click', () => download('emg_compare_' + F + '.csv', new Blob([toCsv(pivotRows(O, PV, F, metric, unit))], { type: 'text/csv' })));
  $('cmpWide').addEventListener('click', () => download('emg_session_summary.csv', new Blob([toCsv(wideRows(D, keys))], { type: 'text/csv' })));
  $('cmpLong').addEventListener('click', () => { const rows = []; D.forEach((d, j) => { const r = resultRows(d.R, d.type, d.t.labels); rows.push(...(j ? r.slice(1) : r)); }); download('emg_session_results.csv', new Blob([toCsv(rows)], { type: 'text/csv' })); });
  $('cmpWfCsv').addEventListener('click', () => download('emg_session_waveforms.csv', new Blob([toCsv(wfRows(D, keys))], { type: 'text/csv' })));
}

const pm = (st, n) => (st ? '<strong>' + f(st.m, n) + '</strong>' + (Number.isFinite(st.s) ? ' <span class="muted small">&plusmn; ' + f(st.s, n) + '</span>' : '') + ' <span class="muted small">(' + st.n + ')</span>' : '<span class="muted">&ndash;</span>');
function tableHtml(PV, F, unitM) {
  return '<div class="tablewrap" style="max-height:none"><table class="restab"><thead><tr><th>' + (PV.xf.map((x) => FNAME[x][0].toUpperCase() + FNAME[x].slice(1)).join(' · ') || '') + '</th>' + PV.LV.map((l, j) => '<th style="color:' + lvCol(F, l, j) + '">' + esc(lvName(F, l)) + '</th>').join('') + '</tr></thead><tbody>'
    + PV.xs.map((x) => '<tr><td>' + esc(x.label) + '</td>' + x.cells.map((c) => '<td class="num">' + pm(c.st, 1) + '</td>').join('') + '</tr>').join('')
    + '</tbody></table></div><p class="muted small">Mean &plusmn; SD (n) in ' + esc(unitM) + '.</p>';
}
// Left vs right: the difference as a % of the higher side (Bishop et al., 2018), next to the rep-to-rep variation (CV).
function asymRows(O, metric) {
  const rows = [];
  levels(O, 'participant').forEach((pp) => levels(O, 'exercise').forEach((ex) => levels(O, 'muscle').forEach((mu) => {
    const pick = (sd0) => O.filter((o) => o.participant === pp && o.exercise === ex && o.muscle === mu && o.side === sd0);
    const L = stat(pick('L'), metric), R = stat(pick('R'), metric); if (!L && !R) return;
    const r = { pp, ex, mu, L, R };
    if (L && R && Math.max(L.m, R.m) > 0) {
      const hi = Math.max(L.m, R.m), lo = Math.min(L.m, R.m);
      r.asym = (hi - lo) / hi * 100; r.high = L.m >= R.m ? 'L' : 'R'; r.diff = R.m - L.m;
      const cv = [L, R].filter((q) => q.n > 1 && q.m > 0).map((q) => q.s / q.m * 100); r.cv = cv.length === 2 ? mean(cv) : NaN;
    }
    rows.push(r);
  })));
  return rows;
}
function asymHtml(O, metric, unitM, nP) {
  const rows = asymRows(O, metric), w = W();
  let h = '<div class="tablewrap" style="max-height:none"><table class="restab asym"><thead><tr>' + (nP > 1 ? '<th>Participant</th>' : '') + '<th>Exercise</th><th>Muscle</th><th style="color:' + SIDE_COL.L + '">Left</th><th style="color:' + SIDE_COL.R + '">Right</th><th>Higher side</th><th title="(higher − lower) ÷ higher × 100">Asymmetry</th><th title="How much the ' + w.many + ' vary on each side (SD ÷ mean), averaged over the two sides">' + w.One + '-to-' + w.one + ' CV</th></tr></thead><tbody>';
  rows.forEach((r) => {
    const big = Number.isFinite(r.asym) && Number.isFinite(r.cv) ? r.asym > r.cv : null;
    h += '<tr>' + (nP > 1 ? '<td>' + esc(r.pp) + '</td>' : '') + '<td>' + esc(r.ex) + '</td><td>' + esc(r.mu) + '</td><td class="num">' + pm(r.L, 1) + '</td><td class="num">' + pm(r.R, 1) + '</td>'
      + '<td>' + (r.high ? '<strong style="color:' + SIDE_COL[r.high] + '">' + SIDE_L[r.high] + '</strong>' : '&ndash;') + '</td>'
      + '<td class="num"><strong>' + f(r.asym, 0) + (Number.isFinite(r.asym) ? '%' : '') + '</strong></td>'
      + '<td class="num">' + (Number.isFinite(r.cv) ? f(r.cv, 0) + '% ' + (big ? '<span class="tag hi">bigger</span>' : '<span class="tag">within it</span>') : '<span class="muted small">needs 2+ ' + w.many + ' a side</span>') + '</td></tr>';
  });
  h += '</tbody></table></div><p class="muted small">' + esc(METRICS[metric]) + ' in ' + esc(unitM) + ', mean &plusmn; SD (n ' + (nP > 1 ? 'participants' : w.many) + '). <strong>Asymmetry</strong> = (higher &minus; lower) &divide; higher &times; 100, with the side that is higher (Bishop et al., 2018). An asymmetry <strong>bigger than the ' + w.one + '-to-' + w.one + ' CV</strong> is more likely to be a real difference between the legs than noise.</p>';
  return h;
}
// Muscle vs muscle: the ratio of two muscles' normalised activity (e.g. BF:ST) for each exercise and side.
function ratioHtml(O, metric, nP) {
  const ms = levels(O, 'muscle'); if (ms.length < 2) return '';
  let a = A.cmpRatA, b = A.cmpRatB;
  if (!ms.includes(a)) a = ms.includes('BF') ? 'BF' : ms[0];
  if (!ms.includes(b) || b === a) b = ms.includes('ST') && a !== 'ST' ? 'ST' : ms.find((m) => m !== a);
  A.cmpRatA = a; A.cmpRatB = b;
  const rows = [];
  levels(O, 'participant').forEach((pp) => levels(O, 'exercise').forEach((ex) => levels(O, 'side').forEach((sd0) => {
    const pick = (mu) => O.filter((o) => o.participant === pp && o.exercise === ex && o.side === sd0 && o.muscle === mu);
    const sa = stat(pick(a), metric), sb = stat(pick(b), metric); if (!sa || !sb) return;
    rows.push({ pp, ex, sd0, sa, sb, r: sb.m > 0 ? sa.m / sb.m : NaN });
  })));
  if (!rows.length) return '';
  const opt = (sel) => ms.map((m) => '<option' + (m === sel ? ' selected' : '') + '>' + esc(m) + '</option>').join('');
  let h = '<h3>Ratio between two muscles</h3><div class="row tight"><select id="ratA" class="mini" style="width:auto">' + opt(a) + '</select><span>:</span><select id="ratB" class="mini" style="width:auto">' + opt(b) + '</select><span class="muted small">' + esc(a) + ' &divide; ' + esc(b) + '. Above 1: ' + esc(a) + ' is working harder (relative to its own MVIC); below 1: ' + esc(b) + ' is.</span></div>'
    + '<div class="tablewrap" style="max-height:none"><table class="restab"><thead><tr>' + (nP > 1 ? '<th>Participant</th>' : '') + '<th>Exercise</th><th>Side</th><th>' + esc(a) + '</th><th>' + esc(b) + '</th><th>' + esc(a) + ':' + esc(b) + '</th></tr></thead><tbody>';
  rows.forEach((r) => { h += '<tr>' + (nP > 1 ? '<td>' + esc(r.pp) + '</td>' : '') + '<td>' + esc(r.ex) + '</td><td>' + (r.sd0 ? '<span style="color:' + SIDE_COL[r.sd0] + ';font-weight:700">' + SIDE_L[r.sd0] + '</span>' : '&ndash;') + '</td><td class="num">' + f(r.sa.m, 1) + '</td><td class="num">' + f(r.sb.m, 1) + '</td><td class="num"><strong>' + f(r.r, 2) + '</strong></td></tr>'; });
  return h + '</tbody></table></div>';
}
function caveat(F, unit, nP) {
  const L = [];
  if (unit === '%MVIC') L.push('Each muscle is a % of <em>its own</em> MVIC, so a difference between sides or muscles comes from the task <em>and</em> from how maximal each MVIC was.');
  else if (unit !== 'µV' && F === 'muscle') L.push('<strong>Careful:</strong> each muscle is scaled to its own reference trial, so read each muscle across exercises, not one muscle against another.');
  if (unit === 'µV') L.push('<strong>These are µV:</strong> don&rsquo;t compare sides, muscles or people. Add MVICs to normalise.');
  if (F === 'side' || F === 'muscle') L.push('A sensor on the wrong muscle, or crosstalk from a neighbour, can look like a real difference: if one side is the mirror image of the other, check the sensor placement and labels.');
  L.push(nP > 1 ? 'Each participant counts once (their mean of every ' + W().one + ').' : 'One participant: these describe this person, not people in general.');
  return '<p class="muted small cav">' + L.join(' ') + '</p>';
}

function drawPivot(ctx, w, h, PV, F, metric, unit) {
  let mx = 0; PV.xs.forEach((x) => x.cells.forEach((c) => { if (c.st) { mx = Math.max(mx, c.st.m + (Number.isFinite(c.st.s) ? c.st.s : 0)); c.st.v.forEach((v) => { mx = Math.max(mx, v); }); } }));
  const two = PV.xs.some((x) => x.label.includes(' · '));
  const fr = frame(w, h, 0, Math.max(1, PV.xs.length), 0, (mx || 1) * 1.12, { L: 60, B: two ? 46 : 32, T: 28 });
  axes(ctx, fr, { ylab: metric === 'iemg' ? unit + '·s' : unit, noX: true });
  if (unit === '%MVIC' && metric !== 'iemg') { const y = fr.Y(100); if (y > fr.T) { ctx.save(); ctx.strokeStyle = '#94a3b8'; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(fr.L, y); ctx.lineTo(fr.L + fr.W, y); ctx.stroke(); ctx.restore(); } }
  const nl = PV.LV.length, gw = fr.W / Math.max(1, PV.xs.length), bw = Math.min(56, gw * 0.78 / nl);
  ctx.save(); ctx.textAlign = 'center';
  PV.xs.forEach((x, gi) => {
    const cx = fr.L + gw * (gi + 0.5);
    if (gi) { ctx.strokeStyle = '#eef2f5'; ctx.beginPath(); ctx.moveTo(fr.L + gw * gi + 0.5, fr.T); ctx.lineTo(fr.L + gw * gi + 0.5, fr.T + fr.H); ctx.stroke(); }
    x.cells.forEach((c, j) => {
      const st = c.st; if (!st) return;
      const bx = cx + (j - (nl - 1) / 2) * bw, col = lvCol(F, PV.LV[j], j);
      ctx.fillStyle = col; ctx.globalAlpha = 0.85; ctx.fillRect(bx - bw / 2 + 3, fr.Y(st.m), bw - 6, fr.Y(0) - fr.Y(st.m)); ctx.globalAlpha = 1;
      if (Number.isFinite(st.s)) { ctx.strokeStyle = '#1f2a33'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(bx, fr.Y(st.m)); ctx.lineTo(bx, fr.Y(st.m + st.s)); ctx.moveTo(bx - 5, fr.Y(st.m + st.s)); ctx.lineTo(bx + 5, fr.Y(st.m + st.s)); ctx.stroke(); }
      st.v.forEach((v, i) => { const jx = bx + (st.v.length > 1 ? (i / (st.v.length - 1) - 0.5) * Math.min(bw * 0.5, 18) : 0); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1f2a33'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(jx, fr.Y(v), 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
      const top = Math.min(fr.Y(st.m + (Number.isFinite(st.s) ? st.s : 0)), ...st.v.map((v) => fr.Y(v) - 3));
      ctx.fillStyle = '#1f2a33'; ctx.font = '600 11px system-ui'; ctx.fillText(f(st.m, 0), bx, top - 5);
    });
    ctx.fillStyle = '#1f2a33'; ctx.font = '600 12px system-ui';
    const parts = x.label.split(' · '), l1 = parts.slice(0, Math.ceil(parts.length / 2)).join(' · '), l2 = parts.slice(Math.ceil(parts.length / 2)).join(' · ');
    const fit = (s) => { let t = s; while (t.length > 4 && ctx.measureText(t).width > gw - 6) t = t.slice(0, -2); return t === s ? s : t + '…'; };
    ctx.fillText(fit(parts.length > 1 ? l1 : x.label), cx, fr.T + fr.H + 16);
    if (parts.length > 1) { ctx.font = '12px system-ui'; ctx.fillText(fit(l2), cx, fr.T + fr.H + 32); }
  });
  let lx = fr.L + 4; ctx.textAlign = 'left'; ctx.font = '600 12px system-ui';
  PV.LV.forEach((l, j) => { const nm = lvName(F, l); ctx.fillStyle = lvCol(F, l, j); ctx.fillRect(lx, 9, 13, 11); ctx.fillStyle = '#1f2a33'; ctx.fillText(nm, lx + 17, 19); lx += ctx.measureText(nm).width + 34; });
  ctx.restore();
  return fr;
}
function drawPanelWf(ctx, w, h, PV, F, unit) {
  const X = PV.xs[A.cmpPanel | 0], x = Float64Array.from({ length: 101 }, (_, j) => j);
  const G = X ? X.cells.map((c) => curveStat(c.obs)) : [];
  let mx = 0; G.forEach((g) => { if (g) for (let j = 0; j < 101; j++) mx = Math.max(mx, g.m[j] + g.s[j]); });
  const fr = frame(w, h, 0, 100, 0, (mx || 1) * 1.08, { L: 60 });
  axes(ctx, fr, { ylab: unit, xlab: '% of the ' + W().one, xGrid: true });
  G.forEach((g, j) => {
    if (!g) return; const col = lvCol(F, PV.LV[j], j);
    ctx.save(); ctx.globalAlpha = 0.13; ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < 101; i++) ctx.lineTo(fr.X(i), fr.Y(g.m[i] + g.s[i]));
    for (let i = 100; i >= 0; i--) ctx.lineTo(fr.X(i), fr.Y(Math.max(0, g.m[i] - g.s[i])));
    ctx.closePath(); ctx.fill(); ctx.restore();
    line(ctx, fr, x, g.m, { col, width: 2.4 });
  });
  if (G.every((g) => !g)) { ctx.fillStyle = '#5b6770'; ctx.font = '13px system-ui'; ctx.fillText('Needs ' + W().many + ' marked in the files (Step 2).', fr.L + 12, fr.T + 24); }
  return fr;
}
function pivotRows(O, PV, F, metric, unit) {
  const rows = [['participants', 'exercise', 'muscle', 'side', 'compared', 'level', 'value', 'unit', 'mean', 'SD', 'n', 'n_of', 'values']];
  PV.xs.forEach((x) => x.cells.forEach((c, j) => {
    if (!c.st) return; const o = c.obs[0];
    rows.push([levels(c.obs, 'participant').join('; '), o.exercise, o.muscle, SIDE_L[o.side] || '', FNAME[F], lvName(F, PV.LV[j]), metric, metric === 'iemg' ? unit + '·s' : unit, fx(c.st.m), fx(c.st.s), c.st.n, c.st.of, c.st.v.map((v) => v.toFixed(3)).join(' ')]);
  }));
  if (F === 'side') {
    rows.push([]); rows.push(['participant', 'exercise', 'muscle', 'left_mean', 'right_mean', 'higher_side', 'asymmetry_pct', 'rep_CV_pct']);
    asymRows(O, metric).forEach((r) => rows.push([r.pp, r.ex, r.mu, r.L ? fx(r.L.m) : '', r.R ? fx(r.R.m) : '', r.high ? SIDE_L[r.high] : '', fx(r.asym), fx(r.cv)]));
  }
  return rows;
}

// The per-file table and timing/co-contraction (grouped by exercise, participant or both).
function renderMore(D) {
  const el = $('cmpMoreBox'); if (!el) return;
  const keys = muscleKeys().filter((k) => D.some((d) => d.per[k])), unit = D[0].unit, metric = A.cmpMetric || 'mean', w = W();
  D.forEach((d) => { d.group = groupKey(d.t); });
  const groups = []; D.forEach((d) => { if (!groups.includes(d.group)) groups.push(d.group); });
  let h = '<div class="row tight"><label class="inline" for="cmpGroup" style="margin:0">Group by</label><select id="cmpGroup" class="mini" style="width:auto">' + [['condition', 'Exercise or condition'], ['athlete', 'Participant'], ['both', 'Participant and condition'], ['none', 'No groups']].map(([v, l]) => '<option value="' + v + '"' + ((A.cmpGroup || 'condition') === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></div>';
  h += '<div class="tablewrap" style="max-height:440px"><table class="restab"><thead><tr><th>File</th><th>Group</th><th>' + w.Many + '</th>' + keys.map((k) => '<th style="color:' + muscle(k).col + '">' + esc(muscle(k).short) + '</th>').join('') + '</tr></thead><tbody>';
  groups.forEach((g) => {
    const rows = D.filter((d) => d.group === g);
    rows.forEach((d) => { h += '<tr><td>' + esc(trialLabel(d.t)) + '</td><td class="small">' + esc(g) + '</td><td class="num">' + (d.type === 'reps' ? d.n : 'whole') + '</td>' + keys.map((k) => { const p = d.per[k]; if (!p) return '<td></td>'; const v = p[metric]; return '<td class="num">' + f(mean(v), 1) + (v.length > 1 ? ' <span class="muted small">&plusmn; ' + f(sd(v), 1) + '</span>' : '') + (p.normed ? '' : ' <span class="muted small">µV</span>') + '</td>'; }).join('') + '</tr>'; });
  });
  h += '</tbody></table></div><p class="muted small">' + METRICS[metric] + ' in ' + (metric === 'iemg' ? unit + '·s' : unit) + ', mean &plusmn; SD of the ' + w.many + ' in each file.</p>';
  if (keys.length >= 2) {
    const set = SET(), w1 = w.one;
    if (!keys.includes(set.pairA)) set.pairA = keys[0];
    if (!keys.includes(set.pairB) || set.pairB === set.pairA) set.pairB = keys.find((k) => k !== set.pairA);
    const T = timing(D, groups, set.pairA, set.pairB);
    h += '<h3>Timing and co-contraction for each group</h3><p class="muted" style="margin:.2rem 0">From each group&rsquo;s average ' + w1 + ' (every ' + w1 + ' in the group, 0&ndash;100%), so it works when each muscle is in its own file. On = above ' + set.onPct + '% of the muscle&rsquo;s average peak, for at least ' + set.onMinMs + ' ms. CI = co-contraction index of the two average curves (Falconer and Winter, 1985).</p>'
      + '<div class="row tight"><label class="inline" for="cpA" style="margin:0">Muscle A</label><select id="cpA" class="mini" style="width:auto">' + keys.map((k) => '<option value="' + esc(k) + '"' + (k === set.pairA ? ' selected' : '') + '>' + esc(muscle(k).short) + '</option>').join('') + '</select><label class="inline" for="cpB" style="margin:0">Muscle B</label><select id="cpB" class="mini" style="width:auto">' + keys.map((k) => '<option value="' + esc(k) + '"' + (k === set.pairB ? ' selected' : '') + '>' + esc(muscle(k).short) + '</option>').join('') + '</select></div>'
      + '<div class="tablewrap" style="max-height:none"><table class="restab"><thead><tr><th>Group</th><th style="color:' + muscle(set.pairA).col + '">' + esc(muscle(set.pairA).short) + ' on (% of the ' + w1 + ')</th><th>active</th><th style="color:' + muscle(set.pairB).col + '">' + esc(muscle(set.pairB).short) + ' on</th><th>active</th><th>Both on</th><th>CI (%)</th></tr></thead><tbody>'
      + T.map((r) => '<tr><td>' + esc(r.g) + '</td>' + [r.a, r.b].map((x) => (x ? '<td class="small">' + (x.B.length ? x.B.map(burstTxt).join('; ') : '&ndash;') + '</td><td class="num">' + f(x.active, 0) + '%</td>' : '<td class="muted small" colspan="2">not in this group</td>')).join('') + '<td class="num"><strong>' + f(r.both, 0) + (Number.isFinite(r.both) ? '%' : '') + '</strong></td><td class="num"><strong>' + f(r.ci, 1) + '</strong></td></tr>').join('')
      + '</tbody></table></div><div class="row tight"><button class="btn small" id="cmpTimCsv" type="button">Timing and co-contraction (CSV)</button></div>';
  }
  el.innerHTML = h;
  $('cmpGroup').addEventListener('change', function () { A.cmpGroup = this.value; renderMore(D); });
  if ($('cpA')) [['cpA', 'pairA'], ['cpB', 'pairB']].forEach(([id, k]) => $(id).addEventListener('change', function () { SET()[k] = this.value; renderMore(D); }));
  if ($('cmpTimCsv')) $('cmpTimCsv').addEventListener('click', () => download('emg_session_timing.csv', new Blob([toCsv(timingRows(D, groups))], { type: 'text/csv' })));
}

// Each group's average cycle for a muscle (all its cycles pooled), with on/off from it.
function groupCurve(D, g, k) {
  const rows = D.filter((d) => d.group === g && d.per[k] && d.per[k].wf);
  const curves = [].concat(...rows.map((d) => d.per[k].wf.curves)); if (!curves.length) return null;
  const m = new Float64Array(101); for (let j = 0; j < 101; j++) m[j] = mean(curves.map((c) => c[j]));
  let pk = 0; for (let j = 0; j < 101; j++) pk = Math.max(pk, m[j]);
  const set = SET(), len = mean(rows.map((d) => d.len)), thr = pk * set.onPct / 100;
  return Object.assign(curveBursts(m, thr, set.onMinMs / 1000 / len * 100, rows.every((d) => d.cyclic)), { m, n: curves.length });
}
function timing(D, groups, kA, kB) {
  return groups.map((g) => {
    const a = groupCurve(D, g, kA), b = groupCurve(D, g, kB);
    let ci = NaN;
    if (a && b) { let c = 0, s2 = 0; for (let j = 0; j < 101; j++) { c += Math.min(a.m[j], b.m[j]); s2 += a.m[j] + b.m[j]; } ci = s2 > 0 ? 2 * c / s2 * 100 : NaN; }
    return { g, a, b, both: bothOn(a, b), ci };
  });
}
function timingRows(D, groups) {
  const set = SET(), keys = muscleKeys().filter((k) => D.some((d) => d.per[k]));
  const rows = [['group', 'muscle', 'cycles', 'active_pct', 'bursts_pct_of_cycle', 'paired_with', 'both_on_pct', 'co-contraction_index']];
  groups.forEach((g) => keys.forEach((k) => {
    const a = groupCurve(D, g, k); if (!a) return;
    const o = k === set.pairA ? set.pairB : k === set.pairB ? set.pairA : '', T = o ? timing(D, [g], set.pairA, set.pairB)[0] : null;
    rows.push([g, muscle(k).short, a.n, a.active.toFixed(1), a.B.map((b) => b.on + '-' + b.off).join('; '), o ? muscle(o).short : '', T && Number.isFinite(T.both) ? T.both.toFixed(1) : '', T && Number.isFinite(T.ci) ? T.ci.toFixed(2) : '']);
  }));
  return rows;
}

function wideRows(D, keys) {
  const head = ['participant', 'exercise', 'side', 'trial', 'file', 'windows', 'n'];
  keys.forEach((k) => { const s = muscle(k).short; head.push(s + '_peak', s + '_peak_SD', s + '_mean', s + '_mean_SD', s + '_iEMG', s + '_unit'); });
  const rows = [head];
  D.forEach((d) => {
    const L = d.t.labels, r = [L.athlete || '', L.condition || '', L.side || '', L.trial || '', d.t.name, d.type === 'reps' ? 'reps' : 'whole trial', d.n];
    keys.forEach((k) => { const p = d.per[k]; if (!p) { r.push('', '', '', '', '', ''); return; } r.push(fx(mean(p.peak)), fx(sd(p.peak)), fx(mean(p.mean)), fx(sd(p.mean)), fx(mean(p.iemg)), p.normed ? d.unit : 'µV'); });
    rows.push(r);
  });
  return rows;
}
function wfRows(D, keys) {
  const head = ['participant', 'exercise', 'trial', 'muscle', 'side', 'muscle_name', 'reps', 'statistic'].concat(Array.from({ length: 101 }, (_, j) => j + '%'));
  const rows = [head];
  D.forEach((d) => keys.forEach((k) => {
    const p = d.per[k]; if (!p || !p.wf) return; const L = d.t.labels;
    const m = muscle(k), sdn = m.side || L.side || '';
    rows.push([L.athlete || '', L.condition || '', L.trial || '', m.short, sdn, m.base || m.short, p.wf.n, 'mean'].concat(Array.from(p.wf.mean, (v) => v.toFixed(3))));
    rows.push([L.athlete || '', L.condition || '', L.trial || '', m.short, sdn, m.base || m.short, p.wf.n, 'SD'].concat(Array.from(p.wf.sd, (v) => v.toFixed(3))));
  }));
  return rows;
}
const fx = (v) => (Number.isFinite(v) ? v.toFixed(3) : '');
export function barSnapshot() { return barChart ? barChart.snapshot(900, 420, 2) : null; }
