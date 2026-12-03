// Force to Footprint: what the centre of pressure (COP) is, how a force plate works it out, why the start and end
// of a contact have to be thrown away, how excursion, path length and speed are measured, and how COP differs from
// the centre of mass. Real data: the standing foot in four kicks (Kistler 9286BA, 1000 Hz).
// The method matches COP Analysis: COP only while Fz > 20% of body weight (longest stretch), filtered at 15 Hz.
const $ = (id) => document.getElementById(id);
const f = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '–');
const sg = (x, d = 0) => (Number.isFinite(x) ? (x > 0 ? '+' : x < 0 ? '&minus;' : '') + Math.abs(x).toFixed(d) : '–');
const sgT = (x, d = 0) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(d); // for the canvas
const S = { step: 0, trial: 'laces', i: 0, thr: 20, cop: { x: 0.5, y: -6 }, play: true, t0: 0, D: null, P: {} };
const COL = { fz: '#1d4ed8', ap: '#0f766e', ml: '#d97706', cop: '#dc2626', com: '#7c3aed', bad: '#94a3b8', sensor: '#0f172a' };
const KC = { instep: '#1d4ed8', laces: '#dc2626', curler: '#059669', outside: '#9333ea' };
const PLATE = { a: 15, b: 25 }; // sensor positions from the plate centre (cm): side to side, front-back
const FOOTF = 600; // force for the standing example (N)

// ---------- processing (as in COP Analysis) ----------
function lowpass(x, fc, fs) {
  const n = x.length; if (n < 4) return x.slice();
  const wc = Math.tan(Math.PI * Math.min(fc / 0.802, fs * 0.45) / fs), k1 = Math.SQRT2 * wc, k2 = wc * wc;
  const a0 = k2 / (1 + k1 + k2), a1 = 2 * a0, a2 = a0, k3 = 2 * a0 / k2, b1 = -2 * a0 + k3, b2 = 1 - 2 * a0 - k3;
  const p = Math.min(n - 1, Math.round(fs * 0.1)), y = new Array(n + 2 * p);
  for (let i = 0; i < p; i++) { y[i] = 2 * x[0] - x[p - i]; y[n + p + i] = 2 * x[n - 1] - x[n - 2 - i]; }
  for (let i = 0; i < n; i++) y[p + i] = x[i];
  const pass = (v) => { const o = new Array(v.length); o[0] = v[0]; o[1] = v[1]; for (let i = 2; i < v.length; i++) o[i] = a0 * v[i] + a1 * v[i - 1] + a2 * v[i - 2] + b1 * o[i - 1] + b2 * o[i - 2]; return o; };
  let q = pass(y).reverse(); q = pass(q).reverse(); return q.slice(p, p + n);
}
function prep(key, thrPct) {
  const T = S.D.trials[key], bw = S.D.bw, n = T.Fz.length, fs = T.fs, t = T.Fz.map((_, i) => T.t0 + i / fs);
  // stance = the contact (force filtered at 50 Hz above 20 N) that holds the peak force, as in COP Analysis
  const Fz = lowpass(T.Fz, 50, fs); let im = 0; for (let i = 1; i < n; i++) if (Fz[i] > Fz[im]) im = i;
  let s = im; while (s > 0 && Fz[s - 1] > 20) s--; let e = im; while (e < n - 1 && Fz[e + 1] > 20) e++;
  const thr = thrPct / 100 * bw; let cs = -1, ce = -1, bs = -1, best = 0;
  for (let i = s; i <= e + 1; i++) { if (i <= e && Fz[i] > thr) { if (bs < 0) bs = i; } else if (bs >= 0) { if (i - bs > best) { best = i - bs; cs = bs; ce = i - 1; } bs = -1; } }
  const fa = lowpass(T.Ay.slice(cs, ce + 1), 15, fs), fm = lowpass(T.Ax.slice(cs, ce + 1), 15, fs);
  const apS = fa[fa.length - 1] - fa[0] >= 0 ? 1 : -1;
  const ap = new Array(n).fill(NaN), ml = new Array(n).fill(NaN), cum = new Array(n).fill(NaN);
  for (let k = 0; k < fa.length; k++) { ap[cs + k] = (fa[k] - fa[0]) * apS * 100; ml[cs + k] = (fm[k] - fm[0]) * apS * 100; }
  cum[cs] = 0; for (let i = cs + 1; i <= ce; i++) cum[i] = cum[i - 1] + Math.hypot(ap[i] - ap[i - 1], ml[i] - ml[i - 1]);
  const rng = (a) => { let lo = Infinity, hi = -Infinity; for (let i = cs; i <= ce; i++) { lo = Math.min(lo, a[i]); hi = Math.max(hi, a[i]); } return hi - lo; };
  // raw COP excursion at this threshold, unfiltered (to show the blow-up)
  let rlo = Infinity, rhi = -Infinity; for (let i = cs; i <= ce; i++) { rlo = Math.min(rlo, T.Ay[i]); rhi = Math.max(rhi, T.Ay[i]); }
  const dur = (ce - cs) / fs;
  return { T, n, fs, t, s, e, cs, ce, thr, ap, ml, cum, apS, exAP: rng(ap), exML: rng(ml), path: cum[ce], dur, speed: cum[ce] / dur, rawEx: (rhi - rlo) * 100, stance: (e - s) / fs, name: T.name };
}
const P = (key) => { const k = key + '|' + S.thr; return S.P[k] || (S.P[k] = prep(key, S.thr)); };

// ---------- the standing example: four sensors under a plate ----------
function sensors(x, y) { // x side to side, y front-back (cm from the plate centre); returns [front-left, front-right, back-left, back-right]
  return [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => ({ sx, sy, F: FOOTF / 4 * (1 + x * sx / PLATE.a) * (1 + y * sy / PLATE.b) }));
}

// ---------- the balance example: an inverted pendulum (Winter, 1995) ----------
const BAL = { h: 1.0, f: [[0.12, 0.9, 0], [0.31, 0.45, 1.3], [0.55, 0.22, 2.1]] }; // COM height (m); sway components [Hz, cm, phase]
function balance(tt) {
  let x = 0, a = 0; BAL.f.forEach(([hz, cm, ph]) => { const w = 2 * Math.PI * hz; x += cm * Math.sin(w * tt + ph); a += -cm * w * w * Math.sin(w * tt + ph); });
  return { com: x, cop: x - BAL.h / 9.81 * a }; // COP = COM - (h/g) x acceleration
}

