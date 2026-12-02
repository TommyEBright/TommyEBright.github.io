// Signal to Activation: raw EMG -> band-pass -> full-wave rectify -> linear envelope -> %MVIC -> onset and offset.
// Same processing as EMG Analysis: 4th order Butterworth band-pass 20-450 Hz and 6 Hz low-pass, both zero lag
// (filtfilt, from EMG Analysis's own dsp.js), normalised to the highest MVIC envelope for the muscle.
import { butterSos, sosfiltfilt } from './dsp.js?v=1.0.0';
const $ = (id) => document.getElementById(id);
const f = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '-');
const sg = (x, d = 0) => (!Number.isFinite(x) ? '-' : (x > 0 ? '+' : x < 0 ? '&minus;' : '') + Math.abs(x).toFixed(d));
const S = { step: 0, t: 4, fc: 6, k: 3, steps: null };
const COL = { raw: '#64748b', bp: '#1d4ed8', rect: '#7c3aed', env: '#ea580c', norm: '#0f766e', fast: '#be185d' };

// ---------- processing ----------
let P = null;
function mean(y, a, b) { let s = 0; for (let i = a; i < b; i++) s += y[i]; return s / (b - a); }
function sd(y, a, b) { const m = mean(y, a, b); let s = 0; for (let i = a; i < b; i++) s += (y[i] - m) ** 2; return Math.sqrt(s / (b - a)); }
const lowpass = (y, fc, fs) => { const e = sosfiltfilt(butterSos(4, fc, 'low', fs), y); for (let i = 0; i < e.length; i++) if (e[i] < 0) e[i] = 0; return e; };
function base(D) {
  const fs = D.fs, raw = Float64Array.from(D.raw), n = raw.length;
  const bp = sosfiltfilt(butterSos(4, [20, 450], 'band', fs), raw);
  const rect = bp.map(Math.abs), env6 = lowpass(rect, 6, fs), fast = lowpass(rect, 50, fs);
  const norm = env6.map((v) => v / D.mvic.peak * 100);
  const r0 = Math.round(D.rest[0] * fs), r1 = Math.round(D.rest[1] * fs);
  let pk = 0; for (let i = 1; i < n; i++) if (env6[i] > env6[pk]) pk = i;
  return { D, fs, n, raw, bp, rect, env6, fast, norm, r0, r1, pk, T: [0, (n - 1) / fs], rawMean: mean(raw, 0, n), bpMean: mean(bp, 0, n), rectMean: mean(rect, 0, n), mvicPk: D.mvic.peak };
}
function envAt(fc) { if (!P.envC || P.envC.fc !== fc) P.envC = { fc, y: fc === 6 ? P.env6 : lowpass(P.rect, fc, P.fs) }; return P.envC.y; }
function onsets(k) { // rest mean + k SD of the 50 Hz envelope, held for at least 30 ms (Hodges and Bui, 1996)
  const { fast, fs, r0, r1, n } = P, m = mean(fast, r0, r1), s = sd(fast, r0, r1), thr = m + k * s, hold = Math.round(0.03 * fs), ev = [];
  let on = false;
  for (let i = r1; i < n - hold; i++) {
    let ok = true; for (let j = 0; j < hold; j += 4) if ((fast[i + j] > thr) === on) { ok = false; break; }
    if (ok) { on = !on; ev.push([i / fs, on ? 'on' : 'off']); i += hold; }
  }
  return { m, s, thr, ev };
}
const ix = (t) => Math.max(0, Math.min(P.n - 1, Math.round(t * P.fs)));

// ---------- helpers ----------
const box = (cls, title, h) => '<div class="box ' + cls + '"><h3>' + title + '</h3>' + h + '</div>';
const eq = (h) => '<div class="eqn">' + h + '</div>';
const stuck = (hint, more) => '<details class="stuck"><summary>If you&rsquo;re stuck</summary><div>' + hint + (more ? '<details class="stuck"><summary>Still stuck? Show me with these numbers</summary><div>' + more + '</div></details>' : '') + '</div></details>';
const ser = (y, col, w) => ({ y, col, w: w || 1.3 });
const ZOOM = 0.3;

