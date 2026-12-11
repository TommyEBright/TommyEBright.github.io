// Two reactive tests that do not fit the single-jump pattern:
//  - the 10/5 repeated hop test (a countermovement jump, then about 10 hops as fast and high as possible), and
//  - the reflexive eccentric squat (stand still, with or without dumbbells, drop as fast as possible on a cue,
//    stop the drop as hard as possible and hold still).
// Both are analysed automatically. No page code here, so it can be tested on its own.
import { G, butter, integrateForward, area, mean, sd, argmax, argmin } from './maths.js?v=2.10.0';
import { analyse, contactRuns, findQuiet, stillBefore, PHASES } from './analyse.js?v=2.10.0';

const firstAt = (n, i0, i1, test) => { for (let i = Math.max(0, i0); i < Math.min(n, i1); i++) if (test(i)) return i; return -1; };
const f = (x, d) => (x === null || x === undefined || !Number.isFinite(x) ? '&ndash;' : x.toFixed(d));
const ph = (key, s, e, label) => ({ key, name: PHASES[key].name, col: PHASES[key].col, s, e, label });

// ======================= reflexive eccentric squat =======================
// Weighing: the steadiest second of standing before the drop (the participant and any dumbbells, so every result is
// relative to the system that moves). Start of movement: as in a CMJ (system weight - 5 SD, worked back from the
// lowest force, then 30 ms earlier). Velocity and displacement from rest at the start of movement. Unweighting ends at
// peak downward velocity, braking at zero velocity (the lowest point), and the hold runs until force settles.
export function analyseRes(D, set) {
  const R = { ok: false, jump: 'res', warnings: [], notes: [], fs: D.fs, n: D.n, t: D.t, offset: 0, TD: -1, LD: -1, landEndI: -1, peakLandI: -1 };
  const fs = D.fs, dt = 1 / fs, n = D.n, t = D.t;
  if (!(fs > 0)) { R.error = 'The sample rate is not known. Enter it in Setup.'; return R; }
  const roles = D.plates.map((p, k) => set.roles[k] || 'on'), used = D.plates.map((p, k) => k).filter((k) => roles[k] !== 'off');
  if (!used.length) { R.error = 'Every plate is switched off. Switch at least one on in Setup &rarr; Plates.'; return R; }
  const filt = set.filt && set.filt.on && set.filt.fc > 0, prep = (y) => (y ? (filt ? butter(y, set.filt.fc, fs) : y) : null);
  R.plates = D.plates.map((p, k) => ({ name: p.name, role: roles[k], fz: prep(p.fz), fx: prep(p.fx), fy: prep(p.fy), rawFz: p.fz }));
  const Fraw = new Float64Array(n); used.forEach((k) => { const z = D.plates[k].fz; for (let i = 0; i < n; i++) Fraw[i] += z[i]; });
  const F = filt ? butter(Fraw, set.filt.fc, fs) : Fraw;
  R.Fraw = Fraw; R.F = F; R.filtered = filt; R.used = used; R.thrUsed = 0;
  const ovr = (key) => { const v = set.ev && set.ev[key]; return v === null || v === undefined || Number.isNaN(v) ? -1 : Math.max(0, Math.min(n - 1, Math.round(v * fs))); };

  // the drop: the lowest force in the recording
  const edge = Math.round(0.2 * fs), iLow = argmin(F, edge, n - edge);
  if (iLow < 0) { R.error = 'The recording is too short.'; return R; }
  // weighing
  let w = null;
  if (set.weigh && set.weigh.e > set.weigh.s) { w = { s: Math.max(0, Math.round(set.weigh.s * fs)), e: Math.min(n, Math.round(set.weigh.e * fs)), manual: true }; if (w.e - w.s < 3) w = null; }
  if (!w) { w = findQuiet(F, fs, 0, Math.max(3, iLow - Math.round(0.3 * fs)), 'latest', set.weighLen || 1); if (w) w.manual = false; }
  let BW = NaN, wsd = NaN;
  if (w && w.e - w.s >= 3) { BW = mean(F, w.s, w.e); wsd = sd(F, w.s, w.e); }
  let mode = set.bwMode || 'auto', src = 'still standing before the drop';
  if (mode === 'header' && !(D.headerBW > 0)) mode = 'auto';
  if (mode === 'mass' && !(set.mass > 0)) mode = 'auto';
  if (mode === 'auto' && !(BW > 50)) { R.error = 'No still standing before the drop was found, so the system weight is not known. Mark the weighing period by hand.'; return R; }
  if (mode === 'header') { BW = D.headerBW; src = 'body weight stored in the file'; }
  if (mode === 'mass') { BW = set.mass * G; src = 'mass typed in'; }
  R.headerBW = D.headerBW || 0; R.bwMode = mode; R.bwSource = src;
  if (!(BW - F[iLow] > 0.2 * BW)) { R.error = 'Force never dropped well below the system weight, so no drop was found. Is this a reflexive eccentric squat?'; return R; }

  // start of movement (as a CMJ), moving the weighing to the steadiest second just before it
  const k = set.onsetK || 5, back = Math.round((set.onsetBack || 0) / 1000 * fs), om = set.onsetMethod || 'sd';
  const band = (s) => (om === 'pct' ? (set.onsetPct || 10) / 100 * BW : om === 'abs' ? (set.onsetN || 50) : k * Math.max(s, 0.5));
  let cross = -1, bnd = 0;
  for (let pass = 0; pass < 3; pass++) {
    bnd = band(Number.isFinite(wsd) && wsd > 0 ? wsd : 0.005 * BW);
    const lo = BW - bnd;
    if (set.onsetSearch === 'first' && w) cross = firstAt(n, w.e, iLow + 1, (i) => F[i] < lo);
    else { let j = iLow; while (j > 0 && F[j] < lo) j--; cross = j + 1; }
    if (cross <= 0 || !(w && !w.manual && mode === 'auto')) break;
    const q = stillBefore(F, fs, 0, Math.max(0, cross - back), set.weighLen || 1);
    if (!q || q.e - q.s < Math.round(0.2 * fs) || (q.s === w.s && q.e === w.e)) break;
    w = { s: q.s, e: q.e, manual: false }; BW = mean(F, w.s, w.e); wsd = sd(F, w.s, w.e);
  }
  R.w = w; R.wsd = wsd; R.bwWeigh = w ? mean(F, w.s, w.e) : NaN; R.BW = BW; R.m = BW / G; R.onsetBand = bnd; R.onsetThr = BW - bnd;
  let onset = Math.max(0, cross - back);
  if (ovr('onset') >= 0) onset = ovr('onset');
  if (onset >= iLow) { R.error = 'The start of movement is after the lowest force. Check the events.'; return R; }
  R.onset = onset; R.onsetCross = cross;
  if (w && mode === 'auto') {
    if (w.e - w.s < 0.3 * fs) R.warnings.push('Only ' + ((w.e - w.s) / fs).toFixed(2) + ' s of still standing was found before the drop, so the system weight may be less accurate. About 1 s is better.');
    if (wsd > 0.01 * BW) R.warnings.push('Force varied quite a lot while weighing (SD ' + wsd.toFixed(1) + ' N). Was the participant standing completely still? Dumbbells swinging also shows up here.');
  }

  // integration from rest at the start of movement
  const m = R.m, a = new Float64Array(n);
  for (let i = 0; i < n; i++) a[i] = (F[i] - BW) / m;
  const method = set.method === 'rect' ? 'rect' : 'trap';
  const v = integrateForward(a, dt, onset, 0, method), s = integrateForward(v, dt, onset, 0, method);
  for (let i = 0; i < onset; i++) { v[i] = 0; s[i] = 0; }
  const P = new Float64Array(n); for (let i = 0; i < n; i++) P[i] = F[i] * v[i];
  R.a = a; R.v = v; R.s = s; R.P = P; R.integ = { method, dir: 'forward', start: onset };

  // events
  const vMin = argmin(v, onset, Math.min(n, iLow + Math.round(0.6 * fs)));
  // end of braking: velocity back to 5% of its peak. While holding still, velocity hovers a few cm/s either side of
  // zero (small errors in the system weight add up), so an exact zero crossing can come seconds after the stop.
  const vStop = 0.05 * v[vMin];
  const zero = firstAt(n, vMin + 1, n, (i) => v[i] >= vStop);
  if (zero < 0) R.warnings.push('The centre of mass velocity never got back near zero, so the end of braking could not be found. This usually means the system weight is wrong (were the dumbbells held still during the weighing?).');
  R.vStop = vStop;
  const lowI = argmin(F, onset, vMin + 1);
  const bEnd = zero > 0 ? zero : Math.min(n - 1, vMin + Math.round(0.4 * fs));
  const pk = argmax(F, lowI, bEnd + 1);
  // the lowest force is often a plateau near 0 N (close to free fall) lasting 100 ms or more, and its single lowest
  // sample is the dip as the feet unload at its start. RFD and time to peak start at the end of the plateau: the last
  // sample within max(20 N, 2% of system weight) of the lowest force before force rises to its peak.
  const lowBand = Math.max(20, 0.02 * BW);
  const lowLim = Math.max(0, F[lowI]) + lowBand; // a dip below 0 N is the plate ringing, so the level is at least 0 N
  let minF = lowI; for (let i = lowI; i < pk; i++) if (F[i] <= lowLim) minF = i;
  let low0 = lowI; while (low0 > onset && F[low0 - 1] <= lowLim) low0--;
  R.lowI = lowI; R.low0 = low0; R.lowBand = lowBand;
  // force settles: the first moment after the lowest point when force stays within system weight +/- 5% for 0.5 s
  const tol = Math.max(0.05 * BW, 5 * (wsd || 0)), hold = Math.round(0.5 * fs);
  let stab = -1;
  for (let i = bEnd, run = 0; i < n; i++) { if (Math.abs(F[i] - BW) <= tol) { if (++run >= hold) { stab = i - hold + 1; break; } } else run = 0; }
  const endI = stab > 0 ? stab : Math.min(n - 1, bEnd + Math.round(0.5 * fs));
  if (stab < 0) R.warnings.push('Force did not settle within 5% of the system weight for 0.5 s before the end of the recording, so the time to stabilise is missing.');
  Object.assign(R, { vMinI: vMin, zeroI: zero, minFI: minF, pkI: pk, stabI: stab, endI, stabTol: tol, TO: endI, viewEnd: Math.min(n - 1, endI + Math.round(0.6 * fs)) });
  // drift check: velocity should be back to zero while holding still at the end
  const e0 = Math.max(endI, n - Math.round(0.5 * fs));
  R.vEnd = mean(v, e0, n);

  const phs = [];
  if (w) phs.push(ph('weigh', w.s, w.e));
  phs.push(ph('unweight', onset, vMin));
  if (zero > 0) { phs.push(ph('brake', vMin, zero)); if (endI > zero) phs.push(ph('hold', zero, endI)); }
  const ev = [];
  ev.push({ key: 'onset', name: 'Start of movement', i: onset, edit: true });
  ev.push({ key: 'lowf', name: 'Lowest force', i: lowI, edit: false });
  if (minF > lowI) ev.push({ key: 'minf', name: 'Force starts to rise from its lowest level (RFD starts here)', i: minF, edit: false });
  ev.push({ key: 'vmin', name: 'Peak downward velocity (end of unweighting)', i: vMin, edit: false });
  ev.push({ key: 'pkf', name: 'Peak braking force', i: pk, edit: false });
  if (zero > 0) ev.push({ key: 'zero', name: 'End of braking (velocity back to 5% of its peak)', i: zero, edit: false });
  if (stab > 0) ev.push({ key: 'stab', name: 'Force settled (within 5% of system weight)', i: stab, edit: false });
  ev.sort((x, y) => x.i - y.i);
  if (w) { ev.push({ key: 'weighS', name: 'Weighing starts', i: w.s, edit: true, weigh: true }); ev.push({ key: 'weighE', name: 'Weighing ends', i: w.e - 1, edit: true, weigh: true }); }
  R.phases = phs; R.events = ev;
  R.ok = true;
  return R;
}

