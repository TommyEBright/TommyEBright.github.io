// 2D (sagittal plane) inverse dynamics of the leg: foot, shank and thigh, from the ground up.
// Method: Robertson et al. (2014) Research Methods in Biomechanics, ch. 5 (Whittlesey and Robertson); Winter (2009) ch. 5.
// Segment parameters: de Leva (1996) or Dempster as given by Winter (2009). Filtering: 2nd order Butterworth run forwards
// and backwards (4th order, no lag), cut-off corrected for the second pass (Winter, 2009), the SAME cut-off for markers and
// force (Bisseling and Hof, 2006; Kristianslund et al., 2012). Derivatives: central differences.
// Sign convention: x forwards (the way the person faces), y up, angles anticlockwise (+) seen with x to the right.
// Joint moments are reported the way most papers do: plantarflexor, knee extensor and hip extensor positive.
export const G = 9.81;
// Arm segments (Dempster, in Winter, 2009): used with any choice for the leg. The forearm and hand are one segment.
export const ARM = { upper: { m: 0.028, cm: 0.436, k: 0.322, ends: 'shoulder to elbow' }, fore: { m: 0.022, cm: 0.682, k: 0.468, ends: 'elbow to wrist (with the hand)' } };
// The foot without a heel marker: Dempster's foot, ankle to toe (Winter, 2009)
export const FOOT_AT = { m: 0.0145, cm: 0.5, k: 0.475, ends: 'ankle to toe' };

// ---------- segment parameters ----------
// mass fraction of body mass, centre of mass as a fraction of the length from the first end point, radius of gyration
// (about the centre of mass, for rotation in the sagittal plane) as a fraction of the length.
export const BSP = {
  deleva_m: { name: 'de Leva (1996), male', foot: { m: 0.0137, cm: 0.4415, k: 0.245, ends: 'heel to toe' }, shank: { m: 0.0433, cm: 0.4459, k: 0.249, ends: 'knee to ankle' }, thigh: { m: 0.1416, cm: 0.4095, k: 0.329, ends: 'hip to knee' } },
  deleva_f: { name: 'de Leva (1996), female', foot: { m: 0.0129, cm: 0.4014, k: 0.279, ends: 'heel to toe' }, shank: { m: 0.0481, cm: 0.4416, k: 0.267, ends: 'knee to ankle' }, thigh: { m: 0.1478, cm: 0.3612, k: 0.364, ends: 'hip to knee' } },
  winter: { name: 'Dempster, in Winter (2009)', foot: { m: 0.0145, cm: 0.5, k: 0.475, ends: 'ankle to toe' }, shank: { m: 0.0465, cm: 0.433, k: 0.302, ends: 'knee to ankle' }, thigh: { m: 0.100, cm: 0.433, k: 0.323, ends: 'hip to knee' } }
};