// ---------- steps ----------
function STEPS() {
  const env = envAt(S.fc), O = onsets(S.k), mv = P.mvicPk, pkN = P.norm[P.pk];
  const zr = (t) => 't = ' + f(t, 3) + ' s';
  return [
    { title: 'Raw EMG', panels: [{ lab: 'Raw EMG', u: 'µV', col: COL.raw, series: [ser(P.raw, COL.raw)], sym: true, win: true }, { lab: 'Raw EMG, zoomed in', u: 'µV', col: COL.raw, series: [ser(P.raw, COL.raw, 1.6)], zoom: true, sym: true }], at: 4.0,
      body: '<p class="big">Surface electrodes on the semitendinosus pick up the electrical activity of many motor units at once, during two Nordic hamstring reps. The signal is tiny, so it is shown in microvolts (µV).</p>'
        + box('look', 'What to look for', '<ul class="key"><li>Quiet at the start (resting), then two bursts as the participant lowers into each Nordic.</li><li>The signal goes up <strong>and</strong> down around zero. Bigger bursts swing further both ways.</li><li>The lower graph zooms in on 0.3 s around the cursor, so you can see the spiky detail.</li></ul>')
        + stuck('<p>Each motor unit fires as a little spike. Hundreds of them add up, some positive and some negative at any instant, so the total jumps up and down very quickly.</p>', '<p>The average of all the raw values here is ' + sg(P.rawMean, 1) + ' µV, almost nothing, even though the muscle works hard. That is why we cannot just average raw EMG.</p>'),
      q: { q: 'Why can&rsquo;t you just average the raw EMG to measure muscle activity?', o: ['Positive and negative values cancel out', 'The values are too small', 'The sample rate is too high'], a: 0, why: 'Raw EMG swings either side of zero, so its average is close to zero however hard the muscle works.' },
      read: (t) => zr(t) + ' &nbsp; <strong>' + sg(P.raw[ix(t)], 1) + ' µV</strong>' },
    { title: 'Band-pass filter (20–450 Hz)', panels: [{ lab: 'Band-passed EMG', u: 'µV', col: COL.bp, series: [ser(P.raw, '#cbd5e1'), ser(P.bp, COL.bp)], sym: true, win: true }, { lab: 'Zoomed in: raw (grey) and band-passed (blue)', u: 'µV', col: COL.bp, series: [ser(P.raw, '#94a3b8', 1.6), ser(P.bp, COL.bp, 1.6)], zoom: true, sym: true }], at: 9.6,
      body: '<p class="big">Keep only the frequencies real muscle activity is made of. Everything slower than 20 Hz or faster than 450 Hz is removed.</p>'
        + box('eq', 'What each end removes', '<ul class="key"><li><strong>Below 20 Hz:</strong> slow drift, any offset from zero, and movement artefact (e.g. the cable or skin moving).</li><li><strong>Above 450 Hz:</strong> electrical noise. Almost no surface EMG is that fast.</li></ul>')
        + box('look', 'What to look for', '<p>In the zoomed view the blue line keeps the spikes but loses the slow wander of the grey line. The filter runs forwards then backwards, so nothing is shifted in time.</p>')
        + stuck('<p>Think of it as a sieve that keeps the middle-sized pieces. Muscle activity sits in the middle (about 20&ndash;450 Hz), so it gets through. Slow movements and very fast noise do not.</p>', '<p>Average of the raw signal: ' + sg(P.rawMean, 2) + ' µV. After the band-pass: ' + sg(P.bpMean, 3) + ' µV. The offset has gone. A 50 Hz mains filter is <em>not</em> used, because real EMG has lots of power at 50 Hz too.</p>'),
      q: { q: 'Which problem does the 20 Hz end of the band-pass deal with?', o: ['Movement artefact and drift', 'High-frequency electrical noise', 'Muscle fatigue'], a: 0, why: 'Movement artefact and drift are slow (below about 20 Hz), so the high-pass part of the band-pass removes them.' },
      read: (t) => { const i = ix(t); return zr(t) + '<div class="calc">raw ' + sg(P.raw[i], 1) + ' µV &rarr; band-passed <b>' + sg(P.bp[i], 1) + ' µV</b></div>'; } },
    { title: 'Full-wave rectify', panels: [{ lab: 'Band-passed', u: 'µV', col: COL.bp, series: [ser(P.bp, COL.bp, 1.6)], zoom: true, sym: true }, { lab: 'Rectified', u: 'µV', col: COL.rect, series: [ser(P.rect, COL.rect, 1.6)], zoom: true }], at: 9.6,
      body: '<p class="big">Make every value positive. Now bigger always means more activity, and the values can be averaged.</p>'
        + box('eq', 'The equation', eq('rectified = |band-passed|') + '<p>&minus;80 µV becomes 80 µV. +80 µV stays 80 µV.</p>')
        + box('look', 'What to look for', '<p>Every dip below zero in the top graph is flipped up in the bottom one. Both graphs are zoomed to the same 0.3 s.</p>')
        + stuck('<p>&ldquo;Full-wave&rdquo; means both halves are kept (the negatives are flipped). &ldquo;Half-wave&rdquo; would throw the negatives away and lose half the information.</p>', '<p>Average of the band-passed signal: ' + sg(P.bpMean, 2) + ' µV. Average of the rectified signal: ' + f(P.rectMean, 1) + ' µV. Now the average actually reflects how active the muscle is.</p>'),
      q: { q: 'A band-passed sample is −120 µV. What is it after full-wave rectification?', o: ['120 µV', '0 µV', '−120 µV'], a: 0, why: 'Rectifying takes the absolute value, so &minus;120 becomes 120.' },
      read: (t) => { const i = ix(t); return zr(t) + '<div class="calc">|' + sg(P.bp[i], 1) + '| = <b>' + f(P.rect[i], 1) + ' µV</b></div>'; } },
    { title: 'Linear envelope', panels: [{ lab: 'Rectified (grey) and linear envelope', u: 'µV', col: COL.env, series: [ser(P.rect, '#cbd5e1'), ser(env, COL.env, 2.4)] }], at: P.pk / P.fs, fc: true,
      body: '<p class="big">Draw a smooth line through the rectified signal with a low-pass filter. This linear envelope shows how much the muscle is doing over time.</p>'
        + '<div class="fcrow"><label for="fc">Cut-off</label><input type="range" id="fc" min="2" max="30" step="1" value="' + S.fc + '"><output id="fcOut">' + S.fc + ' Hz</output></div>'
        + box('look', 'Try it', '<ul class="key"><li><strong>6 Hz</strong> is what EMG Analysis uses: smooth, but still follows each rep.</li><li><strong>Lower</strong> (e.g. 2 Hz): smoother, lower peaks, and it starts rising earlier.</li><li><strong>Higher</strong> (e.g. 30 Hz): follows fast changes, but is spiky again.</li></ul>')
        + stuck('<p>It is the same idea as filtering a joint angle in Position to Motion: keep the slow, real changes and lose the fast jumps.</p>', '<p>Another common way is the RMS (root mean square) over a moving window, e.g. 50&ndash;100 ms. It gives a very similar shape. Whichever you use, report the method and the cut-off or window, because they change the peak value.</p>'),
      q: { q: 'You lower the envelope cut-off from 6 Hz to 2 Hz. What happens to the peak?', o: ['It gets lower', 'It gets higher', 'It stays the same'], a: 0, why: 'A lower cut-off smooths more, which spreads the burst out and lowers its peak.' },
      read: (t) => { const i = ix(t); let pk = 0; for (let k = 1; k < P.n; k++) if (env[k] > env[pk]) pk = k; return zr(t) + ' &nbsp; envelope <b>' + f(env[i], 1) + ' µV</b><div class="calc">cut-off ' + S.fc + ' Hz: peak ' + f(env[pk], 1) + ' µV at ' + f(pk / P.fs, 2) + ' s</div>'; } },
    { title: 'Normalise to an MVIC', panels: [{ lab: 'MVIC: maximal knee flexion effort (envelope)', u: 'µV', col: COL.env, series: [{ y: P.D.mvic.env, fs: P.D.mvic.fs, col: COL.env, w: 2 }], own: true, hl: [[mv, 'MVIC peak ' + f(mv, 1) + ' µV']] }, { lab: 'Nordic, % of MVIC', u: '%MVIC', col: COL.norm, series: [ser(P.norm, COL.norm, 2.2)], hl: [[100, '100% MVIC']] }], at: P.pk / P.fs,
      body: '<p class="big">Raw µV depend on skin, fat, electrode placement and the day, so they cannot be compared between people or sessions. Divide by the same muscle&rsquo;s envelope in a maximal voluntary isometric contraction (MVIC).</p>'
        + box('eq', 'The equation', eq('%MVIC = envelope &divide; MVIC peak &times; 100') + '<p>MVIC peak for this semitendinosus: ' + f(mv, 1) + ' µV (the highest of its MVIC trials).</p>')
        + box('look', 'What to look for', '<p>The Nordic peaks at ' + f(pkN, 0) + '% MVIC, above 100%. That happens: the MVIC may not have been truly maximal, and hard eccentric efforts can produce more EMG. Treat %MVIC as relative to that test, not as an exact &ldquo;percentage of everything&rdquo;.</p>')
        + stuck('<p>Normalising is like marking a test out of 100 instead of comparing raw scores from different tests. Everyone is scaled to their own maximum.</p>', '<p>At the peak: ' + f(P.env6[P.pk], 1) + ' &divide; ' + f(mv, 1) + ' &times; 100 = ' + f(pkN, 0) + '%. If the MVIC is not really maximal, every %MVIC is too high, so coach a hard, steady effort and record more than one. EMG Analysis can also normalise to a reference trial (e.g. for running), when an MVIC is not practical.</p>'),
      q: { q: 'The envelope is 80 µV and the MVIC peak is 160 µV. What is %MVIC?', o: ['50%', '200%', '80%'], a: 0, why: '80 &divide; 160 &times; 100 = 50%.' },
      read: (t) => { const i = ix(t); return zr(t) + '<div class="calc">' + f(P.env6[i], 1) + ' &divide; ' + f(mv, 1) + ' &times; 100 = <b>' + f(P.norm[i], 0) + '% MVIC</b></div>'; } },
    { title: 'Onset and offset', panels: [{ lab: 'Fast (50 Hz) envelope and threshold', u: 'µV', col: COL.fast, series: [ser(P.fast, COL.fast, 1.6)], bands: [[P.D.rest[0], P.D.rest[1], 'rgba(100,116,139,.16)', 'Rest']], hl: [[O.thr, 'threshold ' + f(O.thr, 1) + ' µV']], ev: O.ev }], at: O.ev.length ? O.ev[0][0] : 3, k: true,
      body: '<p class="big">When does the muscle switch on and off? Find the resting level, then call it &ldquo;on&rdquo; when the envelope rises clearly above it.</p>'
        + '<div class="fcrow"><label for="kk">Number of SDs</label><input type="range" id="kk" min="1" max="15" step="1" value="' + S.k + '"><output id="kOut">' + S.k + '</output></div>'
        + box('eq', 'The rule', eq('threshold = rest mean + <var>k</var> &times; rest SD') + '<p>On: above the threshold for at least 30 ms. Off: back below it for at least 30 ms (Hodges and Bui, 1996).</p>')
        + box('look', 'Try it', '<p>Green lines are onsets, red are offsets. Lower <var>k</var> and small wobbles count as &ldquo;on&rdquo;. Raise it and onsets come later. Here: ' + O.ev.filter((e) => e[1] === 'on').length + ' onsets for 2 reps, because real data are messy and short blips can count as bursts. Always check onsets by eye.</p>')
        + stuck('<p>A faster (50 Hz) envelope is used here, because the smooth 6 Hz envelope rises too gradually to time the start of a burst well.</p>', '<p>Rest (0.2&ndash;1.2 s): mean ' + f(O.m, 2) + ' µV, SD ' + f(O.s, 2) + ' µV. Threshold = ' + f(O.m, 2) + ' + ' + S.k + ' &times; ' + f(O.s, 2) + ' = ' + f(O.thr, 1) + ' µV. The rest period must be truly quiet, or the threshold will be too high.</p>'),
      q: { q: 'Rest mean is 4 µV and rest SD is 2 µV. With k = 3, what is the threshold?', o: ['10 µV', '6 µV', '12 µV'], a: 0, why: '4 + 3 &times; 2 = 10 µV.' },
      read: (t) => { const i = ix(t); return zr(t) + ' &nbsp; ' + f(P.fast[i], 1) + ' µV &nbsp; <strong>' + (P.fast[i] > O.thr ? 'above' : 'below') + ' the threshold</strong><div class="calc">' + (O.ev.map((e) => (e[1] === 'on' ? 'on ' : 'off ') + f(e[0], 2) + ' s').join(', ') || 'no bursts') + '</div>'; } },
    { title: 'Reading EMG', panels: [{ lab: 'Nordic, % of MVIC', u: '%MVIC', col: COL.norm, series: [ser(P.norm, COL.norm, 2.2)], ev: O.ev }], at: P.pk / P.fs,
      body: '<p class="big">The envelope tells you how active a muscle is, and when. It does not tell you everything.</p>'
        + '<table class="sum"><thead><tr><th>EMG can tell you</th><th>EMG cannot tell you</th></tr></thead><tbody>'
        + '<tr><td>When a muscle switches on and off</td><td>How much force it makes</td></tr>'
        + '<tr><td>How active it is, relative to its MVIC</td><td>Comparisons in raw µV between people</td></tr>'
        + '<tr><td>Which muscles work together, and in what order</td><td>Activity of deep muscles (surface EMG only)</td></tr></tbody></table>'
        + stuck('<p>Force and EMG are linked, but not simply. In eccentric work (like lowering into a Nordic) a muscle can make high force with relatively less EMG. Fatigue, muscle length and speed all change the link too.</p>', '<p>Nearby muscles can also be picked up by the same electrode (crosstalk), especially in a small space like the hamstrings. Good skin preparation and careful electrode placement (e.g. SENIAM guidelines) reduce it.</p>'),
      q: { q: 'Muscle A peaks at 300 µV and muscle B at 150 µV, in different people. What can you say?', o: ['Nothing yet, normalise them first', 'A is twice as active', 'A makes twice the force'], a: 0, why: 'Raw µV depend on skin, fat and electrodes, so different people can only be compared after normalising.' },
      read: (t) => { const i = ix(t); return zr(t) + ' &nbsp; <b>' + f(P.norm[i], 0) + '% MVIC</b>'; },
      extra: '<p style="margin-top:1rem">You now have every step your EMG method needs.</p><a class="btn" href="../emg-analyser/">Analyse your own EMG in EMG Analysis &rarr;</a>' }
  ];
}

