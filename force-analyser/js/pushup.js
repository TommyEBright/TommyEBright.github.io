// Plyometric push-up: hands on one or two plates, and (best) the feet on another.
// With the feet on a plate, hands + feet = the whole body's vertical force, so the centre of mass is found exactly as in
// a CMJ (two-force-platform method). With the hands only, the feet are assumed to keep the share of body weight they
// carried at the start (one-force-platform method), which needs the body mass typed in and overestimates velocity and
// power, because the feet unload during the push (Sha and Dai, 2021).
// Take-off and landing are the hands leaving and landing on their plates. No page code here.
import { G, butter, integrateForward, area, mean, sd, argmax, argmin } from './maths.js?v=2.11.0';
import { contactRuns, findQuiet, stillBefore, PHASES } from './analyse.js?v=2.11.0';

const firstAt = (n, i0, i1, test) => { for (let i = Math.max(0, i0); i < Math.min(n, i1); i++) if (test(i)) return i; return -1; };
const f = (x, d) => (x === null || x === undefined || !Number.isFinite(x) ? '&ndash;' : x.toFixed(d));
const ph = (key, s, e) => ({ key, name: key === 'prop' ? 'Propulsion (push)' : PHASES[key].name, col: PHASES[key].col, s, e });

// the feet: plates marked 'feet', or else a plate that stays loaded while the others go to zero (the hands in the air)
function feetPlates(D, used, roles) {
  const marked = used.filter((k) => roles[k] === 'feet');
  if (marked.length) return { feet: marked, auto: false };
  if (used.length < 2) return { feet: [], auto: true };
  const n = D.n, k0 = Math.round(0.5 * D.fs);
  const st = used.map((k) => { const z = D.plates[k].fz; const lvl = mean(z, 0, Math.min(n, k0)); let lo = Infinity; for (let i = 0; i < n; i++) if (z[i] < lo) lo = z[i]; return { k, lvl, lo }; });
  const off = st.filter((q) => q.lo < 30), on = st.filter((q) => q.lo > 0.3 * q.lvl && q.lvl > 50);
  return { feet: off.length && on.length && on.length < used.length ? on.map((q) => q.k) : [], auto: true };
}