// ---------- filtering ----------
// 2nd order low-pass Butterworth (bilinear transform), the same as scipy.signal.butter(2, wn).
export function butter2(fc, fs) {
  const w = Math.tan(Math.PI * fc / fs), r2 = Math.SQRT2, a0 = 1 + r2 * w + w * w;
  const b0 = w * w / a0;
  return { b: [b0, 2 * b0, b0], a: [1, (2 * w * w - 2) / a0, (1 - r2 * w + w * w) / a0] };
}
function lfilt(b, a, x, zi) { // direct form II transposed, with initial state zi (scaled by x[0] by the caller)
  const n = x.length, y = new Float64Array(n); let z0 = zi[0], z1 = zi[1];
  for (let i = 0; i < n; i++) { const xi = x[i], yi = b[0] * xi + z0; z0 = b[1] * xi - a[1] * yi + z1; z1 = b[2] * xi - a[2] * yi; y[i] = yi; }
  return y;
}
function zi2(b, a) { // steady-state initial conditions for a step input (scipy.signal.lfilter_zi)
  // (I - A^T) zi = B,  A = [[-a1, 1], [-a2, 0]],  B = b[1:] - a[1:] * b0
  const B0 = b[1] - a[1] * b[0], B1 = b[2] - a[2] * b[0];
  const m00 = 1 + a[1], m01 = -1, m10 = a[2], m11 = 1, det = m00 * m11 - m01 * m10;
  return [(B0 * m11 - m01 * B1) / det, (m00 * B1 - m10 * B0) / det];
}
// Zero-lag low-pass: odd (point) reflection padding, then forwards and backwards (scipy.signal.filtfilt, padtype 'odd').
// The cut-off is divided by 0.802 so the -3 dB point of the two passes together is at fc (Winter, 2009).
export function lowpass(x, fc, fs) {
  const n = x.length; if (!(fc > 0) || fc >= fs / 2 * 0.98 || n < 4) return Float64Array.from(x);
  const { b, a } = butter2(Math.min(fc / 0.802, fs / 2 * 0.98), fs), zi = zi2(b, a);
  const pad = Math.min(n - 1, Math.round(fs / fc * 3)), m = n + 2 * pad, e = new Float64Array(m);
  for (let i = 0; i < pad; i++) e[i] = 2 * x[0] - x[pad - i];
  for (let i = 0; i < n; i++) e[pad + i] = x[i];
  for (let i = 0; i < pad; i++) e[pad + n + i] = 2 * x[n - 1] - x[n - 2 - i];
  let y = lfilt(b, a, e, [zi[0] * e[0], zi[1] * e[0]]);
  y.reverse(); y = lfilt(b, a, y, [zi[0] * y[0], zi[1] * y[0]]); y.reverse();
  return y.slice(pad, pad + n);
}
// ---------- derivatives (central differences; the end points copy their neighbour) ----------
export function d1(x, dt) { const n = x.length, v = new Float64Array(n); for (let i = 1; i < n - 1; i++) v[i] = (x[i + 1] - x[i - 1]) / (2 * dt); v[0] = v[1]; v[n - 1] = v[n - 2]; return v; }
export function d2(x, dt) { const n = x.length, a = new Float64Array(n); for (let i = 1; i < n - 1; i++) a[i] = (x[i + 1] - 2 * x[i] + x[i - 1]) / (dt * dt); a[0] = a[1]; a[n - 1] = a[n - 2]; return a; }
export function unwrap(a) { const o = Float64Array.from(a); for (let i = 1; i < o.length; i++) { let d = o[i] - o[i - 1]; while (d > Math.PI) { o[i] -= 2 * Math.PI; d -= 2 * Math.PI; } while (d < -Math.PI) { o[i] += 2 * Math.PI; d += 2 * Math.PI; } } return o; }
export function interp(tq, t, y) { // linear interpolation of y(t) at times tq (t increasing); outside -> NaN
  const out = new Float64Array(tq.length); let j = 0;
  for (let i = 0; i < tq.length; i++) {
    const q = tq[i]; if (q < t[0] || q > t[t.length - 1]) { out[i] = NaN; continue; }
    while (j < t.length - 2 && t[j + 1] < q) j++; while (j > 0 && t[j] > q) j--;
    const f = (q - t[j]) / (t[j + 1] - t[j] || 1); out[i] = y[j] + (y[j + 1] - y[j]) * f;
  }
  return out;
}
const angle = (P, Q) => unwrap(Float64Array.from(P.x, (_, i) => Math.atan2(Q.y[i] - P.y[i], Q.x[i] - P.x[i]))); // of the line P -> Q
const meanLen = (P, Q) => { let s = 0, n = 0; for (let i = 0; i < P.x.length; i++) { const d = Math.hypot(Q.x[i] - P.x[i], Q.y[i] - P.y[i]); if (Number.isFinite(d)) { s += d; n++; } } return s / n; };
const lerpPt = (P, Q, f) => ({ x: Float64Array.from(P.x, (v, i) => v + f * (Q.x[i] - v)), y: Float64Array.from(P.y, (v, i) => v + f * (Q.y[i] - v)) });

