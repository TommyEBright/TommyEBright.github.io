// Force to Motion v2: force -> bodyweight -> net force -> acceleration -> velocity -> displacement -> phases -> jump height.
// Both jumps: bodyweight from the still period before the jump, then forward integration (trapezoid rule) from the
// start of movement, where the person is still, so velocity and displacement are zero. This matches Force Analysis.
const g = 9.81;
const $ = (id) => document.getElementById(id);
const f = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '-');
const sg = (x, d = 0) => (x > 0 ? '+' : x < 0 ? '&minus;' : '') + Math.abs(x).toFixed(d);
const S = { j: 'cmj', step: 0, i: 0, D: {}, C: null };

function compute(D, bwScale = 1) {
  const F = D.F, n = F.length, fs = D.fs, dt = 1 / fs, [w0, w1] = D.weigh;
  let sum = 0; for (let k = w0; k < w1; k++) sum += F[k];
  const BW0 = sum / (w1 - w0); let sq = 0; for (let k = w0; k < w1; k++) sq += (F[k] - BW0) ** 2;
  const BW = BW0 * bwScale, sd = Math.sqrt(sq / (w1 - w0)), m = BW / g;
  const Fn = F.map((x) => x - BW), a = Fn.map((x) => x / m), v = new Array(n).fill(0), s = new Array(n).fill(0);
  for (let k = D.onset + 1; k < n; k++) { v[k] = v[k - 1] + 0.5 * (a[k - 1] + a[k]) * dt; s[k] = s[k - 1] + 0.5 * (v[k - 1] + v[k]) * dt; }
  const { onset, TO, LD } = D;
  let pk = -1, z0 = -1;
  if (D.jump === 'cmj') { pk = onset; for (let k = onset; k < TO; k++) if (v[k] < v[pk]) pk = k; z0 = pk; while (z0 < TO && v[z0] < 0) z0++; }
  const push = D.jump === 'cmj' ? z0 : onset;
  let sTop = TO; for (let k = TO; k < LD; k++) if (s[k] > s[sTop]) sTop = k;
  let fl = 0; for (let k = TO + 20; k < LD - 20; k++) fl += a[k]; fl /= (LD - TO - 40);
  let vMinPre = 0; for (let k = onset; k < TO; k++) { if (F[k] > BW + 5 * sd) break; vMinPre = Math.min(vMinPre, v[k]); }
  const vTO = v[TO], tf = (LD - TO) / fs;
  return { F, Fn, a, v, s, n, fs, dt, BW, sd, m, w0, w1, onset, TO, LD, pk, z0, push, sTop, vTO, h: vTO * vTO / (2 * g), tf, hFT: g * tf * tf / 8, flA: fl, vMinPre, end: Math.min(n - 1, LD + 100) };
}

const SER = {
  F: { lab: 'Force', u: 'N', col: '#1d4ed8', d: 0 },
  Fn: { lab: 'Net force', u: 'N', col: '#7c3aed', d: 0 },
  a: { lab: 'Acceleration', u: 'm/s²', col: '#ea580c', d: 2 },
  v: { lab: 'Velocity', u: 'm/s', col: '#0f766e', d: 2 },
  s: { lab: 'Displacement', u: 'm', col: '#be185d', d: 3 }
};
const PH = { unweighting: ['Unweighting', 'rgba(59,130,246,.14)'], braking: ['Braking', 'rgba(220,38,38,.12)'], propulsion: ['Propulsion', 'rgba(22,163,74,.14)'], flight: ['Flight', 'rgba(100,116,139,.12)'] };
function phases(C) {
  const L = S.j === 'cmj' ? [['unweighting', C.onset, C.pk], ['braking', C.pk, C.z0], ['propulsion', C.z0, C.TO]] : [['propulsion', C.onset, C.TO]];
  return L.concat([['flight', C.TO, C.LD]]);
}
function phaseAt(C, i) { for (const [k, a, b] of phases(C)) if (i >= a && i < b) return k; return i < C.onset ? 'still' : 'landing'; }
const pm = (a, b, d) => sg(a, d) + (b < 0 ? ' &minus; ' : ' + ') + Math.abs(b).toFixed(d); // a + b with the sign of b written once
const t = (i) => (i / S.C.fs).toFixed(3);

