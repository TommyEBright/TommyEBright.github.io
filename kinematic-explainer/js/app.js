// Position to Motion: position -> velocity -> acceleration, for Bolt's 100 m (10 m splits) and a knee angle
// (central differences after a zero-lag Butterworth filter, as in Kinematic Analysis), then how the three graphs relate.
const $ = (id) => document.getElementById(id);
const f = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '-');
const br = (x) => (x < 0 ? '(&minus;' + Math.abs(x).toFixed(0) + ')' : x.toFixed(0)); // a number written so it can follow a minus sign
const sg = (x, d = 0) => (!Number.isFinite(x) ? '-' : (x > 0 ? '+' : x < 0 ? '&minus;' : '') + Math.abs(x).toFixed(d));
const S = { part: 'sprint', step: 0, t: 0, fc: 8, K: null, steps: null };

// ---------- sprint: Bolt, Berlin 2009, times from the gun (Graubner & Nixdorf, 2011) ----------
const RT = 0.146, GATE = [1.89, 2.88, 3.78, 4.64, 5.47, 6.29, 7.10, 7.92, 8.75, 9.58];
const SP = (() => {
  const tp = [RT, ...GATE], dp = tp.map((_, k) => k * 10);
  const sec = GATE.map((tb, k) => { const ta = tp[k], dt = tb - ta; return { k, ta, tb, da: k * 10, db: k * 10 + 10, dt, v: 10 / dt, tm: (ta + tb) / 2 }; });
  const vt = [RT, ...sec.map((s) => s.tm)], vv = [0, ...sec.map((s) => s.v)];
  const acc = vt.slice(1).map((t1, j) => { const t0 = vt[j]; return { j, t0, t1, v0: vv[j], v1: vv[j + 1], dt: t1 - t0, a: (vv[j + 1] - vv[j]) / (t1 - t0), tm: (t0 + t1) / 2 }; });
  let top = sec[0]; sec.forEach((s) => { if (s.v > top.v) top = s; });
  return { tp, dp, sec, vt, vv, acc, top, T: [0, 9.8] };
})();
const secAt = (t) => SP.sec.find((s) => t >= s.ta && t < s.tb) || (t >= GATE[9] ? SP.sec[9] : null);
const accAt = (t) => SP.acc.find((a) => t >= a.t0 && t < a.t1) || (t >= SP.acc[9].t0 ? SP.acc[9] : SP.acc[0]);

// ---------- knee: filter and central differences ----------
function butter(x, fc, fs) { // 2nd order, forwards and backwards (zero lag), corrected for two passes (Winter, 2009)
  const n = x.length, wc = Math.tan(Math.PI * fc / fs) / 0.802, K1 = Math.SQRT2 * wc, K2 = wc * wc;
  const a0 = K2 / (1 + K1 + K2), a1 = 2 * a0, a2 = a0, K3 = 2 * a0 / K2, b1 = -2 * a0 + K3, b2 = 1 - 2 * a0 - K3;
  const pad = Math.min(n - 1, 20), ext = [];
  for (let i = pad; i >= 1; i--) ext.push(2 * x[0] - x[i]);
  for (let i = 0; i < n; i++) ext.push(x[i]);
  for (let i = n - 2; i >= n - 1 - pad; i--) ext.push(2 * x[n - 1] - x[i]);
  const pass = (v) => { const o = v.slice(); for (let k = 2; k < v.length; k++) o[k] = a0 * v[k] + a1 * v[k - 1] + a2 * v[k - 2] + b1 * o[k - 1] + b2 * o[k - 2]; return o; };
  const p1 = pass(ext).reverse(), p2 = pass(p1).reverse();
  return p2.slice(pad, pad + n);
}
const cdiff = (y, fs) => y.map((_, i) => (i > 0 && i < y.length - 1 ? (y[i + 1] - y[i - 1]) * fs / 2 : NaN));
function knee(D, fc) {
  const fs = D.fs, th = D.theta, n = th.length, t = th.map((_, i) => i / fs);
  const w = cdiff(th, fs), a = cdiff(w, fs), thf = butter(th, fc, fs), wf = cdiff(thf, fs), af = cdiff(wf, fs);
  const zeros = (y) => { const z = []; for (let i = 2; i < n - 2; i++) if (Number.isFinite(y[i]) && Number.isFinite(y[i + 1]) && (y[i] > 0) !== (y[i + 1] > 0)) z.push(Math.abs(y[i]) < Math.abs(y[i + 1]) ? i : i + 1); return z; };
  const ext = (y) => { let mx = 1, mn = 1; for (let i = 1; i < n - 1; i++) { if (y[i] > y[mx]) mx = i; if (y[i] < y[mn]) mn = i; } return { mx, mn }; };
  return { D, fs, n, t, th, w, a, thf, wf, af, wz: zeros(wf), az: zeros(af), wE: ext(wf), thE: ext(thf), T: [0, (n - 1) / fs], contact: D.contact };
}
const ki = (t) => Math.max(1, Math.min(S.K.n - 2, Math.round(t * S.K.fs)));

// ---------- colours and series ----------
const COL = { s: '#1d4ed8', v: '#0f766e', a: '#ea580c', raw: '#94a3b8' };
const box = (cls, title, h) => '<div class="box ' + cls + '"><h3>' + title + '</h3>' + h + '</div>';
const eq = (h) => '<div class="eqn">' + h + '</div>';
const stuck = (hint, more) => '<details class="stuck"><summary>If you&rsquo;re stuck</summary><div>' + hint + (more ? '<details class="stuck"><summary>Still stuck? Show me with these numbers</summary><div>' + more + '</div></details>' : '') + '</div></details>';

// sprint panels
const pPos = (o = {}) => ({ lab: 'Position', u: 'm', col: COL.s, series: [{ t: [0, ...SP.tp], y: [0, ...SP.dp], style: 'linedots', col: COL.s }], ...o });
const pVelBars = (o = {}) => ({ lab: 'Velocity', u: 'm/s', col: COL.v, series: [{ bars: SP.sec, col: COL.v }], ...o });
const pVelPts = (o = {}) => ({ lab: 'Velocity', u: 'm/s', col: COL.v, series: [{ t: SP.vt, y: SP.vv, style: 'linedots', col: COL.v }], ...o });
const pAcc = (o = {}) => ({ lab: 'Acceleration', u: 'm/s²', col: COL.a, series: [{ t: SP.acc.map((a) => a.tm), y: SP.acc.map((a) => a.a), style: 'linedots', col: COL.a }], ...o });
// knee panels
const K = () => S.K;
const kp = (key, raw, filt, o = {}) => {
  const C = K(), L = { th: ['Knee angle', '°', COL.s], w: ['Angular velocity', '°/s', COL.v], a: ['Angular acceleration', '°/s²', COL.a] }[key];
  const ser = [];
  if (raw) ser.push({ t: C.t, y: C[key], style: filt ? 'line' : raw === 'dots' ? 'linedots' : 'line', col: filt ? COL.raw : L[2], w: filt ? 1.4 : 2 });
  if (filt) ser.push({ t: C.t, y: C[key + 'f'], style: 'line', col: L[2], w: 2.4, sign: o.sign });
  return { lab: L[0], u: L[1], col: L[2], series: ser, ...o };
};
const contactBand = () => ({ bands: [[K().contact[0], K().contact[1], 'rgba(100,116,139,.13)', 'Right foot on the ground']] });