// ---------- the whole calculation ----------
// K: { t: times (s), fs, m: { hip, knee, ankle, heel, toe, [asis, psis | shoulder] } each {x, y} in metres, x forwards, y up }
// Fo: { t: times (s, on the marker clock), fs, fx, fz (N, force ON the person: forwards +, up +), cop (m, forwards, marker frame),
//       floor (height of the plate surface, m) }
// O: { mass (kg), bsp ('deleva_m' | 'deleva_f' | 'winter'), fc (Hz), fcForce (Hz, normally the same), thr (N) }
export function solve(K, Fo, O) {
  const n = K.t.length, dt = 1 / K.fs, mass = O.mass, B = BSP[O.bsp] || BSP.deleva_m;
  const fcF = O.fcForce === undefined ? O.fc : O.fcForce;
  // 1. filter the markers
  const P = {}; Object.keys(K.m).forEach((k) => { const p = K.m[k]; if (p) P[k] = { x: lowpass(p.x, O.fc, K.fs), y: lowpass(p.y, O.fc, K.fs) }; });
  // 2. filter the force at its own rate, then take it at each marker frame. The force counts only while the foot is on the
  //    plate (vertical force above the threshold in the raw signal); the centre of pressure is only defined then.
  const thr = O.thr || 20, fxF = lowpass(Fo.fx, fcF, Fo.fs), fzF = lowpass(Fo.fz, fcF, Fo.fs), nF = Fo.fz.length;
  // contact, sample by sample: in a jump the foot leaves the plate and lands again, so there can be more than one
  const onF = Uint8Array.from(Fo.fz, (v) => (v > thr ? 1 : 0));
  let c0 = -1, c1 = -1; for (let i = 0; i < nF; i++) if (onF[i]) { if (c0 < 0) c0 = i; c1 = i; }
  const tOn = c0 >= 0 ? Fo.t[c0] : NaN, tOff = c1 >= 0 ? Fo.t[c1] : NaN;
  const copC = Float64Array.from(Fo.cop, (v, i) => (onF[i] ? v : NaN));
  // fill any gaps in the centre of pressure inside a contact (e.g. a blank cell) from its neighbours in that contact
  for (let i = 0; i < nF; i++) if (onF[i] && !Number.isFinite(copC[i])) {
    let j = i; while (j < nF && onF[j] && !Number.isFinite(copC[j])) j++;
    const a = i > 0 && onF[i - 1] ? copC[i - 1] : (j < nF && onF[j] ? copC[j] : NaN), bb = j < nF && onF[j] ? copC[j] : a;
    for (let k = i; k < j; k++) copC[k] = Number.isFinite(a) ? a + (bb - a) * (k - i + 1) / (j - i + 1) : NaN; i = j;
  }
  const kF = (t) => Math.round((t - Fo.t[0]) * Fo.fs); // nearest force sample to a marker time
  const on = Float64Array.from(K.t, (t) => { const k = kF(t); return k >= 0 && k < nF && onF[k] ? 1 : 0; });
  const gx = interp(K.t, Fo.t, fxF), gz = interp(K.t, Fo.t, fzF), cp = interp(K.t, Fo.t, copC);
  for (let i = 0; i < n; i++) { if (on[i] && !(Number.isFinite(gx[i]) && Number.isFinite(gz[i]))) on[i] = 0; if (!on[i]) { gx[i] = 0; gz[i] = 0; cp[i] = NaN; } else if (!Number.isFinite(cp[i])) cp[i] = copC[kF(K.t[i])]; }
  // the separate contacts, as marker frames [first, last]
  const contacts = []; for (let i = 0; i < n; i++) if (on[i] && (i === 0 || !on[i - 1])) { let j = i; while (j + 1 < n && on[j + 1]) j++; contacts.push([i, j]); i = j; }
  const floor = Fo.floor || 0;
  // 3. segments: centre of mass, angle, mass, moment of inertia. The foot can be heel to toe (as the tables define it),
  //    ankle to toe (no heel marker: Dempster's foot) or left out (no foot markers, or the frontal plane): a massless
  //    foot, so the ankle moment is just the ground force about the ankle (the foot is about 1.4% of body mass).
  const footMode = O.foot || (P.toe ? (P.heel && B.foot.ends === 'heel to toe' ? 'heel' : 'ankleToe') : 'none');
  const FB = footMode === 'heel' ? B.foot : FOOT_AT;
  const zero = new Float64Array(n);
  const seg = {
    foot: footMode === 'none' ? { prox: P.ankle, cm: { x: P.ankle.x, y: P.ankle.y }, th: null, m: 0, L: 0, k: 0, none: true }
      : { prox: P.ankle, cm: lerpPt(footMode === 'heel' ? P.heel : P.ankle, P.toe, FB.cm), th: angle(footMode === 'heel' ? P.heel : P.ankle, P.toe), m: FB.m * mass, L: meanLen(footMode === 'heel' ? P.heel : P.ankle, P.toe), k: FB.k },
    shank: { prox: P.knee, cm: lerpPt(P.knee, P.ankle, B.shank.cm), th: angle(P.ankle, P.knee), m: B.shank.m * mass, L: meanLen(P.knee, P.ankle), k: B.shank.k },
    thigh: { prox: P.hip, cm: lerpPt(P.hip, P.knee, B.thigh.cm), th: angle(P.knee, P.hip), m: B.thigh.m * mass, L: meanLen(P.hip, P.knee), k: B.thigh.k }
  };
  seg.foot.params = footMode === 'none' ? null : FB; seg.foot.mode = footMode;
  Object.values(seg).forEach((s) => { s.I = s.m * (s.k * s.L) ** 2; s.ax = s.m ? d2(s.cm.x, dt) : zero; s.ay = s.m ? d2(s.cm.y, dt) : zero; s.w = s.th ? d1(s.th, dt) : null; s.al = s.th ? d2(s.th, dt) : zero; });
  // 4. Newton-Euler, one segment at a time from the ground up (Robertson et al., 2014, eqs 5.x):
  //    F_p = m a - m g - F_d          M_p = I alpha - (r_d - r_cm) x F_d - (r_p - r_cm) x F_p - M_d
  //    F_d, M_d: the force and moment on the segment's distal end (the ground for the foot, then minus the
  //    joint force and moment found for the segment below: Newton's third law).
  let Fdx = gx, Fdy = gz, rdx = cp, rdy = new Float64Array(n).fill(floor), Md = new Float64Array(n);
  const R = {};
  ['foot', 'shank', 'thigh'].forEach((name) => {
    const s = seg[name], Fpx = new Float64Array(n), Fpy = new Float64Array(n), Mp = new Float64Array(n), terms = { inertia: new Float64Array(n), distal: new Float64Array(n), proximal: new Float64Array(n) };
    for (let i = 0; i < n; i++) {
      const dfx = name === 'foot' && !on[i] ? 0 : Fdx[i], dfy = name === 'foot' && !on[i] ? 0 : Fdy[i];
      Fpx[i] = s.m * s.ax[i] - dfx; Fpy[i] = s.m * (s.ay[i] + G) - dfy;
      const rdX = name === 'foot' && !on[i] ? 0 : rdx[i] - s.cm.x[i], rdY = name === 'foot' && !on[i] ? 0 : rdy[i] - s.cm.y[i];
      const rpX = s.prox.x[i] - s.cm.x[i], rpY = s.prox.y[i] - s.cm.y[i];
      const Ia = s.I * s.al[i], dM = rdX * dfy - rdY * dfx, pM = rpX * Fpy[i] - rpY * Fpx[i];
      Mp[i] = Ia - dM - pM - Md[i];
      terms.inertia[i] = Ia; terms.distal[i] = dM; terms.proximal[i] = pM;
    }
    R[name] = { Fx: Fpx, Fy: Fpy, M: Mp, terms };
    Fdx = Float64Array.from(Fpx, (v) => -v); Fdy = Float64Array.from(Fpy, (v) => -v); rdx = s.prox.x; rdy = s.prox.y; Md = Float64Array.from(Mp, (v) => -v);
  });
  // 5. angles, angular velocities and powers. Joint moment on the distal segment x (omega distal - omega proximal).
  let ref = null; // pelvis or trunk, for the hip angle and hip power
  if (P.asis && P.psis && O.plane !== 'frontal') { const a = angle(P.psis, P.asis); ref = { th: Float64Array.from(a, (v) => v + Math.PI / 2), by: 'pelvis (PSIS to ASIS)' }; }
  else if (P.shoulder) ref = { th: angle(P.hip, P.shoulder), by: 'trunk (hip to shoulder)' };
  if (ref) ref.w = d1(ref.th, dt);
  const deg = 180 / Math.PI, J = {}, fr = O.plane === 'frontal';
  const pw = (Mon, wd, wp) => (wd && wp ? Float64Array.from(Mon, (v, i) => v * (wd[i] - wp[i])) : null);
  const rel = (wd, wp) => (wd && wp ? Float64Array.from(wd, (v, i) => v - wp[i]) : null);
  // Sagittal: plantarflexor, knee extensor and hip extensor positive (moments on the distal segment: -, +, -).
  // Frontal (x = lateral for this leg, y up): internal hip abductor, knee abductor (it resists the knee being pushed into
  // varus, i.e. the same size as the external knee adduction moment) and ankle evertor moments positive; all are the moment
  // on the distal segment as found (+).
  const sA = fr ? 1 : -1, sK = 1, sH = fr ? 1 : -1;
  J.ankle = { M: Float64Array.from(R.foot.M, (v) => sA * v), pos: fr ? 'evertor' : 'plantarflexor', neg: fr ? 'invertor' : 'dorsiflexor',
    ang: !fr && seg.foot.th ? Float64Array.from(seg.foot.th, (v, i) => (Math.PI / 2 - (seg.shank.th[i] - v)) * deg) : null, angPos: 'dorsiflexion', angNeg: 'plantarflexion',
    w: rel(seg.foot.w, seg.shank.w), Pw: pw(R.foot.M, seg.foot.w, seg.shank.w) };
  J.knee = { M: Float64Array.from(R.shank.M, (v) => sK * v), pos: fr ? 'abductor' : 'extensor', neg: fr ? 'adductor' : 'flexor',
    // frontal: shank (knee to ankle) turned laterally from the thigh's line = abduction (valgus)
    ang: fr ? Float64Array.from(seg.thigh.th, (v, i) => (seg.shank.th[i] - v) * deg) : Float64Array.from(seg.thigh.th, (v, i) => (v - seg.shank.th[i]) * deg), angPos: fr ? 'abduction (valgus)' : 'flexion', angNeg: fr ? 'adduction (varus)' : 'extension',
    w: rel(seg.shank.w, seg.thigh.w), Pw: pw(R.shank.M, seg.shank.w, seg.thigh.w) };
  J.hip = { M: Float64Array.from(R.thigh.M, (v) => sH * v), pos: fr ? 'abductor' : 'extensor', neg: fr ? 'adductor' : 'flexor',
    ang: ref ? Float64Array.from(seg.thigh.th, (v, i) => (v - ref.th[i]) * deg) : null, angPos: fr ? 'abduction' : 'flexion', angNeg: fr ? 'adduction' : 'extension',
    w: ref ? rel(seg.thigh.w, ref.w) : null, Pw: ref ? pw(R.thigh.M, seg.thigh.w, ref.w) : null, ref: ref ? ref.by : null };
  // frontal hip angle: the thigh's line (knee to hip) against the trunk's (hip to shoulder), as in the sagittal plane;
  // with x lateral, the knee swung out (abduction) tips the thigh's line medially, so the difference is positive.
  // the quick estimate students often use: the ground reaction force x its moment arm (segments' own mass and motion ignored)
  const stat = (Q, sgn) => Float64Array.from(K.t, (_, i) => (on[i] ? sgn * ((cp[i] - Q.x[i]) * gz[i] - (floor - Q.y[i]) * gx[i]) : NaN));
  // moment of the ground force about a joint, on the distal side, then in the reported convention
  J.ankle.Mstatic = stat(P.ankle, -sA); J.knee.Mstatic = stat(P.knee, -sK); J.hip.Mstatic = stat(P.hip, -sH);
  const support = fr ? null : Float64Array.from(J.ankle.M, (v, i) => v + J.knee.M[i] + J.hip.M[i]);
  // 6. the arm (shoulder, elbow, wrist): no outside force acts on it, so from the hand up: forearm and hand, then upper arm
  if (P.shoulder && P.elbow && P.wrist) {
    const sg = (pp, dd, A0) => ({ prox: pp, cm: lerpPt(pp, dd, A0.cm), th: angle(pp, dd), m: A0.m * mass, L: meanLen(pp, dd), k: A0.k });
    const arm = { fore: sg(P.elbow, P.wrist, ARM.fore), upper: sg(P.shoulder, P.elbow, ARM.upper) };
    Object.values(arm).forEach((s) => { s.I = s.m * (s.k * s.L) ** 2; s.ax = d2(s.cm.x, dt); s.ay = d2(s.cm.y, dt); s.w = d1(s.th, dt); s.al = d2(s.th, dt); });
    let fdx = new Float64Array(n), fdy = new Float64Array(n), rx = P.wrist.x, ry = P.wrist.y, md = new Float64Array(n);
    ['fore', 'upper'].forEach((name) => {
      const s = arm[name], Fpx = new Float64Array(n), Fpy = new Float64Array(n), Mp = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        Fpx[i] = s.m * s.ax[i] - fdx[i]; Fpy[i] = s.m * (s.ay[i] + G) - fdy[i];
        const dM = (rx[i] - s.cm.x[i]) * fdy[i] - (ry[i] - s.cm.y[i]) * fdx[i], pM = (s.prox.x[i] - s.cm.x[i]) * Fpy[i] - (s.prox.y[i] - s.cm.y[i]) * Fpx[i];
        Mp[i] = s.I * s.al[i] - dM - pM - md[i];
      }
      R[name] = { Fx: Fpx, Fy: Fpy, M: Mp };
      fdx = Float64Array.from(Fpx, (v) => -v); fdy = Float64Array.from(Fpy, (v) => -v); rx = s.prox.x; ry = s.prox.y; md = Float64Array.from(Mp, (v) => -v);
    });
    // trunk pointing down (shoulder to hip), for the shoulder angle
    const tdn = angle(P.shoulder, P.hip), tw = d1(tdn, dt);
    if (fr) { // frontal: x lateral. Arm turned out from the trunk = abduction; moment on the distal segment, + = abductor
      J.elbow = null;
      J.shoulder = { M: Float64Array.from(R.upper.M), pos: 'abductor', neg: 'adductor', ang: Float64Array.from(arm.upper.th, (v, i) => (v - tdn[i]) * deg), angPos: 'abduction', angNeg: 'adduction', w: rel(arm.upper.w, tw), Pw: pw(R.upper.M, arm.upper.w, tw), arm: true };
    } else {   // sagittal, x forwards: forearm turned forwards and up from the upper arm = elbow flexion; + = flexor
      J.elbow = { M: Float64Array.from(R.fore.M), pos: 'flexor', neg: 'extensor', ang: Float64Array.from(arm.fore.th, (v, i) => (v - arm.upper.th[i]) * deg), angPos: 'flexion', angNeg: 'extension', w: rel(arm.fore.w, arm.upper.w), Pw: pw(R.fore.M, arm.fore.w, arm.upper.w), arm: true };
      J.shoulder = { M: Float64Array.from(R.upper.M), pos: 'flexor', neg: 'extensor', ang: Float64Array.from(arm.upper.th, (v, i) => (v - tdn[i]) * deg), angPos: 'flexion', angNeg: 'extension', w: rel(arm.upper.w, tw), Pw: pw(R.upper.M, arm.upper.w, tw), arm: true };
    }
    if (!J.elbow) delete J.elbow;
    Object.assign(seg, { forearm: arm.fore, upperarm: arm.upper });
  }
  J.ankle.sgn = sA; J.knee.sgn = sK; J.hip.sgn = sH; if (J.elbow) J.elbow.sgn = 1; if (J.shoulder) J.shoulder.sgn = 1;
  const joints = Object.keys(J);
  return { n, t: K.t, dt, P, seg, R, J, joints, on, contacts, grf: { x: gx, y: gz, cop: cp, floor }, tOn, tOff, support, ref, mass, B, fc: O.fc, fcForce: fcF, plane: fr ? 'frontal' : 'sagittal', footMode };
}
// Positive and negative work (J) of a power curve between frames i0 and i1 (trapezium rule).
export function work(Pw, i0, i1, dt) { let pos = 0, neg = 0; for (let i = i0; i < i1; i++) { const a = (Pw[i] + Pw[i + 1]) / 2 * dt; if (a > 0) pos += a; else neg += a; } return { pos, neg }; }