// ---------- the steps ----------
function eq(h) { return '<div class="eqn">' + h + '</div>'; }
function box(cls, title, h) { return '<div class="box ' + cls + '"><h3>' + title + '</h3>' + h + '</div>'; }
function stuck(hint, more) { return '<details class="stuck"><summary>If you&rsquo;re stuck</summary><div>' + hint + (more ? '<details class="stuck"><summary>Still stuck? Show me with this jump</summary><div>' + more + '</div></details>' : '') + '</div></details>'; }

function STEPS() {
  const C = S.C, cmj = S.j === 'cmj', cm = (x) => f(x * 100, 1) + ' cm';
  const C1 = compute(S.D[S.j], 1.01), dh = (C1.h - C.h) * 100;
  const iPeakF = (() => { let k = C.onset; for (let q = C.onset; q < C.TO; q++) if (C.F[q] > C.F[k]) k = q; return k; })();
  return [
    { title: 'What the force platform measures', panels: ['F'], at: iPeakF,
      body: '<p class="big">The platform measures how hard the ground pushes up on the jumper (the ground reaction force, <var>F</var>, in newtons).</p>'
        + box('look', 'What to look for', '<ul class="key"><li>Standing still: force equals bodyweight (about ' + f(C.BW) + ' N here).</li><li>Force <strong>above</strong> bodyweight: the body is pushed upwards.</li><li>Force <strong>below</strong> bodyweight: gravity wins and the body speeds up downwards.</li><li>Force is <strong>zero</strong>: nobody is touching the plate, so they are in the air.</li></ul>' + (cmj ? '<p>Here the force dips below bodyweight first (the dip), then rises well above it (the push).</p>' : '<p>Here the force sits at bodyweight while they hold the squat, then rises straight away (no dip).</p>'))
        + stuck('<p>Think of standing on bathroom scales. Stand still and they read your weight. Drop quickly and the reading falls for a moment. Push up hard and it shoots up. Jump off and it reads zero.</p>',
          cmj ? '<p>Move the slider to the start of the dip. To start moving down, the legs &ldquo;let go&rdquo;, so the ground pushes up with less than bodyweight (lowest here ' + f(Math.min(...C.F.slice(C.onset, C.pk + 1))) + ' N). Force only climbs above bodyweight when the body has to slow that fall and then push up (highest here ' + f(C.F[iPeakF]) + ' N).</p>' : '<p>Move the slider along the squat hold. Force stays close to bodyweight (' + f(C.BW) + ' N) because nothing is moving. Then the push starts and force rises to ' + f(C.F[iPeakF]) + ' N. In the air it is 0 N.</p>'),
      q: { q: 'The force reads 0 N. What is the jumper doing?', o: ['Standing still', 'In the air', 'Landing'], a: 1, why: 'Zero force means nothing is touching the plate, so they are in the air.' },
      read: (i) => 't = ' + t(i) + ' s &nbsp; <strong>F = ' + f(C.F[i]) + ' N</strong> &nbsp; ' + (C.F[i] < C.BW * 0.05 ? '(in the air)' : Math.abs(C.F[i] - C.BW) < 4 * C.sd + 5 ? '(about bodyweight)' : C.F[i] > C.BW ? '(above bodyweight)' : '(below bodyweight)') },

    { title: 'Weigh the person', panels: ['F'], weigh: true, bw: true, at: Math.round((C.w0 + C.w1) / 2),
      body: '<p class="big">Bodyweight (<var>W</var>) is the average force while the person is completely still ' + (cmj ? 'before the jump' : 'in the squat before the push') + ' (the grey band).</p>'
        + box('eq', 'The equations', eq('<var>W</var> = average force while still') + eq('<var>m</var> = <var>W</var> &divide; <var>g</var>') + '<ul class="key"><li><var>W</var> bodyweight (N)</li><li><var>m</var> mass (kg)</li><li><var>g</var> = 9.81 m/s&sup2;</li></ul>')
        + stuck('<p>We need bodyweight because part of the force is just holding the body up. Only the extra force (or the missing force) moves the body. The person must be completely still, or the force wobbles and the average is less trustworthy.</p>' + (cmj ? '' : '<p>Why weigh in a squat? If nothing is moving, force equals weight in any position.</p>'),
          '<div class="calc2">W = ' + f(C.BW, 1) + ' N &nbsp; m = ' + f(C.BW, 1) + ' &divide; 9.81 = ' + f(C.m, 1) + ' kg</div><p>This really matters. Getting bodyweight wrong by just 1% (' + f(C.BW * 0.01, 1) + ' N) changes this jump height by ' + f(Math.abs(dh), 1) + ' cm, because the error is added in at every sample of the jump.</p>'),
      q: { q: 'The person sways during the weighing. What is the problem?', o: ['Bodyweight is less accurate', 'Nothing, it averages out', 'The jump will be higher'], a: 0, why: 'Swaying makes the force move above and below weight, so the average is less trustworthy, and every later step uses it.' },
      read: () => 'Weighing ' + t(C.w0) + ' to ' + t(C.w1) + ' s<div class="calc">W = <b>' + f(C.BW, 1) + ' N</b> &nbsp; m = ' + f(C.BW, 1) + ' &divide; 9.81 = <b>' + f(C.m, 1) + ' kg</b></div>' },

    { title: 'Net force', panels: ['F', 'Fn'], bw: true, at: iPeakF,
      body: '<p class="big">Take bodyweight off every sample. What is left (the net force) is the part that actually changes how the body moves.</p>'
        + box('eq', 'The equation', eq('<var>F</var><sub>net</sub> = <var>F</var> &minus; <var>W</var>') + '<ul class="key"><li>Above zero: net force is upwards.</li><li>Below zero: net force is downwards.</li><li>In the air: <var>F</var><sub>net</sub> = 0 &minus; <var>W</var> (only gravity acts).</li></ul>')
        + stuck('<p>Picture a tug of war. The ground pulls up with <var>F</var> and gravity pulls down with <var>W</var>. Net force tells you who is winning and by how much.</p>',
          '<div class="calc2">Biggest push: F<sub>net</sub> = ' + f(C.F[iPeakF]) + ' &minus; ' + f(C.BW) + ' = ' + f(C.Fn[iPeakF]) + ' N (upwards)</div><div class="calc2">In the air: F<sub>net</sub> = 0 &minus; ' + f(C.BW) + ' = &minus;' + f(C.BW) + ' N (downwards)</div>'),
      q: { q: 'Force is 900 N and bodyweight is 700 N. What is the net force?', o: ['+200 N', '+1600 N', '&minus;200 N'], a: 0, why: '900 &minus; 700 = +200 N, upwards.' },
      read: (i) => 't = ' + t(i) + ' s<div class="calc">F<sub>net</sub> = ' + f(C.F[i]) + ' &minus; ' + f(C.BW) + ' = <b>' + sg(C.Fn[i]) + ' N</b></div>' },

    { title: 'Acceleration', panels: ['Fn', 'a'], at: iPeakF,
      body: '<p class="big">Newton&rsquo;s second law: divide net force by mass. The shape stays the same, only the units change.</p>'
        + box('eq', 'The equation', eq('<var>a</var> = <var>F</var><sub>net</sub> &divide; <var>m</var>') + '<ul class="key"><li><var>a</var> acceleration (m/s&sup2;)</li><li><var>m</var> = ' + f(C.m, 1) + ' kg for this jumper</li></ul>')
        + stuck('<p>A bigger push on the same person gives a bigger acceleration. The same push on a heavier person gives a smaller one.</p>',
          '<p>A good check: in the air, <var>F</var> = 0, so <var>a</var> = &minus;<var>W</var> &divide; <var>m</var> = &minus;<var>g</var> = &minus;9.81 m/s&sup2;. On this jump the average in the air is ' + f(C.flA, 2) + ' m/s&sup2;, so bodyweight and mass are right.</p>'),
      q: { q: 'What should acceleration be while the jumper is in the air?', o: ['0 m/s&sup2;', 'About &minus;9.81 m/s&sup2;', 'About +9.81 m/s&sup2;'], a: 1, why: 'Only gravity acts in the air, so the body accelerates downwards at 9.81 m/s&sup2;.' },
      read: (i) => 't = ' + t(i) + ' s<div class="calc">a = ' + sg(C.Fn[i]) + ' &divide; ' + f(C.m, 1) + ' = <b>' + sg(C.a[i], 2) + ' m/s&sup2;</b></div>' },

    { title: 'Velocity', panels: ['a', 'v'], area: 'a', at: C.TO,
      body: '<p class="big">Velocity is the area under the acceleration curve, added up from the start of movement, when the person was still (velocity = 0).</p>'
        + box('look', 'What to look for', '<p>Move the slider. Green area (above zero) makes velocity go up. Red area (below zero) makes it go down. The velocity at the cursor is all the area so far.</p>')
        + box('eq', 'The equation (one sample at a time)', eq('<var>v</var><sub>new</sub> = <var>v</var><sub>old</sub> + &frac12;(<var>a</var><sub>old</sub> + <var>a</var><sub>new</sub>) &times; &Delta;<var>t</var>') + '<ul class="key"><li><var>v</var> velocity (m/s), up is positive</li><li>&Delta;<var>t</var> = 1 &divide; ' + C.fs + ' = 0.001 s</li></ul>')
        + stuck('<p>Velocity changes by <em>acceleration &times; time</em>. Work that out for every 0.001 s and keep a running total. That running total is called integration, and it is the same as the area under the curve.</p>',
          '<p>Each thin strip under the curve is a trapezoid, so we use the average of its two sides, &frac12;(<var>a</var><sub>old</sub> + <var>a</var><sub>new</sub>), times its width, &Delta;<var>t</var>. The readout under the graph shows this sum for the sample at the cursor.</p><p>The total starts at zero at the start of movement, because the person was still until then. Negative velocity means moving down, positive means moving up. At take-off it is ' + f(C.vTO, 2) + ' m/s.</p>'),
      q: { q: 'Acceleration has been below zero since the jumper started moving. What is velocity doing?', o: ['Getting more negative (moving down faster)', 'Getting more positive', 'Staying at zero'], a: 0, why: 'Adding negative area makes the running total more negative, so they move down faster.' },
      read: (i) => { const k = Math.max(1, i); return 't = ' + t(k) + ' s<div class="calc">v = ' + sg(C.v[k - 1], 3) + ' + &frac12;(' + pm(C.a[k - 1], C.a[k], 2) + ') &times; 0.001 = <b>' + sg(C.v[k], 3) + ' m/s</b></div>'; } },

    { title: 'Displacement', panels: ['v', 's'], area: 'v', at: cmj ? C.z0 : C.TO,
      body: '<p class="big">Same trick, one level up. Displacement is the area under the velocity curve: how far the centre of mass has moved up or down from where it started.</p>'
        + box('look', 'What to look for', cmj ? '<p>Zero is standing tall. Where velocity crosses zero, displacement is at its lowest point, the bottom of the dip (' + cm(C.s[C.z0]) + ' here).</p>' : '<p>Zero is the starting squat. The centre of mass rises ' + cm(C.s[C.TO] - C.s[C.onset]) + ' from the start of the push to take-off (the push-off distance).</p>')
        + box('eq', 'The equation', eq('<var>s</var><sub>new</sub> = <var>s</var><sub>old</sub> + &frac12;(<var>v</var><sub>old</sub> + <var>v</var><sub>new</sub>) &times; &Delta;<var>t</var>'))
        + stuck('<p>Velocity tells you how quickly position changes. So keep a running total of <em>velocity &times; time</em>, exactly as in the last step.</p>',
          '<ul class="key"><li>Velocity negative: displacement goes down.</li><li>Velocity zero: lowest (or highest) point.</li><li>Velocity positive: displacement goes up.</li></ul><p>Push-off distance here: ' + (cmj ? 'lowest point to take-off = ' + cm(C.s[C.TO] - C.s[C.z0]) : 'start of push to take-off = ' + cm(C.s[C.TO] - C.s[C.onset])) + '. In a fair CMJ vs SJ comparison this should be similar in both jumps.</p>'),
      q: { q: 'Velocity rises from negative to zero. What is displacement doing at that moment?', o: ['It is at its lowest point', 'It is at its highest point', 'It is zero'], a: 0, why: 'Up to then the body was moving down. At zero velocity it stops and turns around, so that is the lowest point.' },
      read: (i) => { const k = Math.max(1, i); return 't = ' + t(k) + ' s<div class="calc">s = ' + sg(C.s[k - 1], 4) + ' + &frac12;(' + pm(C.v[k - 1], C.v[k], 3) + ') &times; 0.001 = <b>' + sg(C.s[k], 4) + ' m</b> (' + sg(C.s[k] * 100, 1) + ' cm)</div>'; } },

    { title: 'Find the phases', panels: ['F', 'v'], phases: true, bw: true, at: cmj ? C.z0 : C.onset,
      body: '<p class="big">The velocity curve splits the jump into phases, because each phase starts and ends at a clear point on it.</p>'
        + '<table class="sum"><thead><tr><th>Phase</th><th>From</th><th>To</th><th>Here</th></tr></thead><tbody>'
        + (cmj ? '<tr><td>Unweighting</td><td>Start of movement</td><td>Peak downward velocity</td><td>' + f((C.pk - C.onset) / C.fs, 3) + ' s</td></tr><tr><td>Braking</td><td>Peak downward velocity</td><td>Zero velocity (lowest point)</td><td>' + f((C.z0 - C.pk) / C.fs, 3) + ' s</td></tr><tr><td>Propulsion</td><td>Zero velocity</td><td>Take-off</td><td>' + f((C.TO - C.z0) / C.fs, 3) + ' s</td></tr>'
          : '<tr><td>Propulsion</td><td>Start of the push</td><td>Take-off</td><td>' + f((C.TO - C.onset) / C.fs, 3) + ' s</td></tr>')
        + '<tr><td>Flight</td><td>Take-off</td><td>Landing</td><td>' + f(C.tf, 3) + ' s</td></tr></tbody></table>'
        + (cmj ? '' : '<p>A squat jump has no unweighting or braking, because it starts from a still squat with no dip.</p>')
        + stuck(cmj ? '<ul class="key"><li><strong>Unweighting:</strong> moving down and speeding up.</li><li><strong>Braking:</strong> still moving down, but slowing down.</li><li><strong>Propulsion:</strong> moving up.</li><li><strong>Flight:</strong> in the air.</li></ul>' : '<ul class="key"><li><strong>Propulsion:</strong> moving up from the still squat.</li><li><strong>Flight:</strong> in the air.</li></ul>',
          '<ul class="key"><li><strong>Start of movement:</strong> the first moment force moves away from bodyweight by more than 5 standard deviations of the weighing, then 30 ms earlier (Owen et al., 2014). Here ' + t(C.onset) + ' s.</li>' + (cmj ? '<li><strong>Peak downward velocity:</strong> the most negative velocity, ' + f(C.v[C.pk], 2) + ' m/s at ' + t(C.pk) + ' s.</li><li><strong>Zero velocity:</strong> where velocity climbs back to zero, at ' + t(C.z0) + ' s.</li>' : '') + '<li><strong>Take-off:</strong> force drops below a small threshold (' + f(S.D[S.j].thr) + ' N), at ' + t(C.TO) + ' s.</li><li><strong>Landing:</strong> force rises above it again, at ' + t(C.LD) + ' s.</li></ul>' + (cmj ? '' : '<p>Check it really was a squat jump: velocity should not go below zero before the push. The lowest here is ' + f(C.vMinPre, 3) + ' m/s, so there was no dip.</p>')),
      q: cmj ? { q: 'Which point ends braking and starts propulsion?', o: ['Peak downward velocity', 'Zero velocity (the lowest point)', 'Take-off'], a: 1, why: 'Braking slows the downward movement until velocity reaches zero. From there the body moves up, which is propulsion.' }
        : { q: 'Why does a squat jump have no braking phase?', o: ['It starts from still, with no downward movement to slow', 'The force is too low', 'The plate cannot measure it'], a: 0, why: 'Braking means slowing a downward movement. A true squat jump has none.' },
      read: (i) => { const p = phaseAt(C, i); return 't = ' + t(i) + ' s &nbsp; v = ' + sg(C.v[i], 2) + ' m/s &nbsp; <strong>' + (PH[p] ? PH[p][0] : p === 'still' ? 'Still (before the jump)' : 'Landing') + '</strong>'; } },

    { title: 'Jump height', panels: ['v', 's'], events: true, at: C.TO,
      body: '<p class="big">In the air only gravity acts, so jump height depends only on how fast the centre of mass is moving upwards at take-off.</p>'
        + box('eq', 'The equation', eq('<var>h</var> = <var>v</var><sub>TO</sub>&sup2; &divide; (2 &times; <var>g</var>)') + '<ul class="key"><li><var>v</var><sub>TO</sub> take-off velocity (m/s)</li><li><var>h</var> jump height (m), the rise of the centre of mass after take-off</li></ul>')
        + '<div class="calc2" style="border-color:#bbf7d0">h = ' + f(C.vTO, 3) + '&sup2; &divide; (2 &times; 9.81) = <b>' + cm(C.h) + '</b></div>'
        + stuck('<p>Throw a ball up faster and it goes higher. A jump is the same. Read the velocity at take-off, square it, and divide by 19.62.</p>',
          '<p>You can also get jump height from flight time: <var>h</var> = <var>g</var> &times; <var>t</var>&sup2; &divide; 8 = 9.81 &times; ' + f(C.tf, 3) + '&sup2; &divide; 8 = ' + cm(C.hFT) + '. That assumes you land in exactly the position you took off in. Landing with bent knees or ankles makes the flight longer, so it usually comes out higher. Take-off velocity is the better method, and the one to use in your lab report.</p><p>Check with displacement: the centre of mass rises ' + cm(C.s[C.sTop] - C.s[C.TO]) + ' after take-off, the same as above (within rounding).</p>'),
      q: { q: 'Take-off velocity is 2.5 m/s. Jump height is about&hellip;', o: ['12.7 cm', '31.9 cm', '63.7 cm'], a: 1, why: '2.5&sup2; &divide; 19.62 = 0.319 m = 31.9 cm.' },
      read: (i) => 't = ' + t(i) + ' s &nbsp; v = ' + sg(C.v[i], 3) + ' m/s &nbsp; s = ' + sg(C.s[i] * 100, 1) + ' cm' + (i === C.TO ? ' &nbsp; <strong>(take-off)</strong>' : ''),
      extra: '<p style="margin-top:1rem">You now have every step your lab report method needs.</p><a class="btn" href="../force-analyser/">Analyse your own jump in Force Analysis &rarr;</a>' }
  ];
}