// ---------- drawing ----------
function nice(r, k) { const raw = r / k, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; }
let G = null;
function draw() {
  const cv = $('cv'), st = S.steps[S.step], dpr = window.devicePixelRatio || 1;
  const W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  const Pn = st.panels, Lm = 64, Rm = 14, T = 22, B = 34, gap = 30, ph = (H - T - B - gap * (Pn.length - 1)) / Pn.length;
  G = { Lm, Rm, W, T, ph, gap, panels: [] };
  const zw = [Math.max(P.T[0], S.t - ZOOM / 2), 0]; zw[1] = zw[0] + ZOOM; if (zw[1] > P.T[1]) { zw[1] = P.T[1]; zw[0] = zw[1] - ZOOM; }
  Pn.forEach((p, pi) => {
    const y0 = T + pi * (ph + gap);
    const s0 = p.series[0], span = p.own ? [0, (s0.y.length - 1) / s0.fs] : p.zoom ? zw : P.T;
    const X = (t) => Lm + (t - span[0]) / (span[1] - span[0]) * (W - Lm - Rm);
    G.panels.push({ y0, span, zoom: p.zoom, own: p.own });
    // y range from the visible part
    let lo = 0, hi = 0;
    p.series.forEach((s) => { const fs = s.fs || P.fs, a = Math.max(0, Math.floor(span[0] * fs)), b = Math.min(s.y.length - 1, Math.ceil(span[1] * fs)); for (let i = a; i <= b; i++) { const v = s.y[i]; if (v < lo) lo = v; if (v > hi) hi = v; } });
    (p.hl || []).forEach(([v]) => { hi = Math.max(hi, v * 1.18); });
    if (p.sym) { const m = Math.max(-lo, hi); lo = -m; hi = m; }
    const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
    const Y = (v) => y0 + (hi - v) / (hi - lo) * ph;
    (p.bands || []).forEach(([a, b, c, lab]) => { x.fillStyle = c; x.fillRect(X(a), y0, X(b) - X(a), ph); x.fillStyle = '#334155'; x.font = '600 11px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(lab, (X(a) + X(b)) / 2, y0 + ph - 6); });
    if (p.win) { x.fillStyle = 'rgba(234,179,8,.22)'; x.fillRect(X(zw[0]), y0, X(zw[1]) - X(zw[0]), ph); }
    const stp = nice(hi - lo, 4); x.textAlign = 'right'; x.font = '11px system-ui, sans-serif';
    for (let v = Math.ceil(lo / stp) * stp; v <= hi; v += stp) { x.strokeStyle = Math.abs(v) < stp / 1e6 ? '#64748b' : '#e5e7eb'; x.lineWidth = 1; x.beginPath(); x.moveTo(Lm, Y(v)); x.lineTo(W - Rm, Y(v)); x.stroke(); x.fillStyle = '#64748b'; x.fillText(+v.toFixed(6) + '', Lm - 6, Y(v) + 4); }
    // series: min/max per pixel column when there are more samples than pixels
    p.series.forEach((s) => {
      const fs = s.fs || P.fs, a = Math.max(0, Math.floor(span[0] * fs)), b = Math.min(s.y.length - 1, Math.ceil(span[1] * fs));
      x.strokeStyle = s.col; x.lineWidth = s.w; x.beginPath();
      const perPx = (b - a) / (W - Lm - Rm);
      if (perPx > 3) {
        let col = -1, mn = 0, mx = 0, first = true; // one connected path through each pixel column's min and max
        const put = () => { if (first) { x.moveTo(col + 0.5, Y(mn)); first = false; } else x.lineTo(col + 0.5, Y(mn)); x.lineTo(col + 0.5, Y(mx)); };
        for (let i = a; i <= b; i++) { const c = Math.floor(X(i / fs)); const v = s.y[i]; if (c !== col) { if (col >= 0) put(); col = c; mn = mx = v; } else { if (v < mn) mn = v; if (v > mx) mx = v; } }
        put();
      } else for (let i = a; i <= b; i++) { const px = X(i / fs), py = Y(s.y[i]); i === a ? x.moveTo(px, py) : x.lineTo(px, py); }
      x.stroke();
    });
    (p.hl || []).forEach(([v, lab]) => { x.setLineDash([6, 4]); x.strokeStyle = '#0f172a'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(Lm, Y(v)); x.lineTo(W - Rm, Y(v)); x.stroke(); x.setLineDash([]); x.fillStyle = '#0f172a'; x.font = '600 11px system-ui, sans-serif'; x.textAlign = 'right'; x.fillText(lab, W - Rm - 4, Y(v) - 5); });
    (p.ev || []).forEach(([te, kind]) => { x.strokeStyle = kind === 'on' ? '#15803d' : '#b91c1c'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(X(te), y0); x.lineTo(X(te), y0 + ph); x.stroke(); });
    x.fillStyle = p.col; x.font = '700 12px system-ui, sans-serif'; x.textAlign = 'left'; x.fillText(p.lab + ' (' + p.u + ')', Lm + 6, y0 + 14);
    // time labels for zoomed or separate panels
    if (p.zoom || p.own || pi === Pn.length - 1) {
      x.fillStyle = '#64748b'; x.font = '11px system-ui, sans-serif'; x.textAlign = 'center';
      const ts = nice(span[1] - span[0], 6), d = ts < 0.1 ? 2 : ts < 1 ? 1 : 0;
      for (let s = Math.ceil(span[0] / ts) * ts; s <= span[1] + 1e-9; s += ts) x.fillText(s.toFixed(d), X(s), y0 + ph + 13);
    }
    if (!p.own) { x.strokeStyle = '#0f172a'; x.lineWidth = 1; x.beginPath(); x.moveTo(X(S.t), y0); x.lineTo(X(S.t), y0 + ph); x.stroke(); }
  });
  x.fillStyle = '#64748b'; x.font = '11px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText('Time (s)', (Lm + W - Rm) / 2, H - 4);
}

// ---------- page ----------
function render(keepT) {
  const steps = S.steps = STEPS(), st = steps[S.step];
  if (!keepT) S.t = st.at;
  $('progress').innerHTML = steps.map((s, k) => '<button type="button" data-s="' + k + '" class="' + (k === S.step ? 'cur' : k < S.step ? 'done' : '') + '">' + (k + 1) + '. ' + s.title + '</button>').join('');
  $('stepCount').textContent = 'Step ' + (S.step + 1) + ' of ' + steps.length + ' · ' + P.D.name;
  $('stepTitle').textContent = st.title;
  const q = st.q;
  $('stepBody').innerHTML = st.body + '<div class="quiz"><p class="q">Quick check: ' + q.q + '</p><div class="opts">' + q.o.map((o, k) => '<button type="button" data-o="' + k + '">' + o + '</button>').join('') + '</div><p class="fb" hidden></p></div>' + (st.extra || '');
  $('stepBody').querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
    const k = +b.dataset.o, fb = $('stepBody').querySelector('.fb');
    $('stepBody').querySelectorAll('[data-o]').forEach((o) => o.classList.remove('right', 'wrong'));
    b.classList.add(k === q.a ? 'right' : 'wrong'); fb.hidden = false; fb.innerHTML = (k === q.a ? '<strong>Yes.</strong> ' : '<strong>Not quite.</strong> ') + q.why;
  }));
  const fc = $('fc'); if (fc) fc.addEventListener('input', () => { S.fc = +fc.value; $('fcOut').textContent = S.fc + ' Hz'; S.steps = STEPS(); update(); });
  const kk = $('kk'); if (kk) kk.addEventListener('input', () => { S.k = +kk.value; $('kOut').textContent = S.k; S.steps = STEPS(); update(); const lk = $('stepBody').querySelector('.box.look p'); if (lk) lk.innerHTML = 'Green lines are onsets, red are offsets. Lower <var>k</var> and small wobbles count as &ldquo;on&rdquo;. Raise it and onsets come later. Here: ' + onsets(S.k).ev.filter((e) => e[1] === 'on').length + ' onsets for 2 reps, because real data are messy and short blips can count as bursts. Always check onsets by eye.'; });
  $('back').disabled = S.step === 0; $('next').disabled = S.step === steps.length - 1;
  syncSlider(); history.replaceState(null, '', '#' + (S.step + 1)); update();
}
function syncSlider() { $('t').value = Math.round((S.t - P.T[0]) / (P.T[1] - P.T[0]) * 1000); }
function update() { $('readout').innerHTML = S.steps[S.step].read(S.t); draw(); }
function setT(t) { S.t = Math.max(P.T[0], Math.min(P.T[1], t)); syncSlider(); update(); }
$('progress').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) { S.step = +b.dataset.s; render(); } });
$('back').addEventListener('click', () => { if (S.step > 0) { S.step--; render(); } });
$('next').addEventListener('click', () => { S.step++; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
$('t').addEventListener('input', function () { setT(P.T[0] + this.value / 1000 * (P.T[1] - P.T[0])); });
const cv = $('cv');
function fromPointer(e) {
  if (!G) return; const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  const pn = G.panels.find((q) => py >= q.y0 - G.gap / 2 && py <= q.y0 + G.ph + G.gap / 2) || G.panels[0];
  if (pn.own || pn.zoom) { if (e.type === 'pointerdown' && pn.zoom) setT(pn.span[0] + (px - G.Lm) / (G.W - G.Lm - G.Rm) * (pn.span[1] - pn.span[0])); return; }
  setT(pn.span[0] + (px - G.Lm) / (G.W - G.Lm - G.Rm) * (pn.span[1] - pn.span[0]));
}
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); fromPointer(e); });
cv.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') fromPointer(e); });
document.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; const stp = S.steps[S.step].panels.some((p) => p.zoom) ? 0.01 : 0.05; if (e.key === 'ArrowRight') setT(S.t + stp * (e.shiftKey ? 10 : 1)); if (e.key === 'ArrowLeft') setT(S.t - stp * (e.shiftKey ? 10 : 1)); });
window.addEventListener('resize', () => { if (S.steps) draw(); });
window.addEventListener('hashchange', () => { const m = location.hash.match(/^#(\d+)$/); if (m && +m[1] - 1 !== S.step) { S.step = Math.max(0, Math.min(S.steps.length - 1, +m[1] - 1)); render(); } });

(async () => {
  P = base(await (await fetch('data/nhe.json')).json());
  const m = location.hash.match(/^#(\d+)$/); if (m) S.step = Math.max(0, Math.min(6, +m[1] - 1));
  render();
})();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
