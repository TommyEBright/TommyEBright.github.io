// Sampling and Filtering: how fast to sample a movement (sampling, aliasing, Nyquist, real rates) and how to filter
// it (noise and differentiation, filter types, the Butterworth filter, Winter's residual analysis, the ends of a trial,
// matched cut-offs), using our own lab data. Dr Tommy Bright, Plymouth Marjon University.
const $ = (id) => document.getElementById(id);
const f = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '-');
const TAU = 2 * Math.PI;

// ---------------------------------------------------------------- maths
// Butterworth filter as 2nd order sections (bilinear transform, so the cut-off is exact; Robertson & Dowling, 2003).
// Several passes lower the gain at the cut-off, so the cut-off is corrected: C = (2^(1/passes) - 1)^(1/(2 x order))
// (0.802 for a 2nd order filter run twice; Winter, 2009).
const QS = { 2: [Math.SQRT1_2], 4: [0.5412, 1.3066] };
function corrected(fc, fs, type, order, passes, correct) {
  if (!correct || passes === 1) return fc;
  const C = Math.pow(Math.pow(2, 1 / passes) - 1, 1 / (2 * order)), w = Math.tan(Math.PI * fc / fs);
  const w2 = type === 'low' ? w / C : w * C;
  return Math.min(0.49 * fs, Math.atan(w2) * fs / Math.PI);
}
function biquad(type, fc, fs, Q) {
  const w0 = TAU * fc / fs, c = Math.cos(w0), al = Math.sin(w0) / (2 * Q), a0 = 1 + al;
  const b = type === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  return { b: b.map((v) => v / a0), a: [-2 * c / a0, (1 - al) / a0] };
}
function runSec(x, s) { // one 2nd order section, forwards, starting from rest
  const y = new Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = s.b[0] * x[i] + s.b[1] * x1 + s.b[2] * x2 - s.a[0] * y1 - s.a[1] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
function onePass(x, type, fcd, fs, order) { let y = x; QS[order].forEach((Q) => { y = runSec(y, biquad(type, fcd, fs, Q)); }); return y; }
// o: { type: 'low'|'high'|'band', fc, fc2 (band: the upper cut-off), order: 2|4, passes: 1|2, correct, pad: 'reflect'|'none' }
function filt(x, fs, o) {
  const order = o.order || 2, passes = o.passes || 2, correct = o.correct !== false, n = x.length;
  const stages = o.type === 'band' ? [['high', o.fc], ['low', o.fc2]] : [[o.type, o.fc]];
  const lowest = Math.min(...stages.map((s) => s[1]));
  const L = o.pad === 'none' ? 0 : Math.min(n - 1, Math.max(30, Math.round(3 * fs / lowest)));
  let y = [];
  for (let i = L; i >= 1; i--) y.push(2 * x[0] - x[i]);
  for (let i = 0; i < n; i++) y.push(x[i]);
  for (let i = n - 2; i >= n - 1 - L; i--) y.push(2 * x[n - 1] - x[i]);
  // the filter starts from rest at the first value it sees (no padding means that value is the real first frame)
  const run = (v, type, fcd) => { const v0 = type === 'low' ? v[0] : 0; return onePass(v.map((q) => q - v0), type, fcd, fs, order).map((q) => q + v0); };
  stages.forEach(([type, fc]) => {
    const fcd = corrected(fc, fs, type, order, passes, correct);
    y = run(y, type, fcd);
    if (passes === 2) y = run(y.slice().reverse(), type, fcd).reverse();
  });
  const out = y.slice(L, L + n);
  return out;
}
// the filter's gain at frequency fr (exact for the bilinear Butterworth)
function gain(fr, fs, o) {
  const order = o.order || 2, passes = o.passes || 2, correct = o.correct !== false;
  const one = (type, fc) => { const fcd = corrected(fc, fs, type, order, passes, correct), r = Math.tan(Math.PI * Math.min(fr, 0.4999 * fs) / fs) / Math.tan(Math.PI * fcd / fs); const g = type === 'low' ? 1 / Math.sqrt(1 + Math.pow(r, 2 * order)) : 1 / Math.sqrt(1 + Math.pow(1 / Math.max(r, 1e-9), 2 * order)); return Math.pow(g, passes); };
  return o.type === 'band' ? one('high', o.fc) * one('low', o.fc2) : one(o.type, o.fc);
}
const cdiff = (y, fs) => y.map((_, i) => (i > 0 && i < y.length - 1 ? (y[i + 1] - y[i - 1]) * fs / 2 : NaN));
const rms = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
function fft(re) { // in place, radix 2; returns [re, im]
  const n = re.length, im = new Array(n).fill(0);
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -TAU / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const a = i + k, b = a + len / 2, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
  return [re, im];
}
const pow2 = (n) => { let p = 1; while (p < n) p <<= 1; return p; };
function detrend(y) { const n = y.length, a = y[0], b = y[n - 1]; return y.map((v, i) => v - (a + (b - a) * i / (n - 1))); }
// power spectrum and the cumulative share of power below each frequency
function spectrum(y, fs) {
  const d = detrend(y), mean = d.reduce((s, v) => s + v, 0) / d.length, N = pow2(d.length), re = new Array(N).fill(0);
  d.forEach((v, i) => { re[i] = v - mean; });
  const [R, I] = fft(re), half = N / 2, P = [], F = [];
  for (let k = 1; k <= half; k++) { P.push(R[k] * R[k] + I[k] * I[k]); F.push(k * fs / N); }
  const tot = P.reduce((s, v) => s + v, 0); let c = 0; const C = P.map((v) => (c += v) / tot * 100);
  const at = (q) => F[C.findIndex((v) => v >= q)];
  return { F, P, C, at };
}
function ifftReal(R, I) { const n = R.length, re = R.slice(), im = I.map((v) => -v); const [a] = fftC(re, im); return a.map((v) => v / n); }
function fftC(re, im) { // complex in place
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -TAU / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const a = i + k, b = a + len / 2, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
  return [re, im];
}
function lowIdeal(y, fs, fk) { // rebuild from the waves up to fk Hz
  const n = y.length, a = y[0], b = y[n - 1], d = detrend(y), ext = d.concat(d.slice(1, -1).reverse().map((v) => -v)), N = pow2(ext.length);
  const re = new Array(N).fill(0), im = new Array(N).fill(0); ext.forEach((v, i) => { re[i] = v; });
  fftC(re, im);
  for (let k = 0; k < N; k++) { const fr = Math.min(k, N - k) * fs / N; if (fr > fk) { re[k] = 0; im[k] = 0; } }
  const out = ifftReal(re, im);
  return d.map((_, i) => out[i] + a + (b - a) * i / (n - 1));
}
// Winter's residual analysis: R(fc) = rms(raw - filtered); a straight line through the noise-only region (high cut-offs)
// meets fc = 0 at the noise's rms; the cut-off is where the residual comes down to that level.
function residuals(x, fs, fcs) { return fcs.map((fc) => { const y = filt(x, fs, { type: 'low', fc }); return rms(x.map((v, i) => v - y[i])); }); }
function winter(fcs, R, lo, hi) {
  const idx = fcs.map((v, i) => i).filter((i) => fcs[i] >= lo && fcs[i] <= hi), n = idx.length;
  const mx = idx.reduce((s, i) => s + fcs[i], 0) / n, my = idx.reduce((s, i) => s + R[i], 0) / n;
  const m = idx.reduce((s, i) => s + (fcs[i] - mx) * (R[i] - my), 0) / idx.reduce((s, i) => s + (fcs[i] - mx) ** 2, 0), c = my - m * mx;
  let k = R.findIndex((r) => r <= c); if (k < 0) k = R.length - 1;
  // interpolate between the two cut-offs either side
  const fc = k > 0 ? fcs[k - 1] + (R[k - 1] - c) / (R[k - 1] - R[k]) * (fcs[k] - fcs[k - 1]) : fcs[0];
  return { m, c, fc };
}
// seeded random numbers, so everyone sees the same "hand-clicked" noise
function rng(seed) { let s = seed >>> 0; return () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function gauss(r) { const u = Math.max(1e-12, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); }

// ---------------------------------------------------------------- data
const S = { part: 'sample', step: 0, fsS: 25, fKeep: 3, aF: 8, aS: 30, spc: 4, mode: 'hand', ftype: 'low', order: 2, passes: 2, correct: true, fc: 6, pad: 'reflect', fcF: 0, fcM: 6, anim: null };
let D = null;
function prep(J) {
  const H = J.hip, fs = H.fs, n = H.y.length, t = H.y.map((_, i) => i / fs);
  const r = rng(20261206), PX = 1 / 327.5; // 1 pixel = 3.05 mm in this video
  const hand = H.y.map((v) => v + 1.0 * PX * gauss(r)); // about one pixel of clicking error per frame
  const smooth = filt(H.y, fs, { type: 'low', fc: 12 });
  // force: the whole body's acceleration, a = (F - W) / m, lined up with the video (force file time = video time - 15.1 ms)
  const F = J.cmjF.y, fsF = J.cmjF.fs, W = F.slice(0, 500).reduce((s, v) => s + v, 0) / 500, m = W / 9.81;
  const aF = F.map((v) => (v - W) / m), tF = aF.map((_, i) => i / fsF);
  const atF = (tv, arr) => { const x = (tv - 0.0151) * fsF, i = Math.floor(x); if (i < 0 || i >= arr.length - 1) return NaN; return arr[i] + (arr[i + 1] - arr[i]) * (x - i); };
  const aFv = t.map((tv) => atF(tv, aF));
  // the centre of mass's vertical position from the force (integrated twice from quiet standing), seen at the video's 200 Hz
  const vF = [0], pF = [0]; for (let i = 1; i < aF.length; i++) { vF.push(vF[i - 1] + (aF[i] + aF[i - 1]) / 2 / fsF); pF.push(pF[i - 1] + (vF[i] + vF[i - 1]) / 2 / fsF); }
  const com = t.map((tv) => atF(tv, pF));
  // movement window: from 1 s before the lowest point to 1.4 s after it
  let lo = 0; for (let i = 0; i < n; i++) if (smooth[i] < smooth[lo]) lo = i;
  const flight = []; t.forEach((tv, i) => { if (aFv[i] < -8.5) flight.push(i); });
  const spec = { hip: spectrum(H.y, fs), cmjF: spectrum(J.cmjF.y, fsF), djF: spectrum(J.djF.y, J.djF.fs), emg: spectrum(J.emg.y, J.emg.fs) };
  const E = J.emg, tE = E.y.map((_, i) => i / E.fs);
  // a typical movement artefact (a slow wobble below 10 Hz), added to the EMG so the high-pass filter has something to remove
  const art = tE.map((tv) => 0.35 * Math.sin(TAU * 1.3 * tv) + 0.2 * Math.sin(TAU * 4.1 * tv + 1) + 0.12 * Math.sin(TAU * 7.7 * tv + 2));
  D = { com, fs, n, t, raw: H.y, hand, smooth, m, W, aF, tF, fsF, aFv, atF, lo, tLo: t[lo], flight, spec, emg: E.y, fsE: E.fs, tE, emgArt: E.y.map((v, i) => v + art[i]), dj: J.djF };
  D.land = flight.length ? t[flight[flight.length - 1]] + 1 / fs : D.tLo + 0.8;
  D.take = flight.length ? t[flight[0]] : D.tLo - 0.6;
  D.win = [Math.max(0, D.take - 1.1), Math.min(t[n - 1], D.land + 0.7)];
  const fcs = []; for (let v = 1; v <= 60; v += 0.5) fcs.push(v);
  D.fcs = fcs;
  D.res = { tracked: residuals(H.y, fs, fcs), hand: residuals(hand, fs, fcs) };
  D.win2 = { tracked: winter(fcs, D.res.tracked, 30, 60), hand: winter(fcs, D.res.hand, 30, 60) };
}
const sig = () => (S.mode === 'hand' ? D.hand : D.raw);
const lerpAt = (t, y, fs, tv) => { const x = tv * fs, i = Math.floor(x); if (i < 0 || i >= y.length - 1) return NaN; return y[i] + (y[i + 1] - y[i]) * (x - i); };
const slice = (t, y, a, b) => { const T = [], Y = []; t.forEach((tv, i) => { if (tv >= a && tv <= b) { T.push(tv); Y.push(y[i]); } }); return [T, Y]; };

// ---------------------------------------------------------------- drawing
const COL = { pos: '#1d4ed8', vel: '#0f766e', acc: '#ea580c', raw: '#94a3b8', force: '#16a34a', alias: '#dc2626', emg: '#7c3aed', noise: '#be185d' };
function nice(r, k) { const raw = r / k, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; }
let CV = null;
function canvas() {
  const cv = $('cv'), dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr; const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  return { x, W, H };
}
// panels: [{ lab, u, x: [a, b], logx, y: [lo, hi], xlab, series: [{ x, y, col, w, dash, dots, r, fill }], vlines: [{ x, col, lab, dash }], hlines: [{ y, col, lab, dash }], bands: [{ a, b, col, lab }], h (relative height) }]
function plot(panels, top = 0) {
  const { x, W, H } = canvas(), Lm = 66, Rm = 16, T = 12 + top, gap = 46, B = 40;
  const hs = panels.map((p) => p.h || 1), hsum = hs.reduce((a, b) => a + b, 0), avail = H - T - B - gap * (panels.length - 1);
  let y0 = T;
  panels.forEach((p, pi) => {
    const ph = avail * hs[pi] / hsum, [xa, xb] = p.x, lg = !!p.logx;
    const X = (v) => Lm + (lg ? (Math.log10(v) - Math.log10(xa)) / (Math.log10(xb) - Math.log10(xa)) : (v - xa) / (xb - xa)) * (W - Lm - Rm);
    let lo, hi;
    if (p.y) [lo, hi] = p.y; else { lo = Infinity; hi = -Infinity; p.series.forEach((s) => s.y.forEach((v, i) => { const xv = s.x[i]; if (Number.isFinite(v) && xv >= xa && xv <= xb) { lo = Math.min(lo, v); hi = Math.max(hi, v); } })); if (p.zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); } const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad; }
    const Y = (v) => y0 + (hi - v) / (hi - lo) * ph;
    x.save(); x.beginPath(); x.rect(Lm, y0, W - Lm - Rm, ph); x.clip();
    (p.bands || []).forEach((b) => { x.fillStyle = b.col; x.fillRect(X(b.a), y0, X(b.b) - X(b.a), ph); if (b.lab) { x.fillStyle = '#334155'; x.font = '600 11px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(b.lab, (X(b.a) + X(b.b)) / 2, y0 + ph - 6); } });
    x.restore();
    // grid
    const stp = nice(hi - lo, 4); x.font = '11px system-ui, sans-serif'; x.textAlign = 'right';
    for (let v = Math.ceil(lo / stp) * stp; v <= hi + 1e-12; v += stp) { x.strokeStyle = Math.abs(v) < stp / 1e6 ? '#64748b' : '#e5e7eb'; x.lineWidth = 1; x.beginPath(); x.moveTo(Lm, Y(v)); x.lineTo(W - Rm, Y(v)); x.stroke(); x.fillStyle = '#64748b'; x.fillText((p.yfmt ? p.yfmt(v) : +v.toFixed(6)) + '', Lm - 6, Y(v) + 4); }
    x.textAlign = 'center';
    if (lg) { [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].filter((v) => v >= xa && v <= xb).forEach((v) => { x.strokeStyle = '#eef1f4'; x.beginPath(); x.moveTo(X(v), y0); x.lineTo(X(v), y0 + ph); x.stroke(); x.fillStyle = '#64748b'; x.fillText(v + '', X(v), y0 + ph + 14); }); }
    else { const ts = nice(xb - xa, 6); for (let v = Math.ceil(xa / ts) * ts; v <= xb + 1e-9; v += ts) { x.fillStyle = '#64748b'; x.fillText(+v.toFixed(4) + '', X(v), y0 + ph + 14); } }
    x.fillStyle = '#475569'; x.font = '600 11px system-ui, sans-serif'; x.fillText(p.xlab || 'Time (s)', (Lm + W - Rm) / 2, y0 + ph + 29);
    x.font = '700 12px system-ui, sans-serif'; const tw0 = x.measureText(p.lab + (p.u ? ' (' + p.u + ')' : '')).width; x.font = '600 11px system-ui, sans-serif';
    const lw0 = p.series.filter((s) => s.name).reduce((a, s) => a + x.measureText(s.name).width + 30, 0), line2 = lw0 > 0 && Lm + 6 + tw0 + 16 + lw0 > W - Rm, vb = line2 ? 46 : 30;
    x.save(); x.beginPath(); x.rect(Lm, y0 - 2, W - Lm - Rm, ph + 4); x.clip();
    (p.hlines || []).forEach((h) => { x.strokeStyle = h.col; x.lineWidth = h.w || 1.5; x.setLineDash(h.dash ? [6, 4] : []); x.beginPath(); x.moveTo(Lm, Y(h.y)); x.lineTo(W - Rm, Y(h.y)); x.stroke(); x.setLineDash([]); if (h.lab) { x.fillStyle = h.col; x.font = '600 11px system-ui, sans-serif'; x.textAlign = 'right'; x.fillText(h.lab, W - Rm - 4, Y(h.y) - 5); } });
    p.series.forEach((s) => {
      x.globalAlpha = s.alpha || 1;
      if (s.fill) { x.fillStyle = s.fill; x.beginPath(); let st = false; s.x.forEach((xv, i) => { if (!Number.isFinite(s.y[i])) return; st ? x.lineTo(X(xv), Y(s.y[i])) : (x.moveTo(X(xv), Y(lo > 0 ? lo : 0)), x.lineTo(X(xv), Y(s.y[i])), st = true); }); x.lineTo(X(s.x[s.x.length - 1]), Y(lo > 0 ? lo : 0)); x.closePath(); x.fill(); }
      if (s.bars) { s.x.forEach((xv, i) => { x.fillStyle = s.barCol ? s.barCol(i) : s.col; const bw = Math.max(1.5, s.bw || 4); x.fillRect(X(xv) - bw / 2, Y(s.y[i]), bw, Y(Math.max(lo, 0)) - Y(s.y[i])); }); x.globalAlpha = 1; return; }
      if (s.w !== 0) { x.strokeStyle = s.col; x.lineWidth = s.w || 2; x.setLineDash(s.dash ? [7, 5] : []); x.beginPath(); let go = false; for (let i = 0; i < s.x.length; i++) { const v = s.y[i]; if (!Number.isFinite(v) || s.x[i] < xa * 0.999 || s.x[i] > xb * 1.001) { go = false; continue; } const px = X(s.x[i]), py = Y(v); go ? x.lineTo(px, py) : x.moveTo(px, py); go = true; } x.stroke(); x.setLineDash([]); }
      if (s.dots) { x.fillStyle = s.dotCol || s.col; s.x.forEach((xv, i) => { if (Number.isFinite(s.y[i]) && xv >= xa && xv <= xb) { x.beginPath(); x.arc(X(xv), Y(s.y[i]), s.r || 3.5, 0, 7); x.fill(); } }); }
      x.globalAlpha = 1;
    });
    (p.vlines || []).forEach((v) => { if (v.x < xa || v.x > xb) return; x.strokeStyle = v.col; x.lineWidth = v.w || 1.6; x.setLineDash(v.dash ? [6, 4] : []); x.beginPath(); x.moveTo(X(v.x), y0); x.lineTo(X(v.x), y0 + ph); x.stroke(); x.setLineDash([]); if (v.lab) { x.fillStyle = v.col; x.font = '700 11px system-ui, sans-serif'; x.textAlign = X(v.x) > W - 140 ? 'right' : 'left'; x.fillText(v.lab, X(v.x) + (X(v.x) > W - 140 ? -5 : 5), y0 + vb + (v.row || 0) * 14); } });
    (p.pts || []).forEach((q) => { x.fillStyle = q.col; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(X(q.x), Y(q.y), q.r || 6, 0, 7); x.fill(); x.stroke(); });
    x.restore();
    // legend and label
    x.font = '700 12px system-ui, sans-serif'; x.textAlign = 'left'; x.fillStyle = '#0f172a'; const title = p.lab + (p.u ? ' (' + p.u + ')' : ''); x.fillText(title, Lm + 6, y0 + 14);
    const tw = x.measureText(title).width; x.font = '600 11px system-ui, sans-serif';
    const named = p.series.filter((s) => s.name), lw = named.reduce((a, s) => a + x.measureText(s.name).width + 30, 0);
    if (named.length) {
      const own = Lm + 6 + tw + 16 + lw <= W - Rm; // room on the title line? if not, a line of its own underneath, from the left
      let lx = own ? W - Rm - 6 - lw : Lm + 6; const ly = own ? y0 + 14 : y0 + 30; x.textAlign = 'left';
      named.forEach((s) => { const w = x.measureText(s.name).width; x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(lx - 2, ly - 11, w + 24, 15); x.fillStyle = s.col; x.fillRect(lx, ly - 5, 14, 3); x.fillText(s.name, lx + 20, ly); lx += w + 30; });
    }
    y0 += ph + gap;
  });
}
function wheels(fTrue, fsA, tSlow) {
  // two wheels drawn at the top of the canvas: the real wheel, and the one the camera sees (only updated at each frame)
  const cv = $('cv'), x = cv.getContext('2d'), W = cv.clientWidth, R = W < 560 ? 36 : 46, cy = W < 560 ? 56 : 66, sm = W < 560;
  const draw = (cx, ang, lab, col) => {
    x.fillStyle = '#f8fafc'; x.fillRect(cx - W * 0.2, cy - R - 16, W * 0.4, 2 * R + 40);
    x.strokeStyle = '#334155'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
    for (let k = 0; k < 4; k++) { const a = ang + k * Math.PI / 2; x.strokeStyle = k === 0 ? col : '#94a3b8'; x.lineWidth = k === 0 ? 5 : 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); x.stroke(); }
    x.fillStyle = '#0f172a'; x.font = '700 12px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(lab, cx, cy + R + 18);
  };
  const real = TAU * fTrue * tSlow, tk = Math.floor(tSlow * fsA) / fsA, seen = TAU * fTrue * tk;
  draw(W * 0.28, real, sm ? 'Real (slowed 40×)' : 'The real wheel (slowed 40×)', '#1d4ed8');
  draw(W * 0.72, seen, sm ? 'Camera sees' : 'What the camera shows', COL.alias);
}
function frame() { const st = S.steps[S.step]; if (st.panels) plot(st.panels(), st.top || 0); if (st.overlay) st.overlay(); }

// ---------------------------------------------------------------- helpers for the text
const box = (cls, title, h) => '<div class="box ' + cls + '"><h3>' + title + '</h3>' + h + '</div>';
const eq = (h) => '<div class="eqn">' + h + '</div>';
const stuck = (hint, more) => '<details class="stuck"><summary>If you&rsquo;re stuck</summary><div>' + hint + (more ? '<details class="stuck"><summary>Still stuck? Show me with these numbers</summary><div>' + more + '</div></details>' : '') + '</div></details>';
const slider = (id, lab, min, max, step, val, unit) => '<div class="fcrow"><label for="' + id + '">' + lab + '</label><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"><output id="' + id + 'O">' + val + (unit || '') + '</output></div>';
const seg = (key, lab, opts) => '<div class="seg" data-seg="' + key + '"><span>' + lab + '</span>' + opts.map(([v, l]) => '<button type="button" data-v="' + v + '" class="' + (String(S[key]) === String(v) ? 'on' : '') + '">' + l + '</button>').join('') + '</div>';
function wire(ctl) {
  ctl.querySelectorAll('input[type=range]').forEach((inp) => inp.addEventListener('input', () => { const k = inp.dataset.k || inp.id; S[k] = +inp.value; const o = $(inp.id + 'O'); if (o) o.textContent = inp.value + (inp.dataset.u || ''); refresh(); }));
  ctl.querySelectorAll('[data-seg]').forEach((g) => g.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { const k = g.dataset.seg, v = b.dataset.v; S[k] = isNaN(+v) ? v : +v; g.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); if (S.steps[S.step].onSeg) S.steps[S.step].onSeg(k); refresh(); })));
}
const unitSlider = (id, k, lab, min, max, step, unit) => slider(id, lab, min, max, step, S[k], unit).replace('<input ', '<input data-k="' + k + '" data-u="' + (unit || '') + '" ');
const pc = (v) => f(v * 100, 0) + '%';