// ---------- steps ----------
function sprintSteps() {
  const top = SP.top, s1 = SP.sec[0];
  const tri = { tri: (t) => { const s = secAt(t); return s ? [s.ta, s.da, s.tb, s.db, 'Δt = ' + f(s.dt, 2) + ' s', 'Δs = 10 m'] : null; } };
  const readSec = (t) => { const s = secAt(t); if (!s) return 't = ' + f(t, 2) + ' s &nbsp; <strong>In the blocks</strong> (reacting to the gun)'; return 't = ' + f(t, 2) + ' s &nbsp; between ' + s.da + ' m and ' + s.db + ' m'; };
  const phB = { bands: [[RT, GATE[5], 'rgba(59,130,246,.10)', 'Speeding up'], [GATE[5], GATE[7], 'rgba(22,163,74,.12)', 'Top speed'], [GATE[7], GATE[9], 'rgba(220,38,38,.10)', 'Slowing']] };
  return [
    { title: 'Position: where is he?', panels: [pPos()], at: 4.2,
      body: '<p class="big">Timing gates every 10 m record the time Usain Bolt passed each mark in his 9.58 s world record (Berlin, 2009). Position against time is the first graph.</p>'
        + box('look', 'What to look for', '<ul class="key"><li>He stays at 0 m for the first ' + RT + ' s. That is his reaction time to the gun.</li><li>The line gets <strong>steeper</strong>, because each 10 m takes less time than the one before.</li><li>After about 60 m the line is straight, so every 10 m takes about the same time.</li></ul>')
        + stuck('<p>Steep means a lot of distance in a little time, so steep means fast. Flat means no distance at all, so flat means stopped.</p>', '<p>The first 10 m took ' + f(s1.dt, 3) + ' s (after the reaction time). Between 60 and 70 m he covered 10 m in just ' + f(SP.sec[6].dt, 2) + ' s.</p>'),
      q: { q: 'Which part of a position&ndash;time graph shows the fastest running?', o: ['The steepest part', 'The highest part', 'The flattest part'], a: 0, why: 'Steeper means more metres in each second, which is a higher velocity.' },
      read: readSec },
    { title: 'Velocity: distance ÷ time', panels: [pPos(tri), pVelBars({ hiSec: true })], at: 4.2,
      body: '<p class="big">For each 10 m section, divide the distance by the time it took. That is his average velocity over the section.</p>'
        + box('eq', 'The equations', eq('&Delta;<var>t</var> = <var>t</var><sub>end</sub> &minus; <var>t</var><sub>start</sub>') + eq('<var>v</var> = &Delta;<var>s</var> &divide; &Delta;<var>t</var>') + '<ul class="key"><li>&Delta;<var>s</var> distance covered (10 m here)</li><li>&Delta;<var>t</var> time taken (s)</li><li><var>v</var> velocity (m/s)</li></ul>')
        + box('look', 'What to look for', '<p>The triangle on the top graph is the slope for the section at the cursor. Its height &divide; its width is the velocity in the bar below it.</p>')
        + stuck('<p>Velocity is the slope of the position graph: rise &divide; run. Each bar is flat because we only know the average across the whole 10 m, not what happened inside it.</p>',
          '<div class="calc2">0&ndash;10 m: &Delta;t = 1.89 &minus; ' + RT + ' = ' + f(s1.dt, 3) + ' s, v = 10 &divide; ' + f(s1.dt, 3) + ' = ' + f(s1.v, 2) + ' m/s</div><p>We take off the reaction time because he was not moving for those ' + RT + ' s. Including it would make his first 10 m look slower than it was.</p>'),
      q: { q: 'A 10 m section takes 0.80 s. What is the average velocity?', o: ['8.0 m/s', '12.5 m/s', '0.08 m/s'], a: 1, why: '10 &divide; 0.80 = 12.5 m/s.' },
      read: (t) => { const s = secAt(t); return s ? readSec(t) + '<div class="calc">v = 10 &divide; (' + f(s.tb, 2) + ' &minus; ' + f(s.ta, s.k ? 2 : 3) + ') = 10 &divide; ' + f(s.dt, 3) + ' = <b>' + f(s.v, 2) + ' m/s</b></div>' : readSec(t); } },
    { title: 'Plot it in the middle', panels: [pVelBars({ hiSec: true, extra: [{ t: SP.vt, y: SP.vv, style: 'linedots', col: '#134e4a' }] })], at: 4.2,
      body: '<p class="big">Each bar is an average for the whole section, so we plot it as one point halfway through the section&rsquo;s time. Joining the points gives the velocity curve.</p>'
        + box('eq', 'The equation', eq('<var>t</var><sub>mid</sub> = (<var>t</var><sub>start</sub> + <var>t</var><sub>end</sub>) &divide; 2'))
        + box('look', 'What to look for', '<p>The first point is 0 m/s at ' + RT + ' s, when he leaves the blocks. The curve climbs steeply, then levels off at top speed.</p>')
        + stuck('<p>If you drove 10 km in 10 minutes at an average of 60 km/h, the best single moment to label &ldquo;60 km/h&rdquo; is the middle of the drive, not the start or the end.</p>', '<p>An average velocity over a section is the best estimate of the velocity halfway through it (Winter, 2009). It also lines velocity up with the right moment in time, which matters in the next step.</p>'),
      q: { q: 'A section runs from 5.47 s to 6.29 s. Where do you plot its velocity?', o: ['5.47 s', '5.88 s', '6.29 s'], a: 1, why: '(5.47 + 6.29) &divide; 2 = 5.88 s, the middle of the section.' },
      read: (t) => { const s = secAt(t); return s ? readSec(t) + '<div class="calc">t<sub>mid</sub> = (' + f(s.ta, s.k ? 2 : 3) + ' + ' + f(s.tb, 2) + ') &divide; 2 = <b>' + f(s.tm, 3) + ' s</b>, v = ' + f(s.v, 2) + ' m/s</div>' : readSec(t); } },
    { title: 'Acceleration: change in velocity ÷ time', panels: [pVelPts({ tri: (t) => { const a = accAt(t); return [a.t0, a.v0, a.t1, a.v1, 'Δt = ' + f(a.dt, 2) + ' s', 'Δv = ' + f(a.v1 - a.v0, 2) + ' m/s']; } }), pAcc()], at: 1.7,
      body: '<p class="big">Do the same thing one level up. Acceleration is how much velocity changes each second: the slope of the velocity graph.</p>'
        + box('eq', 'The equation', eq('<var>a</var> = (<var>v</var><sub>2</sub> &minus; <var>v</var><sub>1</sub>) &divide; (<var>t</var><sub>mid 2</sub> &minus; <var>t</var><sub>mid 1</sub>)') + '<ul class="key"><li><var>a</var> acceleration (m/s&sup2;)</li><li>Use the times of the two middles, and plot the answer halfway between them.</li></ul>')
        + stuck('<p>Positive acceleration: velocity is going up. Zero: velocity is not changing. Negative: velocity is going down.</p>',
          '<p>Biggest here: ' + f(SP.acc[0].a, 2) + ' m/s&sup2; at the start. In reality his first few steps accelerate even harder than that, because averaging over 10 m smooths out the very start. More gates closer together would show it.</p>'),
      q: { q: 'Velocity rises from 11.11 to 11.63 m/s, and the middles are 0.88 s apart. What is the acceleration?', o: ['0.59 m/s²', '0.52 m/s²', '13.2 m/s²'], a: 0, why: '(11.63 &minus; 11.11) &divide; 0.88 = 0.52 &divide; 0.88 = 0.59 m/s&sup2;.' },
      read: (t) => { const a = accAt(t); return 't = ' + f(t, 2) + ' s<div class="calc">a = (' + f(a.v1, 2) + ' &minus; ' + f(a.v0, 2) + ') &divide; (' + f(a.t1, 3) + ' &minus; ' + f(a.t0, 3) + ') = <b>' + sg(a.a, 2) + ' m/s&sup2;</b></div>'; } },
    { title: 'Reading the race', panels: [pPos(phB), pVelPts(phB), pAcc(phB)], at: (top.ta + top.tb) / 2,
      body: '<p class="big">Put all three together and the race tells its own story.</p>'
        + '<table class="sum"><thead><tr><th>Part of the race</th><th>Velocity</th><th>Acceleration</th></tr></thead><tbody>'
        + '<tr><td>Start to 60 m</td><td>Rising</td><td>Positive, biggest at the start</td></tr>'
        + '<tr><td>60 to 80 m</td><td>Top speed, ' + f(top.v, 2) + ' m/s (' + f(top.v * 3.6, 1) + ' km/h) at ' + top.da + '&ndash;' + top.db + ' m</td><td>About zero</td></tr>'
        + '<tr><td>80 to 100 m</td><td>Dropping a little</td><td>Slightly negative</td></tr></tbody></table>'
        + stuck('<p>Even the fastest sprinter cannot keep accelerating for 100 m. Once top speed is reached, acceleration is about zero, and in the last 20 m he slows slightly.</p>',
          '<p>The splits are rounded to 0.01 s. Near top speed, 0.01 s changes a section velocity by about 0.15 m/s, so the small ups and downs in acceleration after 60 m are about the size of that rounding. Tiny errors get bigger every time you calculate a rate of change. You will see this again with the knee angle.</p>'),
      q: { q: 'At top speed, acceleration is about&hellip;', o: ['Zero', 'At its biggest', '&minus;9.81 m/s²'], a: 0, why: 'Velocity is not changing at top speed, so acceleration is zero. He is still running very fast.' },
      read: (t) => { const s = secAt(t), a = accAt(t); return 't = ' + f(t, 2) + ' s' + (s ? ' &nbsp; v = ' + f(s.v, 2) + ' m/s (' + s.da + '&ndash;' + s.db + ' m)' : '') + ' &nbsp; a = ' + sg(a.a, 2) + ' m/s&sup2;'; } },
    { title: 'Working backwards: area', panels: [pVelBars({ area: true }), pPos()], at: 6.29,
      body: '<p class="big">Going the other way, the area under the velocity graph is the distance covered. Each bar is velocity &times; time, which is exactly 10 m.</p>'
        + box('eq', 'The equation', eq('&Delta;<var>s</var> = <var>v</var> &times; &Delta;<var>t</var>') + '<p>Add up the areas as you go, and the running total is the position graph.</p>')
        + box('look', 'What to look for', '<p>Move the cursor. The shaded area so far matches the position on the lower graph.</p>')
        + stuck('<p>Rates of change go down the chain (position &rarr; velocity &rarr; acceleration). Areas go back up it (acceleration &rarr; velocity &rarr; position). This is how a force platform gets from acceleration to velocity in Force to Motion.</p>'),
      q: { q: 'A velocity bar is 12 m/s tall and 0.5 s wide. What is its area?', o: ['6 m', '24 m', '12.5 m'], a: 0, why: '12 &times; 0.5 = 6 m covered in that half a second.' },
      read: (t) => { const s = secAt(t); if (!s) return 't = ' + f(t, 2) + ' s &nbsp; area so far = <b>0 m</b>'; const part = s.v * (Math.min(t, s.tb) - s.ta); return 't = ' + f(t, 2) + ' s<div class="calc">area = ' + s.da + ' + ' + f(s.v, 2) + ' &times; ' + f(Math.min(t, s.tb) - s.ta, 3) + ' = <b>' + f(s.da + part, 1) + ' m</b></div>'; } }
  ];
}