// ---------- the steps ----------
const eq = (h) => '<div class="eqn">' + h + '</div>';
const box = (cls, title, h) => '<div class="box ' + cls + '"><h3>' + title + '</h3>' + h + '</div>';
const stuck = (hint, more) => '<details class="stuck"><summary>If you&rsquo;re stuck</summary><div>' + hint + (more ? '<details class="stuck"><summary>Still stuck? Show me the numbers</summary><div>' + more + '</div></details>' : '') + '</div></details>';
const tiles = (L) => '<div class="tiles">' + L.map(([a, b, c]) => '<div class="tile"' + (c ? ' style="border-top-color:' + c + '"' : '') + '><span>' + a + '</span><b>' + b + '</b></div>').join('') + '</div>';
const kSel = () => '<label>Kick <select id="kSel">' + Object.keys(S.D.trials).map((k) => '<option value="' + k + '"' + (k === S.trial ? ' selected' : '') + '>' + S.D.trials[k].name + '</option>').join('') + '</select></label>';
const scrub = () => '<label style="flex:1 1 14rem">Move through the contact <input type="range" id="scrub" min="0" max="' + (P(S.trial).n - 1) + '" value="' + S.i + '" style="width:100%"></label>';

const STEPS = [
  { key: 'what', title: 'What is the centre of pressure?', view: 'plate', tools: () => '<span>Drag the red dot on the foot.</span><button type="button" class="btn ghost" id="resetCop">Back to the heel</button>',
    body: () => '<p class="big">When you stand on one foot, the ground pushes up all over the sole. The <b>centre of pressure</b> (COP) is the <b>one point</b> where all of that push can be thought of as acting: its balance point.</p>'
      + box('look', 'What to look for', '<ul class="key"><li>Drag the dot towards the <b>toes</b>: the forefoot takes more of the load, and the front two sensors read more.</li><li>Drag it to the <b>outside</b> of the foot: the sensors on that side read more.</li><li>The <b>total</b> stays the same (' + FOOTF + ' N). Only <b>where</b> it acts changes.</li></ul>')
      + stuck('<p>Think of a see-saw. If two children sit at different places, there is one point where a single person could push up to hold the whole see-saw level. The COP is that point for the pressure under your foot.</p>', '<p>The COP is <b>not</b> the centre of mass. The centre of mass is inside the body (around the hips when standing). The COP is on the ground, under the foot, and it moves around to control where the centre of mass goes (step 6).</p>'),
    q: { q: 'You rock forwards onto your toes without lifting your heel. What happens to the COP?', o: ['It moves towards the toes', 'It stays under the ankle', 'It moves to the heel'], a: 0, why: 'More of the push now comes through the forefoot, so the balance point of the pressure moves forwards.' } },

  { key: 'how', title: 'How the plate works it out', view: 'plate', tools: () => '<span>Drag the red dot. Watch the sums.</span>',
    body: () => { const L = sensors(S.cop.x, S.cop.y), F = L.reduce((a, q) => a + q.F, 0), mx = L.reduce((a, q) => a + q.F * q.sy * PLATE.b, 0), my = L.reduce((a, q) => a + q.F * q.sx * PLATE.a, 0);
      return '<p class="big">A force plate has <b>four sensors</b>, one near each corner. Each one measures how much of the force goes through it. The COP is the <b>average position of the sensors, weighted by how much each one carries</b>.</p>'
      + box('eq', 'The equations', eq('COP<sub>front&ndash;back</sub> = &Sigma;(<var>F</var><sub>i</sub> &times; <var>y</var><sub>i</sub>) &divide; &Sigma;<var>F</var><sub>i</sub> = <var>M</var><sub>x</sub> &divide; <var>F</var><sub>z</sub>') + eq('COP<sub>side to side</sub> = &Sigma;(<var>F</var><sub>i</sub> &times; <var>x</var><sub>i</sub>) &divide; &Sigma;<var>F</var><sub>i</sub> = &minus;<var>M</var><sub>y</sub> &divide; <var>F</var><sub>z</sub>')
        + '<ul class="key"><li><var>F</var><sub>i</sub> the force on each sensor; <var>x</var><sub>i</sub>, <var>y</var><sub>i</sub> where that sensor is</li><li><var>F</var><sub>z</sub> the total vertical force</li><li><var>M</var> the <b>moment</b> (turning effect) of the force about the centre of the plate, in N&middot;m</li></ul>')
      + '<div class="calc2">front&ndash;back = ' + f(mx, 0) + ' N&middot;cm &divide; ' + f(F, 0) + ' N = <b>' + sg(mx / F, 1) + ' cm</b> from the plate centre</div>'
      + stuck('<p>Most of the force on the front sensors means the push is mostly at the front, so the weighted average is near the front. Dividing the moment by the force asks &ldquo;how far from the centre would all of this force have to act to give this much turning?&rdquo;</p>',
        '<p>Sensors here: ' + L.map((q) => (q.sy > 0 ? 'front' : 'back') + '-' + (q.sx < 0 ? 'left' : 'right') + ' ' + f(q.F, 0) + ' N').join(', ') + '. Front&ndash;back moment = ' + L.map((q) => f(q.F, 0) + ' &times; ' + sg(q.sy * PLATE.b, 0)).join(' + ') + ' = ' + f(mx, 0) + ' N&middot;cm.</p><p>BioWare does exactly this. In the real kicks used in this tool, its exported COP equals <var>M</var><sub>x</sub> &divide; <var>F</var><sub>z</sub> (and &minus;<var>M</var><sub>y</sub> &divide; <var>F</var><sub>z</sub>) at every sample. A real plate also corrects for the thickness of its top plate when there are horizontal forces; BioWare builds that into the moments it exports.</p>'); },
    q: { q: 'The two front sensors read 450 N and the two back sensors read 150 N. Where is the COP?', o: ['In the middle of the plate', 'Towards the front', 'Towards the back'], a: 1, why: 'Three quarters of the force goes through the front sensors, so the weighted average of their positions is towards the front.' } },

  { key: 'real', title: 'A real foot contact', view: 'time', tools: () => kSel() + scrub(),
    body: () => { const p = P(S.trial), i = S.i, T = p.T;
      return '<p class="big">This is the standing (support) foot during a kick, straight from the plate. Move through the contact and watch the COP on the foot.</p>'
        + box('look', 'What to look for', '<ul class="key"><li>The foot lands on the <b>heel</b>: force rises fast and the COP starts at the back.</li><li>The COP then <b>rolls forwards</b> towards the toes as the player moves over the foot.</li><li>Side to side, it drifts as the foot rolls in or out and the body turns into the kick.</li></ul>')
        + tiles([['Force', f(T.Fz[i], 0) + ' N', COL.fz], ['COP front&ndash;back', f(T.Ay[i] * 100, 1) + ' cm', COL.ap], ['COP side to side', f(T.Ax[i] * 100, 1) + ' cm', COL.ml]])
        + '<div class="calc2">COP<sub>front&ndash;back</sub> = M<sub>x</sub> &divide; F<sub>z</sub> = ' + f(T.Mx[i], 2) + ' &divide; ' + f(T.Fz[i], 1) + ' = <b>' + f(T.Mx[i] / T.Fz[i] * 100, 1) + ' cm</b></div>'
        + stuck('<p>These COP values are from the plate centre, as BioWare exports them. COP Analysis turns them into distances from where the foot first landed, so every trial starts at zero.</p>', '<p>Now move the slider right to the start and end of the contact. The COP lines shoot off the graph there. The next step explains why.</p>'); },
    q: { q: 'In a normal walking or kicking step, which way does the COP usually move?', o: ['Toes to heel', 'Heel to toes', 'It stays still'], a: 1, why: 'The foot lands heel first and rolls forwards onto the forefoot before toe-off, so the COP travels from heel to toes.' } },

  { key: 'wild', title: 'Why the start and end go wild', view: 'time', wild: true, tools: () => kSel() + '<label>Only use COP when force is above <input type="range" id="thr" min="1" max="40" step="1" value="' + S.thr + '"> <b id="thrOut">' + S.thr + '% BW</b></label>',
    body: () => { const p = P(S.trial);
      return '<p class="big">COP is a moment <b>divided by the force</b>. When the foot is just touching down or just leaving, the force is tiny, so a tiny bit of noise in the moment becomes a <b>huge</b> jump in the COP.</p>'
        + box('eq', 'Small force, big error', eq('error in COP = error in <var>M</var> &divide; <var>F</var><sub>z</sub>') + '<div class="calc2">0.5 N&middot;m of noise &divide; 600 N = 0.08 cm &nbsp; but &divide; 10 N = <b>5 cm</b></div>')
        + '<p>So COP is only used while the force is above a threshold. Move the slider and watch the <b>front&ndash;back range</b> of the raw COP.</p>'
        + tiles([['Threshold', f(p.thr, 0) + ' N', COL.fz], ['COP used for', f(p.dur * 1000, 0) + ' of ' + f(p.stance * 1000, 0) + ' ms', COL.ap], ['Front&ndash;back range', f(p.rawEx, 1) + ' cm', p.rawEx > 30 ? COL.cop : COL.ap]])
        + stuck('<p>A foot is about 25 to 30 cm long, so a COP that moves further than that cannot be real. Raise the threshold until the range stops shrinking and makes sense for a foot.</p>', '<p>COP Analysis uses <b>20% of body weight</b> (Bobbert and Schamhardt, 1990; Schmiedmayer and Kastner, 1999) and then keeps the longest stretch above it. On these kicks the front&ndash;back range was 28 to 45 cm at 5% (longer than a foot), but 23 to 27 cm from 20% upwards. After that, the COP is smoothed with a 15 Hz low-pass filter.</p>'); },
    q: { q: 'Why is COP thrown away just as the foot lands and leaves?', o: ['The foot is not on the plate', 'The force is tiny, so dividing by it blows small errors up', 'The plate is switched off'], a: 1, why: 'COP = moment ÷ force. With a force of only a few newtons, the smallest error in the moment makes the COP jump by centimetres.' } },

  { key: 'path', title: 'Measuring the path', view: 'path', tools: () => kSel() + scrub(),
    body: () => { const p = P(S.trial), i = Math.max(p.cs, Math.min(p.ce, S.i)), sofar = p.cum[i];
      return '<p class="big">With only the trustworthy part left (and smoothed), the COP draws a <b>path</b> under the foot. Three kinds of number describe it.</p>'
        + '<table class="sum"><thead><tr><th>Measure</th><th>What it is</th><th>This kick</th></tr></thead><tbody>'
        + '<tr><td>Front&ndash;back excursion</td><td>furthest forwards &minus; furthest back</td><td class="num">' + f(p.exAP, 1) + ' cm</td></tr>'
        + '<tr><td>Side-to-side excursion</td><td>furthest one side &minus; the other</td><td class="num">' + f(p.exML, 1) + ' cm</td></tr>'
        + '<tr><td>Path length</td><td>every little step of the path added up</td><td class="num">' + f(p.path, 1) + ' cm</td></tr>'
        + '<tr><td>Mean speed</td><td>path length &divide; time</td><td class="num">' + f(p.speed, 1) + ' cm/s</td></tr></tbody></table>'
        + box('eq', 'Path length, one step at a time', eq('path = &Sigma; &radic;(&Delta;front&ndash;back<sup>2</sup> + &Delta;side to side<sup>2</sup>)') + '<div class="calc2">so far: <b>' + f(sofar, 1) + ' cm</b> in ' + f((i - p.cs) / p.fs * 1000, 0) + ' ms</div>')
        + stuck('<p>Excursion only cares about the two ends of the range. Path length counts every wiggle, so it is always at least as big as the excursion. A wobbly, unsteady foot has a long path for its excursion.</p>', '<p>Mean speed = ' + f(p.path, 1) + ' cm &divide; ' + f(p.dur, 3) + ' s = ' + f(p.speed, 1) + ' cm/s. In balance tests, a slower, shorter COP path usually means steadier balance.</p>'); },
    q: { q: 'The COP goes 10 cm forwards, then 4 cm back. What are the excursion and path length?', o: ['10 cm and 14 cm', '6 cm and 14 cm', '10 cm and 6 cm'], a: 0, why: 'Excursion is the range (furthest forwards minus furthest back) = 10 cm. Path length adds every bit of travel: 10 + 4 = 14 cm.' } },

  { key: 'com', title: 'COP is not the centre of mass', view: 'balance', tools: () => '<button type="button" class="btn" id="playBtn">' + (S.play ? 'Pause' : 'Play') + '</button><span>Standing still on one leg, side view</span>',
    body: () => '<p class="big">Even standing &ldquo;still&rdquo;, the body sways. The <b style="color:' + COL.com + '">centre of mass</b> (COM) drifts slowly; the <b style="color:' + COL.cop + '">COP</b> moves <b>further and faster</b>, either side of it.</p>'
      + box('look', 'What to look for', '<ul class="key"><li>When the COM drifts forwards, the COP moves <b>ahead of it</b>, which pushes the body back.</li><li>The COP is how the ankle (and the rest of the body) <b>steers</b> the COM and keeps it over the foot.</li><li>So the COP always moves more than the COM.</li></ul>')
      + box('eq', 'The equation (inverted pendulum)', eq('COP = COM &minus; (<var>h</var> &divide; <var>g</var>) &times; <var>a</var><sub>COM</sub>') + '<ul class="key"><li><var>h</var> height of the COM (1.0 m here)</li><li><var>a</var><sub>COM</sub> forwards acceleration of the COM</li></ul>')
      + stuck('<p>Balance a broom upright on your hand. To stop it falling forwards, you move your hand further forwards than the top of the broom. Your hand is the COP; the broom&rsquo;s centre is the COM.</p>', '<p>This is a simple model (Winter, 1995): the body as a stiff pole pivoting at the ankle. The difference between COP and COM is what accelerates the COM. When COP and COM are at the same place, the COM is not accelerating.</p>'),
    q: { q: 'In quiet standing, which moves more?', o: ['The centre of mass', 'The centre of pressure', 'They move exactly together'], a: 1, why: 'The COP has to move past the COM to push it back, so it travels further and faster than the COM it controls.' } },

  { key: 'compare', title: 'Comparing conditions', view: 'compare', tools: () => '<span>All four kicks, from where the foot landed (toes up)</span>',
    body: () => { const ks = Object.keys(S.D.trials);
      return '<p class="big">Put the paths together and the differences between conditions jump out. These are four kick types by the same player.</p>'
        + '<table class="sum"><thead><tr><th>Kick</th><th>Stance</th><th>Front&ndash;back</th><th>Side to side</th><th>Path</th></tr></thead><tbody>'
        + ks.map((k) => { const p = P(k); return '<tr><td><span style="color:' + KC[k] + ';font-weight:700">&#9632;</span> ' + p.name + '</td><td class="num">' + f(p.stance * 1000, 0) + ' ms</td><td class="num">' + f(p.exAP, 1) + ' cm</td><td class="num">' + f(p.exML, 1) + ' cm</td><td class="num">' + f(p.path, 1) + ' cm</td></tr>'; }).join('') + '</tbody></table>'
        + '<p class="muted small">One trial of each, so these describe the differences rather than test them. With three to five trials per condition, COP Analysis gives a mean &plusmn; SD for each.</p>'
        + stuck('<p>Compare like with like: the same threshold, filter and starting point for every trial. A different set-up changes the numbers more than the kick does.</p>')
        + '<div class="cta"><p>That is every step behind the numbers. Analyse your own trials (kicks, cuts, landings or balance):</p><a class="btn" href="../cop-analyser/">Open COP Analysis &rarr;</a></div>'; },
    q: { q: 'Which measure would you use to show that one kick makes the foot roll much further forwards?', o: ['Front–back excursion', 'Side-to-side excursion', 'Peak vertical force'], a: 0, why: 'Front–back excursion is the range of the COP from heel to toe, so it shows how far the foot rolled forwards.' } },
];