// ---------------------------------------------------------------- Part 1: sampling
function sampleSteps() {
  const [wa, wb] = D.win;
  return [
    { title: 'A movement is continuous, a camera takes snapshots',
      ctrl: () => unitSlider('fsS', 'fsS', 'Sampling rate', 5, 200, 1, ' Hz'),
      panels: () => {
        const fs = S.fsS, T = [], Y = []; for (let tv = 0; tv <= D.t[D.n - 1]; tv += 1 / fs) { T.push(tv); Y.push(lerpAt(D.t, D.smooth, D.fs, tv)); }
        return [{ lab: 'Hip height during a countermovement jump', u: 'm', x: [wa, wb], series: [{ x: D.t, y: D.smooth, col: '#cbd5e1', w: 5, name: 'The real movement' }, { x: T, y: Y, col: COL.pos, w: 2, dots: true, r: fs > 80 ? 2 : 4, name: 'What ' + fs + ' samples a second record' }] }];
      },
      read: () => {
        const fs = S.fsS, T = []; for (let tv = 0; tv <= D.t[D.n - 1]; tv += 1 / fs) T.push(tv);
        const fl = T.filter((tv) => tv >= D.take && tv < D.land), apex = Math.max(...D.smooth), seen = Math.max(...fl.map((tv) => lerpAt(D.t, D.smooth, D.fs, tv)));
        const tOff = (T.find((tv) => tv >= D.take) - D.take) * 1000, tOn = (T.find((tv) => tv >= D.land) - D.land) * 1000, e = (apex - seen) * 1000, worst = Math.max(tOff, tOn);
        return '<span class="big2"><b>' + fs + ' Hz</b> = a snapshot every ' + f(1000 / fs, 1) + ' ms.</span><div class="calc">top of the jump missed by <b>' + f(e, 1) + ' mm</b> &nbsp; take-off seen <b>' + f(tOff, 0) + ' ms</b> late &nbsp; landing seen <b>' + f(tOn, 0) + ' ms</b> late ' + (worst <= 5 ? '<span class="pill good">precise</span>' : worst <= 20 ? '<span class="pill mid">a bit late</span>' : '<span class="pill bad">events missed</span>') + '</div>';
      },
      body: '<p class="big">A jump is continuous: the hip passes through every height on the way down and up. A camera or force plate can only take snapshots, called <strong>samples</strong>. The number per second is the <strong>sampling rate</strong> (or sampling frequency), in hertz (Hz).</p>'
        + box('look', 'Try it', '<ul class="key"><li>Drag the sampling rate down to 10 Hz. Join the dots and the jump still looks like a jump: the hip moves slowly, so its shape survives.</li><li>But look at the timing. Take-off and landing happen <em>between</em> snapshots, so they are seen late, by up to one gap (100 ms at 10 Hz). Flight time, and the jump height worked out from it, go wrong.</li><li>Now try 200 Hz, the rate this video was filmed at: within 5 ms.</li></ul>')
        + stuck('<p>Between two samples the computer knows nothing. Anything that happens between them (a peak, a contact, an impact) is guessed or lost.</p>', '<p>At 25 Hz there are 40 ms between samples. If the foot leaves the ground just after a snapshot, the next snapshot is up to 40 ms later. Jump height from flight time is g &times; t&sup2; &divide; 8, so 40 ms on a 0.45 s flight changes the height by almost 20%.</p>'),
      q: { q: 'What decides how much detail you capture?', o: ['How many samples per second', 'How big the camera is', 'How long the recording is'], a: 0, why: 'More samples per second means less time between snapshots, so less can be missed.' } },

    { title: 'Every signal is a mix of waves',
      ctrl: () => unitSlider('fKeep', 'fKeep', 'Keep waves up to', 0.5, 20, 0.5, ' Hz'),
      panels: () => {
        const sp = D.spec.hip, keep = lowIdeal(D.smooth, D.fs, S.fKeep), F = [], A = [];
        sp.F.forEach((fr, i) => { if (fr <= 20) { F.push(fr); A.push(Math.sqrt(sp.P[i])); } });
        const mx = Math.max(...A);
        return [{ lab: 'Hip height', u: 'm', x: [wa, wb], h: 1.3, series: [{ x: D.t, y: D.smooth, col: '#cbd5e1', w: 5, name: 'The real movement' }, { x: D.t, y: keep, col: COL.pos, w: 2.2, name: 'Rebuilt from waves up to ' + S.fKeep + ' Hz' }] },
          { lab: 'How much of each frequency is in the movement', u: '', x: [0, 20], xlab: 'Frequency (Hz)', y: [0, 1.08], yfmt: () => '', series: [{ x: F, y: A.map((v) => v / mx), bars: true, bw: 3, col: COL.pos, barCol: (i) => (F[i] <= S.fKeep ? COL.pos : '#cbd5e1') }], vlines: [{ x: S.fKeep, col: COL.alias, dash: true, lab: S.fKeep + ' Hz' }] }];
      },
      read: () => { const keep = lowIdeal(D.smooth, D.fs, S.fKeep), sp = D.spec.hip, i = sp.F.findIndex((v) => v > S.fKeep), share = i < 0 ? 100 : sp.C[Math.max(0, i - 1)], err = Math.max(...D.smooth.map((v, j) => Math.abs(v - keep[j]))) * 1000;
        return 'Waves up to <b>' + S.fKeep + ' Hz</b> hold <b>' + f(share, share > 99 ? 2 : 1) + '%</b> of the movement&rsquo;s power.<div class="calc">biggest difference from the real movement: <b>' + f(err, 1) + ' mm</b></div>'; },
      body: '<p class="big">Any signal can be built by adding up waves of different frequencies (Fourier). Slow waves give the overall shape. Fast waves add the sharp detail.</p>'
        + box('look', 'Try it', '<ul class="key"><li>Start at 0.5 Hz: only the broad dip and rise.</li><li>Slide up. By about 5 Hz the rebuilt jump matches the real one to within a millimetre or so.</li><li>The bar chart shows why: almost all of the hip&rsquo;s movement is in waves below about 5 Hz.</li></ul>')
        + stuck('<p>Frequency is how many times a second something goes up and down. A whole jump takes about a second, so its main wave is about 1 Hz. Faster details, such as the sharp change at take-off, need faster waves.</p>'),
      q: { q: 'Which waves give a signal its sharp details?', o: ['The high-frequency ones', 'The low-frequency ones', 'Neither'], a: 0, why: 'Slow waves set the broad shape; fast waves add the quick changes.' } },

    { title: 'Aliasing: when too few samples lie',
      ctrl: () => unitSlider('aF', 'aF', 'Real frequency', 1, 40, 0.5, ' Hz') + unitSlider('aS', 'aS', 'Sampling rate', 5, 100, 1, ' Hz'),
      top: 140, anim: true,
      panels: () => {
        const fr = S.aF, fs = S.aS, T = [], Y = [], tt = [], yy = [];
        for (let k = 0; k <= 1000; k++) { const tv = k / 1000; tt.push(tv); yy.push(Math.sin(TAU * fr * tv)); }
        for (let tv = 0; tv <= 1.0001; tv += 1 / fs) { T.push(tv); Y.push(Math.sin(TAU * fr * tv)); }
        const al = fr - fs * Math.round(fr / fs), ay = tt.map((tv) => Math.sin(TAU * al * tv));
        return [{ lab: 'Signal: ' + fr + ' Hz, sampled at ' + fs + ' Hz', u: '', x: [0, 1], y: [-1.25, 1.25], yfmt: () => '', series: [{ x: tt, y: yy, col: '#cbd5e1', w: 2, name: 'Real signal' }, ...(Math.abs(Math.abs(al) - fr) > 0.01 ? [{ x: tt, y: ay, col: COL.alias, w: 2.2, dash: true, name: 'What the samples show (' + f(Math.abs(al), 1) + ' Hz)' }] : []), { x: T, y: Y, col: COL.pos, w: 0, dots: true, r: 4.5, name: 'Samples' }] }];
      },
      overlay: () => wheels(S.aF, S.aS, ((performance.now() / 1000) % 1000) / 40),
      read: () => { const fr = S.aF, fs = S.aS, al = fr - fs * Math.round(fr / fs), ok = fs > 2 * fr;
        return (ok ? '<span class="pill good">fine</span> ' : '<span class="pill bad">aliased</span> ') + 'A <b>' + fr + ' Hz</b> signal sampled at <b>' + fs + ' Hz</b> looks like <b>' + f(Math.abs(al), 1) + ' Hz</b>' + (al < -0.01 && !ok ? ', running backwards' : '') + '.<div class="calc">' + fs + ' Hz &divide; 2 = <b>' + f(fs / 2, 1) + ' Hz</b>: the fastest frequency this rate can show (the Nyquist frequency)</div>'; },
      body: '<p class="big">Sample too slowly and a fast movement doesn&rsquo;t just look rough: it turns into a completely different, slower movement. This is <strong>aliasing</strong>.</p>'
        + box('look', 'Try it', '<ul class="key"><li>Real frequency 8 Hz, sampling 30 Hz: the dots follow the signal.</li><li>Drop the sampling rate to 10 Hz. The dots now trace a slow 2 Hz wave (red) that was never there, and the wheel on the right turns slowly backwards.</li><li>Set both to 10 Hz: the wheel looks frozen.</li></ul>')
        + stuck('<p>It&rsquo;s the wagon-wheel effect in films: the wheel turns almost a full circle between frames, so it looks as if it moved backwards a little.</p>', '<p>The false frequency is the real one minus the nearest whole multiple of the sampling rate: 8 &minus; 10 = &minus;2 Hz, so a 2 Hz wave going the wrong way.</p>')
        + box('eq', 'Why it matters', '<p>Once aliasing is in your data you cannot remove it: the fake slow wave looks exactly like real movement. You have to prevent it <em>before</em> sampling, by sampling fast enough (and, on force and EMG amplifiers, with an anti-aliasing filter that removes frequencies too fast for the sampling rate).</p>'),
      q: { q: 'Can you filter out aliasing after the data are collected?', o: ['No, it has to be prevented', 'Yes, with a low-pass filter', 'Yes, with a high-pass filter'], a: 0, why: 'The false wave sits at a low, believable frequency, so no filter can tell it from real movement.' } },

    { title: 'Nyquist: more than twice as fast, and then some',
      ctrl: () => unitSlider('spc', 'spc', 'Samples per cycle', 2, 20, 1, ''),
      panels: () => {
        const n = S.spc, tt = [], yy = [], T = [], Y = [];
        for (let k = 0; k <= 800; k++) { const tv = k / 400; tt.push(tv); yy.push(Math.cos(TAU * tv)); }
        // worst case: the samples sit either side of the peak, half a sample from it
        for (let tv = 0.5 / n; tv <= 2; tv += 1 / n) { T.push(tv); Y.push(Math.cos(TAU * tv)); }
        const C = [], E = []; for (let k = 2; k <= 20; k += 0.25) { C.push(k); E.push((1 - Math.cos(Math.PI / k)) * 100); }
        return [{ lab: 'A wave sampled ' + n + ' times per cycle (the unluckiest timing)', u: '', x: [0, 2], xlab: 'Cycles', y: [-1.25, 1.25], yfmt: () => '', y: [-1.25, 1.5], series: [{ x: tt, y: yy, col: '#cbd5e1', w: 2 }, { x: T, y: Y, col: COL.pos, w: 2, dots: true, r: 4.5 }], hlines: [{ y: Math.max(...Y), col: COL.alias, dash: true, lab: 'highest sample' }, { y: 1, col: '#475569', dash: true, lab: 'real peak' }] },
          { lab: 'How far the measured peak can fall short', u: '%', x: [2, 20], xlab: 'Samples per cycle (sampling rate ÷ signal frequency)', y: [0, 105], series: [{ x: C, y: E, col: COL.alias, w: 2.5 }], pts: [{ x: n, y: (1 - Math.cos(Math.PI / n)) * 100, col: COL.alias }], vlines: [{ x: 2, col: '#475569', dash: true, lab: 'Nyquist minimum (2)', row: 1 }, { x: 10, col: COL.vel, dash: true, lab: '10 per cycle', row: 1 }] }];
      },
      read: () => { const n = S.spc, e = (1 - Math.cos(Math.PI / n)) * 100;
        return 'With <b>' + n + '</b> samples per cycle the peak can be underestimated by up to <b>' + f(e, e < 2 ? 1 : 0) + '%</b>.<div class="calc">worst error = 1 &minus; cos(180&deg; &divide; ' + n + ') = <b>' + f(e, 1) + '%</b></div>'; },
      body: '<p class="big">The <strong>Nyquist&ndash;Shannon sampling theorem</strong>: to capture a frequency at all, sample at <strong>more than twice</strong> that frequency.</p>'
        + eq('<var>f</var><sub>s</sub> &gt; 2 &times; <var>f</var><sub>max</sub>')
        + '<p>Twice is the bare minimum to avoid aliasing, not a target. At just over twice, you know the frequency is there but can badly miss its peaks and the timing of events.</p>'
        + box('look', 'Try it', '<ul class="key"><li>At 2 samples per cycle the samples can miss the peak entirely.</li><li>At 4, the peak can still be about 30% short.</li><li>At 10, under 5%. At 20, about 1%.</li></ul>')
        + box('eq', 'Rule of thumb', '<p>Sample at roughly <strong>5 to 10 times</strong> the highest frequency that matters to you. That keeps peaks within a few per cent and event times precise: at 200 Hz an event can be up to 5 ms out; at 1000 Hz, 1 ms.</p>')
        + stuck('<p>Picture taking photos of someone at the top of a jump. Take only two photos per jump and you can easily miss the very top.</p>'),
      q: { q: 'A movement contains frequencies up to 20 Hz. What sampling rate would you choose?', o: ['100 to 200 Hz', 'Just over 40 Hz', '20 Hz'], a: 0, why: '40 Hz is the bare Nyquist minimum; 5 to 10 times (100 to 200 Hz) keeps peaks and timing accurate.' } },

    { title: 'Real signals, real sampling rates',
      ctrl: () => '',
      panels: () => {
        const P = [['hip', 'Hip marker, video (200 Hz)', COL.pos, 200], ['cmjF', 'Force, countermovement jump (1000 Hz)', COL.force, 1000], ['djF', 'Force, drop jump landing (1000 Hz)', COL.acc, 1000], ['emg', 'EMG, semitendinosus (1926 Hz)', COL.emg, 1926]];
        return P.map(([k, lab, col, fs]) => { const sp = D.spec[k], f9 = sp.at(99.9); return { lab, u: '', x: [0.2, fs / 2], logx: true, xlab: 'Frequency (Hz)', y: [0, 135], yfmt: (v) => (v <= 100 ? v + '%' : ''), series: [{ x: sp.F, y: sp.C, col, w: 2.5, fill: col + '22' }], vlines: [{ x: f9, col, dash: true, lab: '99.9% below ' + f(f9, f9 < 10 ? 1 : 0) + ' Hz' }, { x: fs / 2 * 0.999, col: '#0f172a', lab: 'Nyquist ' + f(fs / 2, 0) + ' Hz', row: 1 }] }; });
      },
      read: () => { const s = D.spec; return 'Highest frequency that matters (99.9% of the power below it): hip <b>' + f(s.hip.at(99.9), 1) + ' Hz</b>, jump force <b>' + f(s.cmjF.at(99.9), 0) + ' Hz</b>, landing force <b>' + f(s.djF.at(99.9), 0) + ' Hz</b>, EMG <b>' + f(s.emg.at(99.9), 0) + ' Hz</b>.'; },
      body: '<p class="big">These are our own lab recordings. Each curve shows how much of the signal sits below each frequency. The dashed line is where 99.9% of it is covered; the black line is the Nyquist limit of the rate it was sampled at.</p>'
        + '<table class="sum"><thead><tr><th>Signal</th><th class="c">Matters up to</th><th class="c">Typical rate</th></tr></thead><tbody>'
        + '<tr><td>Body markers, video</td><td class="c">about 5&ndash;20 Hz (feet and hands faster than the hip)</td><td class="c">100&ndash;250 Hz</td></tr>'
        + '<tr><td>Force, jumps and landings</td><td class="c">tens of Hz; impacts over 100 Hz</td><td class="c">1000 Hz</td></tr>'
        + '<tr><td>Surface EMG</td><td class="c">up to about 450&ndash;500 Hz</td><td class="c">at least 1000 Hz, often 2000 Hz</td></tr></tbody></table>'
        + box('look', 'What to look for', '<ul class="key"><li>The hip is slow (a few hertz), but feet at contact and hands in throwing are much faster, so video for sport is usually 100&ndash;250 Hz.</li><li>Landing impacts push force above 100 Hz, which is why force plates run at 1000 Hz.</li><li>EMG has energy up to about 500 Hz, so it needs over 1000 Hz.</li></ul>')
        + box('eq', 'Cameras can&rsquo;t anti-alias', '<p>Force and EMG amplifiers filter out frequencies above the Nyquist limit before sampling. A camera can&rsquo;t. A fast <strong>shutter speed</strong> stops the blur in each frame, but only the <strong>frame rate</strong> decides what is sampled.</p>'),
      q: { q: 'Why is EMG sampled at around 2000 Hz when force is sampled at 1000 Hz?', o: ['EMG has energy up to about 500 Hz', 'EMG sensors are cheaper', 'Force changes faster than EMG'], a: 0, why: 'With energy up to about 500 Hz, EMG needs well over 1000 Hz to stay clear of the Nyquist limit.' },
      extra: '<p style="margin-top:1rem">The signal is in. Now get rid of the noise.</p><a class="btn" href="#filter-1">Part 2: Filtering &rarr;</a>' }
  ];
}