function kneeSteps() {
  const C = K(), dt = 1 / C.fs, pk = C.thE.mx;
  const chord = { tri: (t) => { const i = ki(t); return [C.t[i - 1], C.th[i - 1], C.t[i + 1], C.th[i + 1], '2Δt', 'Δθ']; } };
  const fcBox = '<div class="fcrow"><label for="fc">Cut-off</label><input type="range" id="fc" min="2" max="25" step="1" value="' + S.fc + '"><output id="fcOut">' + S.fc + ' Hz</output></div>';
  const rd = (i) => 'frame ' + (i + 1) + ', t = ' + f(C.t[i], 3) + ' s';
  return [
    { title: 'A joint angle, frame by frame', panels: [kp('th', 'dots', false, contactBand())], at: C.t[pk],
      body: '<p class="big">Video and motion capture give a value every frame. Here it is the right knee angle of a runner (about ' + C.D.speed + ' m/s) through one full stride, at 150 frames per second.</p>'
        + box('look', 'What to look for', '<ul class="key"><li>0&deg; is a straight knee. Bigger means more bent.</li><li>On the ground (grey band) the knee bends to about ' + f(Math.max(...C.thf.slice(Math.round(C.contact[0] * C.fs), Math.round(C.contact[1] * C.fs)))) + '&deg; to cushion the landing, then straightens to push off.</li><li>In the air it bends a lot (' + f(C.th[pk]) + '&deg;) to bring the foot through, then straightens to reach for the next step.</li></ul>')
        + box('eq', 'Time between frames', eq('&Delta;<var>t</var> = 1 &divide; frame rate = 1 &divide; 150 = 0.0067 s'))
        + stuck('<p>It is the same idea as the sprint, with an angle (&deg;) instead of a position (m), and a value every 0.0067 s instead of every 10 m.</p>', '<p>Watch out in Kinematic Analysis: by default it gives the angle between the thigh and shank, so a straight knee is 180&deg;, not 0&deg;. That is just 180&deg; minus the angle here (e.g. 40&deg; of bend here is 140&deg; there), so the graph is flipped upside down and the signs of &omega; and &alpha; swap.</p>'),
      q: { q: 'The camera records 150 frames per second. What is Δt?', o: ['0.0067 s', '0.15 s', '150 s'], a: 0, why: '1 &divide; 150 = 0.0067 s between frames.' },
      read: (t) => { const i = ki(t); return rd(i) + ' &nbsp; <strong>&theta; = ' + f(C.th[i], 1) + '&deg;</strong>'; } },
    { title: 'Angular velocity: central difference', panels: [kp('th', 'dots', false, chord), kp('w', true, false)], at: 0.13,
      body: '<p class="big">Angular velocity is how fast the angle is changing. Take the frame after and the frame before, and divide the change by the time between them.</p>'
        + box('eq', 'The equation (central difference)', eq('<var>&omega;</var><sub>i</sub> = (<var>&theta;</var><sub>i+1</sub> &minus; <var>&theta;</var><sub>i&minus;1</sub>) &divide; (2&Delta;<var>t</var>)') + '<ul class="key"><li><var>&omega;</var> angular velocity (&deg;/s)</li><li>2&Delta;<var>t</var> = 2 &divide; 150 = 0.0133 s</li></ul>')
        + stuck('<p>Using the frames either side puts the answer exactly at frame <var>i</var>, just like plotting the sprint velocity in the middle of the section.</p>', '<p>The very first and last frames have no neighbour on one side, so they have no velocity. That is why the velocity line starts one frame late and stops one frame early.</p>'),
      q: { q: 'The angle goes from 30° to 34° between frame i−1 and frame i+1, at 150 Hz. What is ω?', o: ['300 °/s', '600 °/s', '4 °/s'], a: 0, why: '4 &divide; (2 &divide; 150) = 4 &divide; 0.0133 = 300&deg;/s.' },
      read: (t) => { const i = ki(t); return rd(i) + '<div class="calc">&omega; = (' + f(C.th[i + 1], 2) + ' &minus; ' + f(C.th[i - 1], 2) + ') &divide; 0.0133 = <b>' + sg(C.w[i], 0) + '&deg;/s</b></div>'; } },
    { title: 'Angular acceleration, and the noise problem', panels: [kp('w', true, false), kp('a', true, false)], at: 0.2,
      body: '<p class="big">Do it again on angular velocity to get angular acceleration. The result is a mess.</p>'
        + box('eq', 'The equation', eq('<var>&alpha;</var><sub>i</sub> = (<var>&omega;</var><sub>i+1</sub> &minus; <var>&omega;</var><sub>i&minus;1</sub>) &divide; (2&Delta;<var>t</var>)'))
        + box('look', 'Why it is so jumpy', '<p>Every measured angle has a tiny error. Each step divides that error by a tiny time (0.0133 s), so it is magnified about 75 times, and then 75 times again.</p>')
        + stuck('<p>An error of just 0.2&deg; in one frame changes &omega; by 0.2 &divide; 0.0133 = 15&deg;/s, and &alpha; by about 15 &divide; 0.0133 = 1100&deg;/s&sup2;.</p>', '<p>You saw a small version of this with Bolt&rsquo;s splits being rounded to 0.01 s. The more times you calculate a rate of change, the more the errors grow.</p>'),
      q: { q: 'Why is the raw angular acceleration so noisy?', o: ['Each rate of change magnifies small measurement errors', 'The runner&rsquo;s knee was shaking', '150 Hz is too fast for running'], a: 0, why: 'Dividing small errors by a tiny time step blows them up, twice.' },
      read: (t) => { const i = ki(t); return rd(i) + '<div class="calc">&alpha; = (' + br(C.w[i + 1]) + ' &minus; ' + br(C.w[i - 1]) + ') &divide; 0.0133 = <b>' + sg(C.a[i], 0) + '&deg;/s&sup2;</b></div>'; } },
    { title: 'Filter first', panels: [kp('th', true, true), kp('w', true, true), kp('a', true, true)], at: C.t[pk], fc: true,
      body: '<p class="big">Smooth the angle with a low-pass filter before differentiating. It removes the fast wobbles (noise) and keeps the slower, real movement.</p>'
        + fcBox
        + box('look', 'Try it', '<ul class="key"><li>Grey is raw, colour is filtered.</li><li><strong>Too low</strong> (e.g. 2 Hz): real peaks get flattened. Watch the peak knee angle drop.</li><li><strong>Too high</strong> (e.g. 25 Hz): the noise comes back in acceleration.</li><li>Kinematic Analysis uses a Butterworth filter with 8 Hz to start, which suits most human movement.</li></ul>')
        + stuck('<p>The cut-off is the speed of change the filter lets through. Human limbs cannot wiggle back and forth 30 times a second, so changes that fast are measurement error.</p>', '<p>The filter here is the same as in Kinematic Analysis: a 2nd order Butterworth run forwards then backwards, so it does not shift the curve in time (Winter, 2009).</p>'),
      q: { q: 'You set the cut-off very low (2 Hz). What happens?', o: ['Real peaks are smoothed away', 'More noise gets through', 'Nothing changes'], a: 0, why: 'A very low cut-off removes real movement as well as noise, so peaks come out too small.' },
      read: () => 'Cut-off ' + S.fc + ' Hz<div class="calc">peak angle <b>' + f(Math.max(...C.thf), 1) + '&deg;</b> (raw ' + f(Math.max(...C.th), 1) + '&deg;) &nbsp; peak &omega; <b>' + f(Math.max(...C.wf.filter(Number.isFinite)), 0) + '&deg;/s</b></div>' },
    { title: 'What + and − mean', panels: [kp('th', false, true, contactBand()), kp('w', false, true, contactBand()), kp('a', false, true, contactBand())], at: 0.15,
      body: '<p class="big">The sign tells you the direction.</p>'
        + '<table class="sum"><tbody><tr><td><var>&omega;</var> positive</td><td>Knee bending (flexing)</td></tr><tr><td><var>&omega;</var> negative</td><td>Knee straightening (extending)</td></tr><tr><td><var>&alpha;</var> positive</td><td>&omega; is going up</td></tr><tr><td><var>&alpha;</var> negative</td><td>&omega; is going down</td></tr></tbody></table>'
        + box('look', 'What to look for', '<p>Move the cursor. The readout puts the knee into words at every frame.</p>')
        + stuck('<p>Check the angle graph: where it rises, &omega; is positive; where it falls, &omega; is negative.</p>', '<p>The sign depends on how the angle is measured. With 0&deg; as straight (here), bending is positive. In Kinematic Analysis, where 180&deg; is straight, bending makes the angle smaller, so bending is negative there. Always say which way is positive in your lab report.</p>'),
      q: { q: 'The knee angle is getting smaller. What sign is ω?', o: ['Negative', 'Positive', 'Zero'], a: 0, why: 'A smaller angle means the knee is straightening, so the angle is falling and &omega; is negative.' },
      read: (t) => { const i = ki(t), w = C.wf[i], a = C.af[i]; const dir = Math.abs(w) < 20 ? 'hardly moving' : w > 0 ? 'bending' : 'straightening'; const sp = Math.abs(w) < 20 ? '' : (w > 0) === (a > 0) ? ', and getting faster' : ', but slowing down'; return rd(i) + ' &nbsp; &omega; = ' + sg(w, 0) + '&deg;/s, &alpha; = ' + sg(a, 0) + '&deg;/s&sup2;<div class="calc"><b>The knee is ' + dir + sp + '.</b></div>'; },
      extra: '<p style="margin-top:1rem">Next, see how the three graphs fit together.</p><a class="btn" href="#relate-1">Part 3: How they relate &rarr;</a>' }
  ];
}