export function resVars(R) {
  const out = [], add = (o) => { out.push(o); return o; };
  const { F, v, s, P, fs, BW, m, onset } = R, dt = 1 / fs, meth = R.integ.method, T = (i) => i / fs;
  const N0 = (x) => f(x, 0), N1 = (x) => f(x, 1), N2 = (x) => f(x, 2), S3 = (x) => f(x, 3);
  const vMin = R.vMinI, zero = R.zeroI, minF = R.minFI, pk = R.pkI, hasZ = zero > 0, lowI = R.lowI;
  const fromLow = minF > lowI ? ' The single lowest force (' + N0(F[lowI]) + ' N at ' + S3(T(lowI)) + ' s) is at the start of a plateau near the lowest force, so the rise is timed from the end of that plateau (' + S3(T(minF)) + ' s), the last sample within ' + N0(R.lowBand) + ' N of the lowest force (or of 0 N, if the lowest force dipped below zero).' : '';
  add({ key: 'bw', name: 'System weight (body + load)', short: 'System weight', group: 'Body', level: 1, type: 'bw', value: BW,
    how: 'From ' + R.bwSource + (R.w && R.bwMode === 'auto' ? ' (' + S3(T(R.w.s)) + ' to ' + S3(T(R.w.e)) + ' s): the mean force = ' + N1(BW) + ' N (SD ' + N1(R.wsd) + ' N)' : ': ' + N1(BW) + ' N') + '. With dumbbells this is the participant plus the dumbbells, because they move together. Every acceleration, and every result per kg or per system weight, uses it.' });
  add({ key: 'mass', name: 'System mass (body + load)', short: 'System mass', group: 'Body', level: 1, type: 'mass', value: m, how: 'm = W &divide; g = ' + N1(BW) + ' &divide; 9.81 = ' + N2(m) + ' kg.' });

  // unweighting (the drop)
  add({ key: 'unw_t', name: 'Unweighting duration', group: 'Unweighting', level: 2, type: 'time', value: (vMin - onset) / fs,
    how: 'From the start of movement to peak downward velocity: ' + S3(T(vMin)) + ' &minus; ' + S3(T(onset)) + ' = ' + S3((vMin - onset) / fs) + ' s.' });
  add({ key: 'minf', name: 'Minimum force', group: 'Unweighting', level: 2, type: 'force', value: F[lowI],
    how: 'The lowest force during the drop: ' + N0(F[lowI]) + ' N at ' + S3(T(lowI)) + ' s (' + N0(F[lowI] / BW * 100) + '% of the system weight). Close to 0 N means close to free fall. A little below 0 N is the plate ringing as the feet suddenly unload.' });
  add({ key: 'lowt', name: 'Time at the lowest force', group: 'Unweighting', level: 2, type: 'time', value: (minF - R.low0) / fs,
    how: 'How long force stayed within ' + N0(R.lowBand) + ' N of the lowest force or of 0 N (' + S3(T(R.low0)) + ' to ' + S3(T(minF)) + ' s) = ' + S3((minF - R.low0) / fs) + ' s. Near 0 N this is close to free fall.' });
  add({ key: 'vmin', name: 'Peak downward velocity', group: 'Unweighting', level: 1, type: 'vel', value: v[vMin], key1: true,
    how: 'The most negative centre of mass velocity: ' + N2(v[vMin]) + ' m/s at ' + S3(T(vMin)) + ' s, where force comes back up through the system weight.' });
  const unwImp = area(F, dt, onset, vMin, meth, BW);
  add({ key: 'unw_imp', name: 'Unweighting impulse (net)', group: 'Unweighting', level: 3, type: 'imp', value: unwImp,
    how: 'Area between force and the system weight during unweighting = ' + N1(unwImp) + ' N&middot;s = m &times; peak downward velocity = ' + N2(m) + ' &times; ' + N2(v[vMin]) + ' = ' + N1(m * v[vMin]) + ' N&middot;s.' });
  add({ key: 'unw_d', name: 'Displacement at peak downward velocity', group: 'Unweighting', level: 3, type: 'disp', value: -s[vMin],
    how: 'How far the centre of mass had dropped when braking started: ' + N1(-s[vMin] * 100) + ' cm.' });

  // braking
  add({ key: 'brk_pf', name: 'Peak braking force', group: 'Braking', level: 1, type: 'force', value: F[pk], key1: true,
    how: 'The biggest force while the drop is being stopped: ' + N0(F[pk]) + ' N at ' + S3(T(pk)) + ' s (' + N2(F[pk] / BW) + ' &times; system weight).' });
  add({ key: 'brk_pfnet', name: 'Peak braking force above system weight', short: 'Peak force above system weight', group: 'Braking', level: 1, type: 'force', value: F[pk] - BW, key1: true,
    how: 'Peak braking force &minus; system weight = ' + N0(F[pk]) + ' &minus; ' + N0(BW) + ' = ' + N0(F[pk] - BW) + ' N. This net force is what decelerates the system.' });
  add({ key: 'brk_rel', name: 'Relative peak braking force', group: 'Braking', level: 1, type: 'nkg', value: F[pk] / m,
    how: 'Peak braking force &divide; system mass = ' + N0(F[pk]) + ' &divide; ' + N2(m) + ' = ' + N2(F[pk] / m) + ' N/kg (' + N2(F[pk] / BW) + ' &times; system weight).' });
  add({ key: 'brk_acc', name: 'Peak deceleration', group: 'Braking', level: 2, type: 'acc', value: (F[pk] - BW) / m,
    how: '(Peak braking force &minus; system weight) &divide; system mass = ' + N0(F[pk] - BW) + ' &divide; ' + N2(m) + ' = ' + N1((F[pk] - BW) / m) + ' m/s&sup2; (' + N1((F[pk] - BW) / m / G) + ' g).' });
  add({ key: 'tpf', name: 'Time to peak force (from the lowest force)', short: 'Time to peak force', group: 'Braking', level: 1, type: 'time', value: (pk - minF) / fs, key1: true,
    how: 'Time of peak braking force &minus; time force starts to rise from its lowest level = ' + S3(T(pk)) + ' &minus; ' + S3(T(minF)) + ' = ' + S3((pk - minF) / fs) + ' s. Shorter means the brakes went on faster.' + fromLow });
  // many trials have a sharp impact-like spike in the first few ms of the rise, then a broader braking peak
  const w50 = minF + Math.round(0.05 * fs), bE = hasZ ? zero : R.n - 1;
  if (w50 < bE) {
    const i1 = argmax(F, minF, w50 + 1), i2 = argmax(F, w50, bE + 1);
    add({ key: 'pf_imp', name: 'Peak force in the first 50 ms of the rise (impact peak)', short: 'Impact peak', group: 'Braking', level: 2, type: 'force', value: F[i1],
      how: 'The biggest force in the 50 ms after force starts to rise from its lowest level: ' + N0(F[i1]) + ' N at ' + S3(T(i1)) + ' s, ' + S3((i1 - minF) / fs) + ' s into the rise (' + N2(F[i1] / BW) + ' &times; system weight).' });
    add({ key: 'pf_act', name: 'Peak force after the first 50 ms (active braking peak)', short: 'Active braking peak', group: 'Braking', level: 2, type: 'force', value: F[i2],
      how: 'The biggest force from 50 ms into the rise to the end of braking: ' + N0(F[i2]) + ' N at ' + S3(T(i2)) + ' s, ' + S3((i2 - minF) / fs) + ' s into the rise (' + N2(F[i2] / BW) + ' &times; system weight). Peak braking force is whichever of the two peaks is bigger.' });
  }
  add({ key: 'tpf_vmin', name: 'Time to peak force (from the start of braking)', group: 'Braking', level: 3, type: 'time', value: (pk - vMin) / fs,
    how: 'Peak braking force &minus; peak downward velocity = ' + S3(T(pk)) + ' &minus; ' + S3(T(vMin)) + ' = ' + S3((pk - vMin) / fs) + ' s.' });
  if (hasZ) {
    const bt = (zero - vMin) / fs;
    add({ key: 'brk_t', name: 'Braking duration', group: 'Braking', level: 1, type: 'time', value: bt, key1: true,
      how: 'From peak downward velocity to the end of braking (velocity back to 5% of its peak, ' + N2(R.vStop) + ' m/s): ' + S3(T(zero)) + ' &minus; ' + S3(T(vMin)) + ' = ' + S3(bt) + ' s.' });
    const mbf = mean(F, vMin, zero + 1);
    add({ key: 'brk_mf', name: 'Mean braking force', group: 'Braking', level: 2, type: 'force', value: mbf, how: 'The average force during braking = ' + N0(mbf) + ' N (' + N2(mbf / BW) + ' &times; system weight).' });
    const bImp = area(F, dt, vMin, zero, meth, BW);
    add({ key: 'brk_imp', name: 'Braking impulse (net)', group: 'Braking', level: 2, type: 'imp', value: bImp,
      how: 'Area between force and the system weight during braking = ' + N1(bImp) + ' N&middot;s. It takes away 95% of the downward momentum (' + N1(m * v[vMin]) + ' N&middot;s), because braking ends when velocity is back to 5% of its peak.' });
    add({ key: 'depth', name: 'Drop depth (lowest point)', short: 'Drop depth', group: 'Braking', level: 1, type: 'disp', value: -s[zero], key1: true,
      how: 'How far the centre of mass dropped from standing to the end of braking (velocity back to 5% of its peak): ' + N1(-s[zero] * 100) + ' cm, from integrating velocity. Any slow sinking after this is not counted.' });
    add({ key: 'brk_dist', name: 'Braking distance', group: 'Braking', level: 2, type: 'disp', value: s[vMin] - s[zero],
      how: 'How far the centre of mass travelled while being stopped (peak downward velocity to the lowest point) = ' + N1((s[vMin] - s[zero]) * 100) + ' cm.' });
    const mdec = -v[vMin] / bt;
    add({ key: 'brk_mdec', name: 'Mean deceleration', group: 'Braking', level: 3, type: 'acc', value: mdec, how: 'Peak downward velocity &divide; braking duration = ' + N2(-v[vMin]) + ' &divide; ' + S3(bt) + ' = ' + N1(mdec) + ' m/s&sup2;.' });
    const pbI = argmin(P, vMin, zero + 1);
    add({ key: 'brk_pp', name: 'Peak braking power', group: 'Braking', level: 2, type: 'power', value: P[pbI],
      how: 'The most negative force &times; velocity during braking: ' + N0(P[pbI]) + ' W at ' + S3(T(pbI)) + ' s. Negative power means energy is being absorbed.' });
    const mbp = mean(P, vMin, zero + 1);
    add({ key: 'brk_mp', name: 'Mean braking power', group: 'Braking', level: 3, type: 'power', value: mbp, how: 'The average of force &times; velocity during braking = ' + N0(mbp) + ' W.' });
    const kv = (F[pk] - BW) / (s[vMin] - s[zero]);
    add({ key: 'kvert', name: 'Eccentric stiffness', group: 'Braking', level: 3, type: 'stiff', value: kv, how: 'Peak braking force above system weight &divide; braking distance = ' + N0(F[pk] - BW) + ' &divide; ' + S3(s[vMin] - s[zero]) + ' = ' + f(kv / 1000, 1) + ' kN/m.' });
  }

  // rate of force development, from the lowest force
  const rfd = (F[pk] - F[minF]) / ((pk - minF) / fs);
  add({ key: 'rfd_avg', name: 'RFD, lowest force to peak force', short: 'RFD (to peak)', group: 'RFD', level: 1, type: 'rfd', value: rfd, key1: true,
    how: '(Peak braking force &minus; force at the end of the lowest force) &divide; time between them = (' + N0(F[pk]) + ' &minus; ' + N0(F[minF]) + ') &divide; ' + S3((pk - minF) / fs) + ' = ' + N0(rfd) + ' N/s.' + fromLow });
  [50, 100].forEach((ms) => {
    const j = minF + Math.round(ms / 1000 * fs); if (j >= R.n) return;
    const r = (F[j] - F[minF]) / (ms / 1000);
    add({ key: 'rfd' + ms, name: 'RFD 0&ndash;' + ms + ' ms from the lowest force', short: 'RFD 0–' + ms + ' ms', group: 'RFD', level: 2, type: 'rfd', value: r,
      how: '(Force ' + ms + ' ms after the lowest force &minus; the lowest force) &divide; ' + (ms / 1000) + ' s = (' + N0(F[j]) + ' &minus; ' + N0(F[minF]) + ') &divide; ' + (ms / 1000) + ' = ' + N0(r) + ' N/s.' + (j > pk ? ' Peak force came before ' + ms + ' ms, so this window runs past the peak.' : '') });
  });
  const L = Math.max(1, Math.round(0.02 * fs)); let best = -Infinity, bi = minF;
  for (let i = minF; i + L <= pk; i++) { const r = (F[i + L] - F[i]) / (L / fs); if (r > best) { best = r; bi = i; } }
  if (pk - minF >= L) add({ key: 'prfd', name: 'Peak RFD (steepest 20 ms)', short: 'Peak RFD', group: 'RFD', level: 1, type: 'rfd', value: best, key1: true,
    how: 'The steepest rise over any 20 ms between the end of the lowest force and peak force: from ' + S3(T(bi)) + ' to ' + S3(T(bi + L)) + ' s, (' + N0(F[bi + L]) + ' &minus; ' + N0(F[bi]) + ') &divide; ' + (L / fs).toFixed(3) + ' = ' + N0(best) + ' N/s.' });
  else add({ key: 'prfd', name: 'Peak RFD (steepest 20 ms)', short: 'Peak RFD', group: 'RFD', level: 1, type: 'rfd', value: rfd, key1: true,
    how: 'Force rose from its lowest level to the peak in only ' + S3((pk - minF) / fs) + ' s, less than 20 ms, so this is the RFD over that whole rise = ' + N0(rfd) + ' N/s.' });

  // hold
  if (R.stabI > 0 && hasZ) add({ key: 'tts', name: 'Time to stabilise (from the end of braking)', short: 'Time to stabilise', group: 'Hold', level: 2, type: 'time', value: (R.stabI - zero) / fs,
    how: 'From the end of braking (' + S3(T(zero)) + ' s) to the first moment force stays within &plusmn;' + N0(R.stabTol) + ' N (5% of the system weight) of the system weight for 0.5 s (' + S3(T(R.stabI)) + ' s) = ' + S3((R.stabI - zero) / fs) + ' s.' });
  if (hasZ) { const se = R.stabI > 0 ? R.stabI : R.n; const fmax = argmax(F, zero, se), fmin = argmin(F, zero, se);
    add({ key: 'hold_rng', name: 'Force range while settling', group: 'Hold', level: 3, type: 'force', value: F[fmax] - F[fmin], how: 'Highest minus lowest force from the end of braking until force settles = ' + N0(F[fmax]) + ' &minus; ' + N0(F[fmin]) + ' = ' + N0(F[fmax] - F[fmin]) + ' N.' }); }

  // left vs right
  const Li = R.plates.findIndex((p) => p.role === 'left'), Ri = R.plates.findIndex((p) => p.role === 'right');
  if (Li >= 0 && Ri >= 0 && hasZ) {
    const fl = R.plates[Li].fz, fr = R.plates[Ri].fz;
    const asym = (l, r) => { const b = Math.max(Math.abs(l), Math.abs(r)); return b ? (l - r) / b * 100 : NaN; };
    [['Braking impulse', area(fl, dt, vMin, zero, meth, BW / 2), area(fr, dt, vMin, zero, meth, BW / 2), 'imp'], ['Peak braking force', fl[argmax(fl, minF, zero + 1)], fr[argmax(fr, minF, zero + 1)], 'pk']].forEach(([nm, vl, vr, kind]) => {
      const ai = asym(vl, vr);
      add({ key: 'asym_' + nm.replace(/\W+/g, '_').toLowerCase(), name: nm + ': left vs right', short: nm + ' asymmetry', group: 'Left vs right', level: 2, type: 'pct', value: ai, lr: [vl, vr, kind],
        how: 'Left ' + (kind === 'imp' ? N1(vl) + ' N&middot;s' : N0(vl) + ' N') + ', right ' + (kind === 'imp' ? N1(vr) + ' N&middot;s' : N0(vr) + ' N') + '. Asymmetry = (left &minus; right) &divide; the bigger &times; 100 = ' + N1(ai) + '%.' + (kind === 'imp' ? ' Each side&rsquo;s impulse is taken above half of the system weight.' : '') });
    });
  }
  return out;
}