// ---------------------------------------------------------------- Part 2: filtering
function filterSteps() {
  const [wa, wb] = D.win, fs = D.fs;
  const modeSeg = () => seg('mode', 'Hip marker', [['tracked', 'Tracked automatically'], ['hand', 'Clicked by hand']]);
  const accRef = (o = {}) => ({ x: D.t, y: D.aFv, col: COL.force, w: 2.2, name: 'Force plate (the truth)', ...o });
  return [
    { title: 'Noise: why tiny errors become huge',
      ctrl: modeSeg,
      panels: () => {
        const y = sig(), v = cdiff(y, fs), a = cdiff(v, fs);
        return [{ lab: 'Hip height', u: 'm', x: [wa, wb], series: [{ x: D.t, y, col: COL.pos, w: 1.6, name: S.mode === 'hand' ? 'Clicked by hand' : 'Tracked' }] },
          { lab: 'Velocity', u: 'm/s', x: [wa, wb], series: [{ x: D.t, y: v, col: COL.vel, w: 1.4 }] },
          { lab: 'Acceleration', u: 'm/s²', x: [wa, wb], y: S.mode === 'hand' ? [-150, 150] : [-40, 40], series: [{ x: D.t, y: a, col: COL.acc, w: 1.2, name: 'From the marker' }, accRef()] }];
      },
      read: () => { const y = sig(), a = cdiff(cdiff(y, fs), fs), mx = Math.max(...a.filter(Number.isFinite).map(Math.abs)), mf = Math.max(...D.aFv.filter(Number.isFinite).map(Math.abs));
        return 'Biggest acceleration from the marker: <b>' + f(mx, 0) + ' m/s&sup2;</b>. From the force plate: <b>' + f(mf, 0) + ' m/s&sup2;</b>.<div class="calc">noise at 30 Hz is multiplied by (2&pi; &times; 30)&sup2; &asymp; <b>35,500</b> in acceleration; the jump itself (about 2 Hz) by only about <b>160</b></div>'; },
      body: '<p class="big">Every measurement has small errors. In position they are invisible. Each time you differentiate (position &rarr; velocity &rarr; acceleration), the fast, small wobbles get bigger, until the noise drowns the movement.</p>'
        + box('look', 'Try it', '<ul class="key"><li><strong>Clicked by hand:</strong> about one pixel (3 mm) of error on each frame. The height looks perfect; the acceleration is nonsense.</li><li><strong>Tracked automatically:</strong> far less noise, but still spiky in acceleration.</li><li>Green is the hip&rsquo;s true acceleration, from the force plate (a = (F &minus; W) &divide; m).</li></ul>')
        + box('eq', 'Why', '<p>Differentiating a wave multiplies its size by 2&pi;<var>f</var>, and again for acceleration. Fast noise is multiplied far more than slow movement. That is why kinematic data must be filtered before velocity and acceleration, and why accelerations go into joint moments (Winter, 2009).</p>')
        + stuck('<p>Velocity is change &divide; time. With 200 frames a second, time is only 0.005 s, so a 3 mm wobble between two frames looks like 0.6 m/s.</p>', '<p>Do it again for acceleration and the same wobble becomes 0.6 &divide; 0.005 = 120 m/s&sup2;: twelve times gravity, from three millimetres.</p>'),
      q: { q: 'Which suffers most from noise?', o: ['Acceleration', 'Velocity', 'Position'], a: 0, why: 'Each differentiation multiplies fast noise again, so acceleration suffers most.' } },

    { title: 'Low-pass, high-pass and band-pass',
      ctrl: () => seg('ftype', 'Filter', [['low', 'Low-pass'], ['high', 'High-pass'], ['band', 'Band-pass']]),
      onSeg: () => {},
      panels: () => {
        const T = S.ftype, isM = T === 'low', o = isM ? { type: 'low', fc: 6 } : T === 'high' ? { type: 'high', fc: 20 } : { type: 'band', fc: 20, fc2: 450 };
        const fsx = isM ? fs : D.fsE, Fr = []; for (let k = 0; k <= 300; k++) Fr.push(Math.pow(10, -0.5 + k * (Math.log10(fsx / 2) + 0.5) / 300));
        const resp = { lab: 'Which frequencies get through', u: '% kept', x: [0.4, fsx / 2], logx: true, xlab: 'Frequency (Hz)', y: [0, 108], h: 0.8, series: [{ x: Fr, y: Fr.map((v) => gain(v, fsx, o) * 100), col: COL.vel, w: 2.6, fill: '#0f766e22' }], bands: isM ? [{ a: 0.4, b: 6, col: 'rgba(29,78,216,.08)', lab: 'movement' }, { a: 15, b: fsx / 2, col: 'rgba(190,24,93,.07)', lab: 'noise' }] : [{ a: 0.4, b: 15, col: 'rgba(190,24,93,.07)', lab: 'artefact' }, { a: 20, b: 450, col: 'rgba(124,58,237,.08)', lab: 'muscle' }] };
        if (isM) { const y = filt(D.hand, fs, o); return [resp, { lab: 'Hip height, clicked by hand', u: 'm', x: [D.tLo - 0.12, D.tLo + 0.12], series: [{ x: D.t, y: D.hand, col: COL.raw, w: 1.4, name: 'Raw' }, { x: D.t, y, col: COL.pos, w: 2.4, name: 'Low-pass 6 Hz' }] }]; }
        const a = 0.6, b = 2.4, [tt, raw] = slice(D.tE, D.emgArt, a, b), y = filt(D.emgArt, D.fsE, o), [, yy] = slice(D.tE, y, a, b);
        return [resp, { lab: 'Semitendinosus EMG (with a movement artefact added)', u: 'mV', x: [a, b], series: [{ x: tt, y: raw, col: COL.raw, w: 1, name: 'Raw' }, { x: tt, y: yy, col: COL.emg, w: 1.2, name: T === 'high' ? 'High-pass 20 Hz' : 'Band-pass 20–450 Hz' }] }];
      },
      read: () => ({ low: '<b>Low-pass</b> keeps the slow movement, removes fast noise. Used on marker positions, angles and (for inverse dynamics) force.', high: '<b>High-pass</b> keeps fast signals, removes slow drift and movement artefact. Used on EMG (around 20 Hz; De Luca et al., 2010).', band: '<b>Band-pass</b> = high-pass and low-pass together. Raw EMG is usually band-passed at about 20&ndash;450 Hz.' })[S.ftype],
      body: '<p class="big">A filter decides which frequencies to keep. The name says which ones get through.</p>'
        + '<table class="sum"><thead><tr><th>Filter</th><th>Keeps</th><th>Typical use</th></tr></thead><tbody><tr><td>Low-pass</td><td>Slow</td><td>Markers, angles, force before inverse dynamics</td></tr><tr><td>High-pass</td><td>Fast</td><td>EMG: removes movement artefact and drift</td></tr><tr><td>Band-pass</td><td>A band in the middle</td><td>Raw EMG (about 20&ndash;450 Hz)</td></tr></tbody></table>'
        + box('look', 'Try each one', '<p>The top graph shows what each filter lets through (100% = untouched). Below, what it does to a real signal. For the EMG we&rsquo;ve added a typical movement artefact (a slow wobble from skin and cable movement) so you can see what the high-pass removes.</p>')
        + box('eq', 'One more', '<p>In the UK, mains electricity hums at <strong>50 Hz</strong> and can get into EMG. A <strong>notch</strong> filter removes just that frequency, but good skin preparation and wireless sensors usually make it unnecessary.</p>')
        + stuck('<p>Think of a sieve. A low-pass filter lets the slow stuff through and catches the fast stuff; a high-pass filter does the opposite.</p>'),
      q: { q: 'You want to remove noise from marker positions. Which filter?', o: ['Low-pass', 'High-pass', 'Notch'], a: 0, why: 'The movement is slow and the noise is fast, so keep the low frequencies.' } },

    { title: 'The Butterworth filter, done properly',
      ctrl: () => seg('order', 'Order', [[2, '2nd'], [4, '4th']]) + seg('passes', 'Passes', [[1, 'Once (forwards)'], [2, 'Twice (forwards, then backwards)']]) + '<div class="seg"><label><input type="checkbox" id="corr"' + (S.correct ? ' checked' : '') + '> Correct the cut-off for two passes (Winter)</label></div>',
      wireMore: () => { $('corr').addEventListener('change', function () { S.correct = this.checked; refresh(); }); },
      panels: () => {
        const o = { type: 'low', fc: 6, order: S.order, passes: S.passes, correct: S.correct }, Fr = []; for (let k = 0; k <= 400; k++) Fr.push(k * 30 / 400);
        const y = filt(D.hand, fs, o), ref = filt(D.raw, fs, { type: 'low', fc: 6 });
        const tk = D.flight.length ? D.t[D.flight[0]] : D.tLo + 0.4;
        return [{ lab: 'Gain (6 Hz cut-off)', u: '', x: [0, 30], xlab: 'Frequency (Hz)', y: [0, 1.08], series: [{ x: Fr, y: Fr.map((v) => gain(v, fs, o)), col: COL.vel, w: 2.6, fill: '#0f766e22' }], hlines: [{ y: Math.SQRT1_2, col: '#475569', dash: true, lab: '0.707 (−3 dB)' }, { y: 0.5, col: '#94a3b8', dash: true, lab: '0.5' }], vlines: [{ x: 6, col: COL.alias, dash: true, lab: '6 Hz' }], pts: [{ x: 6, y: gain(6, fs, o), col: COL.alias }] },
          { lab: 'Hip height around take-off', u: 'm', x: [tk - 0.15, tk + 0.15], series: [{ x: D.t, y: D.hand, col: COL.raw, w: 1.2, name: 'Raw' }, { x: D.t, y: ref, col: '#cbd5e1', w: 5, name: 'No time shift' }, { x: D.t, y, col: COL.pos, w: 2.2, name: 'This filter' }], vlines: [{ x: tk, col: '#0f172a', dash: true, lab: 'take-off' }] }];
      },
      read: () => {
        const o = { type: 'low', fc: 6, order: S.order, passes: S.passes, correct: S.correct }, g = gain(6, fs, o), y = filt(D.hand, fs, o), ref = filt(D.raw, fs, { type: 'low', fc: 6 });
        let best = 0, bestE = Infinity; for (let s = -12; s <= 12; s++) { let e = 0, c = 0; for (let i = 100; i < D.n - 100; i++) { const d = y[i + s] - ref[i]; e += d * d; c++; } if (e < bestE) { bestE = e; best = s; } }
        return 'Gain at the 6 Hz cut-off: <b>' + f(g, 3) + '</b> ' + (Math.abs(g - Math.SQRT1_2) < 0.01 ? '<span class="pill good">−3 dB, as intended</span>' : '<span class="pill bad">not −3 dB</span>') + '<div class="calc">time shift: <b>' + f(best * 1000 / fs, 0) + ' ms</b> ' + (best === 0 ? '(none)' : '(the filtered curve lags behind)') + '</div>';
      },
      body: '<p class="big">The Butterworth filter is the standard in biomechanics: flat in the pass band, so what it keeps it keeps unchanged (Winter, 2009; Robertson et al., 2014).</p>'
        + box('look', 'Try it', '<ul class="key"><li><strong>Once</strong>: the filtered curve lags behind the real one, so every event (e.g. take-off) appears late.</li><li><strong>Twice</strong>, forwards then backwards: the two lags cancel, so <strong>no time shift</strong> (zero lag). This doubles the order (2nd becomes 4th).</li><li>Two passes also lower the gain at the cut-off from 0.707 to 0.5. Tick <strong>correct the cut-off</strong> to put it back at 0.707: for a 2nd order filter run twice, the design cut-off is divided by 0.802 (Winter, 2009).</li><li><strong>Order</strong> sets how sharply it cuts off: higher is steeper, but rings more at sudden changes.</li></ul>')
        + box('eq', 'The standard choice', '<p>A 2nd order Butterworth, run forwards and backwards with the cut-off corrected: a zero-lag 4th order filter. Report it like that in your methods.</p>')
        + stuck('<p>A filter works out each point from the points before it, so on its own it always runs a little behind. Running it backwards as well makes it look at the points after too, so the delays cancel.</p>', '<p>Correction factor for <var>n</var> passes of an order <var>N</var> filter: C = (2<sup>1/<var>n</var></sup> &minus; 1)<sup>1/(2<var>N</var>)</sup>. For N = 2 and n = 2, C = 0.802.</p>'),
      q: { q: 'Why run the filter forwards and then backwards?', o: ['To remove the time lag', 'To remove more noise', 'To make it faster'], a: 0, why: 'The forward pass delays the signal, the backward pass delays it the other way, so the delays cancel.' } },

    { title: 'Choosing the cut-off: residual analysis',
      ctrl: () => modeSeg() + unitSlider('fc', 'fc', 'Cut-off', 1, 30, 0.5, ' Hz') + '<div class="row" style="display:flex;gap:.4rem"><button type="button" class="btn" id="useW">Use Winter&rsquo;s cut-off</button></div>',
      wireMore: () => { $('useW').addEventListener('click', () => { S.fc = Math.round(D.win2[S.mode].fc * 2) / 2; $('fc').value = S.fc; $('fcO').textContent = S.fc + ' Hz'; refresh(); }); },
      panels: () => {
        const R = D.res[S.mode].map((v) => v * 1000), w = D.win2[S.mode], line = D.fcs.map((v) => (w.c + w.m * v) * 1000), k = D.fcs.findIndex((v) => v >= S.fc);
        const y = filt(sig(), fs, { type: 'low', fc: S.fc }), a = cdiff(cdiff(y, fs), fs);
        return [{ lab: 'Residual: how much the filter removes', u: 'mm', x: [0, 60], xlab: 'Cut-off frequency (Hz)', y: [0, Math.min(R[0], w.c * 1000 * 6)], series: [{ x: D.fcs, y: R, col: COL.noise, w: 2.6, name: 'Residual' }, { x: [0].concat(D.fcs), y: [w.c * 1000].concat(line), col: '#475569', w: 1.6, dash: true, name: 'Straight line through the noise' }], hlines: [{ y: w.c * 1000, col: '#475569', dash: true, lab: 'noise level ' + f(w.c * 1000, 1) + ' mm' }], vlines: [{ x: w.fc, col: COL.vel, lab: 'Winter: ' + f(w.fc, 1) + ' Hz' }], pts: [{ x: S.fc, y: R[k], col: COL.noise }], h: 1 },
          { lab: 'Acceleration with a ' + S.fc + ' Hz cut-off', u: 'm/s²', x: [wa, wb], y: [-25, 35], series: [{ x: D.t, y: a, col: COL.acc, w: 2, name: 'From the marker' }, accRef()] }];
      },
      read: () => { const w = D.win2[S.mode], y = filt(sig(), fs, { type: 'low', fc: S.fc }), a = cdiff(cdiff(y, fs), fs), on = [];
        a.forEach((v, i) => { if (Number.isFinite(v) && Number.isFinite(D.aFv[i]) && D.t[i] > wa && D.t[i] < wb && D.aFv[i] > -8.5) on.push(v - D.aFv[i]); });
        const diff = S.fc - w.fc;
        return 'Winter&rsquo;s cut-off for this marker: <b>' + f(w.fc, 1) + ' Hz</b>. Yours: <b>' + S.fc + ' Hz</b> ' + (Math.abs(diff) <= 1.5 ? '<span class="pill good">about right</span>' : diff > 0 ? '<span class="pill bad">too high: noise gets through</span>' : '<span class="pill mid">low: real movement smoothed away</span>') + '<div class="calc">difference from the force plate while on it: <b>' + f(rms(on), 2) + ' m/s&sup2;</b> rms</div>'; },
      body: '<p class="big">Too low a cut-off flattens real peaks; too high lets noise through. <strong>Residual analysis</strong> (Winter, 2009) picks the cut-off from the data themselves.</p>'
        + '<ol class="key" style="padding-left:1.1rem;list-style:decimal"><li>Filter the data at every cut-off from 1 Hz upwards.</li><li>Each time, work out the <strong>residual</strong>: the rms difference between the raw and the filtered data.</li><li>At high cut-offs only noise is being removed, so the residual falls in a straight line. Extend that line back to 0 Hz: where it meets the axis is the <strong>noise level</strong>.</li><li>Choose the cut-off where the residual comes down to that level: below it you&rsquo;d be removing movement; above it, leaving noise.</li></ol>'
        + eq('<var>R</var>(<var>f</var><sub>c</sub>) = &radic;( &sum; (<var>x</var><sub><var>i</var></sub> &minus; <var>x&#770;</var><sub><var>i</var></sub>)&sup2; &divide; <var>N</var> )')
        + box('look', 'Try it', '<ul class="key"><li>Clicked by hand: Winter picks about 6 Hz, the classic value for human movement.</li><li>Tracked automatically: much less noise, so it picks about 20 Hz. <strong>The cut-off depends on the noise, not just the movement.</strong></li><li>But at 20 Hz, look after landing: the marker wobbles on the skin and soft tissue. That wobble is real marker movement, not noise, so residual analysis keeps it. Whether you want it is your judgement (for the whole body&rsquo;s motion you don&rsquo;t).</li><li>Drag the cut-off and watch the acceleration against the force plate.</li></ul>')
        + stuck('<p>The residual is how much the filter took out. Filtering at a very high cut-off only removes noise, and the amount of noise removed grows steadily as the cut-off drops. Once it starts removing real movement, the residual shoots up.</p>', '<p>Run it on each marker and direction separately. Faster markers (feet, hands) usually need higher cut-offs than the hip. Many labs then use one value for all markers so they stay consistent.</p>'),
      q: { q: 'Your data become less noisy. What happens to the chosen cut-off?', o: ['It goes up', 'It goes down', 'It stays the same'], a: 0, why: 'With less noise there is less to remove, so the residual reaches the noise level at a higher cut-off.' } },

    { title: 'The ends of the trial',
      ctrl: () => seg('pad', 'Ends', [['none', 'No padding'], ['reflect', 'Padded (reflected)']]),
      panels: () => {
        const a0 = D.take - 0.3, b0 = D.land - 0.08, i0 = Math.round(a0 * fs), i1 = Math.round(b0 * fs), seg0 = D.hand.slice(i0, i1), t0 = D.t.slice(i0, i1);
        const y = filt(seg0, fs, { type: 'low', fc: 6, pad: S.pad }), acc = cdiff(cdiff(y, fs), fs);
        return [{ lab: 'Hip height, a cut-out section', u: 'm', x: [a0 - 0.05, b0 + 0.05], series: [{ x: t0, y: seg0, col: COL.raw, w: 1.3, name: 'Raw' }, { x: t0, y, col: COL.pos, w: 2.4, name: 'Filtered 6 Hz' }] },
          { lab: 'Acceleration', u: 'm/s²', x: [a0 - 0.05, b0 + 0.05], y: [-40, 40], series: [{ x: t0, y: acc, col: COL.acc, w: 2, name: 'From the marker' }, accRef()] }];
      },
      read: () => (S.pad === 'none' ? '<span class="pill bad">no padding</span> The filter has no frames before the first one or after the last, so it treats the ends as if the hip were still. The acceleration at both ends comes out wrong.' : '<span class="pill good">padded</span> Extra points made by reflecting the data let the filter settle before the real data start. The ends now behave.'),
      body: '<p class="big">A filter needs points before and after each frame. At the very start and end of a recording there aren&rsquo;t any, so the first and last frames come out wrong.</p>'
        + box('look', 'Try it', '<p>This is a short section cut out of the middle of the jump, so the hip is already moving at both ends. Without padding, the filtered line jumps at the ends and the acceleration is nonsense there.</p>')
        + box('eq', 'Two fixes', '<ul class="key"><li><strong>Collect extra</strong>: start recording well before the movement and stop well after, then throw the extra frames away (the best fix).</li><li><strong>Pad the data</strong>: add points before and after (e.g. by reflecting the data) for the filter to settle on, then remove them (Robertson et al., 2014). All of our tools do this for you.</li></ul>')
        + stuck('<p>It&rsquo;s like a runner starting from standing: it takes a few strides to get up to speed. Padding gives the filter a run-up.</p>'),
      q: { q: 'What&rsquo;s the best way to protect the movement from end effects?', o: ['Record extra before and after', 'Use a higher cut-off', 'Use a high-pass filter'], a: 0, why: 'Extra recording at both ends means the end effects fall on frames you throw away.' } },

    { title: 'Force and markers: matching cut-offs',
      ctrl: () => unitSlider('fcF', 'fcF', 'Force cut-off (0 = none)', 0, 50, 1, ' Hz') + unitSlider('fcM', 'fcM', 'Marker cut-off', 2, 20, 0.5, ' Hz'),
      panels: () => {
        const aM = cdiff(cdiff(filt(D.com.map((v) => (Number.isFinite(v) ? v : 0)), fs, { type: 'low', fc: S.fcM }), fs), fs);
        const aFf = S.fcF > 0 ? filt(D.aF, D.fsF, { type: 'low', fc: S.fcF }) : D.aF, aFv = D.t.map((tv) => D.atF(tv, aFf));
        const L = D.land, d = aM.map((v, i) => aFv[i] - v);
        return [{ lab: 'Centre of mass acceleration at landing', u: 'm/s²', x: [L - 0.15, L + 0.35], series: [{ x: D.t, y: aFv, col: COL.force, w: 2.4, name: 'Force plate' + (S.fcF ? ' (' + S.fcF + ' Hz)' : ' (unfiltered)') }, { x: D.t, y: aM, col: COL.acc, w: 2.4, name: 'Video (' + S.fcM + ' Hz)' }], vlines: [{ x: L, col: '#0f172a', dash: true, lab: 'landing' }] },
          { lab: 'Mismatch (this ends up in the joint moments)', u: 'm/s²', x: [L - 0.15, L + 0.35], zero: true, series: [{ x: D.t, y: d, col: COL.alias, w: 2.2, fill: '#dc262622' }], vlines: [{ x: L, col: '#0f172a', dash: true }] }];
      },
      read: () => { const aM = cdiff(cdiff(filt(D.com.map((v) => (Number.isFinite(v) ? v : 0)), fs, { type: 'low', fc: S.fcM }), fs), fs), aFf = S.fcF > 0 ? filt(D.aF, D.fsF, { type: 'low', fc: S.fcF }) : D.aF, L = D.land; let mx = 0; D.t.forEach((tv, i) => { if (tv > L - 0.02 && tv < L + 0.3) { const v = Math.abs(D.atF(tv, aFf) - aM[i]); if (Number.isFinite(v)) mx = Math.max(mx, v); } });
        return 'Biggest mismatch after landing: <b>' + f(mx, 1) + ' m/s&sup2;</b> ' + (S.fcF && Math.abs(S.fcF - S.fcM) <= 1 ? '<span class="pill good">matched</span>' : '<span class="pill bad">not matched</span>') + '<div class="calc">for an 86 kg jumper that is about <b>' + f(mx * 86, 0) + ' N</b> of force with nowhere to go but the joint moments</div>'; },
      body: '<p class="big">Inverse dynamics combines force (sharp, 1000 Hz) with marker accelerations (filtered at a few hertz). At landing, the force has a sharp impact peak that the filtered markers cannot follow.</p>'
        + '<p>To show the filtering alone, the centre of mass here is a perfect &ldquo;marker&rdquo;: its position comes from the force plate, then it is treated exactly like video data (200 Hz, filtered, differentiated twice).</p>'
        + box('look', 'Try it', '<ul class="key"><li>Force unfiltered, markers at 6 Hz: a huge mismatch at landing.</li><li>Now filter the force at the same 6 Hz. The two now line up, and the mismatch almost disappears.</li></ul>')
        + box('eq', 'The rule', '<p>When force and markers go into the same calculation, <strong>filter both with the same cut-off</strong>. Otherwise the mismatch shows up as large, false spikes in the joint moments at impact (Bisseling &amp; Hof, 2006; Kristianslund et al., 2012). Joint Moment Analysis does this for you.</p><p>For force on its own (e.g. jump height from impulse), leave it unfiltered or filter it lightly: don&rsquo;t smooth away real peaks.</p>')
        + stuck('<p>The force sees the impact as a sudden spike. The filtered markers see it as a gentle bump. Put both into Newton&rsquo;s laws and the difference has to come from somewhere: the joint moment.</p>'),
      q: { q: 'Force and markers both go into a joint moment. How should you filter them?', o: ['Both at the same cut-off', 'Force not at all, markers at 6 Hz', 'Force at 50 Hz, markers at 6 Hz'], a: 0, why: 'Matching the cut-offs stops impact peaks turning into false spikes in the joint moments.' } },

    { title: 'Summary: from collecting to clean data',
      ctrl: () => '',
      panels: () => {
        const w = D.win2.hand, a = cdiff(cdiff(filt(D.hand, fs, { type: 'low', fc: w.fc }), fs), fs);
        return [{ lab: 'Hand-clicked hip, done properly (' + f(w.fc, 1) + ' Hz)', u: 'm/s²', x: [wa, wb], series: [{ x: D.t, y: a, col: COL.acc, w: 2.4, name: 'From the marker' }, accRef()] }];
      },
      read: () => 'The same noisy hand-clicked data as Step 1 (216 m/s&sup2; peaks), now with residual analysis, a zero-lag Butterworth and padded ends: the marker and the force plate tell the same story through the whole jump.',
      body: '<table class="sum"><thead><tr><th>Step</th><th>What to do</th></tr></thead><tbody>'
        + '<tr><td>1. Sample</td><td>At least 5&ndash;10&times; the highest frequency that matters. Video 100&ndash;250 Hz; force 1000 Hz; EMG at least 1000 Hz.</td></tr>'
        + '<tr><td>2. Record extra</td><td>Start before and stop after the movement, for the filter&rsquo;s ends.</td></tr>'
        + '<tr><td>3. Choose the filter</td><td>Low-pass for markers and angles; band-pass (about 20&ndash;450 Hz) for raw EMG.</td></tr>'
        + '<tr><td>4. Choose the cut-off</td><td>Residual analysis (Winter). Walking markers are often around 6 Hz; faster movements and less noisy data higher.</td></tr>'
        + '<tr><td>5. Filter</td><td>2nd order Butterworth, forwards and backwards, cut-off corrected (zero-lag 4th order).</td></tr>'
        + '<tr><td>6. Inverse dynamics</td><td>Same cut-off for force and markers.</td></tr>'
        + '<tr><td>7. Report</td><td>Sampling rates, filter type, order, passes, cut-off and how you chose it.</td></tr></tbody></table>'
        + box('look', 'In our tools', '<p>Every tool has its own filter settings, with a sensible starting value and a note on how to choose. Use this guide to decide, then report it.</p><p><a href="../video-analyser/">Kinematic Analysis</a> &middot; <a href="../force-analyser/">Force Analysis</a> &middot; <a href="../emg-analyser/">EMG Analysis</a> &middot; <a href="../joint-analyser/">Joint Moment Analysis</a> &middot; <a href="../projectile-analyser/">Projectile Motion</a> &middot; <a href="../cop-analyser/">COP Analysis</a></p>'),
      q: { q: 'Which belongs in your methods section?', o: ['Filter type, order, passes, cut-off and how it was chosen', 'Just “the data were filtered”', 'Only the cut-off'], a: 0, why: 'Someone should be able to repeat exactly what you did, and judge whether it was sensible.' } }
  ];
}