function relateSteps() {
  const C = K();
  const vl = (ix, col) => ix.map((i) => [C.t[i], col]);
  const tan = { tan: true };
  return [
    { title: 'The slope is the next graph', panels: [kp('th', false, true, tan), kp('w', false, true)], at: 0.4,
      body: '<p class="big">Velocity is the slope of the position graph at each moment. Acceleration is the slope of the velocity graph.</p>'
        + box('look', 'What to look for', '<p>The dashed line touches the angle curve at the cursor (a tangent). Its slope is the angular velocity below it. Steep up: big positive &omega;. Flat: &omega; = 0. Steep down: big negative &omega;.</p>')
        + stuck('<p>This is the same as the sprint: a steeper position line meant a faster runner.</p>'),
      q: { q: 'The angle curve is flat at the cursor. What is ω?', o: ['Zero', 'At its biggest', 'Negative'], a: 0, why: 'A flat line has no slope, so the angle is not changing and &omega; = 0.' },
      read: (t) => { const i = ki(t); return 't = ' + f(C.t[i], 3) + ' s &nbsp; slope of the angle = <b>' + sg(C.wf[i], 0) + '&deg;/s</b> = &omega;'; } },
    { title: 'Peak or trough → velocity is zero', panels: [kp('th', false, true, { marks: vl(C.wz, COL.v) }), kp('w', false, true, { marks: vl(C.wz, COL.v), zeroDots: true })], at: C.t[C.thE.mx],
      body: '<p class="big">At every peak and every trough of the angle, angular velocity crosses zero.</p>'
        + box('look', 'What to look for', '<p>The dashed lines go through each place &omega; = 0. On the angle graph every one lands on a peak or a trough: the knee stops for an instant as it turns from bending to straightening, or back.</p>')
        + stuck('<p>Throw a ball up. At the top it stops for an instant before coming down. Highest point, zero velocity.</p>', '<p>In the sprint, position never has a peak, because Bolt never turns round. So his velocity never reaches zero after the start.</p>'),
      q: { q: 'The knee reaches its most bent position. What is ω at that instant?', o: ['Zero', 'At its biggest', 'At its most negative'], a: 0, why: 'It is turning from bending to straightening, so for that instant it is not moving.' },
      read: (t) => { const i = ki(t); return 't = ' + f(C.t[i], 3) + ' s &nbsp; &theta; = ' + f(C.thf[i], 1) + '&deg; &nbsp; &omega; = <b>' + sg(C.wf[i], 0) + '&deg;/s</b>'; } },
    { title: 'Peak velocity → acceleration is zero', panels: [kp('w', false, true, { marks: vl(C.az, COL.a) }), kp('a', false, true, { marks: vl(C.az, COL.a), zeroDots: true })], at: C.t[C.wE.mn],
      body: '<p class="big">One level down, the same rule: at every peak and trough of velocity, acceleration crosses zero.</p>'
        + box('look', 'What to look for', '<p>At the fastest bending and the fastest straightening, &alpha; = 0. In the sprint it was the same: Bolt&rsquo;s acceleration was about zero at his top speed of ' + f(SP.top.v, 2) + ' m/s.</p>')
        + stuck('<p>Peak velocity is the moment velocity stops going up and starts going down. For that instant it is not changing, so acceleration is zero.</p>'),
      q: { q: 'Velocity is at its peak. What is acceleration?', o: ['Zero', 'At its peak too', 'Negative'], a: 0, why: 'At a peak, velocity is not changing for an instant, so acceleration is zero.' },
      read: (t) => { const i = ki(t); return 't = ' + f(C.t[i], 3) + ' s &nbsp; &omega; = ' + sg(C.wf[i], 0) + '&deg;/s &nbsp; &alpha; = <b>' + sg(C.af[i], 0) + '&deg;/s&sup2;</b>'; } },
    { title: 'Steepest → biggest', panels: [kp('th', false, true, { marks: vl([C.wE.mx, C.wE.mn], COL.v), tan: true }), kp('w', false, true, { marks: vl([C.wE.mx, C.wE.mn], COL.v) })], at: C.t[C.wE.mn],
      body: '<p class="big">Where the angle curve is steepest, angular velocity is at its peak (or its most negative).</p>'
        + box('look', 'What to look for', '<p>The dashed lines mark the fastest bending (' + sg(C.wf[C.wE.mx], 0) + '&deg;/s) and fastest straightening (' + sg(C.wf[C.wE.mn], 0) + '&deg;/s). Neither is at a peak of the angle. They are on the steepest parts of its slopes.</p>')
        + stuck('<p>Peaks of one graph line up with zeros of the next. Steepest parts of one graph line up with peaks of the next. These two rules let you sketch any velocity curve from a position curve.</p>'),
      q: { q: 'Where on the angle graph is angular velocity biggest?', o: ['Where it is steepest', 'At the highest point', 'Where it is flat'], a: 0, why: 'Velocity is the slope, so the steepest part has the biggest velocity.' },
      read: (t) => { const i = ki(t); return 't = ' + f(C.t[i], 3) + ' s &nbsp; slope = &omega; = <b>' + sg(C.wf[i], 0) + '&deg;/s</b>'; } },
    { title: 'Rising or falling: the sign', panels: [kp('th', false, true, { sign: 'w' }), kp('w', false, true, { sign: 'a' }), kp('a', false, true)], at: 0.15,
      body: '<p class="big">The sign of one graph tells you whether the graph above it is rising or falling.</p>'
        + '<table class="sum"><tbody><tr><td>&omega; positive</td><td>Angle rising <span style="color:#15803d">(green)</span></td></tr><tr><td>&omega; negative</td><td>Angle falling <span style="color:#b91c1c">(red)</span></td></tr><tr><td>&alpha; positive</td><td>&omega; rising (green)</td></tr><tr><td>&alpha; negative</td><td>&omega; falling (red)</td></tr></tbody></table>'
        + stuck('<p>Look at the sign of the graph underneath, not its size. A small positive value still means the graph above is going up, just slowly.</p>'),
      q: { q: 'Angular velocity is negative. What is the angle doing?', o: ['Falling', 'Rising', 'At a peak'], a: 0, why: 'Negative velocity means the angle is getting smaller.' },
      read: (t) => { const i = ki(t); return 't = ' + f(C.t[i], 3) + ' s &nbsp; &omega; ' + (C.wf[i] > 0 ? '+, angle rising' : '&minus;, angle falling') + ' &nbsp; &alpha; ' + (C.af[i] > 0 ? '+, &omega; rising' : '&minus;, &omega; falling'); } },
    { title: 'Negative acceleration ≠ slowing down', panels: [kp('w', false, true, { same: true }), kp('a', false, true, { same: true })], at: C.t[C.wE.mn] - 0.03,
      body: '<p class="big">Negative acceleration does not always mean slowing down. Compare the signs of velocity and acceleration.</p>'
        + '<table class="sum"><tbody><tr><td>Same sign</td><td>Speeding up <span style="color:#15803d">(green)</span></td></tr><tr><td>Opposite signs</td><td>Slowing down <span style="color:#b91c1c">(red)</span></td></tr></tbody></table>'
        + box('look', 'Two examples', '<ul class="key"><li><strong>Bolt, 80 to 100 m:</strong> v positive, a negative. Opposite signs, so he is slowing down.</li><li><strong>Knee straightening fast:</strong> &omega; negative, &alpha; negative. Same sign, so it is straightening faster and faster.</li></ul>')
        + stuck('<p>Negative just means a direction. Speeding up in the negative direction (e.g. straightening faster) gives negative acceleration too.</p>'),
      q: { q: 'ω = −400 °/s and α = −3000 °/s². Is the knee speeding up or slowing down?', o: ['Speeding up', 'Slowing down', 'Not moving'], a: 0, why: 'Same signs, so it is straightening faster and faster.' },
      read: (t) => { const i = ki(t), w = C.wf[i], a = C.af[i]; return 't = ' + f(C.t[i], 3) + ' s &nbsp; &omega; = ' + sg(w, 0) + '&deg;/s, &alpha; = ' + sg(a, 0) + '&deg;/s&sup2;<div class="calc"><b>' + ((w > 0) === (a > 0) ? 'Same signs: speeding up' : 'Opposite signs: slowing down') + '</b></div>'; } },
    { title: 'Summary', panels: [kp('th', false, true, { marks: vl(C.wz, COL.v) }), kp('w', false, true, { marks: vl(C.wz, COL.v).concat(vl(C.az, COL.a)) }), kp('a', false, true, { marks: vl(C.az, COL.a) })], at: C.t[C.thE.mx],
      body: '<table class="sum"><thead><tr><th>On one graph</th><th>On the next graph down</th></tr></thead><tbody>'
        + '<tr><td>Steep slope</td><td>Big value</td></tr><tr><td>Flat (peak or trough)</td><td>Zero</td></tr><tr><td>Rising</td><td>Positive</td></tr><tr><td>Falling</td><td>Negative</td></tr></tbody></table>'
        + '<table class="sum"><thead><tr><th>Going down the chain</th><th>Going back up</th></tr></thead><tbody><tr><td>Slope: change &divide; time</td><td>Area: value &times; time</td></tr></tbody></table>'
        + '<p>Blue dashed lines: &omega; = 0 (peaks and troughs of the angle). Orange: &alpha; = 0 (peaks and troughs of &omega;).</p>',
      q: { q: 'A position graph has a trough. What is velocity there?', o: ['Zero', 'Its biggest', 'Negative'], a: 0, why: 'Peaks and troughs of one graph are zeros on the next graph down.' },
      read: (t) => { const i = ki(t); return 't = ' + f(C.t[i], 3) + ' s &nbsp; &theta; = ' + f(C.thf[i], 1) + '&deg; &nbsp; &omega; = ' + sg(C.wf[i], 0) + '&deg;/s &nbsp; &alpha; = ' + sg(C.af[i], 0) + '&deg;/s&sup2;'; },
      extra: '<p style="margin-top:1rem">You now have everything you need to read your own kinematic graphs.</p><a class="btn" href="../video-analyser/">Measure your own video in Kinematic Analysis &rarr;</a>' }
  ];
}
const PARTS = { sprint: ['100 m sprint', sprintSteps], knee: ['Joint angle', kneeSteps], relate: ['How they relate', relateSteps] };
const range = () => (S.part === 'sprint' ? SP.T : K().T);

