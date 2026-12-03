// The bar above the EMG graph: switch file without scrolling up to the table, and tick other files to draw their
// envelopes on the same lanes (matched by muscle), lined up at the start of the first rep or of each recording.
import { A, $, esc, trialLabel } from './state.js?v=1.6.1';
import { analyse } from './emg.js?v=1.6.1';

const OCOL = ['#be185d', '#0f766e', '#d97706', '#7c3aed', '#0891b2', '#65a30d', '#dc2626', '#475569', '#c026d3', '#0369a1'];
const on = new Set();
let align = 'rep', cache = null, moreOpen = false;
const colOf = (t) => OCOL[A.session.trials.indexOf(t) % OCOL.length];
// the first rep when both files have reps, otherwise the start of the recording
const hasRep = (R) => !!(R.reps && R.reps.length);
const anchor = (R, Q) => (align === 'rep' && hasRep(R) && hasRep(Q) ? R.reps[0].i0 : 0);
const lab = (t) => trialLabel(t) + (t.role === 'mvic' ? ' (MVIC: ' + (t.name || '').replace(/\.[^.]+$/, '') + ')' : t.role === 'ref' ? ' (reference)' : '');
function changed() { cache = null; if (A.fn.redrawMain) A.fn.redrawMain(); }

export function renderTrialBar() {
  const el = $('trialBar'); if (!el) return;
  const T = A.session.trials, S = A.S; cache = null;
  if (!S || T.length < 2) { el.innerHTML = S ? '<span class="muted small">Add more files to switch between them here or draw several on one graph.</span>' : ''; return; }
  const k = T.indexOf(S);
  [...on].forEach((id) => { if (!T.some((t) => t.id === id)) on.delete(id); });
  const others = T.filter((t) => t !== S);
  let h = '<div class="tb-row"><span class="tb-lab">File</span>'
    + '<button type="button" class="btn small ghost" id="tbPrev" title="Previous file"' + (k > 0 ? '' : ' disabled') + '>&lsaquo;</button>'
    + '<select id="tbSel" class="mini" aria-label="Open file">' + T.map((t, j) => '<option value="' + j + '"' + (j === k ? ' selected' : '') + '>' + (j + 1) + '. ' + esc(lab(t)) + '</option>').join('') + '</select>'
    + '<button type="button" class="btn small ghost" id="tbNext" title="Next file"' + (k < T.length - 1 ? '' : ' disabled') + '>&rsaquo;</button>'
    + '<span class="muted small">' + (k + 1) + ' of ' + T.length + '</span></div>'
    + '<details class="tb-more"' + (on.size || moreOpen ? ' open' : '') + '><summary>Draw other files on top' + (on.size ? ' (' + on.size + ')' : '') + '</summary><div class="tb-row"><span class="chips">'
    + others.map((t) => { const a = on.has(t.id); return '<button type="button" class="chip' + (a ? ' active' : '') + '" data-ov="' + t.id + '" aria-pressed="' + a + '"' + (a ? ' style="background:' + colOf(t) + ';border-color:' + colOf(t) + '"' : '') + '>' + esc(lab(t)) + '</button>'; }).join('')
    + '</span>' + (others.length > 1 ? '<button type="button" class="btn small ghost" id="tbAll">' + (others.every((t) => on.has(t.id)) ? 'None' : 'All') + '</button>' : '') + '</div>';
  if (on.size) h += '<div class="tb-row"><span class="tb-lab">Line up at</span><select id="tbAlign" class="mini" style="width:auto"><option value="rep"' + (align === 'rep' ? ' selected' : '') + '>the start of the first rep or stride (if both are marked)</option><option value="rec"' + (align === 'rec' ? ' selected' : '') + '>the start of each recording</option></select>'
    + '<span class="muted small">The open file is drawn in each muscle&rsquo;s own colour; the others in the colours above, on the lane of the same muscle.</span></div>';
  h += '</details>';
  el.innerHTML = h;
  const det = el.querySelector('.tb-more'); if (det) det.addEventListener('toggle', () => { moreOpen = det.open; });
  const open = (j) => { if (j >= 0 && j < T.length && j !== k) A.fn.openTrial(j); };
  $('tbSel').addEventListener('change', function () { open(+this.value); });
  $('tbPrev').addEventListener('click', () => open(k - 1));
  $('tbNext').addEventListener('click', () => open(k + 1));
  el.querySelectorAll('[data-ov]').forEach((b) => b.addEventListener('click', () => { const id = b.getAttribute('data-ov'); if (on.has(id)) on.delete(id); else on.add(id); renderTrialBar(); changed(); }));
  if ($('tbAll')) $('tbAll').addEventListener('click', () => { const all = others.every((t) => on.has(t.id)); others.forEach((t) => { if (all) on.delete(t.id); else on.add(t.id); }); renderTrialBar(); changed(); });
  if ($('tbAlign')) $('tbAlign').addEventListener('change', function () { align = this.value; changed(); });
}

// per muscle key: the other files' envelopes on the open file's time axis, in the same units as its lane
export function overlays() {
  const S = A.S, R = A.R; if (!S || !R || !R.ok || !on.size) return {};
  if (cache && cache.R === R) return cache.out;
  const out = {};
  A.session.trials.forEach((t) => {
    if (t === S || !on.has(t.id)) return;
    let Q; try { Q = analyse(t); } catch (e) { return; } if (!Q || !Q.ok) return;
    const shift = anchor(R, Q) / R.fs - anchor(Q, R) / Q.fs;
    Q.pr.ch.forEach((c, kq) => {
      const k = R.pr.ch.findIndex((x) => x.key === c.key); if (k < 0 || !!R.N[k] !== !!Q.N[kq]) return;
      const y0 = Q.N[kq] || c.env, s = Q.N[kq] ? 1 : 1e6, x = new Float64Array(c.n), y = new Float64Array(c.n);
      for (let i = 0; i < c.n; i++) { x[i] = i / Q.fs + shift; y[i] = y0[i] * s; }
      (out[c.key] = out[c.key] || []).push({ x, y, col: colOf(t), name: lab(t) });
    });
  });
  cache = { R, out }; return out;
}
export function overlayMax(x0, x1) {
  let m = 0; Object.values(overlays()).forEach((L) => L.forEach((o) => { for (let i = 0; i < o.x.length; i++) if (o.x[i] >= x0 && o.x[i] <= x1 && o.y[i] > m) m = o.y[i]; }));
  return m;
}
export function drawLaneOverlays(ctx, fr, key, line) {
  (overlays()[key] || []).forEach((o) => {
    let i0 = 0, i1 = o.x.length - 1;
    while (i0 < i1 && o.x[i0] < fr.x0) i0++; while (i1 > i0 && o.x[i1] > fr.x1) i1--;
    i0 = Math.max(0, i0 - 1); i1 = Math.min(o.x.length - 1, i1 + 1);
    if (i1 > i0) line(ctx, fr, o.x, o.y, { col: o.col, width: 1.6, i0, i1 });
  });
}