// ======================= 10/5 repeated hop test =======================
// The opening countermovement jump is analysed as a CMJ (weighing, start of movement, the contact threshold from its
// flight). Every contact after it that is followed by a flight is a hop: contact time (landing to take-off) and the
// flight that follows it. As in Hawkin Dynamics: RSI = flight time / contact time, jump height = g t^2 / 8, and the
// 10/5 RSI is the mean of the best 5 hops by RSI. Short bursts in the air (the plate ringing after take-off) are
// ignored: a contact must reach half of bodyweight.
export function analyseHop(D, set) {
  const R = analyse(D, Object.assign({}, set, { jump: 'cmj' }));
  R.jump = 'hop';
  if (!R.ok) { if (/No flight phase/.test(R.error || '')) R.error = 'No jumps were found (force never dropped below the threshold for long enough).'; return R; }
  if (R.LD < 0) { R.ok = false; R.error = 'The participant did not land back on the plate after the first jump, so there are no hops to analyse.'; return R; }
  const { F, fs, n, BW } = R, holdN = Math.max(1, Math.round((set.hold || 10) / 1000 * fs));
  const runs = contactRuns(F, R.thrUsed, holdN, 0.5 * BW);
  const C = runs.filter((r) => r.v === 1 && r.e > R.LD + holdN);
  const hops = [];
  for (let j = 0; j < C.length - 1; j++) {
    const c = C[j], nx = C[j + 1];
    const td = j === 0 ? Math.min(c.s, R.LD) : c.s, to = c.e, ld = nx.s;
    const ct = (to - td) / fs, ft = (ld - to) / fs;
    const pkI = argmax(F, td, to);
    hops.push({ k: hops.length + 1, td, to, ld, ct, ft, jh: G * ft * ft / 8, rsi: ft / ct, mrsi: (G * ft * ft / 8) / ct, pk: F[pkI], pkI, tov: R.v[to] });
  }
  const lastC = C[C.length - 1];
  R.finalLD = lastC ? lastC.s : -1; R.finalEnd = lastC ? lastC.e : -1;
  if (!hops.length) { R.ok = false; R.error = 'Only one jump was found. A 10/5 test needs a run of hops after the first jump.'; return R; }
  const order = hops.slice().sort((a, b) => b.rsi - a.rsi);
  order.slice(0, 5).forEach((h) => { h.best5 = true; });
  R.hops = hops; R.hopOrder = order;
  if (lastC && lastC.e < n) R.notes.push('The last contact (from ' + (lastC.s / fs).toFixed(3) + ' s) is not followed by a landing on the plate, so it is not counted as a hop.');
  else if (R.finalLD > 0) R.notes.push('The final landing at ' + (R.finalLD / fs).toFixed(3) + ' s is the finish, not a hop.');
  if (hops.length !== 10) R.warnings.push(hops.length + ' hops were found after the first jump. A 10/5 test usually has 10. The 10/5 RSI is still the mean of the best 5.');
  if (hops.length < 5) R.warnings.push('Fewer than 5 hops, so the mean of the best 5 uses every hop.');
  const shortC = hops.filter((h) => h.ct < 0.08); if (shortC.length) R.warnings.push('Hop ' + shortC.map((h) => h.k).join(', ') + ' had a contact shorter than 80 ms. Check the contact threshold.');
  // phases: the opening jump as a CMJ, then each hop contact and flight
  const keep = R.phases.filter((p) => p.key === 'weigh' || p.key === 'unweight' || p.key === 'brake' || p.key === 'prop' || (p.key === 'flight' && p.s === R.TO));
  hops.forEach((h) => { keep.push(ph('hopc', h.td, h.to, String(h.k))); keep.push(ph('flight', h.to, h.ld)); });
  if (R.finalLD > 0 && lastC.e >= n) {
    const le = firstAt(n, R.finalLD + 1, n, (i) => R.v[i] >= 0);
    keep.push(ph('land', R.finalLD, le > 0 ? le : Math.min(n - 1, R.finalLD + Math.round(0.3 * fs))));
  }
  keep.sort((a, b) => a.s - b.s);
  R.phases = keep;
  R.events = R.events.filter((e) => ['weighS', 'weighE', 'onset', 'vmin', 'zero', 'takeoff'].includes(e.key)).map((e) => (e.key === 'takeoff' ? Object.assign({}, e, { name: 'Take-off of the first jump' }) : e));
  R.events.push({ key: 'h1', name: 'Hop 1 starts (landing from the first jump)', i: hops[0].td, edit: false });
  R.events.push({ key: 'hl', name: 'Last hop take-off', i: hops[hops.length - 1].to, edit: false });
  R.landEndI = -1; R.peakLandI = -1;
  R.endI = hops[hops.length - 1].to;
  R.viewEnd = Math.min(n - 1, (R.finalLD > 0 ? R.finalLD : hops[hops.length - 1].ld) + Math.round(0.5 * fs));
  return R;
}