// ---------- drawing helpers ----------
function nice(r, k) { const raw = r / k, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; }
function panel(x, R, o) {
  const L = R.x + 52, T = R.y + (o.title ? 20 : 6), Rt = R.x + R.w - 10, B = R.y + R.h - 30;
  let [x0, x1] = o.x, [y0, y1] = o.y;
  if (o.equal) { const sx = (Rt - L) / (x1 - x0), sy = (B - T) / (y1 - y0), s = Math.min(sx, sy), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; x0 = cx - (Rt - L) / s / 2; x1 = cx + (Rt - L) / s / 2; y0 = cy - (B - T) / s / 2; y1 = cy + (B - T) / s / 2; }
  const X = (v) => L + (v - x0) / (x1 - x0) * (Rt - L), Y = (v) => B - (v - y0) / (y1 - y0) * (B - T);
  x.save(); x.fillStyle = '#fff'; x.fillRect(L, T, Rt - L, B - T); x.font = '11px system-ui, sans-serif'; x.lineWidth = 1;
  const xs = nice(x1 - x0, Math.max(3, Math.round((Rt - L) / 90))), ys = nice(y1 - y0, Math.max(3, Math.round((B - T) / 45)));
  x.textAlign = 'center'; x.textBaseline = 'top';
  for (let v = Math.ceil(x0 / xs) * xs; v <= x1 + 1e-9; v += xs) { x.strokeStyle = '#e5e7eb'; x.beginPath(); x.moveTo(X(v), T); x.lineTo(X(v), B); x.stroke(); x.fillStyle = '#64748b'; x.fillText(+v.toFixed(4) + '', X(v), B + 4); }
  x.textAlign = 'right'; x.textBaseline = 'middle';
  for (let v = Math.ceil(y0 / ys) * ys; v <= y1 + 1e-9; v += ys) { x.strokeStyle = Math.abs(v) < ys / 1e6 ? '#94a3b8' : '#e5e7eb'; x.beginPath(); x.moveTo(L, Y(v)); x.lineTo(Rt, Y(v)); x.stroke(); x.fillStyle = '#64748b'; x.fillText(+v.toFixed(4) + '', L - 5, Y(v)); }
  x.strokeStyle = '#94a3b8'; x.strokeRect(L, T, Rt - L, B - T);
  x.fillStyle = '#334155'; x.font = '600 12px system-ui, sans-serif';
  if (o.xl) { x.textAlign = 'center'; x.textBaseline = 'bottom'; x.fillText(o.xl, (L + Rt) / 2, R.y + R.h); }
  if (o.yl) { x.save(); x.translate(R.x + 10, (T + B) / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.yl, 0, 0); x.restore(); }
  if (o.title) { x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText(o.title, L, R.y + 2); }
  x.restore();
  return { X, Y, L, T, R: Rt, B, x0, x1, y0, y1, tAt: (px) => x0 + (px - L) / (Rt - L) * (x1 - x0) };
}
function clip(x, Q) { x.save(); x.beginPath(); x.rect(Q.L, Q.T, Q.R - Q.L, Q.B - Q.T); x.clip(); }
function line(x, Q, xs, ys, col, w = 2, dash, a0 = 0, a1 = xs.length - 1) {
  clip(x, Q); x.strokeStyle = col; x.lineWidth = w; if (dash) x.setLineDash(dash); x.beginPath(); let on = false;
  for (let i = a0; i <= a1; i++) { const a = xs[i], b = ys[i]; if (!Number.isFinite(a) || !Number.isFinite(b)) { on = false; continue; } const px = Q.X(a), py = Q.Y(Math.max(Q.y0 - (Q.y1 - Q.y0), Math.min(Q.y1 + (Q.y1 - Q.y0), b))); if (on) x.lineTo(px, py); else x.moveTo(px, py); on = true; }
  x.stroke(); x.restore();
}
function dot(x, px, py, col, r = 5) { x.save(); x.fillStyle = col; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.stroke(); x.restore(); }
function text(x, s, px, py, col, o = {}) { x.save(); x.font = (o.bold === false ? '' : '600 ') + (o.size || 12) + 'px system-ui, sans-serif'; x.textAlign = o.align || 'center'; x.textBaseline = 'middle'; if (o.bg !== false) { const w = x.measureText(s).width + 8, bx = o.align === 'left' ? px - 4 : o.align === 'right' ? px - w + 4 : px - w / 2; x.fillStyle = 'rgba(255,255,255,.88)'; x.fillRect(bx, py - 9, w, 18); } x.fillStyle = col; x.fillText(s, px, py); x.restore(); }
// a right foot from above, toes up, heel at (0, 0), in cm
function foot(x, Q, ox, oy, col = '#cbd5e1', fill = 'rgba(241,245,249,.9)') {
  const pts = [[-3.2, 0.6], [-4.3, 4], [-4.6, 9], [-4.4, 14], [-4.9, 18], [-4.6, 21.5], [-3.2, 24.2], [-0.8, 25.6], [1.6, 25.2], [3.5, 23.4], [4.6, 20], [4.8, 16], [4.0, 11], [3.6, 6], [3.4, 2], [2.0, -0.2], [0, -0.8], [-2, -0.3]];
  x.save(); x.beginPath(); pts.forEach(([a, b], k) => { const px = Q.X(ox + a), py = Q.Y(oy + b); k ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath(); x.fillStyle = fill; x.fill(); x.strokeStyle = col; x.lineWidth = 2; x.stroke(); x.restore();
}

let G = null; // geometry for pointer mapping
function draw(ts) {
  const cv = $('cv'), st = STEPS[S.step], dpr = window.devicePixelRatio || 1;
  const W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  G = null;
  if (st.view === 'plate') drawPlate(x, W, H);
  if (st.view === 'time') drawTime(x, W, H, st);
  if (st.view === 'path') drawPath(x, W, H);
  if (st.view === 'balance') drawBalance(x, W, H, ts);
  if (st.view === 'compare') drawCompare(x, W, H);
}
function drawPlate(x, W, H) {
  const Q = panel(x, { x: 0, y: 0, w: W, h: H }, { x: [-PLATE.a - 8, PLATE.a + 8], y: [-PLATE.b - 6, PLATE.b + 6], equal: true, xl: 'Side to side (cm)', yl: 'Front–back (cm), toes up' });
  G = { kind: 'plate', Q };
  x.save(); x.fillStyle = '#e2e8f0'; x.strokeStyle = '#64748b'; x.lineWidth = 2; const pa = PLATE.a + 5, pb = PLATE.b + 5;
  x.fillRect(Q.X(-pa), Q.Y(pb), Q.X(pa) - Q.X(-pa), Q.Y(-pb) - Q.Y(pb)); x.strokeRect(Q.X(-pa), Q.Y(pb), Q.X(pa) - Q.X(-pa), Q.Y(-pb) - Q.Y(pb)); x.restore();
  text(x, 'force plate, from above', Q.X(0), Q.Y(pb) + 12, '#475569', { size: 11 });
  foot(x, Q, 0, -12.5, '#94a3b8', '#f8fafc');
  // pressure: a heel blob and a forefoot blob, shared so that their balance point is the COP
  const yh = -8.5, yf = 7.5, wF = Math.max(0, Math.min(1, (S.cop.y - yh) / (yf - yh))), cx = S.cop.x;
  [[yh, 1 - wF, 4.2], [yf, wF, 5.2]].forEach(([yy, w, r]) => { if (w < 0.02) return; const g = x.createRadialGradient(Q.X(cx), Q.Y(yy), 0, Q.X(cx), Q.Y(yy), (Q.X(r) - Q.X(0)) * (0.6 + w)); g.addColorStop(0, 'rgba(220,38,38,' + (0.15 + 0.55 * w) + ')'); g.addColorStop(1, 'rgba(220,38,38,0)'); x.fillStyle = g; x.beginPath(); x.arc(Q.X(cx), Q.Y(yy), (Q.X(r) - Q.X(0)) * (0.6 + w), 0, 7); x.fill(); });
  // sensors with bars
  const L = sensors(S.cop.x, S.cop.y), maxF = FOOTF / 2;
  L.forEach((q) => { const px = Q.X(q.sx * PLATE.a), py = Q.Y(q.sy * PLATE.b), bh = 60 * q.F / maxF;
    x.save(); x.fillStyle = COL.sensor; x.fillRect(px - 7, py - 7, 14, 14); x.fillStyle = 'rgba(29,78,216,.85)'; x.fillRect(px + (q.sx < 0 ? -26 : 14), py - bh / 2, 12, bh); x.restore();
    text(x, f(q.F, 0) + ' N', px + (q.sx < 0 ? -20 : 20), py + 40 * (q.sy > 0 ? -1 : 1), '#1d4ed8', { size: 12 }); });
  // the COP and the whole force
  x.save(); x.strokeStyle = 'rgba(220,38,38,.5)'; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(Q.X(-pa), Q.Y(S.cop.y)); x.lineTo(Q.X(pa), Q.Y(S.cop.y)); x.moveTo(Q.X(S.cop.x), Q.Y(-pb)); x.lineTo(Q.X(S.cop.x), Q.Y(pb)); x.stroke(); x.restore();
  dot(x, Q.X(S.cop.x), Q.Y(S.cop.y), COL.cop, 9);
  text(x, 'COP: ' + sgT(S.cop.x, 1) + ' cm side to side, ' + sgT(S.cop.y, 1) + ' cm front–back', Q.X(S.cop.x) + 14, Q.Y(S.cop.y) - 16, COL.cop, { align: 'left', size: 12 });
}
function drawTime(x, W, H, st) {
  const p = P(S.trial), T = p.T, wide = W > 640, side = wide ? Math.min(220, W * 0.28) : 0, gw = W - side - (side ? 8 : 0);
  const tx = p.t, tmin = tx[0], tmax = tx[p.n - 1];
  let fmax = 0; T.Fz.forEach((v) => { fmax = Math.max(fmax, v); });
  const Q1 = panel(x, { x: 0, y: 0, w: gw, h: H * 0.42 }, { x: [tmin, tmax], y: [0, fmax * 1.08], yl: 'Force (N)', title: 'Vertical force' });
  const cop = st.wild, ylim = cop ? [-45, 45] : [-30, 30];
  const Q2 = panel(x, { x: 0, y: H * 0.43, w: gw, h: H * 0.57 }, { x: [tmin, tmax], y: ylim, xl: 'Time from foot contact (s)', yl: 'COP (cm from plate centre)', title: 'Centre of pressure, as the plate exports it' });
  G = { kind: 'time', Q: Q2, Q1 };
  // valid stretch
  if (cop) [Q1, Q2].forEach((Q) => { x.save(); x.fillStyle = 'rgba(15,118,110,.09)'; x.fillRect(Q.X(tx[p.cs]), Q.T, Q.X(tx[p.ce]) - Q.X(tx[p.cs]), Q.B - Q.T); x.restore(); });
  line(x, Q1, tx, T.Fz, COL.fz, 2);
  if (cop) { clip(x, Q1); x.strokeStyle = COL.cop; x.setLineDash([5, 4]); x.beginPath(); x.moveTo(Q1.L, Q1.Y(p.thr)); x.lineTo(Q1.R, Q1.Y(p.thr)); x.stroke(); x.restore(); text(x, 'threshold ' + f(p.thr, 0) + ' N', Q1.R - 6, Q1.Y(p.thr) - 11, COL.cop, { align: 'right', size: 11 }); }
  const ap = T.Ay.map((v, i) => (T.Fz[i] > 5 ? v * 100 : NaN)), ml = T.Ax.map((v, i) => (T.Fz[i] > 5 ? v * 100 : NaN));
  if (cop) {
    line(x, Q2, tx, ap, COL.bad, 1.5); line(x, Q2, tx, ml, COL.bad, 1.5);
    line(x, Q2, tx, ap, COL.ap, 2.4, null, p.cs, p.ce); line(x, Q2, tx, ml, COL.ml, 2.4, null, p.cs, p.ce);
    text(x, 'grey = not used', Q2.R - 6, Q2.T + 12, '#64748b', { align: 'right', size: 11 });
  } else { line(x, Q2, tx, ap, COL.ap, 2.2, null, p.s, p.e); line(x, Q2, tx, ml, COL.ml, 2.2, null, p.s, p.e); }
  text(x, 'front–back', Q2.L + 8, Q2.T + 12, COL.ap, { align: 'left', size: 11 }); text(x, 'side to side', Q2.L + 84, Q2.T + 12, COL.ml, { align: 'left', size: 11 });
  // cursor
  if (!cop) { const i = S.i, px = Q2.X(tx[i]); x.save(); x.strokeStyle = '#0f172a'; x.beginPath(); x.moveTo(px, Q1.T); x.lineTo(px, Q2.B); x.stroke(); x.restore(); dot(x, px, Q1.Y(T.Fz[i]), COL.fz, 4.5); if (Number.isFinite(ap[i])) { dot(x, px, Q2.Y(Math.max(ylim[0], Math.min(ylim[1], ap[i]))), COL.ap, 4.5); dot(x, px, Q2.Y(Math.max(ylim[0], Math.min(ylim[1], ml[i]))), COL.ml, 4.5); } }
  // the foot from above, with the COP at the cursor (plate coordinates, toes up)
  if (side) {
    const apS = p.apS, R = { x: W - side, y: 0, w: side, h: H };
    const Q3 = panel(x, R, { x: [-16, 16], y: [-30, 30], equal: true, xl: 'Side to side (cm)', title: 'From above' });
    const ay0 = T.Ay[p.cs] * 100 * apS, ax0 = T.Ax[p.cs] * 100 * apS;
    foot(x, Q3, ax0, ay0 - 3);
    const xs = [], ys = []; for (let i = p.s; i <= p.e; i++) { xs.push(T.Fz[i] > 5 ? T.Ax[i] * 100 * apS : NaN); ys.push(T.Fz[i] > 5 ? T.Ay[i] * 100 * apS : NaN); }
    const k = (cop ? p.ce : S.i) - p.s, a0 = cop ? p.cs - p.s : 0;
    line(x, Q3, xs, ys, cop ? COL.bad : '#94a3b8', 1.2);
    if (cop) line(x, Q3, xs, ys, COL.cop, 2.2, null, a0, k); else if (k >= 0) line(x, Q3, xs, ys, COL.cop, 2.2, null, 0, Math.min(k, xs.length - 1));
    if (!cop && k >= 0 && k < xs.length && Number.isFinite(xs[k])) dot(x, Q3.X(Math.max(-16, Math.min(16, xs[k]))), Q3.Y(Math.max(-30, Math.min(30, ys[k]))), COL.cop, 6);
    text(x, 'toes ↑', Q3.R - 8, Q3.T + 12, '#64748b', { align: 'right', size: 11 });
  }
}
function drawPath(x, W, H) {
  const p = P(S.trial), wide = W > 640, i = Math.max(p.cs, Math.min(p.ce, S.i));
  const R1 = wide ? { x: 0, y: 0, w: W * 0.45, h: H } : { x: 0, y: 0, w: W, h: H * 0.55 }, R2 = wide ? { x: W * 0.47, y: 0, w: W * 0.53, h: H } : { x: 0, y: H * 0.57, w: W, h: H * 0.43 };
  const Q = panel(x, R1, { x: [-18, 18], y: [-6, 30], equal: true, xl: 'Side to side (cm)', yl: 'Front–back (cm)', title: 'COP path from where the foot landed' });
  foot(x, Q, 0, -3);
  line(x, Q, p.ml, p.ap, '#cbd5e1', 2); line(x, Q, p.ml, p.ap, COL.cop, 3, null, p.cs, i);
  // excursion brackets
  let lo = Infinity, hi = -Infinity, l2 = Infinity, h2 = -Infinity; for (let k = p.cs; k <= p.ce; k++) { lo = Math.min(lo, p.ap[k]); hi = Math.max(hi, p.ap[k]); l2 = Math.min(l2, p.ml[k]); h2 = Math.max(h2, p.ml[k]); }
  x.save(); x.strokeStyle = COL.ap; x.lineWidth = 2; x.beginPath(); x.moveTo(Q.X(15), Q.Y(lo)); x.lineTo(Q.X(15), Q.Y(hi)); x.stroke(); x.strokeStyle = COL.ml; x.beginPath(); x.moveTo(Q.X(l2), Q.Y(-4.5)); x.lineTo(Q.X(h2), Q.Y(-4.5)); x.stroke(); x.restore();
  text(x, f(p.exAP, 1) + ' cm', Q.X(15), Q.Y((lo + hi) / 2), COL.ap, { size: 11 }); text(x, f(p.exML, 1) + ' cm', Q.X((l2 + h2) / 2), Q.Y(-4.5), COL.ml, { size: 11 });
  dot(x, Q.X(p.ml[i]), Q.Y(p.ap[i]), COL.cop, 6);
  const Q2 = panel(x, R2, { x: [p.t[p.cs], p.t[p.ce]], y: [Math.min(-2, l2 - 2), Math.max(hi, p.path / 1) * 1.08], xl: 'Time from foot contact (s)', yl: 'cm', title: 'Front–back, side to side and path length so far' });
  G = { kind: 'time', Q: Q2 };
  line(x, Q2, p.t, p.ap, COL.ap, 2.2); line(x, Q2, p.t, p.ml, COL.ml, 2.2); line(x, Q2, p.t, p.cum, '#0f172a', 2.4, [6, 4]);
  text(x, 'path length', Q2.X(p.t[p.ce]) - 4, Q2.Y(p.path) - 12, '#0f172a', { align: 'right', size: 11 });
  text(x, 'front–back', Q2.L + 8, Q2.T + 12, COL.ap, { align: 'left', size: 11 }); text(x, 'side to side', Q2.L + 84, Q2.T + 12, COL.ml, { align: 'left', size: 11 });
  const px = Q2.X(p.t[i]); x.save(); x.strokeStyle = '#0f172a'; x.beginPath(); x.moveTo(px, Q2.T); x.lineTo(px, Q2.B); x.stroke(); x.restore(); dot(x, px, Q2.Y(p.cum[i]), '#0f172a', 4.5);
}
function drawBalance(x, W, H, ts) {
  const span = 10;
  if (S.play) S.tt = ((ts - S.t0) / 1000) % 60; const tt = S.tt || 0;
  const wide = W > 600, R1 = wide ? { x: 0, y: 0, w: Math.min(W * 0.38, H * 0.7), h: H } : { x: 0, y: 0, w: W, h: H * 0.5 };
  const R2 = wide ? { x: R1.w + 10, y: 0, w: W - R1.w - 10, h: H } : { x: 0, y: H * 0.52, w: W, h: H * 0.48 };
  // side view: a person standing on one leg, sway made 8 times bigger so it can be seen
  const Q = panel(x, R1, { x: [-55, 55], y: [-12, 185], equal: true, title: 'Side view (sway × 8)' });
  const b0 = balance(tt), EX = 8, b = { com: b0.com * EX, cop: b0.cop * EX }, lean = Math.atan2(b.com, 100);
  x.save(); x.fillStyle = '#d9b48a'; x.fillRect(Q.L, Q.Y(0), Q.R - Q.L, Q.B - Q.Y(0)); x.restore();
  x.save(); x.fillStyle = '#64748b'; x.fillRect(Q.X(-6), Q.Y(3), Q.X(20) - Q.X(-6), Q.Y(0) - Q.Y(3)); x.restore(); // foot
  const at = (r) => [Math.sin(lean) * r, 3 + Math.cos(lean) * r], hip = at(97), sh = at(148), hd = at(166);
  x.save(); x.strokeStyle = '#334155'; x.lineCap = 'round'; x.lineWidth = Math.max(5, Q.X(5) - Q.X(0)); x.beginPath(); x.moveTo(Q.X(2), Q.Y(3)); x.lineTo(Q.X(hip[0]), Q.Y(hip[1])); x.lineTo(Q.X(sh[0]), Q.Y(sh[1])); x.stroke();
  x.lineWidth = Math.max(3, Q.X(3.5) - Q.X(0)); x.beginPath(); x.moveTo(Q.X(sh[0]), Q.Y(sh[1])); x.lineTo(Q.X(hip[0] + 4), Q.Y(hip[1] + 4)); x.stroke();
  x.fillStyle = '#334155'; x.beginPath(); x.arc(Q.X(hd[0]), Q.X(0) > 0 ? Q.Y(hd[1]) : 0, Q.X(9) - Q.X(0), 0, 7); x.fill(); x.restore();
  x.save(); x.strokeStyle = COL.com; x.setLineDash([3, 4]); x.lineWidth = 1.5; x.beginPath(); x.moveTo(Q.X(hip[0]), Q.Y(hip[1])); x.lineTo(Q.X(hip[0]), Q.Y(0)); x.stroke(); x.restore();
  dot(x, Q.X(hip[0]), Q.Y(hip[1]), COL.com, 8); text(x, 'COM', Q.X(hip[0]) + 13, Q.Y(hip[1]), COL.com, { align: 'left', size: 12 });
  // the push from the ground, acting at the COP
  x.save(); x.strokeStyle = COL.cop; x.fillStyle = COL.cop; x.lineWidth = 3; x.beginPath(); x.moveTo(Q.X(b.cop), Q.Y(0)); x.lineTo(Q.X(b.cop), Q.Y(36)); x.stroke(); x.beginPath(); x.moveTo(Q.X(b.cop), Q.Y(42)); x.lineTo(Q.X(b.cop) - 6, Q.Y(34)); x.lineTo(Q.X(b.cop) + 6, Q.Y(34)); x.fill(); x.restore();
  dot(x, Q.X(b.cop), Q.Y(0), COL.cop, 7); text(x, 'COP', Q.X(b.cop), Q.Y(-7), COL.cop, { size: 12 });
  // time series (a moving window)
  const t0 = Math.max(0, tt - span), ts2 = [], cm = [], cp = []; for (let k = 0; k <= 300; k++) { const q = t0 + span * k / 300; if (q > tt) break; const v = balance(q); ts2.push(q); cm.push(v.com); cp.push(v.cop); }
  const Q2 = panel(x, R2, { x: [t0, t0 + span], y: [-2.5, 2.5], xl: 'Time (s)', yl: 'Forwards (cm)', title: 'Forwards position of the COM and the COP' });
  line(x, Q2, ts2, cp, COL.cop, 2); line(x, Q2, ts2, cm, COL.com, 2.6);
  text(x, 'COP', Q2.L + 8, Q2.T + 12, COL.cop, { align: 'left', size: 11 }); text(x, 'COM', Q2.L + 48, Q2.T + 12, COL.com, { align: 'left', size: 11 });
}
function drawCompare(x, W, H) {
  const Q = panel(x, { x: 0, y: 0, w: W, h: H }, { x: [-20, 20], y: [-6, 30], equal: true, xl: 'Side to side (cm)', yl: 'Front–back (cm), toes up' });
  foot(x, Q, 0, -3);
  let ly = Q.T + 14;
  Object.keys(S.D.trials).forEach((k) => { const p = P(k); line(x, Q, p.ml, p.ap, KC[k], 3, null, p.cs, p.ce); dot(x, Q.X(p.ml[p.ce]), Q.Y(p.ap[p.ce]), KC[k], 5); text(x, '■ ' + p.name, Q.R - 8, ly, KC[k], { align: 'right', size: 12 }); ly += 20; });
  dot(x, Q.X(0), Q.Y(0), '#0f172a', 5); text(x, 'foot contact', Q.X(0) + 10, Q.Y(0) + 12, '#0f172a', { align: 'left', size: 11 });
}

// ---------- page ----------
function render(keep) {
  const st = STEPS[S.step], p = P(S.trial);
  if (!keep && (st.view === 'time' || st.view === 'path')) S.i = st.view === 'path' ? p.ce : Math.round((p.s + p.e) * 0.35);
  $('progress').innerHTML = STEPS.map((s, k) => '<button type="button" data-s="' + k + '" class="' + (k === S.step ? 'cur' : k < S.step ? 'done' : '') + '">' + (k + 1) + '. ' + s.title.replace(/^What is the centre of pressure\?$/, 'What COP is') + '</button>').join('');
  $('stepCount').textContent = 'Step ' + (S.step + 1) + ' of ' + STEPS.length;
  $('stepTitle').textContent = st.title;
  const q = st.q;
  $('stepBody').innerHTML = st.body() + '<div class="quiz"><p class="q">Quick check: ' + q.q + '</p><div class="opts">' + q.o.map((o, k) => '<button type="button" data-o="' + k + '">' + o + '</button>').join('') + '</div><p class="fb" hidden></p></div>';
  $('stepBody').querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
    const k = +b.dataset.o, fb = $('stepBody').querySelector('.fb');
    $('stepBody').querySelectorAll('[data-o]').forEach((o) => o.classList.remove('right', 'wrong'));
    b.classList.add(k === q.a ? 'right' : 'wrong'); fb.hidden = false; fb.innerHTML = (k === q.a ? '<strong>Yes.</strong> ' : '<strong>Not quite.</strong> ') + q.why;
  }));
  $('tools').innerHTML = st.tools ? st.tools() : '';
  wire();
  $('back').disabled = S.step === 0; $('next').disabled = S.step === STEPS.length - 1;
  try { history.replaceState(null, '', '#' + (S.step + 1)); } catch (e) { /* ignore */ }
  loop();
}
// only the numbers in the step card change while dragging or scrubbing
function refreshBody() { const st = STEPS[S.step], el = $('stepBody'), quiz = el.querySelector('.quiz'); const tmp = document.createElement('div'); tmp.innerHTML = st.body(); [...el.childNodes].forEach((n) => { if (n !== quiz) n.remove(); }); [...tmp.childNodes].forEach((n) => el.insertBefore(n, quiz)); }
function wire() {
  if ($('kSel')) $('kSel').addEventListener('change', function () { S.trial = this.value; render(); });
  if ($('scrub')) $('scrub').addEventListener('input', function () { S.i = +this.value; refreshBody(); draw(); });
  if ($('thr')) $('thr').addEventListener('input', function () { S.thr = +this.value; $('thrOut').textContent = S.thr + '% BW'; refreshBody(); draw(); });
  if ($('resetCop')) $('resetCop').addEventListener('click', () => { S.cop = { x: 0.5, y: -6 }; refreshBody(); draw(); });
  if ($('playBtn')) $('playBtn').addEventListener('click', () => { S.play = !S.play; if (S.play) S.t0 = performance.now() - (S.tt || 0) * 1000; $('playBtn').textContent = S.play ? 'Pause' : 'Play'; loop(); });
}
let raf = 0;
function loop() { cancelAnimationFrame(raf); const go = (ts) => { draw(ts); if (STEPS[S.step].view === 'balance' && S.play) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); }
const cv = $('cv');
function fromPointer(e) {
  if (!G) return; const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, Q = G.Q;
  if (G.kind === 'plate') {
    const xx = Q.x0 + (px - Q.L) / (Q.R - Q.L) * (Q.x1 - Q.x0), yy = Q.y1 - (py - Q.T) / (Q.B - Q.T) * (Q.y1 - Q.y0);
    S.cop = { x: Math.max(-4, Math.min(4, xx)), y: Math.max(-11, Math.min(11, yy)) }; refreshBody(); draw();
  } else if (G.kind === 'time' && $('scrub')) {
    const p = P(S.trial), tm = Q.tAt(px); let k = Math.round((tm - p.t[0]) * p.fs); k = Math.max(0, Math.min(p.n - 1, k)); S.i = k; $('scrub').value = k; refreshBody(); draw();
  }
}
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); fromPointer(e); });
cv.addEventListener('pointermove', (e) => { if (e.buttons) fromPointer(e); });
$('progress').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) { S.step = +b.dataset.s; render(); } });
$('back').addEventListener('click', () => { if (S.step > 0) { S.step--; render(); } });
$('next').addEventListener('click', () => { if (S.step < STEPS.length - 1) { S.step++; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
window.addEventListener('resize', () => draw(performance.now()));
document.addEventListener('keydown', (e) => { if (/INPUT|SELECT/.test(e.target.tagName) || !$('scrub')) return; const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; S.i = Math.max(0, Math.min(P(S.trial).n - 1, S.i + d * (e.shiftKey ? 10 : 1))); $('scrub').value = S.i; refreshBody(); draw(); });

(async () => {
  S.D = await (await fetch('data/kicks.json')).json();
  S.t0 = performance.now();
  const m = /^#(\d+)$/.exec(location.hash); if (m) S.step = Math.max(0, Math.min(STEPS.length - 1, +m[1] - 1));
  render();
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
