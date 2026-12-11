// The bar above the force-time graph: switch the open trial without scrolling up to the session table, and tick
// other trials in the session to draw their force on the same graph, lined up at an event.
import { A, $, esc, trialLabel } from './state.js?v=2.10.0';
import { analyseTrial } from './compare.js?v=2.10.0';

const OCOL = ['#be185d', '#0f766e', '#d97706', '#7c3aed', '#0891b2', '#65a30d', '#dc2626', '#475569', '#c026d3', '#0369a1'];
const on = new Set(); // ids of the trials drawn on top
let align = 'to';
const isJ = (t) => !t.set.type || t.set.type === 'jump';
const colOf = (t) => OCOL[A.session.trials.indexOf(t) % OCOL.length];

// where each trial is lined up: an event of the jump, or the start of the first window for other data
function anchor(R, key) {
  if (!R || !R.ok) return -1;
  if (key === 'rec') return 0;
  if (R.generic) return R.windows.length ? R.windows[0].i0 : -1;
  if (key === 'to') return R.jump === 'res' ? R.pkI : R.TO;
  return R.jump === 'dj' ? R.TD : R.onset;
}
function redraw() { if (A.fn.redrawMain) A.fn.redrawMain(); }

export function renderTrialBar() {
  const el = $('trialBar'); if (!el) return;
  const T = A.session.trials, S = A.S;
  if (!S || T.length < 2) { el.innerHTML = S ? '<span class="muted small">Add more files (Add files, top right) to switch between trials here or draw several on one graph.</span>' : ''; return; }
  const k = T.indexOf(S), jump = isJ(S);
  [...on].forEach((id) => { if (!T.some((t) => t.id === id)) on.delete(id); });
  const others = T.filter((t) => t !== S && isJ(t) === jump);
  if (!jump && align === 'to') align = 'win';
  if (jump && align === 'win') align = 'to';
  const aOpts = jump ? [['to', S.set.jump === 'res' ? 'peak braking force (take-off in a jump)' : S.set.jump === 'hop' ? 'take-off of the first jump' : 'take-off'], ['onset', 'start of movement (touchdown in a DJ)'], ['rec', 'the start of each recording']] : [['win', 'the start of the first window'], ['rec', 'the start of each recording']];
  let h = '<div class="tb-row"><span class="tb-lab">Trial</span>'
    + '<button type="button" class="btn small ghost" id="tbPrev" title="Previous trial"' + (k > 0 ? '' : ' disabled') + '>&lsaquo;</button>'
    + '<select id="tbSel" class="mini" aria-label="Open trial">' + T.map((t, j) => '<option value="' + j + '"' + (j === k ? ' selected' : '') + '>' + (j + 1) + '. ' + esc(trialLabel(t)) + '</option>').join('') + '</select>'
    + '<button type="button" class="btn small ghost" id="tbNext" title="Next trial"' + (k < T.length - 1 ? '' : ' disabled') + '>&rsaquo;</button>'
    + '<span class="muted small">' + (k + 1) + ' of ' + T.length + '</span></div>';
  if (others.length) {
    h += '<div class="tb-row"><span class="tb-lab">Also draw</span><span class="chips">'
      + others.map((t) => { const a = on.has(t.id); return '<button type="button" class="chip' + (a ? ' active' : '') + '" data-ov="' + t.id + '" aria-pressed="' + a + '"' + (a ? ' style="background:' + colOf(t) + ';border-color:' + colOf(t) + '"' : '') + '>' + esc(trialLabel(t)) + '</button>'; }).join('')
      + '</span>' + (others.length > 1 ? '<button type="button" class="btn small ghost" id="tbAll">' + (others.every((t) => on.has(t.id)) ? 'None' : 'All') + '</button>' : '') + '</div>';
    if (on.size) h += '<div class="tb-row"><span class="tb-lab">Line up at</span><select id="tbAlign" class="mini" style="width:auto">' + aOpts.map(([v, l]) => '<option value="' + v + '"' + (v === align ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>'
      + '<span class="muted small">The open trial is the thick blue line; the others are drawn as total ' + (jump ? 'vertical ' : '') + 'force, each in the units chosen on the right.</span></div>';
  }
  el.innerHTML = h;
  const open = (j) => { if (j >= 0 && j < T.length && j !== k) A.fn.openTrial(j); };
  $('tbSel').addEventListener('change', function () { open(+this.value); });
  $('tbPrev').addEventListener('click', () => open(k - 1));
  $('tbNext').addEventListener('click', () => open(k + 1));
  el.querySelectorAll('[data-ov]').forEach((b) => b.addEventListener('click', () => { const id = b.getAttribute('data-ov'); if (on.has(id)) on.delete(id); else on.add(id); renderTrialBar(); redraw(); }));
  if ($('tbAll')) $('tbAll').addEventListener('click', () => { const all = others.every((t) => on.has(t.id)); others.forEach((t) => { if (all) on.delete(t.id); else on.add(t.id); }); renderTrialBar(); redraw(); });
  if ($('tbAlign')) $('tbAlign').addEventListener('change', function () { align = this.value; redraw(); });
}

// the other trials as { x (s, on the open trial's time axis), y (display units), col, name }
export function overlays() {
  const S = A.S, R = A.R; if (!S || !R || !R.ok || !on.size) return [];
  const a0 = anchor(R, align); if (a0 < 0) return [];
  const out = [];
  A.session.trials.forEach((t) => {
    if (t === S || !on.has(t.id) || isJ(t) !== isJ(S)) return;
    const Q = analyseTrial(t).R; if (!Q || !Q.ok) return;
    const a = anchor(Q, align); if (a < 0) return;
    const y0 = Q.generic ? ((Q.ch.find((c) => c.id === 'tot') || Q.ch[0]) || {}).y : Q.F; if (!y0) return;
    const k = Q.BW > 0 ? (A.units === 'Nkg' ? Q.m : A.units === 'BW' ? Q.BW : 1) : 1;
    const shift = a0 / R.fs - a / Q.fs, x = new Float64Array(Q.n), y = new Float64Array(Q.n);
    for (let i = 0; i < Q.n; i++) { x[i] = i / Q.fs + shift; y[i] = y0[i] / k; }
    out.push({ x, y, col: colOf(t), name: trialLabel(t) });
  });
  return out;
}
// lowest and highest overlay values between x0 and x1 (display units), to fit the y axis
export function overlayRange(ov, x0, x1) {
  let lo = Infinity, hi = -Infinity;
  ov.forEach((o) => { for (let i = 0; i < o.x.length; i++) if (o.x[i] >= x0 && o.x[i] <= x1) { const v = o.y[i]; if (v < lo) lo = v; if (v > hi) hi = v; } });
  return Number.isFinite(lo) ? [lo, hi] : [];
}
// draw them, each with its name at the right-hand end of what is visible
export function drawOverlays(ctx, fr, ov, line) {
  ov.forEach((o) => {
    let i0 = 0, i1 = o.x.length - 1;
    while (i0 < i1 && o.x[i0] < fr.x0) i0++; while (i1 > i0 && o.x[i1] > fr.x1) i1--;
    i0 = Math.max(0, i0 - 1); i1 = Math.min(o.x.length - 1, i1 + 1);
    if (i1 > i0) line(ctx, fr, o.x, o.y, { col: o.col, width: 1.8, i0, i1 });
  });
  if (!ov.length) return;
  ctx.save(); ctx.font = '600 11px system-ui, Arial, sans-serif'; ctx.textBaseline = 'middle';
  let lx = fr.L + 8; const ly = fr.T + 28;
  ov.forEach((o) => { ctx.fillStyle = 'rgba(255,255,255,.85)'; const tw = ctx.measureText(o.name).width; ctx.fillRect(lx - 3, ly - 8, tw + 30, 16); ctx.strokeStyle = o.col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 18, ly); ctx.stroke(); ctx.fillStyle = '#1f2a33'; ctx.fillText(o.name, lx + 22, ly); lx += tw + 36; });
  ctx.restore();
}