export function analysePushup(D, set) {
  const R = { ok: false, jump: 'pushup', warnings: [], notes: [], fs: D.fs, n: D.n, t: D.t, offset: 0, TD: -1, LD: -1, landEndI: -1, peakLandI: -1 };
  const fs = D.fs, dt = 1 / fs, n = D.n;
  if (!(fs > 0)) { R.error = 'The sample rate is not known. Enter it in Setup.'; return R; }
  const roles = D.plates.map((p, k) => set.roles[k] || 'on'), used = D.plates.map((p, k) => k).filter((k) => roles[k] !== 'off');
  if (!used.length) { R.error = 'Every plate is switched off. Switch at least one on in Setup &rarr; Plates.'; return R; }
  const filt = set.filt && set.filt.on && set.filt.fc > 0, prep = (y) => (y ? (filt ? butter(y, set.filt.fc, fs) : y) : null);
  const fp = feetPlates(D, used, roles), feet = fp.feet, hands = used.filter((k) => !feet.includes(k));
  if (!hands.length) { R.error = 'Every plate is marked as the feet. Mark the hand plates as Use, left or right in Setup &rarr; Plates.'; return R; }
  R.plates = D.plates.map((p, k) => ({ name: p.name, role: feet.includes(k) ? 'feet' : roles[k], fz: prep(p.fz), fx: prep(p.fx), fy: prep(p.fy), rawFz: p.fz }));
  R.hands = hands; R.feet = feet; R.used = used; R.filtered = filt;
  const sum = (ks) => { const a = new Float64Array(n); ks.forEach((k) => { const z = D.plates[k].fz; for (let i = 0; i < n; i++) a[i] += z[i]; }); return filt ? butter(a, set.filt.fc, fs) : a; };
  const H = sum(hands), Fft = feet.length ? sum(feet) : null;
  if (feet.length && fp.auto) R.notes.push('Feet: ' + feet.map((k) => D.plates[k].name).join(' + ') + ' (it stays loaded while the hands leave their plates). Mark it as the feet in Setup &rarr; Plates if this is wrong.');
  const ovr = (key) => { const v = set.ev && set.ev[key]; return v === null || v === undefined || Number.isNaN(v) ? -1 : Math.max(0, Math.min(n - 1, Math.round(v * fs))); };

  // hands leave and land: the flight is the longest spell with the hands' force below the threshold; the threshold
  // is then 5 SD of the centre of that flight (Lake et al., 2018), at least 3 N
  const holdN = Math.max(1, Math.round((set.hold || 0) / 1000 * fs));
  const flight = (thr) => { const r = contactRuns(H, thr, holdN, Math.max(3 * thr, 50)).filter((q) => q.v === 0 && q.s > 0 && q.e < n && q.e - q.s >= 0.03 * fs); return r.sort((a, b) => (b.e - b.s) - (a.e - a.s))[0]; };
  let thr = set.thrMode === 'fixed' ? set.thr : 20, fl = flight(thr);
  if (!fl) { R.error = 'The hands never left their plates (force under the hands never dropped below ' + thr + ' N), so there is no flight. Is this a plyometric push-up, and are the hand plates switched on?'; return R; }
  if (set.thrMode !== 'fixed') {
    const g = Math.round(0.03 * fs), a = fl.s + g, b = fl.e - g;
    if (b - a >= Math.round(0.03 * fs)) {
      const off = mean(H, a, b), nsd = sd(H, a, b), t2 = Math.min(50, Math.max(3, Math.abs(off) + 5 * nsd)), f2 = flight(t2);
      if (f2) { thr = t2; fl = f2; R.notes.push('Hands contact threshold ' + thr.toFixed(1) + ' N: 5 SD (SD ' + nsd.toFixed(2) + ' N) of the centre of the flight' + (Math.abs(off) >= 1 ? ', plus the ' + off.toFixed(1) + ' N the empty hand plates read' : '') + ' (Lake et al., 2018).'); }
    }
  }
  R.thrUsed = thr;
  let TO = fl.s, LD = fl.e;
  if (ovr('takeoff') >= 0) TO = ovr('takeoff');
  if (ovr('landing') >= 0) LD = ovr('landing');
  if (!(LD > TO)) { R.error = 'Landing is before take-off. Check the events.'; return R; }

  // weighing: still in the plank before the push
  // the countermovement's lowest hand force comes before the push's peak (just before take-off the hand force falls to zero)
  const iLowH = argmin(H, 0, Math.max(1, argmax(H, 0, TO)));
  let w = null;
  if (set.weigh && set.weigh.e > set.weigh.s) { w = { s: Math.max(0, Math.round(set.weigh.s * fs)), e: Math.min(n, Math.round(set.weigh.e * fs)), manual: true }; if (w.e - w.s < 3) w = null; }
  const Fpre = Fft ? (() => { const a = new Float64Array(n); for (let i = 0; i < n; i++) a[i] = H[i] + Fft[i]; return a; })() : H;
  if (!w) { w = findQuiet(Fpre, fs, 0, Math.max(3, iLowH - Math.round(0.3 * fs)), 'latest', set.weighLen || 1); if (w) w.manual = false; }
  if (!w || w.e - w.s < 3) { R.error = 'No still plank was found before the push-up, so the weighing is missing. Mark the weighing period by hand.'; return R; }
  let Hw = mean(H, w.s, w.e);
  let mode = set.bwMode || 'auto', src = Fft ? 'the still plank before the push (hands + feet)' : '';
  if (mode === 'header' && !(D.headerBW > 0)) mode = 'auto';
  if (mode === 'mass' && !(set.mass > 0)) mode = 'auto';
  if (!Fft && mode === 'auto') { R.error = 'Only the hands are on force plates, so the body weight is not measured. Type the body mass in Setup (Body weight &rarr; Mass typed in). The feet are then assumed to keep the share of body weight they carried in the still plank (one-force-platform method).'; return R; }
  let BW = Fft ? mean(Fpre, w.s, w.e) : NaN;
  if (mode === 'header') { BW = D.headerBW; src = 'body weight stored in the file'; }
  if (mode === 'mass') { BW = set.mass * G; src = 'mass typed in'; }
  const feetConst = () => BW - Hw;
  // whole-body force: hands + feet (measured), or hands + the feet's share at the start (assumed constant)
  const F = new Float64Array(n), Fraw = new Float64Array(n);
  const fill = () => { const fc = feetConst(); for (let i = 0; i < n; i++) { F[i] = H[i] + (Fft ? Fft[i] : fc); } };
  fill();
  if (!Fft && !(feetConst() > 0)) { R.error = 'The typed body weight (' + BW.toFixed(0) + ' N) is less than the force under the hands in the plank (' + Hw.toFixed(0) + ' N). Check the body mass.'; return R; }

  // start of movement: whole-body force leaves body weight +/- 5 SD, worked back from the lowest force before take-off,
  // then 30 ms earlier (Owen et al., 2014); the weighing moves to the steadiest second just before it
  const k = set.onsetK || 5, back = Math.round((set.onsetBack || 0) / 1000 * fs), om = set.onsetMethod || 'sd';
  let wsd = sd(F, w.s, w.e), cross = -1, bnd = 0;
  for (let pass = 0; pass < 3; pass++) {
    bnd = om === 'pct' ? (set.onsetPct || 10) / 100 * BW : om === 'abs' ? (set.onsetN || 50) : k * Math.max(wsd, 0.5);
    const pkI = argmax(F, w.e, TO), iLow = argmin(F, w.e, Math.max(w.e + 1, pkI)), from = BW - F[iLow] > bnd ? iLow : pkI;
    if (set.onsetSearch === 'first') cross = firstAt(n, w.e, TO, (i) => Math.abs(F[i] - BW) > bnd);
    else { let j = from; while (j > 0 && Math.abs(F[j] - BW) > bnd) j--; cross = j + 1; }
    if (cross <= 0 || w.manual) break;
    const q = stillBefore(Fpre, fs, 0, Math.max(0, cross - back), set.weighLen || 1);
    if (!q || q.e - q.s < Math.round(0.2 * fs) || (q.s === w.s && q.e === w.e)) break;
    w = { s: q.s, e: q.e, manual: false }; Hw = mean(H, w.s, w.e);
    if (Fft && mode === 'auto') BW = mean(Fpre, w.s, w.e);
    fill(); wsd = sd(F, w.s, w.e);
  }
  for (let i = 0; i < n; i++) Fraw[i] = F[i];
  R.F = F; R.Fraw = Fraw; R.H = H; R.Ffeet = Fft || (() => { const a = new Float64Array(n).fill(feetConst()); return a; })();
  R.feetMeasured = !!Fft; R.Hw = Hw; R.feetW = Fft ? mean(Fft, w.s, w.e) : feetConst();
  R.w = w; R.wsd = wsd; R.BW = BW; R.m = BW / G; R.bwMode = mode; R.bwSource = src; R.headerBW = D.headerBW || 0; R.onsetBand = bnd; R.onsetThr = BW - bnd;
  let onset = Math.max(0, cross - back);
  if (ovr('onset') >= 0) onset = ovr('onset');
  if (!(onset < TO)) { R.error = 'The start of movement is after take-off. Check the events.'; return R; }
  R.onset = onset; R.onsetCross = cross; R.TO = TO; R.LD = LD;
  if (!w.manual && w.e - w.s < 0.3 * fs) R.warnings.push('Only ' + ((w.e - w.s) / fs).toFixed(2) + ' s of still plank was found before the push-up. About 1 s is better.');
  if (!Fft) R.warnings.push('Hands only: the feet were not on a plate, so they are assumed to carry the same ' + feetConst().toFixed(0) + ' N throughout. In reality the feet unload during the push, so velocity, displacement and power come out too high (about 50% in Sha and Dai, 2021). Forces under the hands and flight time are not affected. Put the feet on a plate when you can.');

  // whole-body centre of mass, from rest at the start of movement
  const m = R.m, a = new Float64Array(n);
  for (let i = 0; i < n; i++) a[i] = (F[i] - BW) / m;
  const method = set.method === 'rect' ? 'rect' : 'trap';
  const v = integrateForward(a, dt, onset, 0, method), s = integrateForward(v, dt, onset, 0, method);
  for (let i = 0; i < onset; i++) { v[i] = 0; s[i] = 0; }
  const P = new Float64Array(n); for (let i = 0; i < n; i++) P[i] = F[i] * v[i];
  R.a = a; R.v = v; R.s = s; R.P = P; R.integ = { method, dir: 'forward', start: onset };

  // events: as a CMJ, with take-off and landing from the hands
  const vMin = argmin(v, onset, TO);
  let zero = firstAt(n, vMin + 1, TO + 1, (i) => v[i] >= 0);
  const cm = v[vMin] < -0.05 && vMin > onset;
  if (!cm) zero = onset;
  else if (zero < 0) R.warnings.push('The centre of mass velocity never got back to zero before the hands left the plates, so lowering and pushing could not be split. This usually means the body weight is wrong' + (Fft ? '.' : ' (check the typed body mass).'));
  const minF = argmin(F, onset, Math.max(onset + 1, vMin + 1));
  R.vMinI = cm ? vMin : -1; R.zeroI = zero; R.minFI = cm ? minF : -1; R.cm = cm;
  const le = firstAt(n, LD + 1, n, (i) => v[i] >= 0);
  const lim = le > 0 ? le + 1 : Math.min(n, LD + Math.round(0.5 * fs));
  R.landEndI = le; R.peakLandI = argmax(F, LD, lim); R.peakLandH = argmax(H, LD, lim);
  R.vEnd = mean(v, Math.max(LD, n - Math.round(0.5 * fs)), n);

  const phs = [], ev = [];
  phs.push(ph('weigh', w.s, w.e));
  if (cm) { phs.push(ph('unweight', onset, vMin)); if (zero > 0) phs.push(ph('brake', vMin, zero)); }
  if (zero >= 0) phs.push(ph('prop', zero, TO));
  phs.push(ph('flight', TO, LD));
  if (le > 0) phs.push(ph('land', LD, le));
  ev.push({ key: 'onset', name: 'Start of movement', i: onset, edit: true });
  if (cm) { ev.push({ key: 'vmin', name: 'Peak downward velocity (end of lowering)', i: vMin, edit: false }); if (zero > 0) ev.push({ key: 'zero', name: 'Lowest point, velocity = 0 (start of the push)', i: zero, edit: false }); }
  ev.push({ key: 'takeoff', name: 'Take-off (hands leave)', i: TO, edit: true });
  ev.push({ key: 'landing', name: 'Landing (hands land)', i: LD, edit: true });
  if (le > 0) ev.push({ key: 'landend', name: 'Lowest point after landing (velocity = 0)', i: le, edit: false });
  ev.sort((x, y) => x.i - y.i);
  ev.push({ key: 'weighS', name: 'Weighing starts', i: w.s, edit: true, weigh: true }); ev.push({ key: 'weighE', name: 'Weighing ends', i: w.e - 1, edit: true, weigh: true });
  R.phases = phs; R.events = ev;
  R.ok = true;
  return R;
}