// ---------- drawing ----------
function nice(r, k) { const raw = r / k, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; }
let G = null;
function draw() {
  const cv = $('cv'), st = S.steps[S.step], dpr = window.devicePixelRatio || 1;
  const W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  const [t0, t1] = range(), P = st.panels, Lm = 64, Rm = 14, T = 22, B = 34, gap = 22, ph = (H - T - B - gap * (P.length - 1)) / P.length;
  const X = (t) => Lm + (t - t0) / (t1 - t0) * (W - Lm - Rm);
  G = { Lm, Rm, W, t0, t1 };
  P.forEach((p, pi) => {
    const y0 = T + pi * (ph + gap), all = p.series.concat(p.extra || []);
    let lo = 0, hi = 0;
    all.forEach((s) => { if (s.bars) s.bars.forEach((b) => { hi = Math.max(hi, b.v); }); else s.y.forEach((v) => { if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }); });
    const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
    const Y = (v) => y0 + (hi - v) / (hi - lo) * ph;
    // bands
    (p.bands || []).forEach(([a, b, c, lab]) => { x.fillStyle = c; x.fillRect(X(a), y0, X(b) - X(a), ph); if (pi === 0) { x.fillStyle = '#334155'; x.font = '600 11px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(lab, (X(a) + X(b)) / 2, T - 7); } });
    // same-sign shading (speeding up / slowing down)
    if (p.same) { // one block per run of frames with the same answer, so there are no gaps between frames
      const C = K(), dt = 1 / C.fs, ok = (i) => Number.isFinite(C.af[i]) && Number.isFinite(C.wf[i]), same = (i) => (C.wf[i] > 0) === (C.af[i] > 0);
      for (let i = 2; i < C.n - 2;) { let j = i; while (j + 1 < C.n - 2 && ok(j + 1) && same(j + 1) === same(i)) j++; x.fillStyle = same(i) ? 'rgba(22,163,74,.13)' : 'rgba(220,38,38,.11)'; x.fillRect(X(C.t[i] - dt / 2), y0, X(C.t[j] + dt / 2) - X(C.t[i] - dt / 2), ph); i = j + 1; } }
    // grid
    const stp = nice(hi - lo, 4); x.textAlign = 'right'; x.font = '11px system-ui, sans-serif';
    for (let v = Math.ceil(lo / stp) * stp; v <= hi; v += stp) { x.strokeStyle = Math.abs(v) < stp / 1e6 ? '#64748b' : '#e5e7eb'; x.lineWidth = 1; x.beginPath(); x.moveTo(Lm, Y(v)); x.lineTo(W - Rm, Y(v)); x.stroke(); x.fillStyle = '#64748b'; x.fillText(+v.toFixed(6) + '', Lm - 6, Y(v) + 4); }
    // series
    all.forEach((s) => {
      if (s.bars) {
        s.bars.forEach((b) => {
          const cur = S.t >= b.ta && S.t < b.tb;
          if (p.area) { const e = Math.min(S.t, b.tb); if (e > b.ta) { x.fillStyle = 'rgba(15,118,110,.28)'; x.fillRect(X(b.ta), Y(b.v), X(e) - X(b.ta), Y(0) - Y(b.v)); } }
          else if (p.hiSec && cur) { x.fillStyle = 'rgba(15,118,110,.16)'; x.fillRect(X(b.ta), Y(b.v), X(b.tb) - X(b.ta), Y(0) - Y(b.v)); }
          x.strokeStyle = s.col; x.lineWidth = cur ? 3.2 : 2.2; x.beginPath(); x.moveTo(X(b.ta), Y(b.v)); x.lineTo(X(b.tb), Y(b.v)); x.stroke();
          x.strokeStyle = 'rgba(15,118,110,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X(b.tb), Y(0)); x.lineTo(X(b.tb), Y(b.v)); x.stroke();
        });
        return;
      }
      x.lineWidth = s.w || 2.2;
      if (s.sign) { const C = K(), sv = C[s.sign === 'w' ? 'wf' : 'af']; for (let i = 1; i < s.t.length; i++) { const q = sv[i]; x.strokeStyle = !Number.isFinite(q) ? '#94a3b8' : q > 0 ? '#15803d' : '#b91c1c'; x.beginPath(); x.moveTo(X(s.t[i - 1]), Y(s.y[i - 1])); x.lineTo(X(s.t[i]), Y(s.y[i])); x.stroke(); } }
      else { x.strokeStyle = s.col; x.beginPath(); let go = false; for (let i = 0; i < s.t.length; i++) { if (!Number.isFinite(s.y[i])) { go = false; continue; } const px = X(s.t[i]), py = Y(s.y[i]); go ? x.lineTo(px, py) : x.moveTo(px, py); go = true; } x.stroke(); }
      if (s.style === 'linedots') { x.fillStyle = s.col; const r = s.t.length > 40 ? 2 : 3.6; for (let i = 0; i < s.t.length; i++) if (Number.isFinite(s.y[i]) && (s.t.length > 40 || i > 0 || s.y[i] !== 0 || s.t[i] > 0)) { x.beginPath(); x.arc(X(s.t[i]), Y(s.y[i]), r, 0, 7); x.fill(); } }
    });
    // slope triangle
    if (p.tri) { const tr = p.tri(S.t); if (tr) { const [ta, ya, tb, yb, lt, ly] = tr; x.strokeStyle = '#0f172a'; x.lineWidth = 1.5; x.setLineDash([5, 3]); x.beginPath(); x.moveTo(X(ta), Y(ya)); x.lineTo(X(tb), Y(ya)); x.lineTo(X(tb), Y(yb)); x.stroke(); x.setLineDash([]); x.lineWidth = 2.5; x.strokeStyle = '#dc2626'; x.beginPath(); x.moveTo(X(ta), Y(ya)); x.lineTo(X(tb), Y(yb)); x.stroke();
      x.fillStyle = '#0f172a'; x.font = '600 11px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(lt, (X(ta) + X(tb)) / 2, Y(ya) + 14); x.textAlign = 'left'; x.fillText(ly, X(tb) + 5, (Y(ya) + Y(yb)) / 2 + 4); } }
    // tangent
    if (p.tan) { const C = K(), i = ki(S.t), sl = C.wf[i], h = 0.07; x.strokeStyle = '#0f172a'; x.lineWidth = 1.6; x.setLineDash([6, 4]); x.beginPath(); x.moveTo(X(C.t[i] - h), Y(C.thf[i] - sl * h)); x.lineTo(X(C.t[i] + h), Y(C.thf[i] + sl * h)); x.stroke(); x.setLineDash([]); }
    // event marks
    (p.marks || []).forEach(([tm, col]) => { x.strokeStyle = col; x.lineWidth = 1.2; x.setLineDash([4, 3]); x.beginPath(); x.moveTo(X(tm), y0); x.lineTo(X(tm), y0 + ph); x.stroke(); x.setLineDash([]); });
    if (p.marks && p.series[0].t) { const s = p.series[p.series.length - 1]; p.marks.forEach(([tm, col]) => { const i = Math.round(tm * K().fs); x.fillStyle = '#fff'; x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); x.arc(X(tm), Y(s.y[i]), 5, 0, 7); x.fill(); x.stroke(); }); }
    // label
    x.fillStyle = p.col; x.font = '700 12px system-ui, sans-serif'; x.textAlign = 'left'; x.fillText(p.lab + ' (' + p.u + ')', Lm + 6, y0 + 14);
    // cursor dot (sampled signals only)
    const s = p.series[p.series.length - 1];
    if (s.t && s.t.length > 40) { const i = ki(S.t); if (Number.isFinite(s.y[i])) { x.fillStyle = '#0f172a'; x.beginPath(); x.arc(X(s.t[i]), Y(s.y[i]), 4.5, 0, 7); x.fill(); } }
  });
  // time axis
  x.fillStyle = '#64748b'; x.font = '11px system-ui, sans-serif'; x.textAlign = 'center';
  const ts = nice(t1 - t0, 6); for (let s = 0; s <= t1 + 1e-9; s += ts) x.fillText(+s.toFixed(3) + '', X(s), H - B + 16);
  x.fillText('Time (s)', (Lm + W - Rm) / 2, H - 4);
  x.strokeStyle = '#0f172a'; x.lineWidth = 1; x.beginPath(); x.moveTo(X(S.t), T); x.lineTo(X(S.t), H - B); x.stroke();
}

// ---------- page ----------
function render(keepT) {
  if (S.part !== 'sprint') S.K = knee(S.data, S.fc);
  const steps = S.steps = PARTS[S.part][1](), st = steps[S.step];
  if (!keepT) S.t = st.at;
  $('progress').innerHTML = steps.map((s, k) => '<button type="button" data-s="' + k + '" class="' + (k === S.step ? 'cur' : k < S.step ? 'done' : '') + '">' + (k + 1) + '. ' + s.title + '</button>').join('');
  $('stepCount').textContent = 'Step ' + (S.step + 1) + ' of ' + steps.length + ' · ' + PARTS[S.part][0];
  $('stepTitle').textContent = st.title;
  const q = st.q;
  $('stepBody').innerHTML = st.body + '<div class="quiz"><p class="q">Quick check: ' + q.q + '</p><div class="opts">' + q.o.map((o, k) => '<button type="button" data-o="' + k + '">' + o + '</button>').join('') + '</div><p class="fb" hidden></p></div>' + (st.extra || '');
  $('stepBody').querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
    const k = +b.dataset.o, fb = $('stepBody').querySelector('.fb');
    $('stepBody').querySelectorAll('[data-o]').forEach((o) => o.classList.remove('right', 'wrong'));
    b.classList.add(k === q.a ? 'right' : 'wrong'); fb.hidden = false; fb.innerHTML = (k === q.a ? '<strong>Yes.</strong> ' : '<strong>Not quite.</strong> ') + q.why;
  }));
  const fc = $('fc'); if (fc) fc.addEventListener('input', () => { S.fc = +fc.value; $('fcOut').textContent = S.fc + ' Hz'; S.K = knee(S.data, S.fc); S.steps = PARTS[S.part][1](); update(); });
  $('back').disabled = S.step === 0 && S.part === 'sprint';
  $('next').disabled = S.step === steps.length - 1 && S.part === 'relate';
  document.querySelectorAll('.jbtn').forEach((b) => b.setAttribute('aria-selected', b.dataset.j === S.part));
  syncSlider();
  history.replaceState(null, '', '#' + S.part + '-' + (S.step + 1));
  update();
}
function syncSlider() { const [a, b] = range(); $('t').value = Math.round((S.t - a) / (b - a) * 1000); }
function update() { $('readout').innerHTML = S.steps[S.step].read(S.t); draw(); }
function setT(t) { const [a, b] = range(); S.t = Math.max(a, Math.min(b, t)); syncSlider(); update(); }
const ORDER = ['sprint', 'knee', 'relate'];
function go(part, step) { S.part = part; S.step = step; render(); }
$('progress').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) { S.step = +b.dataset.s; render(); } });
$('back').addEventListener('click', () => { if (S.step > 0) { S.step--; render(); } else { const p = ORDER[ORDER.indexOf(S.part) - 1]; if (p) { S.part = p; S.step = PARTS[p][1]().length - 1; render(); } } window.scrollTo({ top: 0, behavior: 'smooth' }); });
$('next').addEventListener('click', () => { if (S.step < S.steps.length - 1) S.step++; else { S.part = ORDER[ORDER.indexOf(S.part) + 1]; S.step = 0; } render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
document.querySelectorAll('.jbtn').forEach((b) => b.addEventListener('click', () => go(b.dataset.j, 0)));
$('t').addEventListener('input', function () { const [a, b] = range(); setT(a + this.value / 1000 * (b - a)); });
const cv = $('cv');
function fromPointer(e) { if (!G) return; const r = cv.getBoundingClientRect(), px = e.clientX - r.left; setT(G.t0 + (px - G.Lm) / (G.W - G.Lm - G.Rm) * (G.t1 - G.t0)); }
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); fromPointer(e); });
cv.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') fromPointer(e); });
document.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; const [a, b] = range(), stp = (b - a) / (S.part === 'sprint' ? 200 : 121); if (e.key === 'ArrowRight') setT(S.t + stp * (e.shiftKey ? 10 : 1)); if (e.key === 'ArrowLeft') setT(S.t - stp * (e.shiftKey ? 10 : 1)); });
window.addEventListener('resize', () => { if (S.steps) draw(); });
window.addEventListener('hashchange', () => { const m = location.hash.match(/^#(sprint|knee|relate)-(\d+)$/); if (m && (m[1] !== S.part || +m[2] - 1 !== S.step)) go(m[1], Math.max(0, +m[2] - 1)); });

(async () => {
  S.data = await (await fetch('data/knee.json')).json();
  const m = location.hash.match(/^#(sprint|knee|relate)-(\d+)$/);
  if (m) { S.part = m[1]; S.K = knee(S.data, S.fc); S.step = Math.min(PARTS[m[1]][1]().length - 1, Math.max(0, +m[2] - 1)); }
  render();
})();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