const mOf = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const sdOf = (a) => { if (a.length < 2) return NaN; const m = mOf(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };

export function hopVars(R) {
  const out = [], add = (o) => { out.push(o); return o; };
  const H = R.hops, best = R.hopOrder.slice(0, 5), b3 = R.hopOrder.slice(0, 3), T3 = (x) => f(x, 3), N2 = (x) => f(x, 2);
  const list = (hs, key, d) => hs.map((h) => f(h[key], d)).join(', ');
  const r5 = mOf(best.map((h) => h.rsi));
  add({ key: 'rsi105', name: '10/5 RSI (mean of the best 5 hops)', short: '10/5 RSI', group: '10/5 summary', level: 1, type: 'ratio', value: r5, key1: true,
    how: 'RSI = flight time &divide; contact time for every hop (as Hawkin Dynamics). The best 5 are hops ' + best.map((h) => h.k).join(', ') + ' (' + list(best, 'rsi', 2) + '), mean = ' + N2(r5) + ' (SD ' + N2(sdOf(best.map((h) => h.rsi))) + ').' });
  add({ key: 'rsi_best', name: 'Best RSI', group: '10/5 summary', level: 1, type: 'ratio', value: R.hopOrder[0].rsi, how: 'Hop ' + R.hopOrder[0].k + ': ' + T3(R.hopOrder[0].ft) + ' s flight &divide; ' + T3(R.hopOrder[0].ct) + ' s contact = ' + N2(R.hopOrder[0].rsi) + '.' });
  add({ key: 'rsi3', name: 'RSI, mean of the best 3 hops', short: 'RSI (best 3)', group: '10/5 summary', level: 2, type: 'ratio', value: mOf(b3.map((h) => h.rsi)), how: 'Hops ' + b3.map((h) => h.k).join(', ') + ': mean of ' + list(b3, 'rsi', 2) + ' = ' + N2(mOf(b3.map((h) => h.rsi))) + '.' });
  add({ key: 'rsi_all', name: 'RSI, mean of every hop', short: 'RSI (all hops)', group: '10/5 summary', level: 2, type: 'ratio', value: mOf(H.map((h) => h.rsi)), how: 'Mean of all ' + H.length + ' hops = ' + N2(mOf(H.map((h) => h.rsi))) + '. Coefficient of variation ' + f(sdOf(H.map((h) => h.rsi)) / mOf(H.map((h) => h.rsi)) * 100, 1) + '%.' });
  add({ key: 'ct5', name: 'Contact time, mean of the best 5 hops', short: 'Contact time (best 5)', group: '10/5 summary', level: 1, type: 'time', value: mOf(best.map((h) => h.ct)), key1: true, how: 'Contact times of hops ' + best.map((h) => h.k).join(', ') + ': ' + list(best, 'ct', 3) + ' s, mean ' + T3(mOf(best.map((h) => h.ct))) + ' s.' });
  add({ key: 'ft5', name: 'Flight time, mean of the best 5 hops', short: 'Flight time (best 5)', group: '10/5 summary', level: 2, type: 'time', value: mOf(best.map((h) => h.ft)), how: 'Flight times of hops ' + best.map((h) => h.k).join(', ') + ': ' + list(best, 'ft', 3) + ' s, mean ' + T3(mOf(best.map((h) => h.ft))) + ' s.' });
  add({ key: 'jh5', name: 'Jump height, mean of the best 5 hops', short: 'Jump height (best 5)', group: '10/5 summary', level: 1, type: 'height', value: mOf(best.map((h) => h.jh)), key1: true, how: 'Jump height from flight time (g t&sup2; &divide; 8) of hops ' + best.map((h) => h.k).join(', ') + ': ' + best.map((h) => f(h.jh * 100, 1)).join(', ') + ' cm, mean ' + f(mOf(best.map((h) => h.jh)) * 100, 1) + ' cm.' });
  const mr5 = mOf(best.map((h) => h.mrsi));
  add({ key: 'mrsi5', name: 'RSI from jump height, mean of the best 5 hops', short: 'RSI (height, best 5)', group: '10/5 summary', level: 2, type: 'rsi', value: mr5, how: 'Jump height &divide; contact time (m/s, Flanagan &amp; Comyns, 2008) for the same 5 hops: ' + list(best, 'mrsi', 2) + ', mean ' + N2(mr5) + ' m/s.' });
  const byJ = H.slice().sort((a, b) => b.jh - a.jh).slice(0, 5);
  add({ key: 'jhtop5', name: 'Jump height, mean of the 5 highest hops', group: '10/5 summary', level: 3, type: 'height', value: mOf(byJ.map((h) => h.jh)), how: 'Hops ' + byJ.map((h) => h.k).join(', ') + ': ' + byJ.map((h) => f(h.jh * 100, 1)).join(', ') + ' cm.' });
  add({ key: 'ctall', name: 'Contact time, mean of every hop', group: '10/5 summary', level: 3, type: 'time', value: mOf(H.map((h) => h.ct)), how: 'Mean of all ' + H.length + ' contact times = ' + T3(mOf(H.map((h) => h.ct))) + ' s.' });
  add({ key: 'pf5', name: 'Peak force, mean of the best 5 hops', group: '10/5 summary', level: 2, type: 'force', value: mOf(best.map((h) => h.pk)), how: 'Peak force in each of the best 5 contacts: ' + best.map((h) => f(h.pk, 0)).join(', ') + ' N.' });
  add({ key: 'nhops', name: 'Hops found', group: '10/5 summary', level: 1, type: 'count', value: H.length, how: H.length + ' contacts followed by a flight, after the first jump. The first jump is not counted.' });
  // each hop
  H.forEach((h) => {
    const g = 'Each hop', p = 'hop' + h.k + '_', nm = 'Hop ' + h.k + ': ';
    add({ key: p + 'ct', name: nm + 'contact time', group: g, level: 3, type: 'time', value: h.ct, hop: h.k, col: 'ct', how: 'Take-off &minus; landing = ' + T3(h.to / R.fs) + ' &minus; ' + T3(h.td / R.fs) + ' = ' + T3(h.ct) + ' s.' });
    add({ key: p + 'ft', name: nm + 'flight time', group: g, level: 3, type: 'time', value: h.ft, hop: h.k, col: 'ft', how: 'Next landing &minus; take-off = ' + T3(h.ld / R.fs) + ' &minus; ' + T3(h.to / R.fs) + ' = ' + T3(h.ft) + ' s.' });
    add({ key: p + 'jh', name: nm + 'jump height', group: g, level: 3, type: 'height', value: h.jh, hop: h.k, col: 'jh', how: 'g t&sup2; &divide; 8 = 9.81 &times; ' + T3(h.ft) + '&sup2; &divide; 8 = ' + f(h.jh * 100, 1) + ' cm.' });
    add({ key: p + 'rsi', name: nm + 'RSI', group: g, level: 3, type: 'ratio', value: h.rsi, hop: h.k, col: 'rsi', how: 'Flight time &divide; contact time = ' + T3(h.ft) + ' &divide; ' + T3(h.ct) + ' = ' + N2(h.rsi) + '.' + (h.best5 ? ' One of the best 5.' : '') });
    add({ key: p + 'mrsi', name: nm + 'RSI from jump height', group: g, level: 3, type: 'rsi', value: h.mrsi, hop: h.k, col: 'mrsi', how: 'Jump height &divide; contact time = ' + f(h.jh, 3) + ' &divide; ' + T3(h.ct) + ' = ' + N2(h.mrsi) + ' m/s.' });
    add({ key: p + 'pf', name: nm + 'peak force', group: g, level: 3, type: 'force', value: h.pk, hop: h.k, col: 'pf', how: 'The biggest force in the contact: ' + f(h.pk, 0) + ' N at ' + T3(h.pkI / R.fs) + ' s.' });
  });
  // the opening jump
  const tov = R.v[R.TO], jhT = tov > 0 ? tov * tov / (2 * G) : NaN, ft0 = (R.LD - R.TO) / R.fs;
  add({ key: 'jh_tov', name: 'Jump height (from take-off velocity)', short: 'First jump height', group: 'Opening jump', level: 2, type: 'height', value: jhT, how: 'The first jump is a countermovement jump from standing. Take-off velocity ' + N2(tov) + ' m/s, h = v&sup2; &divide; 2g = ' + f(jhT * 100, 1) + ' cm. It is not one of the hops.' });
  add({ key: 'jh_ft', name: 'Jump height (from flight time)', group: 'Opening jump', level: 3, type: 'height', value: G * ft0 * ft0 / 8, how: 'Flight time ' + T3(ft0) + ' s, h = g t&sup2; &divide; 8 = ' + f(G * ft0 * ft0 / 8 * 100, 1) + ' cm.' });
  add({ key: 'bw', name: 'Body weight', group: 'Body', level: 1, type: 'bw', value: R.BW, how: 'From ' + R.bwSource + (R.w && R.bwMode === 'auto' ? ' (' + T3(R.w.s / R.fs) + ' to ' + T3(R.w.e / R.fs) + ' s), SD ' + f(R.wsd, 1) + ' N' : '') + '.' });
  add({ key: 'mass', name: 'Body mass', group: 'Body', level: 1, type: 'mass', value: R.m, how: 'm = W &divide; g = ' + f(R.BW, 1) + ' &divide; 9.81 = ' + N2(R.m) + ' kg.' });
  return out;
}