// ---------- drawing ----------
function nice(r, k) { const raw = r / k, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; }
let G = null; // geometry for pointer mapping
function draw() {
  const cv = $('cv'), C = S.C, st = S.steps[S.step], dpr = window.devicePixelRatio || 1;
  const W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  x.font = '12px system-ui, sans-serif';
  const L = 64, R = 14, T = 22, B = 34, gap = 22, P = st.panels, ph = (H - T - B - gap * (P.length - 1)) / P.length;
  const i0 = 0, i1 = C.end, X = (i) => L + (i - i0) / (i1 - i0) * (W - L - R);
  G = { X, L, R, W, i0, i1 };
  // phase shading across all panels
  if (st.phases) for (const [k, a, b] of phases(C)) { x.fillStyle = PH[k][1]; x.fillRect(X(a), T, X(b) - X(a), H - T - B); x.fillStyle = '#334155'; x.font = '600 11px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(PH[k][0], (X(a) + X(b)) / 2, T - 7); }
  if (st.weigh) { x.fillStyle = 'rgba(100,116,139,.18)'; x.fillRect(X(C.w0), T, X(C.w1) - X(C.w0), ph); x.fillStyle = '#334155'; x.font = '600 11px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText('Weighing (still)', (X(C.w0) + X(C.w1)) / 2, T - 7); }
  P.forEach((key, pi) => {
    const sr = SER[key], y0 = T + pi * (ph + gap), arr = C[key];
    let lo = 0, hi = 0; for (let i = i0; i <= i1; i++) { lo = Math.min(lo, arr[i]); hi = Math.max(hi, arr[i]); }
    if (key === 'F' && st.bw) hi = Math.max(hi, C.BW);
    const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
    const Y = (v) => y0 + (hi - v) / (hi - lo) * ph;
    // grid
    const stp = nice(hi - lo, 4); x.textAlign = 'right'; x.font = '11px system-ui, sans-serif';
    for (let v = Math.ceil(lo / stp) * stp; v <= hi; v += stp) { x.strokeStyle = Math.abs(v) < stp / 1e6 ? '#64748b' : '#e5e7eb'; x.lineWidth = 1; x.beginPath(); x.moveTo(L, Y(v)); x.lineTo(W - R, Y(v)); x.stroke(); x.fillStyle = '#64748b'; x.fillText(+v.toFixed(6) + '', L - 6, Y(v) + 4); }
    // area under the input curve, from the start of the still period to the cursor
    if (st.area === key) {
      for (let i = C.onset + 1; i <= Math.min(S.i, i1); i++) { x.fillStyle = arr[i] >= 0 ? 'rgba(22,163,74,.35)' : 'rgba(220,38,38,.3)'; x.fillRect(X(i - 1), Math.min(Y(0), Y(arr[i])), X(i) - X(i - 1) + 0.6, Math.abs(Y(arr[i]) - Y(0))); }
    }
    if (key === 'F' && st.bw) { x.setLineDash([6, 4]); x.strokeStyle = '#475569'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(L, Y(C.BW)); x.lineTo(W - R, Y(C.BW)); x.stroke(); x.setLineDash([]); x.fillStyle = '#475569'; x.textAlign = 'right'; x.fillText('bodyweight ' + f(C.BW) + ' N', W - R - 4, Y(C.BW) - 14); }
    // curve
    x.strokeStyle = sr.col; x.lineWidth = 2; x.beginPath();
    for (let i = i0; i <= i1; i++) { const px = X(i), py = Y(arr[i]); i === i0 ? x.moveTo(px, py) : x.lineTo(px, py); } x.stroke();
    // label
    x.fillStyle = sr.col; x.font = '700 12px system-ui, sans-serif'; x.textAlign = 'left'; x.fillText(sr.lab + ' (' + sr.u + ')', L + 6, y0 + 14);
    // cursor dot
    x.fillStyle = sr.col; x.beginPath(); x.arc(X(S.i), Y(arr[S.i]), 4.5, 0, 7); x.fill();
    // event lines
    if (st.phases || st.events) {
      const ev = st.events ? [[C.TO, 'take-off'], [C.LD, 'landing']] : [];
      x.setLineDash([3, 3]); x.strokeStyle = '#94a3b8'; ev.forEach(([e]) => { x.beginPath(); x.moveTo(X(e), y0); x.lineTo(X(e), y0 + ph); x.stroke(); }); x.setLineDash([]);
      if (pi === 0) { x.fillStyle = '#334155'; x.font = '600 11px system-ui, sans-serif'; x.textAlign = 'center'; ev.forEach(([e, n]) => x.fillText(n, X(e), T - 7)); }
    }
  });
  // time axis
  x.fillStyle = '#64748b'; x.font = '11px system-ui, sans-serif'; x.textAlign = 'center';
  const ts = nice((i1 - i0) / C.fs, 6);
  for (let s = 0; s <= i1 / C.fs; s += ts) x.fillText(+s.toFixed(3) + '', X(s * C.fs), H - B + 16);
  x.fillText('Time (s)', (L + W - R) / 2, H - 4);
  // cursor line
  x.strokeStyle = '#0f172a'; x.lineWidth = 1; x.beginPath(); x.moveTo(X(S.i), T); x.lineTo(X(S.i), H - B); x.stroke();
}

// ---------- page ----------
function render(keepI) {
  const steps = S.steps = STEPS(), st = steps[S.step];
  if (!keepI) S.i = st.at;
  $('progress').innerHTML = steps.map((s, k) => '<button type="button" data-s="' + k + '" class="' + (k === S.step ? 'cur' : k < S.step ? 'done' : '') + '">' + (k + 1) + '. ' + s.title + '</button>').join('');
  $('stepCount').textContent = 'Step ' + (S.step + 1) + ' of ' + steps.length + ' · ' + S.D[S.j].name;
  $('stepTitle').textContent = st.title;
  const q = st.q;
  $('stepBody').innerHTML = st.body + '<div class="quiz"><p class="q">Quick check: ' + q.q + '</p><div class="opts">' + q.o.map((o, k) => '<button type="button" data-o="' + k + '">' + o + '</button>').join('') + '</div><p class="fb" hidden></p></div>' + (st.extra || '');
  $('stepBody').querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
    const k = +b.dataset.o, fb = $('stepBody').querySelector('.fb');
    $('stepBody').querySelectorAll('[data-o]').forEach((o) => o.classList.remove('right', 'wrong'));
    b.classList.add(k === q.a ? 'right' : 'wrong'); fb.hidden = false; fb.innerHTML = (k === q.a ? '<strong>Yes.</strong> ' : '<strong>Not quite.</strong> ') + q.why;
  }));
  $('back').disabled = S.step === 0; $('next').disabled = S.step === steps.length - 1;
  document.querySelectorAll('.jbtn').forEach((b) => b.setAttribute('aria-selected', b.dataset.j === S.j));
  const sl = $('t'); sl.max = S.C.end; sl.value = S.i;
  history.replaceState(null, '', '#' + S.j + '-' + (S.step + 1));
  update();
}
function update() { $('readout').innerHTML = S.steps[S.step].read(S.i); draw(); }
function setI(i) { S.i = Math.max(1, Math.min(S.C.end, Math.round(i))); $('t').value = S.i; update(); }