const PARTS = { sample: ['Sampling', sampleSteps], filter: ['Filtering', filterSteps] };
const ORDER = ['sample', 'filter'];

// ---------------------------------------------------------------- page
function render() {
  const steps = S.steps = PARTS[S.part][1](), st = steps[S.step];
  $('progress').innerHTML = steps.map((s, k) => '<button type="button" data-s="' + k + '" class="' + (k === S.step ? 'cur' : k < S.step ? 'done' : '') + '">' + (k + 1) + '. ' + s.title + '</button>').join('');
  { const pr = $('progress'), c = pr.querySelector('.cur'); if (c) pr.scrollLeft = c.offsetLeft - pr.offsetLeft - 16; }
  $('stepCount').textContent = 'Step ' + (S.step + 1) + ' of ' + steps.length + ' · ' + PARTS[S.part][0];
  $('stepTitle').textContent = st.title;
  const ctl = $('ctrl'); ctl.innerHTML = '<div class="ctl">' + (st.ctrl ? st.ctrl() : '') + '</div>'; wire(ctl); if (st.wireMore) st.wireMore();
  const q = st.q;
  $('stepBody').innerHTML = st.body + '<div class="quiz"><p class="q">Quick check: ' + q.q + '</p><div class="opts">' + q.o.map((o, k) => '<button type="button" data-o="' + k + '">' + o + '</button>').join('') + '</div><p class="fb" hidden></p></div>' + (st.extra || '');
  $('stepBody').querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
    const k = +b.dataset.o, fb = $('stepBody').querySelector('.fb');
    $('stepBody').querySelectorAll('[data-o]').forEach((o) => o.classList.remove('right', 'wrong'));
    b.classList.add(k === q.a ? 'right' : 'wrong'); fb.hidden = false; fb.innerHTML = (k === q.a ? '<strong>Yes.</strong> ' : '<strong>Not quite.</strong> ') + q.why;
  }));
  $('back').disabled = S.step === 0 && S.part === 'sample';
  $('next').disabled = S.step === steps.length - 1 && S.part === 'filter';
  document.querySelectorAll('.jbtn').forEach((b) => b.setAttribute('aria-selected', b.dataset.j === S.part));
  $('gw').classList.toggle('tall', (st.panels ? st.panels().length : 1) >= 3 || !!st.top);
  history.replaceState(null, '', '#' + S.part + '-' + (S.step + 1));
  cancelAnimationFrame(S.anim);
  if (st.anim) { const loop = () => { frame(); S.anim = requestAnimationFrame(loop); }; loop(); } else frame();
  refresh(true);
}
function refresh(noDraw) { const st = S.steps[S.step]; $('readout').innerHTML = st.read ? st.read() : ''; if (!noDraw && !st.anim) frame(); }
function go(part, step) { S.part = part; S.step = step; render(); }
$('progress').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) { S.step = +b.dataset.s; render(); } });
$('back').addEventListener('click', () => { if (S.step > 0) S.step--; else { const p = ORDER[ORDER.indexOf(S.part) - 1]; if (p) { S.part = p; S.step = PARTS[p][1]().length - 1; } } render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
$('next').addEventListener('click', () => { if (S.step < S.steps.length - 1) S.step++; else { S.part = ORDER[ORDER.indexOf(S.part) + 1]; S.step = 0; } render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
document.querySelectorAll('.jbtn').forEach((b) => b.addEventListener('click', () => go(b.dataset.j, 0)));
window.addEventListener('resize', () => { if (S.steps) frame(); });
window.addEventListener('hashchange', () => { const m = location.hash.match(/^#(sample|filter)-(\d+)$/); if (m && (m[1] !== S.part || +m[2] - 1 !== S.step)) go(m[1], Math.max(0, +m[2] - 1)); });

(async () => {
  prep(await (await fetch('data/signals.json')).json());
  const m = location.hash.match(/^#(sample|filter)-(\d+)$/);
  if (m) { S.part = m[1]; S.step = Math.min(PARTS[m[1]][1]().length - 1, Math.max(0, +m[2] - 1)); }
  render();
  window.__SF = { S, D, filt, gain, winter };
})();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