export function pushupVars(R) {
  const out = [], add = (o) => { out.push(o); return o; };
  const { F, H, v, s, P, fs, BW, m, onset, TO, LD } = R, dt = 1 / fs, meth = R.integ.method, T = (i) => i / fs;
  const N0 = (x) => f(x, 0), N1 = (x) => f(x, 1), N2 = (x) => f(x, 2), S3 = (x) => f(x, 3);
  const zero = R.zeroI, vMin = R.vMinI, cm = R.cm, p0 = zero >= 0 ? zero : onset, both = R.feetMeasured;
  const wb = both ? 'hands + feet' : 'hands + the feet&rsquo;s assumed share';

  // outcome
  const ft = (LD - TO) / fs;
  add({ key: 'ft', name: 'Flight time', group: 'Outcome', level: 1, type: 'time', value: ft, key1: true,
    how: 'Hands land &minus; hands leave = ' + S3(T(LD)) + ' &minus; ' + S3(T(TO)) + ' = ' + S3(ft) + ' s. The hands and the centre of mass are in the air for the same time, but the body pivots about the feet, so a jump height from flight time (g t&sup2; &divide; 8) would overestimate how high anything rose. Flight time is reported as it is.' });
  add({ key: 'tov', name: 'Take-off velocity (centre of mass)', short: 'Take-off velocity', group: 'Outcome', level: 1, type: 'vel', value: v[TO], key1: true,
    how: 'Vertical velocity of the whole body&rsquo;s centre of mass as the hands leave (' + S3(T(TO)) + ' s) = ' + N2(v[TO]) + ' m/s, from (' + wb + ' &minus; body weight) &divide; body mass, integrated from rest at the start of movement.' + (both ? '' : ' With the feet assumed constant this is too high.') });
  add({ key: 'ttt', name: 'Time to take-off', group: 'Outcome', level: 2, type: 'time', value: (TO - onset) / fs, how: 'Hands leave &minus; start of movement = ' + S3(T(TO)) + ' &minus; ' + S3(T(onset)) + ' = ' + S3((TO - onset) / fs) + ' s.' });
  const hpk = argmax(H, onset, TO);
  add({ key: 'pf_h', name: 'Peak force under the hands', short: 'Peak hand force', group: 'Outcome', level: 1, type: 'force', value: H[hpk], key1: true,
    how: 'The biggest force on the hand plates before the hands leave: ' + N0(H[hpk]) + ' N at ' + S3(T(hpk)) + ' s (' + N2(H[hpk] / BW) + ' &times; body weight). This is measured directly, so it is the same with or without a plate under the feet.' });
  const pk = argmax(F, onset, TO);
  add({ key: 'pf', name: 'Peak whole-body force', group: 'Outcome', level: 2, type: 'force', value: F[pk], how: 'The biggest ' + wb + ' force before take-off: ' + N0(F[pk]) + ' N at ' + S3(T(pk)) + ' s (' + N2(F[pk] / BW) + ' &times; body weight).' });
  const pp = argmax(P, p0, TO);
  add({ key: 'pp', name: 'Peak power', group: 'Outcome', level: 1, type: 'power', value: P[pp], key1: true,
    how: 'Whole-body force &times; centre of mass velocity, at its biggest during the push: ' + N0(F[pp]) + ' &times; ' + N2(v[pp]) + ' = ' + N0(P[pp]) + ' W at ' + S3(T(pp)) + ' s.' + (both ? '' : ' Too high when the feet are not on a plate.') });

  // body
  add({ key: 'bw', name: 'Body weight', group: 'Body', level: 1, type: 'bw', value: BW, how: 'From ' + R.bwSource + (R.bwMode === 'auto' ? ' (' + S3(T(R.w.s)) + ' to ' + S3(T(R.w.e)) + ' s): mean force = ' + N1(BW) + ' N (SD ' + N1(R.wsd) + ' N)' : ': ' + N1(BW) + ' N') + '.' });
  add({ key: 'mass', name: 'Body mass', group: 'Body', level: 1, type: 'mass', value: m, how: 'm = W &divide; g = ' + N1(BW) + ' &divide; 9.81 = ' + N2(m) + ' kg.' });
  add({ key: 'hshare', name: 'Share of body weight on the hands (plank)', short: 'Hands share', group: 'Body', level: 2, type: 'pct', value: R.Hw / BW * 100,
    how: 'Force under the hands while still &divide; body weight = ' + N0(R.Hw) + ' &divide; ' + N0(BW) + ' = ' + N1(R.Hw / BW * 100) + '%. The feet carry the rest (' + N0(R.feetW) + ' N)' + (both ? ', measured.' : ', assumed.') });
  if (both) {
    const mfp = mean(R.Ffeet, p0, TO);
    add({ key: 'feet_push', name: 'Mean force under the feet during the push', short: 'Feet force (push)', group: 'Body', level: 2, type: 'force', value: mfp,
      how: 'Average force on the feet plate from the start of the push to take-off = ' + N0(mfp) + ' N, against ' + N0(R.feetW) + ' N in the plank (' + N1((mfp / R.feetW - 1) * 100) + '%). The feet unload as the body rotates up, which is why a hands-only analysis overestimates velocity and power (Sha and Dai, 2021).' });
  }

  // lowering (unweighting and braking)
  if (cm) {
    add({ key: 'unw_t', name: 'Unweighting duration', group: 'Lowering', level: 2, type: 'time', value: (vMin - onset) / fs, how: 'Start of movement to peak downward velocity: ' + S3(T(vMin)) + ' &minus; ' + S3(T(onset)) + ' = ' + S3((vMin - onset) / fs) + ' s.' });
    const hmin = argmin(H, onset, vMin + 1);
    add({ key: 'minf_h', name: 'Minimum force under the hands', group: 'Lowering', level: 2, type: 'force', value: H[hmin], how: 'The lowest hand force while the body drops: ' + N0(H[hmin]) + ' N at ' + S3(T(hmin)) + ' s (' + N1(H[hmin] / R.Hw * 100) + '% of the plank value).' });
    add({ key: 'vmin', name: 'Peak downward velocity', group: 'Lowering', level: 2, type: 'vel', value: v[vMin], how: 'The most negative centre of mass velocity: ' + N2(v[vMin]) + ' m/s at ' + S3(T(vMin)) + ' s, where whole-body force comes back up through body weight.' });
    if (zero > 0) {
      const bt = (zero - vMin) / fs, bi = area(F, dt, vMin, zero, meth, BW);
      add({ key: 'brk_t', name: 'Braking duration', group: 'Lowering', level: 2, type: 'time', value: bt, how: 'Peak downward velocity to the lowest point (velocity = 0): ' + S3(T(zero)) + ' &minus; ' + S3(T(vMin)) + ' = ' + S3(bt) + ' s.' });
      add({ key: 'brk_imp', name: 'Braking impulse (net)', group: 'Lowering', level: 3, type: 'imp', value: bi, how: 'Area between whole-body force and body weight during braking = ' + N1(bi) + ' N&middot;s (= m &times; peak downward velocity, ' + N1(-m * v[vMin]) + ' N&middot;s).' });
      add({ key: 'depth', name: 'Countermovement depth', group: 'Lowering', level: 1, type: 'disp', value: -s[zero], key1: true, how: 'How far the centre of mass dropped from the plank to the lowest point: ' + N1(-s[zero] * 100) + ' cm.' });
      add({ key: 'f0v', name: 'Hand force at the start of the push', group: 'Lowering', level: 2, type: 'force', value: H[zero], how: 'Force under the hands at the lowest point (velocity = 0), ' + S3(T(zero)) + ' s: ' + N0(H[zero]) + ' N (' + N2(H[zero] / BW) + ' &times; body weight).' });
    }
  }

  // push
  const pt = (TO - p0) / fs;
  add({ key: 'prop_t', name: 'Push duration', group: 'Push', level: 1, type: 'time', value: pt, key1: true, how: (cm ? 'Lowest point' : 'Start of movement') + ' to hands leaving: ' + S3(T(TO)) + ' &minus; ' + S3(T(p0)) + ' = ' + S3(pt) + ' s.' });
  const hmf = mean(H, p0, TO);
  add({ key: 'prop_mf_h', name: 'Mean hand force (push)', group: 'Push', level: 2, type: 'force', value: hmf, how: 'Average force under the hands during the push = ' + N0(hmf) + ' N (' + N2(hmf / BW) + ' &times; body weight).' });
  const hImp = area(H, dt, p0, TO, meth, 0);
  add({ key: 'prop_imp_h', name: 'Hand impulse (push)', group: 'Push', level: 2, type: 'imp', value: hImp, how: 'Area under the hands&rsquo; force during the push = ' + N1(hImp) + ' N&middot;s (not net of anything: the hands&rsquo; share of body weight changes as the body rotates).' });
  const pImp = area(F, dt, p0, TO, meth, BW);
  add({ key: 'prop_imp', name: 'Propulsive impulse (net)', group: 'Push', level: 2, type: 'imp', value: pImp, how: 'Area between whole-body force and body weight during the push = ' + N1(pImp) + ' N&middot;s = m &times; change in velocity (' + N2(m) + ' &times; ' + N2(v[TO] - v[p0]) + ' = ' + N1(m * (v[TO] - v[p0])) + ' N&middot;s).' });
  const mp = mean(P, p0, TO);
  add({ key: 'prop_mp', name: 'Mean push power', group: 'Push', level: 2, type: 'power', value: mp, how: 'Average of whole-body force &times; velocity during the push = ' + N0(mp) + ' W.' });
  const vp = argmax(v, p0, TO + 1);
  add({ key: 'vpk', name: 'Peak velocity', group: 'Push', level: 3, type: 'vel', value: v[vp], how: 'The highest centre of mass velocity before the hands leave: ' + N2(v[vp]) + ' m/s at ' + S3(T(vp)) + ' s.' });
  add({ key: 'push', name: 'Push distance (centre of mass)', group: 'Push', level: 3, type: 'disp', value: s[TO] - s[p0], how: 'How far the centre of mass rose from ' + (cm ? 'the lowest point' : 'the start') + ' to take-off = ' + N1((s[TO] - s[p0]) * 100) + ' cm.' });
  const hpkP = argmax(H, p0, TO), L = Math.max(1, Math.round(0.02 * fs)); let best = -Infinity, bi = p0;
  for (let i = p0; i + L <= hpkP; i++) { const r = (H[i + L] - H[i]) / (L / fs); if (r > best) { best = r; bi = i; } }
  if (hpkP - p0 >= L) add({ key: 'prfd_h', name: 'Peak RFD under the hands (steepest 20 ms)', short: 'Peak hand RFD', group: 'Push', level: 2, type: 'rfd', value: best,
    how: 'The steepest rise in hand force over any 20 ms from ' + (cm ? 'the lowest point' : 'the start of movement') + ' to the peak hand force: ' + S3(T(bi)) + ' to ' + S3(T(bi + L)) + ' s, (' + N0(H[bi + L]) + ' &minus; ' + N0(H[bi]) + ') &divide; ' + (L / fs).toFixed(3) + ' = ' + N0(best) + ' N/s.' });

  // landing
  const pl = R.peakLandH;
  add({ key: 'plf', name: 'Peak landing force (hands)', group: 'Landing', level: 1, type: 'force', value: H[pl], key1: true, how: 'The biggest force under the hands after they land: ' + N0(H[pl]) + ' N at ' + S3(T(pl)) + ' s (' + N2(H[pl] / BW) + ' &times; body weight).' });
  add({ key: 'tplf', name: 'Time to peak landing force', group: 'Landing', level: 2, type: 'time', value: (pl - LD) / fs, how: 'Peak landing force &minus; landing = ' + S3(T(pl)) + ' &minus; ' + S3(T(LD)) + ' = ' + S3((pl - LD) / fs) + ' s.' });
  if (pl > LD) add({ key: 'lrate', name: 'Loading rate (landing to peak)', group: 'Landing', level: 2, type: 'rfd', value: (H[pl] - H[LD]) / ((pl - LD) / fs), how: '(' + N0(H[pl]) + ' &minus; ' + N0(H[LD]) + ') &divide; ' + S3((pl - LD) / fs) + ' = ' + N0((H[pl] - H[LD]) / ((pl - LD) / fs)) + ' N/s.' });
  add({ key: 'vland', name: 'Landing velocity', group: 'Landing', level: 2, type: 'vel', value: v[LD], how: 'Centre of mass velocity as the hands land (' + S3(T(LD)) + ' s) = ' + N2(v[LD]) + ' m/s.' });
  if (R.landEndI > 0) add({ key: 'land_t', name: 'Landing duration (to the lowest point)', group: 'Landing', level: 2, type: 'time', value: (R.landEndI - LD) / fs, how: 'Landing to the lowest point after it (velocity = 0): ' + S3(T(R.landEndI)) + ' &minus; ' + S3(T(LD)) + ' = ' + S3((R.landEndI - LD) / fs) + ' s.' });

  // left vs right hand
  const Li = R.plates.findIndex((p) => p.role === 'left'), Ri = R.plates.findIndex((p) => p.role === 'right');
  const hp = R.hands.length === 2 ? (Li >= 0 && Ri >= 0 ? [Li, Ri] : R.hands) : null;
  if (hp) {
    const [a1, b1] = hp, fa = R.plates[a1].fz, fb = R.plates[b1].fz, nmA = Li >= 0 && Ri >= 0 ? 'left' : R.plates[a1].name, nmB = Li >= 0 && Ri >= 0 ? 'right' : R.plates[b1].name;
    const asym = (x, y) => { const b = Math.max(Math.abs(x), Math.abs(y)); return b ? (x - y) / b * 100 : NaN; };
    [['Push impulse', area(fa, dt, p0, TO, meth, 0), area(fb, dt, p0, TO, meth, 0), 'imp'], ['Peak push force', fa[argmax(fa, p0, TO)], fb[argmax(fb, p0, TO)], 'pk'], ['Peak landing force', fa[argmax(fa, LD, Math.min(R.n, LD + Math.round(0.3 * fs)))], fb[argmax(fb, LD, Math.min(R.n, LD + Math.round(0.3 * fs)))], 'pk']].forEach(([nm, x, y, kind]) => {
      const ai = asym(x, y), u = (q) => (kind === 'imp' ? N1(q) + ' N&middot;s' : N0(q) + ' N');
      add({ key: 'asym_' + nm.replace(/\W+/g, '_').toLowerCase(), name: nm + ': ' + nmA + ' vs ' + nmB + ' hand', short: nm + ' asymmetry', group: 'Left vs right', level: 2, type: 'pct', value: ai, lr: [x, y, kind],
        how: nmA[0].toUpperCase() + nmA.slice(1) + ' ' + u(x) + ', ' + nmB + ' ' + u(y) + '. Asymmetry = (' + nmA + ' &minus; ' + nmB + ') &divide; the bigger &times; 100 = ' + N1(ai) + '%.' + (Li >= 0 && Ri >= 0 ? '' : ' Mark the plates as left and right hand in Setup &rarr; Plates to name the sides.') });
    });
  }
  return out;
}