async function load(j) {
  if (!S.D[j]) S.D[j] = await (await fetch('data/' + j + '.json')).json();
  S.j = j; S.C = compute(S.D[j]);
}
$('progress').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) { S.step = +b.dataset.s; render(); } });
$('back').addEventListener('click', () => { if (S.step > 0) { S.step--; render(); } });
$('next').addEventListener('click', () => { S.step++; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
document.querySelectorAll('.jbtn').forEach((b) => b.addEventListener('click', async () => { await load(b.dataset.j); render(); }));
$('t').addEventListener('input', function () { setI(+this.value); });
const cv = $('cv');
function fromPointer(e) { if (!G) return; const r = cv.getBoundingClientRect(), px = e.clientX - r.left; setI(G.i0 + (px - G.L) / (G.W - G.L - G.R) * (G.i1 - G.i0)); }
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); fromPointer(e); });
cv.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') fromPointer(e); });
document.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; if (e.key === 'ArrowRight') setI(S.i + (e.shiftKey ? 50 : 5)); if (e.key === 'ArrowLeft') setI(S.i - (e.shiftKey ? 50 : 5)); });
window.addEventListener('resize', () => { if (S.steps) draw(); });

(async () => {
  const m = location.hash.match(/^#(cmj|sj)-(\d+)$/);
  await load(m ? m[1] : 'cmj'); if (m) S.step = Math.min(7, Math.max(0, +m[2] - 1));
  render();
})();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
