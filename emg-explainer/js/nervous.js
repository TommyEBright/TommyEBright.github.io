// The Nervous System (Part 1 of Signal to Activation).
// Big picture first, then down to one signal: why it matters -> the map -> brain and spinal cord -> the neuron ->
// the action potential -> conduction speed -> the synapse -> sensing the body -> reflexes -> motor pathways -> autonomic -> training -> put it in order.
// Each step is a simplified, slowed-down animation drawn on an 800 x 500 canvas (same engine as origin.js), with
// learning points, key points, an "Ask the room" question and a common mistake for teaching it in a lecture.
// To change the order of the steps, reorder the ST list near the bottom of this file.
const $ = (id) => document.getElementById(id);
const VW = 800, VH = 500;
const C = { ink: '#0f172a', muted: '#64748b', brain: '#6366f1', nerve: '#f59e0b', sens: '#0284c7', mot: '#d97706', inter: '#7c3aed', fibre: '#fecaca', na: '#2563eb', k: '#0d9488', ca: '#9333ea', cl: '#65a30d', glu: '#16a34a', sel: '#2563eb' };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, u) => a + (b - a) * u;
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const HIT = document.createElement('canvas').getContext('2d');

// ---------- drawing helpers ----------
function rr(x, X, Y, W, H, r, fill, stroke, lw) { x.beginPath(); x.roundRect(X, Y, W, H, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw || 1.5; x.stroke(); } }
function dot(x, X, Y, r, fill, halo) { if (halo) { x.beginPath(); x.arc(X, Y, r * 2.2, 0, 7); x.fillStyle = halo; x.fill(); } x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = fill; x.fill(); }
function font(x, o) { x.font = (o.w || 400) + ' ' + (o.size || 14) + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; }
function txt(x, s, X, Y, o = {}) { font(x, o); x.fillStyle = o.col || C.ink; x.textAlign = o.align || 'left'; x.textBaseline = 'alphabetic'; x.fillText(s, X, Y); }
function wrap(x, s, X, Y, maxW, lh, o = {}) {
  font(x, o); const words = s.split(' '), lines = []; let cur = '';
  words.forEach((w) => { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
  if (cur) lines.push(cur);
  lines.forEach((l, i) => txt(x, l, X, Y + i * lh, o)); return lines.length;
}
function line(x, pts, col, lw, dash) { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.strokeStyle = col; x.lineWidth = lw || 1.5; x.setLineDash(dash || []); x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(); x.setLineDash([]); }
function smooth(x, pts) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; x.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); } const l = pts[pts.length - 1]; x.lineTo(l[0], l[1]); }
function arrow(x, a, b, col, lw) { line(x, [a, b], col, lw); const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = 11; x.beginPath(); x.moveTo(b[0], b[1]); x.lineTo(b[0] - L * Math.cos(ang - 0.45), b[1] - L * Math.sin(ang - 0.45)); x.lineTo(b[0] - L * Math.cos(ang + 0.45), b[1] - L * Math.sin(ang + 0.45)); x.closePath(); x.fillStyle = col; x.fill(); }
function caption(x, s) {
  font(x, { w: 600, size: 16 }); const w = Math.min(x.measureText(s).width + 28, 790);
  rr(x, (VW - w) / 2, 466, w, 30, 15, '#ffffff', '#cbd5e1', 1); txt(x, s, VW / 2, 487, { w: 600, size: 16, align: 'center' });
}
function tag(x, s, X, Y, col, align) { font(x, { w: 700, size: 15 }); const w = x.measureText(s).width + 16, L = align === 'right' ? X - w : align === 'center' ? X - w / 2 : X; rr(x, L, Y - 18, w, 26, 8, '#fff', col, 2); txt(x, s, L + 8, Y, { w: 700, size: 15, col }); }
function along(pts, f) {
  const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
  let s = clamp(f) * tot; for (let i = 0; i < L.length; i++) { if (s <= L[i] || i === L.length - 1) { const u = L[i] ? s / L[i] : 0; return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]; } s -= L[i]; }
  return pts[pts.length - 1];
}
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
const pulse = (x, p, col) => dot(x, p[0], p[1], 7, col || C.nerve, hexA(col || C.nerve, 0.3));
function ion(x, X, Y, col, sign, r) { dot(x, X, Y, r || 8, col); txt(x, sign, X, Y + 5, { size: 13, w: 700, col: '#fff', align: 'center' }); }
function brainShape(x, cx, cy, sc, fill, stroke) {
  x.beginPath(); x.ellipse(cx, cy, 100 * sc, 56 * sc, 0, 0, 7); x.fillStyle = fill; x.fill(); x.strokeStyle = stroke; x.lineWidth = 2; x.stroke();
  [[-70, -20, -40, -40, -10, -18], [10, -42, 35, -20, 65, -35], [-60, 25, -20, 5, 10, 28], [25, 30, 50, 10, 75, 20]].forEach((c) => { x.beginPath(); x.moveTo(cx + c[0] * sc, cy + c[1] * sc); x.quadraticCurveTo(cx + c[2] * sc, cy + c[3] * sc, cx + c[4] * sc, cy + c[5] * sc); x.strokeStyle = hexA(stroke, 0.35); x.lineWidth = 2; x.stroke(); });
}
const pickBtns = (attr, items, cur) => items.map(([v, l, col]) => '<button type="button" class="btn ghost' + (String(v) === String(cur) ? ' on' : '') + '" data-' + attr + '="' + v + '"' + (col ? ' style="border-color:' + col + '"' : '') + '>' + l + '</button>').join('');
function bindPick(el, attr, set) { el.querySelectorAll('[data-' + attr + ']').forEach((b) => (b.onclick = () => { set(b.dataset[attr]); syncPick(el, attr, b.dataset[attr]); })); }
function syncPick(el, attr, v) { el.querySelectorAll('[data-' + attr + ']').forEach((c) => c.classList.toggle('on', String(c.dataset[attr]) === String(v))); }

// ---------- text helpers ----------
const box = (cls, title, h) => '<div class="box ' + cls + '"><h3>' + title + '</h3>' + h + '</div>';
const chips = (a) => '<ul class="chips">' + a.map((k) => '<li>' + k + '</li>').join('') + '</ul>';
const say = (h) => '<details class="say"><summary>Say it in your own words, then check</summary><div><p class="small muted" style="margin:0 0 .3rem">Explain it to the person next to you first. Then compare with ours:</p>' + h + '</div></details>';
const stuck = (h) => '<details class="stuck"><summary>Want a bit more?</summary><div>' + h + '</div></details>';
const learn = (a) => '<div class="box lo"><h3>Learning points</h3><p>By the end of this step you should be able to:</p><ul>' + a.map((i) => '<li>' + i + '</li>').join('') + '</ul></div>';
const keypts = (a) => '<div class="box key"><h3>Key points</h3><ol>' + a.map((i) => '<li>' + i + '</li>').join('') + '</ol></div>';
const askRoom = (q, a) => '<div class="box ask"><h3>Ask the room</h3><p>' + q + '</p><details><summary>Suggested answer</summary><p>' + a + '</p></details></div>';
const oops = (h) => box('oops', 'Common mistake', '<p>' + h + '</p>');
const NOW = '<div class="box now" id="nowNote" aria-live="polite"></div>';
const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const vid = (id, title, len, jumps) => '<details class="vid" data-id="' + id + '"><summary>Watch it explained: ' + title + ' (' + len + ')</summary><div><div class="vframe"></div><p class="small" style="margin:.4rem 0 .2rem"><strong>Jump to</strong></p><div class="vjumps">'
  + jumps.map(([t, l]) => '<button type="button" data-t="' + t + '">' + l + ' <span class="muted">' + mmss(t) + '</span></button>').join('')
  + '</div><p class="small muted" style="margin:.4rem 0 0">Dr Matt and Dr Mike (2019), YouTube. <a href="https://www.youtube.com/watch?v=' + id + '" target="_blank" rel="noopener">Open on YouTube</a></p></div></details>';

// ---------- 1. why it matters ----------
const S1 = (() => {
  const SC = [
    { k: 'Sprint start', icon: 'ear', inp: 'Receptors in the ears hear the gun', int: 'The brain recognises the gun and releases the start you have practised', out: 'Leg and arm muscles drive you out of the blocks' },
    { k: 'Goalkeeper save', icon: 'eye', inp: 'Light receptors in the eyes track the ball', int: 'The brain predicts where the ball will go and picks a dive', out: 'Muscles throw the body sideways and reach the hands out' },
    { k: 'Landing on one leg', icon: 'foot', inp: 'Stretch receptors in the ankle muscles feel it start to roll', int: 'The spinal cord and brain detect the wobble', out: 'Lower leg muscles pull the ankle back to safety' }
  ];
  let pick = 0; const CYC = 6, BX = [30, 290, 550], BW = 220;
  function icon(x, kind, cx, cy, on) {
    const col = on ? C.sens : '#94a3b8';
    if (kind === 'ear') { [16, 28, 40].forEach((r, i) => { x.beginPath(); x.arc(cx - 30, cy, r, -0.7, 0.7); x.strokeStyle = hexA(col, on ? 1 - i * 0.25 : 0.5); x.lineWidth = 3; x.stroke(); }); txt(x, 'BANG', cx - 52, cy + 5, { w: 800, size: 13, col, align: 'right' }); }
    if (kind === 'eye') { x.beginPath(); x.ellipse(cx, cy, 34, 18, 0, 0, 7); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = col; x.lineWidth = 2.5; x.stroke(); dot(x, cx, cy, 11, col); dot(x, cx, cy, 5, '#0f172a'); }
    if (kind === 'foot') { x.save(); x.translate(cx, cy); x.rotate(on ? -0.25 : 0); rr(x, -8, -30, 16, 36, 6, hexA(col, 0.35), col, 2); rr(x, -8, 0, 46, 16, 8, hexA(col, 0.35), col, 2); x.restore(); }
  }
  return {
    title: 'Why it matters in sport',
    controls: () => '<span class="lbl">Pick a moment:</span>' + pickBtns('sc', SC.map((s, i) => [i, s.k]), pick),
    bind(el) { bindPick(el, 'sc', (v) => { pick = +v; restart(); }); },
    draw(x, t) {
      const ph = t % CYC, s = SC[pick], act = ph < 1.4 ? 0 : ph < 2.1 ? 0.5 : ph < 3.4 ? 1 : ph < 4.1 ? 1.5 : 2;
      const heads = [['1. Sensory input', 'Receptors detect a change', C.sens], ['2. Integration', 'The CNS decides what to do', C.brain], ['3. Motor output', 'Muscles (or glands) respond', C.mot]];
      txt(x, s.k, VW / 2, 42, { w: 800, size: 22, align: 'center' });
      heads.forEach(([h, sub, col], i) => {
        const on = act === i, X = BX[i];
        rr(x, X, 80, BW, 300, 16, on ? hexA(col, 0.12) : '#f8fafc', on ? col : '#cbd5e1', on ? 3 : 1.5);
        txt(x, h, X + BW / 2, 112, { w: 800, size: 17, align: 'center', col: on ? col : C.ink });
        txt(x, sub, X + BW / 2, 134, { size: 13, align: 'center', col: C.muted });
        wrap(x, [s.inp, s.int, s.out][i], X + 16, 290, BW - 32, 20, { size: 15, w: on ? 600 : 400, col: on ? C.ink : C.muted });
      });
      icon(x, s.icon, BX[0] + BW / 2 + 10, 210, act === 0);
      brainShape(x, BX[1] + BW / 2, 210, 0.7, act === 1 ? '#e0e7ff' : '#f1f5f9', act === 1 ? C.brain : '#94a3b8');
      const sq = act === 2 ? 1 + 0.25 * Math.sin(seg(ph, 4.1, 4.6) * Math.PI) : 1;
      x.beginPath(); x.ellipse(BX[2] + BW / 2, 210, 62 / sq, 24 * sq, 0, 0, 7); x.fillStyle = act === 2 ? '#fca5a5' : '#fee2e2'; x.fill(); x.strokeStyle = act === 2 ? '#dc2626' : '#94a3b8'; x.lineWidth = 2; x.stroke();
      for (let i = -2; i <= 2; i++) line(x, [[BX[2] + BW / 2 + i * 18 / sq, 190], [BX[2] + BW / 2 + i * 18 / sq, 230]], 'rgba(185,28,28,.25)', 1.5);
      [[BX[0] + BW + 4, BX[1] - 4], [BX[1] + BW + 4, BX[2] - 4]].forEach(([a, b], i) => {
        arrow(x, [a, 210], [b, 210], (i === 0 ? act >= 0.5 : act >= 1.5) ? (i ? C.mot : C.sens) : '#cbd5e1', 3);
        if ((i === 0 && act === 0.5) || (i === 1 && act === 1.5)) pulse(x, [lerp(a, b, ease(seg(ph, i ? 3.4 : 1.4, i ? 4.1 : 2.1))), 210], i ? C.mot : C.sens);
      });
      txt(x, 'sensory neuron', (BX[0] + BW + BX[1]) / 2, 196, { size: 11, align: 'center', col: C.sens, w: 600 });
      txt(x, 'motor neuron', (BX[1] + BW + BX[2]) / 2, 196, { size: 11, align: 'center', col: C.mot, w: 600 });
      caption(x, act === 0 ? 'Input: a receptor detects the change' : act === 0.5 ? 'A sensory neuron carries it in to the CNS' : act === 1 ? 'Integration: the CNS weighs it up and decides' : act === 1.5 ? 'A motor neuron carries the decision out' : 'Output: the muscles respond');
    },
    body: learn(['Identify the three functions of the nervous system', 'Describe each function using an example from sport'])
      + '<p class="big">Every movement in sport depends on the nervous system. It works in three stages: it <strong>senses</strong> a change, <strong>decides</strong> what to do, then makes muscles <strong>respond</strong>.</p>'
      + box('look', 'Try it', '<p>Pick each moment. The same three stages happen every time, only the receptors and muscles change.</p>')
      + keypts(['<strong>Sensory input</strong>: receptors detect a change (a stimulus), inside or outside the body.', '<strong>Integration</strong>: the brain and spinal cord compare it with memory, the situation and what you are trying to do, then decide.', '<strong>Motor output</strong>: motor neurons make muscles contract (or glands secrete).', 'Reaction time includes all three stages, so it can never be zero.'])
      + askRoom('A cricketer sees a bouncer coming and ducks. Name the input, the integration and the output.', 'Input: light receptors in the eyes detect the ball. Integration: the brain judges the line, length and speed and decides to duck. Output: leg, trunk and neck muscles move the head out of the way.')
      + oops('Thinking integration only happens in the brain. The spinal cord integrates too, which is how reflexes work without waiting for the brain (step 9).')
      + stuck('<p><strong>How fast is fast?</strong> Even the best sprinters take a little over a tenth of a second to react to the gun, because the signal has to travel in, be processed and travel out again. That is why a reaction faster than 0.1 s counts as a false start in elite athletics (World Athletics, 2024): the nervous system cannot really go faster, so the athlete must have guessed.</p><p>The nervous system controls the speed, force and coordination of movement, it is how we learn new skills, and it adapts with training. Much of the strength gained in the first few weeks in the gym comes from the nervous system (step 11).</p>')
      + '<details class="stuck lect"><summary>Lecturer notes: running this as a lecture</summary><div>'
      + '<p><strong>Session learning outcomes.</strong> By the end of the session, students should be able to:</p><ol><li>Describe how the nervous system is organised (CNS, PNS, somatic, autonomic)</li><li>Describe the structure and function of a neuron</li><li>Explain how an action potential is generated and why myelin speeds it up</li><li>Explain how a signal crosses a synapse</li><li>Describe the roles of muscle spindles and Golgi tendon organs in reflexes</li><li>Describe the corticospinal and reticulospinal pathways from the motor cortex to the muscle</li><li>Describe how the autonomic nervous system responds to exercise</li><li>Explain why early strength gains are mainly neural</li></ol>'
      + '<p><strong>Session plan (2 hours).</strong> Teach the <a href="../nervous-system-deck/" target="_blank" rel="noopener">lecture slides</a> first (45 minutes), then students work through this resource (45 minutes), then they play the <a href="escape-room.html">escape room</a> (30 minutes).</p><table class="sum"><tr><th>Resource steps</th><th>Topic</th><th>Minutes</th></tr><tr><td>1 to 3</td><td>Functions, organisation, brain and spinal cord</td><td>7</td></tr><tr><td>4 to 6</td><td>Neuron, action potential, conduction speed</td><td>11</td></tr><tr><td>7</td><td>Synapse</td><td>4</td></tr><tr><td>8 to 9</td><td>Spindle and GTO sort, the scenarios, then reflexes</td><td>10</td></tr><tr><td>10</td><td>Motor pathways (corticospinal and reticulospinal tracts)</td><td>6</td></tr><tr><td>11 to 13</td><td>Autonomic, training and recap game</td><td>7</td></tr></table>'
      + '<p><strong>Tips.</strong> Press <kbd>P</kbd> (or the Presenter view button) for a large diagram on the projector, and use the <kbd>&larr;</kbd> <kbd>&rarr;</kbd> keys to change step. Use each quick check as a show-of-hands question. Step 5 has a step-by-step mode so you can talk through each voltage change. The videos are best set for independent study after the session.</p></div></details>'
      + chips(['Sensory input', 'Integration', 'Motor output', 'Stimulus', 'Response'])
      + say('<p>The nervous system detects a change with sensory receptors (input), the brain and spinal cord process it and decide what to do (integration), and motor neurons make muscles or glands respond (output).</p>'),
    q: { q: 'A batter decides not to swing at a ball outside the strike zone. Which stage is that decision?', o: ['Integration', 'Sensory input', 'Motor output'], a: 0, why: 'Seeing the ball is input and swinging would be output. Weighing it up and deciding is integration, done by the brain.' }
  };
})();

// ---------- 2. the map ----------
const S2 = (() => {
  const N = {
    ns: { x: 80, y: 220, t: 'Nervous', t2: 'system', d: 'The whole system: two main parts, central and peripheral' },
    cns: { x: 235, y: 110, t: 'Central (CNS)', t2: '', d: 'CNS: the brain and spinal cord, the control centre', p: 'ns', col: C.brain },
    pns: { x: 235, y: 300, t: 'Peripheral', t2: '(PNS)', d: 'PNS: every nerve outside the brain and spinal cord', p: 'ns', col: '#0f766e' },
    brain: { x: 390, y: 60, t: 'Brain', t2: '', d: 'Brain: plans, decides, stores and controls voluntary movement', p: 'cns', col: C.brain },
    cord: { x: 390, y: 150, t: 'Spinal cord', t2: '', d: 'Spinal cord: the main cable to and from the body, and reflexes', p: 'cns', col: C.brain },
    sen: { x: 390, y: 250, t: 'Sensory', t2: '(afferent)', d: 'Sensory (afferent): carries signals IN from receptors to the CNS', p: 'pns', col: C.sens },
    mot: { x: 390, y: 350, t: 'Motor', t2: '(efferent)', d: 'Motor (efferent): carries commands OUT from the CNS', p: 'pns', col: C.mot },
    som: { x: 545, y: 300, t: 'Somatic', t2: '', d: 'Somatic: voluntary control of skeletal muscle, e.g. a squat', p: 'mot', col: '#dc2626' },
    aut: { x: 545, y: 400, t: 'Autonomic', t2: '', d: 'Autonomic: automatic control of heart, smooth muscle and glands', p: 'mot', col: '#be185d' },
    sym: { x: 700, y: 340, t: 'Sympathetic', t2: '', d: 'Sympathetic: fight or flight, e.g. heart speeds up before a race', p: 'aut', col: '#be185d' },
    par: { x: 700, y: 420, t: 'Para-', t2: 'sympathetic', d: 'Parasympathetic: rest and digest, e.g. heart slows after the race', p: 'aut', col: '#be185d' }
  };
  const W = 128, H = 54, keys = Object.keys(N), TOUR = ['ns', 'cns', 'brain', 'cord', 'pns', 'sen', 'mot', 'som', 'aut', 'sym', 'par'];
  let pick = null;
  const path = (k) => { const p = []; while (k) { p.unshift(k); k = N[k].p; } return p; };
  return {
    title: 'The map',
    controls: () => '<span class="lbl">Click any box on the map, or</span><button type="button" class="btn ghost" id="tour">Take the tour</button>',
    bind(el) { el.querySelector('#tour').onclick = () => { pick = null; restart(); }; },
    click(X, Y) { const k = keys.find((k) => Math.abs(X - N[k].x) < W / 2 && Math.abs(Y - N[k].y) < H / 2); if (k) { pick = k; restart(); } },
    draw(x, t) {
      const sel = pick || TOUR[Math.floor(t / 3.2) % TOUR.length], route = path(sel);
      keys.forEach((k) => { const n = N[k]; if (!n.p) return; const p = N[n.p], on = route.includes(k); line(x, [[p.x + W / 2, p.y], [p.x + W / 2 + 10, p.y], [n.x - W / 2 - 10, n.y], [n.x - W / 2, n.y]], on ? '#0f172a' : '#cbd5e1', on ? 3 : 1.5); });
      const pts = route.map((k) => [N[k].x, N[k].y]);
      if (pts.length > 1) { const pp = []; pts.forEach((p, i) => { if (i) pp.push([pts[i - 1][0] + W / 2 + 10, pts[i - 1][1]], [p[0] - W / 2 - 10, p[1]]); pp.push(p); }); pulse(x, along(pp, (t % 3.2) / 2.2), sel === 'sen' ? C.sens : C.nerve); }
      keys.forEach((k) => {
        const n = N[k], on = k === sel, inR = route.includes(k), col = n.col || '#334155';
        rr(x, n.x - W / 2, n.y - H / 2, W, H, 10, on ? col : inR ? hexA(col, 0.14) : '#fff', col, on ? 3 : 1.6);
        const c2 = on ? '#fff' : col;
        if (n.t2) { txt(x, n.t, n.x, n.y - 3, { w: 700, size: 14, align: 'center', col: c2 }); txt(x, n.t2, n.x, n.y + 15, { w: 600, size: 13, align: 'center', col: c2 }); }
        else txt(x, n.t, n.x, n.y + 5, { w: 700, size: 14, align: 'center', col: c2 });
      });
      txt(x, '↑ signals IN to the CNS', 390, 294, { size: 11, w: 700, col: C.sens, align: 'center' }); txt(x, '↓ commands OUT', 390, 316, { size: 11, w: 700, col: C.mot, align: 'center' });
      caption(x, N[sel].d);
    },
    body: learn(['Identify what makes up the CNS and the PNS', 'Distinguish afferent (sensory) from efferent (motor) pathways', 'Distinguish somatic from autonomic control, with a sport example of each'])
      + '<p class="big">The nervous system has two main parts. The <strong>central nervous system (CNS)</strong> is the brain and spinal cord. The <strong>peripheral nervous system (PNS)</strong> is every nerve outside them, connecting the CNS to the rest of the body.</p>'
      + box('look', 'Try it', '<p>Click each box, or take the tour. Follow the dark line back to see where each part sits in the system.</p>')
      + keypts(['<strong>CNS</strong> = brain + spinal cord: processes, stores and decides.', '<strong>PNS</strong> = all nerves outside the CNS: connects it to the body.', '<strong>A</strong>fferent <strong>a</strong>rrives at the CNS (sensory). <strong>E</strong>fferent <strong>e</strong>xits the CNS (motor).', '<strong>Somatic</strong> motor output controls skeletal muscle (voluntary). <strong>Autonomic</strong> controls the heart, smooth muscle and glands (automatic).', 'The autonomic system has two branches: <strong>sympathetic</strong> (fight or flight) and <strong>parasympathetic</strong> (rest and digest).'])
      + askRoom('During a 400 m race, give one example of somatic control and one of autonomic control.', 'Somatic: the leg muscles driving each stride. Autonomic: heart rate and breathing rising, blood being sent to the muscles, sweating.')
      + oops('Thinking somatic always means conscious. Reflexes and well-learned skills use somatic pathways without you thinking about them. Somatic means the output goes to skeletal muscle.')
      + stuck('<p>The same bundle of axons has different names on each side of the line: a <strong>nerve</strong> in the PNS and a <strong>tract</strong> in the CNS. A cluster of cell bodies is a <strong>nucleus</strong> in the CNS and a <strong>ganglion</strong> in the PNS (Betts et al., 2013).</p>')
      + chips(['CNS', 'PNS', 'Afferent (sensory)', 'Efferent (motor)', 'Somatic', 'Autonomic', 'Sympathetic', 'Parasympathetic'])
      + say('<p>The CNS is the brain and spinal cord. The PNS is all the nerves outside it. Sensory (afferent) nerves carry information in to the CNS and motor (efferent) nerves carry commands out. Motor output is somatic (skeletal muscle) or autonomic (heart, smooth muscle and glands).</p>'),
    q: { q: 'A signal from a stretch receptor in the hamstring travelling to the spinal cord is…', o: ['Afferent (sensory)', 'Efferent (motor)', 'Autonomic'], a: 0, why: 'It is arriving at the CNS from a receptor, so it is afferent. Afferent arrives, efferent exits.' }
  };
})();

// ---------- 3. brain and spinal cord ----------
const S3 = (() => {
  const R = {
    frontal: { n: 'Frontal lobe', col: '#6366f1', c: 'Plans and starts movement (motor cortex)', role: 'Plans and starts voluntary movement, and handles decisions and attention. The <strong>motor cortex</strong> is a strip at the back of the frontal lobe that sends movement commands down the spinal cord.', sport: 'Choosing a pass and starting the kick.' },
    parietal: { n: 'Parietal lobe', col: '#0ea5e9', c: 'Touch, pain and body position (sensory cortex)', role: 'Receives touch, pressure, pain and body-position information. The <strong>sensory cortex</strong> sits just behind the motor cortex.', sport: 'Feeling the ball on your foot, and knowing where your limbs are without looking.' },
    temporal: { n: 'Temporal lobe', col: '#22c55e', c: 'Hearing, language and memory', role: 'Hearing, language and memory.', sport: 'Hearing the starting gun or a team-mate&rsquo;s call.' },
    occipital: { n: 'Occipital lobe', col: '#f97316', c: 'Vision', role: 'Vision: makes sense of what the eyes see.', sport: 'Tracking a ball in flight or reading a defender&rsquo;s movement.' },
    cereb: { n: 'Cerebellum', col: '#ec4899', c: 'Coordination, balance and timing', role: 'Coordinates movement: timing, balance and fine-tuning. It compares what you meant to do with what actually happened, and corrects it.', sport: 'A golf swing or gymnastics routine getting smoother as the skill is learned.' },
    stem: { n: 'Brain stem', col: '#78716c', c: 'Heart rate, breathing and blood pressure', role: 'Connects the brain to the spinal cord. The <strong>medulla</strong> holds the control centres for heart rate, breathing and blood pressure.', sport: 'Breathing and heart rate rising automatically in a sprint.' },
    cord: { n: 'Spinal cord', col: '#0f172a', c: 'Sensory in at the back, motor out at the front', role: 'Carries sensory information up and motor commands down, and runs reflexes on its own. Sensory signals enter at the back (<strong>dorsal root</strong>), motor signals leave at the front (<strong>ventral root</strong>).', sport: 'Pulling back an ankle that starts to roll before you have even thought about it.' }
  };
  const OUT = new Path2D('M 52 215 C 40 150 80 85 150 62 C 210 42 290 40 350 62 C 410 85 445 140 438 200 C 434 240 412 262 380 270 C 350 276 330 270 312 278 C 300 300 270 318 225 318 C 170 318 128 300 112 270 C 100 262 80 262 66 250 C 56 240 52 228 52 215 Z');
  const STEM = new Path2D('M 268 282 C 262 330 276 372 282 432 L 316 432 C 312 380 322 336 324 286 Z');
  const CENTRAL = [[262, 44], [252, 90], [240, 135], [228, 182], [215, 230]];
  const LATERAL = [[118, 262], [170, 240], [215, 230], [260, 222], [320, 212], [332, 204]];
  const POCC = [[372, 70], [362, 128], [368, 170]];
  const POLY = {
    frontal: [[0, 0], [262, 0], ...CENTRAL, [170, 240], [118, 262], [0, 300]],
    parietal: [[262, 0], [380, 0], [372, 70], [362, 128], [368, 170], [332, 204], [320, 212], [260, 222], [215, 230], [228, 182], [240, 135], [252, 90], [262, 44]],
    occipital: [[380, 0], [520, 0], [520, 440], [352, 440], [352, 272], [368, 170], [362, 128], [372, 70]],
    temporal: [[0, 300], [118, 262], [170, 240], [215, 230], [260, 222], [320, 212], [332, 204], [368, 170], [352, 272], [352, 440], [0, 440]]
  };
  const G = (() => { const r = rng(7), out = []; for (let i = 0; i < 60; i++) { let px = 60 + r() * 380, py = 55 + r() * 260, a = r() * 6.28, turn = (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.35); const p = [[px, py]]; for (let k = 0; k < 7; k++) { a += turn + (r() - 0.5) * 0.4; if (k === 3) turn = -turn; px += Math.cos(a) * 13; py += Math.sin(a) * 13; p.push([px, py]); } out.push(p); } return out; })();
  let pick = 'frontal';
  const polyPath = (P) => { const p = new Path2D(); P.forEach(([a, b], i) => (i ? p.lineTo(a, b) : p.moveTo(a, b))); p.closePath(); return p; };
  const PP = Object.fromEntries(Object.entries(POLY).map(([k, v]) => [k, polyPath(v)]));
  const inCereb = (X, Y) => ((X - 372) / 66) ** 2 + ((Y - 302) / 38) ** 2 <= 1;
  const H = [[-12, -50], [-34, -66], [-28, -22], [-12, -8], [-12, 8], [-48, 22], [-46, 54], [-12, 34], [12, 34], [46, 54], [48, 22], [12, 8], [12, -8], [28, -22], [34, -66], [12, -50]];
  return {
    title: 'Brain and spinal cord',
    controls: () => '<span class="lbl">Explore:</span>' + pickBtns('r', Object.entries(R).map(([k, v]) => [k, v.n, v.col]), pick),
    bind(el) { bindPick(el, 'r', (v) => (pick = v)); },
    click(X, Y) {
      let k = null;
      if (HIT.isPointInPath(OUT, X, Y)) k = Object.keys(PP).find((p) => HIT.isPointInPath(PP[p], X, Y));
      else if (inCereb(X, Y)) k = 'cereb';
      else if (HIT.isPointInPath(STEM, X, Y)) k = 'stem';
      else if (((X - 610) / 112) ** 2 + ((Y - 220) / 96) ** 2 <= 1) k = 'cord';
      if (k) { pick = k; syncPick($('ctrls'), 'r', k); }
    },
    note: () => { const r = R[pick]; return '<h3>Selected: ' + r.n + '</h3><p><strong>What it does.</strong> ' + r.role + '</p><p><strong>In sport.</strong> ' + r.sport + '</p>'; },
    draw(x, t) {
      const fillFor = (k) => (k === pick ? R[k].col : hexA(R[k].col, 0.28));
      // brain stem and cerebellum sit behind the cerebrum
      x.fillStyle = fillFor('stem'); x.fill(STEM); x.strokeStyle = '#57534e'; x.lineWidth = 1.5; x.stroke(STEM);
      x.beginPath(); x.ellipse(290, 322, 20, 24, 0, 0, 7); x.fillStyle = fillFor('stem'); x.fill(); x.stroke();
      x.save(); x.beginPath(); x.ellipse(372, 302, 66, 38, -0.12, 0, 7); x.fillStyle = fillFor('cereb'); x.fill(); x.strokeStyle = '#9d174d'; x.lineWidth = 1.5; x.stroke(); x.clip();
      for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(372, 318 - i * 7, 70, 22, -0.12, Math.PI * 1.05, Math.PI * 1.95); x.strokeStyle = pick === 'cereb' ? 'rgba(255,255,255,.55)' : 'rgba(157,23,77,.25)'; x.lineWidth = 1.6; x.stroke(); }
      x.restore();
      // cerebrum: lobes, folds, grooves
      x.save(); x.clip(OUT);
      Object.keys(POLY).forEach((k) => { x.fillStyle = fillFor(k); x.fill(PP[k]); });
      G.forEach((p) => { x.save(); x.translate(1.5, 2); smooth(x, p); x.strokeStyle = 'rgba(15,23,42,.16)'; x.lineWidth = 3.2; x.lineCap = 'round'; x.stroke(); x.restore(); smooth(x, p); x.strokeStyle = 'rgba(255,255,255,.42)'; x.lineWidth = 2.6; x.lineCap = 'round'; x.stroke(); });
      [CENTRAL, LATERAL, POCC].forEach((p) => { smooth(x, p); x.strokeStyle = 'rgba(15,23,42,.45)'; x.lineWidth = 3.2; x.stroke(); });
      if (pick === 'frontal') { smooth(x, CENTRAL.map(([a, b]) => [a - 13, b])); x.strokeStyle = 'rgba(253,224,71,.9)'; x.lineWidth = 14; x.stroke(); }
      if (pick === 'parietal') { smooth(x, CENTRAL.map(([a, b]) => [a + 13, b])); x.strokeStyle = 'rgba(224,242,254,.95)'; x.lineWidth = 14; x.stroke(); }
      x.restore();
      x.strokeStyle = '#334155'; x.lineWidth = 2.5; x.stroke(OUT);
      if (pick === 'frontal') tag(x, 'motor cortex', 222, 34, '#a16207', 'right');
      if (pick === 'parietal') tag(x, 'sensory cortex', 262, 34, '#0369a1');
      txt(x, '← front', 40, 30, { size: 12, col: C.muted }); txt(x, 'back →', 440, 30, { size: 12, col: C.muted, align: 'right' });
      const lab = { frontal: [128, 170], parietal: [306, 125], temporal: [228, 284], occipital: [398, 200], cereb: [372, 318], stem: [328, 420] };
      Object.entries(lab).forEach(([k, [a, b]]) => { const on = k === pick; txt(x, R[k].n.replace(' lobe', ''), a, b, { size: on ? 16 : 14, w: 800, align: k === 'stem' ? 'left' : 'center', col: on && k !== 'stem' ? '#fff' : '#1e293b' }); });
      // spinal cord cross-section
      const cx = 610, cy = 220, on = pick === 'cord';
      txt(x, 'Spinal cord, cut across', cx, 70, { w: 700, size: 14, align: 'center', col: on ? C.ink : C.muted });
      x.beginPath(); x.ellipse(cx, cy, 110, 92, 0, 0, 7); x.fillStyle = on ? '#fff' : '#f8fafc'; x.fill(); x.strokeStyle = on ? '#0f172a' : '#94a3b8'; x.lineWidth = on ? 3 : 1.5; x.stroke();
      smooth(x, [...H.map(([a, b]) => [cx + a, cy + b]), [cx + H[0][0], cy + H[0][1]]]); x.closePath(); x.fillStyle = on ? '#a8a29e' : '#d6d3d1'; x.fill();
      txt(x, 'back (dorsal)', cx, 120, { size: 11, align: 'center', col: C.muted }); txt(x, 'front (ventral)', cx, 330, { size: 11, align: 'center', col: C.muted });
      const dors = [[785, 110], [720, 110], [680, 140], [640, 162]], vent = [[640, 262], [672, 300], [720, 330], [785, 330]];
      line(x, dors, C.sens, 3); x.beginPath(); x.ellipse(720, 110, 16, 10, 0, 0, 7); x.fillStyle = '#bae6fd'; x.fill(); x.strokeStyle = C.sens; x.lineWidth = 1.5; x.stroke();
      line(x, vent, C.mot, 3);
      const u = (t % 3) / 3; if (u < 0.5) pulse(x, along(dors, u * 2), C.sens); else pulse(x, along(vent, u * 2 - 1), C.mot);
      txt(x, 'Sensory in', 788, 90, { size: 12, w: 700, col: C.sens, align: 'right' }); txt(x, 'Motor out', 788, 352, { size: 12, w: 700, col: C.mot, align: 'right' });
      txt(x, 'Grey matter', 470, 380, { size: 12, w: 700, col: '#57534e' }); txt(x, '(cell bodies)', 470, 396, { size: 12, col: '#57534e' });
      txt(x, 'White matter', 600, 380, { size: 12, w: 700, col: '#475569' }); txt(x, '(axons, the tracts)', 600, 396, { size: 12, col: '#475569' });
      line(x, [[505, 368], [592, 250]], '#a8a29e', 1); line(x, [[640, 368], [690, 290]], '#94a3b8', 1);
      caption(x, R[pick].n + ': ' + R[pick].c);
    },
    body: learn(['Identify the main regions of the brain and describe one job of each in sport', 'Describe the structure of the spinal cord: grey and white matter, dorsal and ventral roots'])
      + '<p class="big">The CNS is where integration happens. Different parts of the brain look after different jobs, and the spinal cord links the brain to the body.</p>'
      + box('look', 'Try it', '<p>Click a part of the brain or the spinal cord, or use the buttons. The box below explains whatever you select.</p>')
      + NOW
      + keypts(['The <strong>motor cortex</strong> (frontal lobe) starts voluntary movement. The <strong>sensory cortex</strong> (parietal lobe) sits right behind it.', 'The <strong>cerebellum</strong> coordinates timing and balance, and is central to learning skills.', 'The <strong>brain stem</strong> (medulla) controls heart rate and breathing automatically.', 'In the spinal cord, <strong>grey matter</strong> (cell bodies) is the H in the middle and <strong>white matter</strong> (myelinated axons) surrounds it.', 'Sensory signals enter through the <strong>dorsal root</strong> (back), motor signals leave through the <strong>ventral root</strong> (front).'])
      + askRoom('Why might a player with a concussion show poor balance and coordination?', 'A blow to the head can disrupt how the brain processes balance and coordination information, including the cerebellum and the sensory areas. That is one reason players are removed from play and return gradually.')
      + oops('Assuming grey matter is always on the outside. In the brain it is (the cortex), but in the spinal cord the grey matter is the H-shaped core and the white matter is on the outside.')
      + stuck('<p>White matter looks white because the axons are wrapped in fatty myelin (step 6) (Betts et al., 2013).</p><p>The spinal column has 33 vertebrae (7 cervical, 12 thoracic, 5 lumbar, 5 sacral, 4 coccygeal). Spinal nerves leave between them to reach every part of the body.</p>')
      + chips(['Motor cortex', 'Sensory cortex', 'Cerebellum', 'Brain stem', 'Grey matter', 'White matter', 'Dorsal root', 'Ventral root'])
      + say('<p>The frontal lobe, including the motor cortex, plans and starts movement. The cerebellum coordinates and fine-tunes it, and the brain stem controls heart rate and breathing. The spinal cord carries signals up and down: sensory in at the back (dorsal root) and motor out at the front (ventral root).</p>'),
    q: { q: 'A gymnast&rsquo;s routine gets smoother and better timed with practice. Which part of the brain is most involved?', o: ['Cerebellum', 'Occipital lobe', 'Brain stem'], a: 0, why: 'The cerebellum coordinates and fine-tunes movement, and it is central to learning a skill.' }
  };
})();

// ---------- 4. the neuron ----------
const S4 = (() => {
  const SY = 190, MY = [[235, 297], [311, 373], [387, 449], [463, 525], [539, 601]], NODES = [304, 380, 456, 532];
  const DEN = [[[118, 172], [80, 140], [52, 132]], [[80, 140], [72, 108]], [[110, 195], [62, 190], [34, 176]], [[62, 190], [36, 208]], [[120, 214], [84, 244], [66, 270]], [[84, 244], [52, 248]], [[140, 152], [128, 110], [108, 92]], [[128, 110], [150, 86]], [[146, 230], [140, 270], [160, 294]]];
  const TERM = [[700, 120], [728, 165], [726, 215], [694, 258]];
  const P = {
    den: ['Dendrites', 'Receive signals from other neurons. Lots of branches give a big surface for inputs.', [26, 92, 'left'], [60, 128]],
    soma: ['Cell body (soma)', 'Holds the nucleus and keeps the neuron alive. It adds up all the signals coming in.', [232, 118, 'left'], [182, 166]],
    hill: ['Axon hillock', 'Where the cell body meets the axon. If the inputs add up to threshold here, an action potential starts.', [222, 268, 'center'], [210, 204]],
    axon: ['Axon', 'A long fibre that carries the action potential away from the cell body. Some run from your spine to your toes, about a metre.', [420, 262, 'center'], [420, 194]],
    myelin: ['Myelin sheath', 'Fatty insulation wrapped around the axon (made by Schwann cells in the PNS). It makes the signal much faster.', [418, 140, 'center'], [418, 177]],
    node: ['Nodes of Ranvier', 'Small gaps in the myelin. The action potential jumps from node to node, called saltatory conduction.', [380, 262, 'center'], [380, 200]],
    term: ['Axon terminals', 'The ends of the axon. They release neurotransmitter onto the next neuron, a muscle fibre or a gland.', [760, 92, 'right'], [700, 112]]
  };
  let pick = null; const CYC = 5.5;
  const termPath = ([a, b]) => [[612, SY], [650, SY], [a - 14, b]];
  function neuron(x, hiPart) {
    const hi = !!hiPart, B = C.sel;
    const col = (k, normal) => (hiPart === k ? B : normal);
    if (!hi || hiPart === 'den') DEN.forEach((d) => line(x, d, col('den', '#b45309'), hiPart === 'den' ? 6 : 4));
    if (!hi || hiPart === 'axon' || hiPart === 'node') line(x, [[226, SY], [612, SY]], hiPart === 'axon' ? B : '#b45309', hiPart === 'axon' ? 8 : 5);
    if (!hi) MY.forEach(([a, b]) => rr(x, a, SY - 13, b - a, 26, 12, '#e0f2fe', '#7dd3fc', 1.5));
    if (hiPart === 'myelin') MY.forEach(([a, b]) => rr(x, a, SY - 14, b - a, 28, 12, B, '#1e3a8a', 2));
    if (hiPart === 'axon') MY.forEach(([a, b]) => rr(x, a, SY - 13, b - a, 26, 12, null, '#93c5fd', 1.2));
    if (hiPart === 'node') { MY.forEach(([a, b]) => rr(x, a, SY - 13, b - a, 26, 12, null, '#cbd5e1', 1.2)); NODES.forEach((n) => { dot(x, n, SY, 11, hexA(B, 0.25)); dot(x, n, SY, 6, B); }); }
    if (!hi || hiPart === 'term') TERM.forEach((p) => { line(x, termPath(p), col('term', '#b45309'), hiPart === 'term' ? 5 : 3.5); dot(x, p[0] - 4, p[1], 12, col('term', '#fbbf24')); dot(x, p[0] - 4, p[1], 7, hiPart === 'term' ? '#bfdbfe' : '#fde68a'); });
    if (!hi || hiPart === 'hill') { x.beginPath(); x.moveTo(184, SY - 20); x.lineTo(228, SY - 4); x.lineTo(228, SY + 4); x.lineTo(184, SY + 20); x.closePath(); x.fillStyle = col('hill', '#fbbf24'); x.fill(); }
    if (!hi || hiPart === 'soma') { dot(x, 150, SY, 42, col('soma', '#fbbf24')); dot(x, 150, SY, 34, hiPart === 'soma' ? '#bfdbfe' : '#fde68a'); dot(x, 150, SY, 13, hiPart === 'soma' ? '#1e3a8a' : '#a16207'); txt(x, 'nucleus', 150, SY + 30, { size: 11, align: 'center', col: hiPart === 'soma' ? '#1e3a8a' : '#713f12' }); }
  }
  return {
    title: 'The neuron',
    controls: () => '<span class="lbl">Find:</span>' + pickBtns('p', Object.entries(P).map(([k, v]) => [k, v[0]]), pick) + '<button type="button" class="btn ghost" id="clr">Show all</button>',
    bind(el) { bindPick(el, 'p', (v) => (pick = v)); el.querySelector('#clr').onclick = () => { pick = null; syncPick(el, 'p', ''); }; },
    click(X, Y) {
      let k = null; const dy = Math.abs(Y - SY);
      if (X > 612 && X < 760 && Y > 90 && Y < 290) k = 'term';
      else if (Math.hypot(X - 150, Y - SY) < 42) k = 'soma';
      else if (X > 186 && X < 234 && dy < 20) k = 'hill';
      else if (X < 200 && Math.hypot(X - 150, Y - SY) < 140) k = 'den';
      else if (X > 234 && X < 612 && dy < 15) k = NODES.some((n) => Math.abs(X - n) < 9) ? 'node' : 'myelin';
      else if (X > 234 && X < 612 && dy < 40) k = 'axon';
      if (k) { pick = k; syncPick($('ctrls'), 'p', k); }
    },
    draw(x, t) {
      const ph = t % CYC, sel = pick;
      neuron(x, null);
      if (sel) { x.fillStyle = 'rgba(255,255,255,.72)'; x.fillRect(0, 70, 800, 236); neuron(x, sel); const [, , [lx, ly, al], [px, py]] = P[sel]; line(x, [[al === 'left' ? lx + 10 : al === 'right' ? lx - 10 : lx, ly + (ly < py ? 6 : -18)], [px, py]], C.sel, 2); tag(x, P[sel][0], lx, ly, C.sel, al); }
      let where = '';
      if (ph < 1) { pulse(x, along([[52, 132], [80, 140], [118, 172], [150, SY]], ph)); where = 'A signal arrives at the dendrites'; }
      else if (ph < 1.7) { pulse(x, along([[150, SY], [228, SY]], seg(ph, 1, 1.7))); where = 'The cell body adds it up; threshold is reached at the axon hillock'; }
      else if (ph < 3.9) { const k = Math.min(NODES.length - 1, Math.floor(seg(ph, 1.7, 3.9) * 5)), u = seg(ph, 1.7, 3.9) * 5 - k; pulse(x, [NODES[k], SY]); x.globalAlpha = 1 - u; dot(x, NODES[k], SY, 16, 'rgba(245,158,11,.35)'); x.globalAlpha = 1; where = 'The action potential jumps from node to node along the axon'; }
      else { if (ph < 4.6) TERM.forEach(([a, b]) => pulse(x, along([[612, SY], [650, SY], [a - 4, b]], seg(ph, 3.9, 4.6)))); where = 'It reaches the axon terminals and passes the message on'; }
      rr(x, 50, 316, 700, 132, 12, sel ? '#eff6ff' : '#f8fafc', sel ? C.sel : '#e2e8f0', sel ? 2 : 1.5);
      if (sel) { txt(x, P[sel][0], 72, 348, { w: 800, size: 18, col: '#1e3a8a' }); wrap(x, P[sel][1], 72, 376, 656, 22, { size: 16 }); }
      else { txt(x, 'Click any part of the neuron', 400, 372, { w: 700, size: 17, align: 'center', col: C.muted }); txt(x, 'or use the buttons below', 400, 396, { size: 14, align: 'center', col: C.muted }); }
      txt(x, 'Signal direction  →', 620, 300, { size: 12, w: 600, col: C.muted });
      caption(x, where);
    },
    body: learn(['Label the main parts of a neuron', 'Describe the function of each part', 'Name the three types of neuron'])
      + '<p class="big">A <strong>neuron</strong> (nerve cell) is the basic unit of the nervous system. Its shape is all about carrying a signal in one direction: in through the dendrites, along the axon, out at the terminals.</p>'
      + box('look', 'Try it', '<p>Click each part (it turns blue). Students fill in a two-column table, <strong>structure</strong> and <strong>function</strong>, then cover the function column and test each other.</p>')
      + keypts(['<strong>Dendrites</strong> receive signals.', '<strong>Cell body</strong> adds them up.', '<strong>Axon hillock</strong> decides: fire or not.', '<strong>Axon</strong> carries the signal, wrapped in <strong>myelin</strong> with gaps called <strong>nodes of Ranvier</strong>.', '<strong>Axon terminals</strong> pass it on at the synapse.', 'Three types: <strong>sensory</strong> (in), <strong>motor</strong> (out to muscle) and <strong>interneurons</strong> (link neurons inside the CNS).'])
      + askRoom('The motor neuron to your big toe is about a metre long. Why does it need myelin?', 'To carry the signal quickly over a long distance. Without myelin the signal would be far too slow for fast, coordinated movement (step 6).')
      + oops('Using &ldquo;nerve&rdquo; and &ldquo;neuron&rdquo; as if they were the same. A neuron is one cell. A nerve is a bundle of axons from many neurons, wrapped together like a cable.')
      + stuck('<p>Neurons are remarkable cells. They can live for over 100 years, they generally cannot divide to replace themselves (they are amitotic), and they have a very high metabolic rate, so they need a constant supply of oxygen and glucose.</p>')
      + chips(['Dendrites', 'Cell body (soma)', 'Axon hillock', 'Axon', 'Myelin sheath', 'Nodes of Ranvier', 'Axon terminals'])
      + say('<p>Dendrites receive signals and the cell body adds them up. If the total reaches threshold at the axon hillock, an action potential travels along the axon, jumping between the nodes of Ranvier in the myelin, to the axon terminals, which pass the message to the next cell.</p>'),
    q: { q: 'Which part decides whether the neuron fires an action potential?', o: ['Axon hillock', 'Dendrites', 'Myelin sheath'], a: 0, why: 'Dendrites collect inputs and the cell body adds them up, but the action potential is triggered at the axon hillock if threshold is reached.' }
  };
})();

// ---------- 5. the action potential (step by step) ----------
const S5 = (() => {
  const TH = -55, NAX = 270, KX = 450, PX = 630, MY0 = 96, MY1 = 116, G0 = 222, G1 = 430;
  const V2Y = (v) => G0 + (40 - v) / 130 * (G1 - G0), TX = (s) => 110 + s / 2.6 * 620;
  const FIRE = [
    { n: 'Rest', a: 0, b: 0.4, d: 2.5, cap: 'At rest: −70 mV, negative inside', txt: 'The inside of the neuron sits at about <strong>−70 mV</strong>, negative compared with the outside. Na⁺ is crowded <strong>outside</strong> and K⁺ is crowded <strong>inside</strong>. The neuron is <em>polarised</em> and ready.', ask: 'Where is most of the sodium? Where is most of the potassium?' },
    { n: 'Stimulus', a: 0.4, b: 0.6, d: 4, cap: 'A stimulus lets a little Na⁺ in: the voltage creeps up to threshold', txt: 'Neurotransmitter from another neuron opens a few gates and a little Na⁺ leaks in. The inside becomes <strong>less negative</strong>. If it reaches <strong>threshold (−55 mV)</strong>, the next stage is triggered.', ask: 'What do you think happens if the stimulus is too small to reach −55 mV? (Try the Too small button.)' },
    { n: 'Depolarisation', a: 0.6, b: 0.78, d: 5, cap: 'Na⁺ gates fly open: Na⁺ rushes in and the voltage shoots up', txt: 'At threshold, voltage-gated <strong>Na⁺ channels fly open</strong>. Na⁺ rushes in (there is far more outside, and the negative inside attracts it). The inside shoots up to about <strong>+30 mV</strong>. This is <strong>depolarisation</strong>.', ask: 'Why does sodium move in, not out?' },
    { n: 'Repolarisation', a: 0.78, b: 1.2, d: 5, cap: 'Na⁺ gates shut, K⁺ gates open: K⁺ flows out and the voltage falls', txt: 'At about +30 mV the Na⁺ gates <strong>close</strong> and voltage-gated <strong>K⁺ gates open</strong>. K⁺ flows <strong>out</strong>, taking positive charge with it, so the inside becomes negative again. This is <strong>repolarisation</strong>.', ask: 'Which ion is moving now, and in which direction?' },
    { n: 'Hyperpolarisation', a: 1.2, b: 1.45, d: 3.5, cap: 'Too much K⁺ leaves: a brief dip below rest', txt: 'The K⁺ gates are slow to close, so a little too much K⁺ leaves and the voltage dips <strong>below rest</strong> (about −80 mV). For a moment it is harder to fire again (the <strong>refractory period</strong>), which keeps the signal travelling in one direction.', ask: 'Why might it be useful that a neuron cannot fire again straight away?' },
    { n: 'Back to rest', a: 1.45, b: 2.45, d: 5, cap: 'Gates close; the pump keeps Na⁺ out and K⁺ in. Ready again.', txt: 'The K⁺ gates close and the voltage settles back at −70 mV. The <strong>sodium-potassium pump</strong>, which works all the time in the background, moves 3 Na⁺ out and 2 K⁺ in each cycle, keeping the neuron ready for the next signal.', ask: 'The whole thing has taken about 2 milliseconds. How many could a neuron fire in one second?' }
  ];
  const SUB = [FIRE[0], { n: 'Stimulus', a: 0.4, b: 0.7, d: 4, cap: 'This stimulus only gets the voltage to about −62 mV', txt: 'This stimulus only lets in enough Na⁺ to reach about <strong>−62 mV</strong>. That is <strong>below threshold</strong>, so the voltage-gated Na⁺ channels stay shut.', ask: 'Will an action potential fire?' }, { n: 'Fizzles out', a: 0.7, b: 1.4, d: 4, cap: 'Below threshold: it fizzles back to rest. No action potential.', txt: 'Without reaching threshold nothing more happens: the voltage drifts back to rest. <strong>No action potential.</strong> It either fires fully or not at all: the <strong>all-or-nothing</strong> principle.', ask: 'So how does a neuron signal a stronger stimulus, if the spikes are all the same size?' }];
  const R = rng(11);
  const NA = Array.from({ length: 7 }, (_, i) => ({ sx: 310 + i * 62 + R() * 20, sy: 38 + R() * 26, ex: 310 + R() * 400, ey: 136 + R() * 26 }));
  const KI = Array.from({ length: 7 }, (_, i) => ({ sx: 300 + i * 62 + R() * 20, sy: 136 + R() * 26, ex: 320 + R() * 400, ey: 38 + R() * 26 }));
  let fire = true, k = 0, p = 0, auto = false, hold = 0;
  const ST_ = () => (fire ? FIRE : SUB);
  const sNow = () => { const s = ST_()[k]; return lerp(s.a, s.b, p); };
  function volt(s) {
    if (s < 0.4) return -70;
    if (!fire) { if (s < 0.7) return lerp(-70, -62, ease(seg(s, 0.4, 0.7))); return lerp(-62, -70, ease(seg(s, 0.7, 1.4))); }
    if (s < 0.6) return lerp(-70, TH, ease(seg(s, 0.4, 0.6)));
    if (s < 0.78) return lerp(TH, 30, ease(seg(s, 0.6, 0.78)));
    if (s < 1.2) return lerp(30, -80, ease(seg(s, 0.78, 1.2)));
    return lerp(-80, -70, ease(seg(s, 1.2, 2.2)));
  }
  const via = (a, g, b, u) => (u < 0.5 ? [lerp(a[0], g[0], ease(u * 2)), lerp(a[1], g[1], ease(u * 2))] : [lerp(g[0], b[0], ease(u * 2 - 1)), lerp(g[1], b[1], ease(u * 2 - 1))]);
  const go = (d) => { k = clamp(k + d, 0, ST_().length - 1); p = d < 0 ? 1 : 0; hold = 0; };
  return {
    title: 'Firing a signal',
    reset() { k = 0; p = 0; hold = 0; },
    controls: () => '<span class="lbl">Stimulus:</span>' + pickBtns('st', [[1, 'Enough to reach threshold'], [0, 'Too small']], fire ? 1 : 0)
      + '<span class="grow"></span><button type="button" class="btn ghost" id="sb">&larr; Back a stage</button><button type="button" class="btn" id="sn">Next stage &rarr;</button><button type="button" class="btn ghost' + (auto ? ' on' : '') + '" id="sa">Auto-play slowly</button>',
    bind(el) {
      bindPick(el, 'st', (v) => { fire = v === '1'; k = 0; p = 0; });
      el.querySelector('#sb').onclick = () => go(-1); el.querySelector('#sn').onclick = () => go(1);
      el.querySelector('#sa').onclick = (e) => { auto = !auto; e.target.classList.toggle('on', auto); if (auto && k === ST_().length - 1 && p >= 1) { k = 0; p = 0; } };
    },
    tick(dt) {
      const s = ST_()[k]; p = Math.min(1, p + dt / s.d);
      if (auto && p >= 1) { if (k < ST_().length - 1) { k++; p = 0; } else if ((hold += dt) > 3) { k = 0; p = 0; hold = 0; } }
    },
    note: () => { const L = ST_(), s = L[k]; return '<h3>Stage ' + (k + 1) + ' of ' + L.length + ': ' + s.n + '</h3><p>' + s.txt + '</p><p class="small"><strong>Ask:</strong> ' + s.ask + '</p>'; },
    draw(x) {
      const L = ST_(), s = sNow(), v = volt(s), cur = L[k];
      // membrane strip
      x.fillStyle = '#f0f9ff'; x.fillRect(60, 24, 680, MY0 - 24); x.fillStyle = v > -20 ? '#fff1f2' : '#eef2ff'; x.fillRect(60, MY1, 680, 58);
      x.fillStyle = '#fcd34d'; x.fillRect(60, MY0, 680, MY1 - MY0);
      txt(x, 'Outside: lots of Na⁺', 66, 40, { size: 12, w: 700, col: '#1e3a8a' }); txt(x, 'Inside: lots of K⁺', 66, 158, { size: 12, w: 700, col: v > -20 ? '#9f1239' : '#3730a3' }); txt(x, v > -20 ? '(now positive!)' : '(negative overall)', 66, 172, { size: 12, col: v > -20 ? '#9f1239' : '#3730a3' });
      const naOpen = fire ? seg(s, 0.58, 0.62) * (1 - seg(s, 0.78, 0.82)) : 0, kOpen = fire ? seg(s, 0.78, 0.82) * (1 - seg(s, 1.35, 1.45)) : 0, pump = fire && s > 1.45;
      [[NAX, naOpen, C.na, 'Na⁺ gate'], [KX, kOpen, C.k, 'K⁺ gate']].forEach(([gx, o, col, l]) => { rr(x, gx - 13 - o * 8, MY0 - 8, 11, 36, 3, col); rr(x, gx + 2 + o * 8, MY0 - 8, 11, 36, 3, col); txt(x, l + (o > 0.5 ? ' OPEN' : ''), gx, MY0 - 14, { size: 11, w: 800, col, align: 'center' }); });
      rr(x, PX - 18, MY0 - 6, 36, 32, 8, pump ? '#c4b5fd' : '#ede9fe', '#7c3aed'); txt(x, 'pump', PX, MY0 - 12, { size: 11, w: 700, col: '#7c3aed', align: 'center' });
      NA.forEach((n, i) => {
        let q = [n.sx, n.sy];
        if (fire && i < 5) { if (s >= 0.6 && s < 0.8) q = via([n.sx, n.sy], [NAX, 106], [n.ex, n.ey], seg(s, 0.6 + i * 0.02, 0.8)); else if (s >= 0.8 && s < 1.5) q = [n.ex, n.ey]; else if (s >= 1.5) q = via([n.ex, n.ey], [PX, 106], [n.sx, n.sy], seg(s, 1.5 + i * 0.12, 2.0 + i * 0.08)); }
        ion(x, q[0], q[1], C.na, '+', 7.5);
      });
      KI.forEach((kk, i) => {
        let q = [kk.sx, kk.sy];
        if (fire && i < 5) { if (s >= 0.8 && s < 1.2) q = via([kk.sx, kk.sy], [KX, 106], [kk.ex, kk.ey], seg(s, 0.8 + i * 0.02, 1.2)); else if (s >= 1.2 && s < 1.55) q = [kk.ex, kk.ey]; else if (s >= 1.55) q = via([kk.ex, kk.ey], [PX, 106], [kk.sx, kk.sy], seg(s, 1.55 + i * 0.12, 2.05 + i * 0.08)); }
        ion(x, q[0], q[1], C.k, '+', 7.5);
      });
      // stage tracker
      const pw = 680 / L.length;
      L.forEach((st, i) => { const on = i === k, done = i < k; rr(x, 60 + i * pw + 3, 184, pw - 6, 26, 13, on ? '#1e3a8a' : done ? '#e0e7ff' : '#fff', on ? '#1e3a8a' : '#c7d2fe', 1.2); let fs = 12, lab = (i + 1) + '. ' + st.n; font(x, { size: fs, w: 700 }); while (fs > 9 && x.measureText(lab).width > pw - 14) { fs -= 0.5; font(x, { size: fs, w: 700 }); } txt(x, lab, 60 + i * pw + pw / 2, 202, { size: fs, w: 700, align: 'center', col: on ? '#fff' : done ? '#3730a3' : C.muted }); });
      // graph
      x.fillStyle = '#fff'; x.fillRect(110, G0, 620, G1 - G0);
      x.fillStyle = 'rgba(99,102,241,.08)'; x.fillRect(TX(cur.a), G0, TX(cur.b) - TX(cur.a), G1 - G0);
      [[30, '+30'], [0, '0'], [-55, '−55'], [-70, '−70'], [-90, '−90']].forEach(([vv, l]) => { line(x, [[110, V2Y(vv)], [730, V2Y(vv)]], '#eef2f7', 1); txt(x, l, 102, V2Y(vv) + 4, { size: 11, align: 'right', col: C.muted }); });
      line(x, [[110, V2Y(TH)], [730, V2Y(TH)]], '#f97316', 1.6, [7, 5]); txt(x, 'Threshold', 726, V2Y(TH) - 6, { size: 12, w: 700, align: 'right', col: '#c2410c' });
      line(x, [[110, V2Y(-70)], [730, V2Y(-70)]], '#94a3b8', 1.4, [4, 4]); txt(x, 'Resting (−70 mV)', 116, V2Y(-70) + 16, { size: 12, w: 600, col: C.muted });
      x.save(); x.translate(40, (G0 + G1) / 2); x.rotate(-Math.PI / 2); txt(x, 'Voltage inside (mV)', 0, 0, { size: 12, w: 600, align: 'center', col: C.muted }); x.restore();
      const pts = []; for (let u = 0; u <= s; u += 0.005) pts.push([TX(u), V2Y(volt(u))]); pts.push([TX(s), V2Y(v)]);
      if (pts.length > 1) line(x, pts, '#1d4ed8', 3.5);
      dot(x, TX(s), V2Y(v), 7, '#1d4ed8', 'rgba(29,78,216,.2)');
      rr(x, 600, G0 + 8, 122, 46, 10, '#fff', '#1d4ed8', 2); txt(x, (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v)) + ' mV', 661, G0 + 40, { size: 24, w: 800, align: 'center', col: '#1d4ed8' });
      caption(x, cur.cap);
    },
    body: learn(['Describe the resting membrane potential and where Na⁺ and K⁺ are', 'Explain the ion movements in depolarisation, repolarisation and hyperpolarisation', 'Explain the all-or-nothing principle'])
      + '<p class="big">Neurons signal with tiny electrical pulses called <strong>action potentials</strong>. The &ldquo;electricity&rdquo; is really charged particles (ions) moving in and out of the cell through gates in its membrane.</p>'
      + box('look', 'Teach it stage by stage', '<p>Press <strong>Next stage</strong> to move through the six stages at your own pace. Each one plays slowly, then waits. The box below explains the current stage and gives a question to ask. Use <strong>Auto-play slowly</strong> to run it all, and <strong>Too small</strong> to show a stimulus that fails.</p>')
      + NOW
      + keypts(['<strong>Rest</strong>: about &minus;70 mV inside. Na⁺ mostly outside, K⁺ mostly inside.', '<strong>Threshold</strong>: about &minus;55 mV. Reach it and the Na⁺ gates open.', '<strong>Depolarisation</strong>: Na⁺ rushes <em>in</em>, up to about +30 mV.', '<strong>Repolarisation</strong>: Na⁺ gates shut, K⁺ flows <em>out</em>, back down.', '<strong>Hyperpolarisation</strong>: a brief dip below rest, then back to &minus;70 mV.', '<strong>All-or-nothing</strong>: it fires fully or not at all. A stronger stimulus means more action potentials per second, not bigger ones.'])
      + askRoom('If a stronger stimulus does not make a bigger action potential, how does the nervous system signal &ldquo;more&rdquo;?', 'It fires action potentials more often (a higher frequency), and it recruits more neurons. In Part 2 you will see the same idea in muscles, called rate coding and recruitment.')
      + oops('Saying the sodium-potassium pump causes repolarisation. Repolarisation is K⁺ flowing out through gates, and it is fast. The pump works slowly in the background to keep Na⁺ out and K⁺ in over time.')
      + vid('BB0qVcp7FOQ', 'Action potential', '7:52', [[81, 'Resting membrane potential'], [185, 'Reaching threshold'], [305, 'Na⁺ gates shut, K⁺ out'], [349, 'Hyperpolarisation'], [450, 'The sodium-potassium pump']])
      + stuck('<p>A muscle fibre fires an action potential in the same way, but it rests a little lower, at about &minus;90 mV. You will see that in Part 2.</p><p>Each patch of membrane that depolarises triggers the next patch along, so the action potential travels along the axon like a row of falling dominoes.</p>')
      + chips(['Resting potential (−70 mV)', 'Threshold (−55 mV)', 'Depolarisation', 'Repolarisation', 'Hyperpolarisation', 'All-or-nothing', 'Na⁺/K⁺ pump'])
      + say('<p>At rest the inside of the neuron is about &minus;70 mV. A stimulus lets sodium in, and if it reaches threshold (&minus;55 mV) the sodium gates open and sodium rushes in (depolarisation). Then potassium flows out (repolarisation), it dips below rest (hyperpolarisation), and it settles back to rest. It is all-or-nothing.</p>'),
    q: { q: 'Which ion rushing <em>into</em> the neuron causes depolarisation?', o: ['Sodium (Na⁺)', 'Potassium (K⁺)', 'Calcium (Ca²⁺)'], a: 0, why: 'Na⁺ rushing in makes the inside positive (depolarisation). K⁺ flowing out brings it back down (repolarisation).' }
  };
})();

// ---------- 6. faster signals ----------
const S6 = (() => {
  const LANES = [
    { y: 105, t: 'Thin, no myelin (e.g. dull pain fibre)', v: 'about 1 m/s', real: 'about 1 s', dur: 7.0, w: 3, my: 0 },
    { y: 235, t: 'Thin, with myelin (e.g. sharp pain fibre)', v: 'about 20 m/s', real: 'about 0.05 s', dur: 3.2, w: 3, my: 14, gap: 56 },
    { y: 365, t: 'Thick, with myelin (alpha motor neuron)', v: 'about 100 m/s', real: 'about 0.01 s', dur: 1.4, w: 7, my: 26, gap: 112 }
  ];
  const X0 = 110, X1 = 690;
  return {
    title: 'Faster signals',
    controls: () => '<span class="lbl">Three axons race over 1 metre:</span><button type="button" class="btn" id="race">Race again</button>',
    bind(el) { el.querySelector('#race').onclick = () => restart(); },
    draw(x, t) {
      line(x, [[X1 + 8, 60], [X1 + 8, 420]], '#0f172a', 2, [5, 5]); txt(x, 'finish', X1 + 8, 52, { size: 12, w: 700, align: 'center' });
      LANES.forEach((L, i) => {
        txt(x, (i + 1) + '. ' + L.t, X0, L.y - 34, { size: 14, w: 700 });
        line(x, [[X0, L.y], [X1, L.y]], '#b45309', L.w);
        const nodes = [];
        if (L.my) { for (let a = X0 + 8; a + L.gap - 8 <= X1; a += L.gap) { rr(x, a, L.y - L.my / 2, L.gap - 10, L.my, L.my / 2, '#e0f2fe', '#7dd3fc'); nodes.push(a - 5); } nodes.push(X1); }
        const u = clamp((t - 0.6) / L.dur);
        if (u > 0 && u < 1) {
          if (!L.my) pulse(x, [lerp(X0, X1, u), L.y]);
          else { const k = Math.min(nodes.length - 1, Math.floor(u * nodes.length)), f = u * nodes.length - k; if (k > 0) { x.beginPath(); x.moveTo(nodes[k - 1], L.y - L.my / 2); x.quadraticCurveTo((nodes[k - 1] + nodes[k]) / 2, L.y - L.my / 2 - 26, nodes[k], L.y - L.my / 2); x.strokeStyle = 'rgba(245,158,11,' + (0.6 * (1 - f)) + ')'; x.lineWidth = 2; x.setLineDash([4, 4]); x.stroke(); x.setLineDash([]); } pulse(x, [nodes[k], L.y]); }
        }
        if (u >= 1) { rr(x, X1 - 160, L.y + 14, 168, 44, 8, '#ecfdf5', '#6ee7b7'); txt(x, 'Speed ' + L.v, X1 - 150, L.y + 32, { size: 12, w: 700, col: '#065f46' }); txt(x, '1 m takes ' + L.real, X1 - 150, L.y + 50, { size: 12, col: '#065f46' }); }
      });
      txt(x, 'Animation slowed right down; real times shown at the finish', 400, 448, { size: 12, col: C.muted, align: 'center' });
      const done = LANES.filter((L) => t - 0.6 >= L.dur).length;
      caption(x, t < 0.6 ? 'Ready…' : done === 0 ? 'Myelinated signals jump from node to node' : done < 3 ? 'Thick, myelinated axons win easily' : 'Thicker and myelinated = much faster');
    },
    body: learn(['Explain how axon diameter and myelin affect conduction speed', 'Calculate how long a signal takes to travel a given distance'])
      + '<p class="big">Not all neurons carry signals at the same speed. Two things make them faster: a <strong>wider axon</strong> and a coat of <strong>myelin</strong>.</p>'
      + box('look', 'Try it', '<p>Press <strong>Race again</strong>. Before it starts, ask the room to predict the finishing order.</p>')
      + keypts(['<strong>Diameter</strong>: a wider axon has less resistance to the current, so the signal spreads faster.', '<strong>Myelin</strong>: the action potential only fires at the nodes of Ranvier, so it <strong>jumps</strong> from node to node. This is <strong>saltatory conduction</strong> (Latin <em>saltare</em>, to jump).', 'Alpha motor neurons are thick and myelinated: about 100 m/s.', 'Thin, unmyelinated fibres (dull pain) are slow: about 1 m/s.'])
      + box('eq', 'Work it out', '<p class="eqn"><var>time</var> = <var>distance</var> &divide; <var>speed</var></p><p>Spine to calf is about 1 m. At 100 m/s: 1 &divide; 100 = 0.01 s (10 ms). At 1 m/s it would take a whole second.</p>')
      + askRoom('A signal travels 1.2 m from the brain to the calf at 80 m/s. How long does that take? A sprinter&rsquo;s reaction time is about 150 ms, so where does the rest of the time go?', '1.2 &divide; 80 = 0.015 s (15 ms). That is only a small part of the reaction time. Most of it is spent detecting the sound, processing and deciding in the brain (integration), crossing synapses, and the muscle building up force.')
      + oops('Thinking myelin makes the action potential bigger. It does not change its size, only how fast it travels.')
      + stuck('<p><strong>Two kinds of pain.</strong> Stub your toe and you feel a sharp first pain, then a slow dull ache a moment later. The sharp pain travels on thin myelinated fibres and the ache on thin unmyelinated ones.</p><p><strong>When myelin is lost.</strong> In multiple sclerosis the myelin is damaged (demyelination), so signals slow down or fail, which can affect balance, coordination and strength.</p>')
      + chips(['Axon diameter', 'Myelin', 'Nodes of Ranvier', 'Saltatory conduction', 'Conduction velocity'])
      + say('<p>Signals travel faster in wider axons because there is less resistance, and in myelinated axons because the action potential jumps from node to node (saltatory conduction). Alpha motor neurons are thick and myelinated, so they are among the fastest.</p>'),
    q: { q: 'A signal travels 0.5 m along an alpha motor neuron at 100 m/s. How long does it take?', o: ['0.005 s (5 ms)', '0.05 s (50 ms)', '0.5 s'], a: 0, why: 'time = distance &divide; speed = 0.5 &divide; 100 = 0.005 s, which is 5 ms.' }
  };
})();

// ---------- 7. the synapse ----------
const S7 = (() => {
  const RX = [290, 350, 410, 470, 530], R = rng(5);
  const ves = [[320, 120], [370, 160], [420, 110], [470, 160], [400, 190]];
  const nt = []; ves.forEach((v, i) => { for (let k = 0; k < 3; k++) nt.push({ v: i, dx: (k - 1) * 6, tx: RX[(i + k) % 5] + (k - 1) * 4, wob: R() * 6.28 }); });
  const ca = Array.from({ length: 8 }, (_, i) => ({ side: i % 2, sy: 160 + R() * 60, ey: 150 + R() * 50, ex: i % 2 ? 470 + R() * 40 : 300 + R() * 40, d: i * 0.05 }));
  const ions = Array.from({ length: 12 }, (_, i) => ({ sx: 260 + R() * 300, sy: 236 + R() * 22, r: i % 5, ex: RX[i % 5] + (R() - 0.5) * 70, ey: 310 + R() * 100, d: i * 0.06 }));
  let ex = 1; const SP = 1.6, CYC = 7.4 * SP;
  return {
    title: 'Crossing the synapse',
    controls: () => '<span class="lbl">Type of synapse:</span>' + pickBtns('ex', [[1, 'Excitatory (glutamate)'], [0, 'Inhibitory (GABA)']], ex),
    bind(el) { bindPick(el, 'ex', (v) => { ex = +v; restart(); }); },
    draw(x, t) {
      const ph = (t % CYC) / SP, flow = seg(ph, 3.7, 5.0), vNow = lerp(-70, ex ? -60 : -78, ease(flow) * (1 - seg(ph, 6.4, 7.2)));
      x.fillStyle = ex ? 'rgb(' + Math.round(lerp(238, 255, flow)) + ',' + Math.round(lerp(242, 241, flow)) + ',' + Math.round(lerp(255, 242, flow)) + ')' : '#eef2ff'; x.fillRect(60, 284, 560, 160);
      x.fillStyle = '#fcd34d'; x.fillRect(60, 270, 560, 14);
      txt(x, 'Next neuron (postsynaptic)', 70, 304, { size: 13, w: 700, col: '#92400e' });
      const open = seg(ph, 3.3, 3.7) * (1 - seg(ph, 6.6, 7.2));
      RX.forEach((rx) => { rr(x, rx - 12 - open * 7, 258, 10, 34, 3, C.k); rr(x, rx + 2 + open * 7, 258, 10, 34, 3, C.k); });
      const glow = seg(ph, 0.8, 1.0) * (1 - seg(ph, 1.8, 2.4));
      rr(x, 382, -10, 56, 70, 0, '#fde68a', null);
      x.beginPath(); x.ellipse(410, 150, 170, 72, 0, 0, 7); x.fillStyle = glow ? 'rgba(253,186,116,' + (0.55 + 0.45 * glow) + ')' : '#fde68a'; x.fill(); x.strokeStyle = '#d97706'; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#fde68a'; x.fillRect(384, 60, 52, 30); line(x, [[382, -10], [382, 80]], '#d97706', 2); line(x, [[438, -10], [438, 80]], '#d97706', 2);
      txt(x, 'Axon terminal', 600, 104, { size: 14, w: 700, col: '#92400e' }); txt(x, '(presynaptic)', 600, 122, { size: 12, col: '#92400e' });
      txt(x, 'Synaptic cleft (the gap)', 600, 246, { size: 13, w: 600, col: C.muted });
      const cOpen = seg(ph, 0.9, 1.1) * (1 - seg(ph, 1.8, 2.0));
      [[262, 196], [558, 196]].forEach(([a, b]) => rr(x, a - 6, b - 14 - cOpen * 4, 12, 28 + cOpen * 8, 3, C.ca));
      ca.forEach((c) => { const u = ease(seg(ph, 0.95 + c.d, 1.7 + c.d)); if (ph < 0.95 || ph > 2.6) return; const sx = c.side ? 600 : 220; dot(x, lerp(sx, c.ex, u), lerp(c.sy, c.ey, u), 6, C.ca); txt(x, '2+', lerp(sx, c.ex, u), lerp(c.sy, c.ey, u) + 4, { size: 8, w: 700, col: '#fff', align: 'center' }); });
      if (ph < 1) pulse(x, [410, lerp(0, 100, ease(ph))]);
      const mv = ease(seg(ph, 1.6, 2.3)), fade = 1 - seg(ph, 2.3, 2.6), ntc = ex ? C.glu : '#c2410c';
      ves.forEach(([vx, vy]) => { if (fade <= 0) return; const y = lerp(vy, 206, mv); x.globalAlpha = fade; dot(x, vx, y, 15, '#fff7ed'); x.strokeStyle = '#d97706'; x.lineWidth = 1.5; x.stroke(); [[-5, -4], [5, -4], [0, 5]].forEach(([a, b]) => dot(x, vx + a, y + b, 3.5, ntc)); x.globalAlpha = 1; });
      if (ph > 2.3) nt.forEach((a) => { const u = ease(seg(ph, 2.3, 3.3)), vx = ves[a.v][0]; dot(x, lerp(vx + a.dx, a.tx, u) + Math.sin(ph * 6 + a.wob) * 4 * (1 - u), lerp(212, 254, u), 5, ntc); });
      if (ph > 3.6 && ph < 6.9) ions.forEach((n) => {
        const u = seg(ph, 3.6 + n.d, 4.8 + n.d), rx = RX[n.r]; let X, Y;
        if (u < 0.5) { const v = ease(u * 2); X = lerp(n.sx, rx - 2, v); Y = lerp(n.sy, 276, v); } else { const v = ease(u * 2 - 1); X = lerp(rx - 2, n.ex, v); Y = lerp(276, n.ey, v); }
        ion(x, X, Y, ex ? C.na : C.cl, ex ? '+' : '−', 7);
      });
      const MX = 700, Vy = (v) => 300 + (-50 - v) / 35 * 130;
      rr(x, MX - 50, 278, 100, 172, 10, '#fff', '#cbd5e1');
      txt(x, 'Next neuron', MX, 296, { size: 12, w: 700, align: 'center' });
      line(x, [[MX - 30, Vy(-55)], [MX + 30, Vy(-55)]], '#f97316', 2, [5, 4]); txt(x, '−55 fire', MX + 46, Vy(-55) - 4, { size: 10, w: 700, align: 'right', col: '#c2410c' });
      line(x, [[MX - 30, Vy(-70)], [MX + 30, Vy(-70)]], '#94a3b8', 1.5, [3, 3]); txt(x, '−70 rest', MX + 46, Vy(-70) - 4, { size: 10, w: 600, align: 'right', col: C.muted });
      rr(x, MX - 10, Vy(vNow), 20, Vy(-85) - Vy(vNow), 4, ex ? '#93c5fd' : '#bef264');
      txt(x, Math.round(vNow) + ' mV', MX, 442, { size: 13, w: 800, align: 'center' });
      dot(x, 26, 22, 6, C.ca); txt(x, 'Calcium (Ca²⁺)', 40, 27, { size: 12, w: 600 });
      dot(x, 26, 44, 5, ntc); txt(x, ex ? 'Glutamate (excites)' : 'GABA (inhibits)', 40, 49, { size: 12, w: 600 });
      ion(x, 26, 68, ex ? C.na : C.cl, ex ? '+' : '−', 7); txt(x, ex ? 'Sodium (Na⁺)' : 'Chloride (Cl⁻)', 40, 73, { size: 12, w: 600 });
      caption(x, ph < 1 ? '1. An action potential arrives at the axon terminal' : ph < 1.6 ? '2. Calcium gates open and Ca²⁺ flows in' : ph < 2.3 ? '3. Calcium makes the vesicles move to the edge and fuse' : ph < 3.3 ? '4. Neurotransmitter crosses the gap' : ph < 3.7 ? '5. It binds to receptors and the gates open' : ex ? '6. Na⁺ flows in: the next neuron moves towards threshold' : '6. Cl⁻ flows in: the next neuron moves further from threshold');
    },
    body: learn(['Describe, in order, what happens at a chemical synapse', 'Distinguish an excitatory synapse from an inhibitory one', 'Explain how a neuron adds up its inputs (summation)'])
      + '<p class="big">Neurons do not touch. Where one neuron meets the next there is a tiny gap, the <strong>synapse</strong>. The signal crosses it as a chemical: electrical &rarr; chemical &rarr; electrical.</p>'
      + box('look', 'Try it', '<p>Watch the excitatory synapse, then the inhibitory one, and keep an eye on the meter. Use <strong>Pause</strong> to stop on each numbered stage and talk it through.</p>')
      + keypts(['The action potential reaches the axon terminal.', '<strong>Calcium</strong> gates open and Ca²⁺ flows in.', 'Calcium makes <strong>vesicles</strong> release <strong>neurotransmitter</strong> into the gap.', 'It diffuses across and binds to <strong>receptors</strong> on the next neuron.', '<strong>Excitatory</strong> (e.g. glutamate): Na⁺ in, towards threshold. <strong>Inhibitory</strong> (e.g. GABA): Cl⁻ in, away from threshold.', 'One input rarely fires the next neuron. It adds up (<strong>summation</strong>) all its excitatory and inhibitory inputs: integration at the level of one cell.'])
      + askRoom('Caffeine blocks receptors for adenosine, a chemical that normally makes neurons less excitable. What effect might that have, and why do athletes use it?', 'It removes some of the brake on neurons, so they fire more easily. Athletes often feel more alert and find exercise feels easier, which is one reason caffeine is used before training and competition.')
      + oops('Thinking the signal jumps across the gap as electricity. The neurotransmitter has to diffuse across, which is why every synapse adds a small delay (about half a millisecond).')
      + vid('fhiJo1QYGtA', 'Synaptic transmission', '4:49', [[96, 'Calcium gates open'], [122, 'Vesicles release their contents'], [138, 'Neurotransmitter crosses'], [197, 'Inhibitory synapses'], [263, 'At a muscle: acetylcholine']])
      + stuck('<p>Neurons can synapse with other neurons, with muscle fibres and with glands. Where a motor neuron meets a muscle fibre it is called the <strong>neuromuscular junction</strong>, and the transmitter is always <strong>acetylcholine</strong>. That is where Part 2 picks up the story.</p><p>Inhibition matters in sport: when you contract your quadriceps, inhibitory signals help your hamstrings relax so they do not fight the movement (step 9).</p>')
      + chips(['Synapse', 'Presynaptic', 'Postsynaptic', 'Calcium', 'Vesicle', 'Neurotransmitter', 'Excitatory', 'Inhibitory', 'Summation'])
      + say('<p>When an action potential reaches the axon terminal, calcium flows in and makes vesicles release neurotransmitter into the synaptic cleft. It binds to receptors on the next neuron. An excitatory transmitter lets sodium in and moves it towards threshold, an inhibitory one makes it more negative.</p>'),
    q: { q: 'What makes the vesicles release their neurotransmitter?', o: ['Calcium flowing into the axon terminal', 'Potassium leaving the axon', 'Chloride entering the next neuron'], a: 0, why: 'The action potential opens calcium gates at the terminal. Calcium flowing in is the trigger for the vesicles to fuse and release.' }
  };
})();

// ---------- 8. sensing your body: spindles and GTOs ----------
const S8 = (() => {
  // Each scenario gives stretch (0..1) and voluntary force (0..1) over time. ph lists its phases in order:
  // [end time, heading, what is happening, teaching point, question for the room]. A phase starts where the last one ended.
  const SCN = {
    quick: { n: 'Quick stretch (landing)', cyc: 10, st: (t) => 0.05 + 0.5 * ease(seg(t, 1.2, 1.5)) * (1 - ease(seg(t, 6.5, 8))), f: () => 0.08, ph: [
      [1.2, 'Ready', 'The muscle is relaxed. The spindle still fires a little all the time, keeping the CNS informed. Its own <strong>gamma motor neurons</strong> keep it taut so it stays sensitive.', 'A spindle is never silent. This steady background firing is why muscles have <strong>tone</strong> even at rest.', 'Why would a slack spindle be a problem in the middle of a movement?'],
      [1.9, 'Fast stretch', 'Landing suddenly stretches the muscle. The spindle senses the <strong>speed</strong> of stretch and fires a big burst along its fast <strong>type Ia</strong> sensory fibre (blue).', 'Spindles report <strong>how fast</strong> the muscle is stretched (the dynamic response) as well as how far. Type Ia fibres are large and myelinated, so the message travels very fast.', 'Look at the spindle spike train. Why is the burst so much bigger than in the slow stretch?'],
      [3.6, 'Stretch reflex', 'In the spinal cord the Ia fibre synapses <strong>directly</strong> on the <strong>alpha motor neuron</strong> (one synapse, so monosynaptic). The <strong>same muscle contracts</strong> to resist the stretch. At the same time the opposite muscle is told to relax: <strong>reciprocal inhibition</strong>.', 'One synapse makes this the fastest reflex in the body. The stretched muscle contracts and its antagonist relaxes, so the two do not fight each other.', 'Where does this reflex help in sport? Think about landing, plyometrics and the stretch&ndash;shortening cycle.'],
      [6.5, 'Holding the stretch', 'Once the stretch stops changing, spindle firing settles to a steady level that reports the new <strong>length</strong>.', 'When the stretch stops, the burst fades and the spindle gives a steady <strong>static response</strong> that reports length only.', 'Is the CNS now being told about speed or about length?'],
      [10, 'Released', 'The muscle shortens again and the spindle quietens down.', 'Gamma motor neurons tighten the spindle as the muscle shortens, so it is ready for the next stretch.', '']] },
    slow: { n: 'Slow stretch (cool-down)', cyc: 13, st: (t) => 0.05 + 0.65 * seg(t, 1, 6) * (1 - ease(seg(t, 9.5, 11))), f: () => 0.05, ph: [
      [1, 'Ready', 'Relaxed muscle, spindle ticking over.', 'Same starting point as the quick stretch, a low steady background firing.', ''],
      [6, 'Slow stretch', 'The muscle lengthens slowly. Spindle firing rises gently with <strong>length</strong>, but there is no big burst because the stretch is slow. Compare the spindle firing lines with the quick stretch.', 'Firing rises with length (the static response), but the stretch is too slow for a big dynamic burst.', 'Compare this spike train with the quick stretch. What is different, and why?'],
      [9.5, 'Holding it', 'Firing stays steady. It never crosses the level that triggers a strong reflex, so the muscle stays relaxed and can be stretched.', 'Firing stays below the level that triggers a strong stretch reflex, so the muscle stays relaxed. This is why static stretches are slow and held.', 'Why are fast, bouncing (ballistic) stretches less useful for gaining range in a cool-down?'],
      [13, 'Released', 'Back to resting length.', 'The muscle returns to resting length and spindle firing returns to its background level.', '']] },
    heavy: { n: 'Heavy lift (tension)', cyc: 12, st: () => 0.15, f: (t) => 0.1 + 0.9 * ease(seg(t, 1, 4.5)) * (1 - ease(seg(t, 8, 9.5))), ph: [
      [1, 'Ready', 'Light contraction, little tension in the tendon. The GTO is quiet.', 'The GTO sits <strong>in series</strong> with the muscle fibres, at the muscle&ndash;tendon junction, so it feels the pull that the fibres put on the tendon.', ''],
      [4.5, 'Pulling harder', 'As force rises, the tendon is pulled tight and the <strong>GTO</strong> fires faster along its <strong>type Ib</strong> sensory fibre (green). It senses <strong>tension</strong>, not length. Notice the stretch gauge barely moves.', 'GTO firing rises with <strong>tension</strong>. The muscle length hardly changes, which shows the GTO senses force, not length.', 'Why can a GTO fire during an isometric contraction, when the muscle does not change length?'],
      [8, 'GTO says ease off', 'In the spinal cord the Ib fibre excites an <strong>inhibitory interneuron</strong> (purple), which <strong>inhibits the alpha motor neuron</strong> of the same muscle. This is <strong>autogenic inhibition</strong>, so the muscle relaxes a little, protecting the tendon. The opposite muscle is excited.', 'Autogenic inhibition needs an interneuron, so it uses at least two synapses (polysynaptic). It acts as a brake on force in the same muscle.', 'Is this reflex faster or slower than the stretch reflex? Explain why using the number of synapses.'],
      [12, 'Lowering the load', 'Tension drops and the GTO goes quiet.', 'As tension falls the GTO goes quiet and the brake is released.', '']] },
    pnf: { n: 'PNF stretch', cyc: 15, st: (t) => 0.05 + 0.5 * ease(seg(t, 0.8, 3)) + 0.3 * ease(seg(t, 8, 10.2)) - 0.8 * ease(seg(t, 13, 14.2)), f: (t) => 0.05 + 0.75 * ease(seg(t, 3.8, 5)) * (1 - ease(seg(t, 7, 7.6))), ph: [
      [3, 'Stretch', 'A partner takes the hamstring into a stretch. The spindle reports the length.', 'Contract&ndash;relax PNF starts with a passive stretch to the point of mild tension.', ''],
      [3.8, 'Hold', 'Hold at the point of mild tension.', 'The spindle settles to a steady static response.', ''],
      [7.6, 'Push (isometric)', 'The athlete pushes against the partner without moving. Tension rises, so the <strong>GTO fires</strong> (Ib) and, through the interneuron, inhibits the muscle (autogenic inhibition).', 'The isometric push raises tendon tension without changing length, so the GTO fires and the stretched muscle is inhibited.', 'Which sensor is doing the work in this phase, and what does it sense?'],
      [10.2, 'Relax and stretch further', 'The athlete relaxes and the partner takes the limb further. Helped by that inhibition (and getting used to the stretch), the range is now bigger.', 'Range increases. Autogenic inhibition is the traditional explanation, but much of the gain is now thought to come from a greater <strong>tolerance of stretch</strong> (Sharman, Cresswell and Riek, 2006).', 'If the inhibition only lasts a moment, what else might explain the extra range?'],
      [13, 'Hold', 'Hold the new range.', 'The spindle now reports a longer length.', ''],
      [15, 'Release', 'Back to resting length.', 'The muscle returns to resting length.', '']] },
    free: { n: 'Try it yourself', cyc: 1e9, st: () => fs, f: () => ff, ph: [[1e9, 'Your turn', 'Drag the sliders. Try a quick stretch, then a slow one, then a hard contraction.', 'Fast stretch, spindle and stretch reflex. High tension, GTO and autogenic inhibition.', 'Can you make the spindle fire hard without the GTO firing at all?']] }
  };
  const phaseAt = (S, t) => { const i = S.ph.findIndex((p) => t < p[0]); return i < 0 ? S.ph.length - 1 : i; };
  const phStart = (S, i) => (i ? S.ph[i - 1][0] : 0);
  // view: 'smooth' plays each scenario on a loop; 'phase' plays one phase in slow motion, then pauses at its end.
  let view = 'smooth', pi = 0, held = false;
  let sc = 'quick', fs = 0.2, ff = 0.1, tt = 0, now = 0, lastS = null, vel = 0, reflex = 0, inhib = 0, acc = [0, 0, 0];
  const spikes = [[], [], []], trav = []; const lastTrav = [0, 0, 0], K = {};
  const CX = 110, CY = 92, cyM = 262;

  // Part A: sorting task shown above the animation (taught first)
  const CARDS = [
    ['Lies in parallel with the muscle fibres, inside the muscle belly', 0, 'Spindles sit alongside the ordinary muscle fibres, so they are stretched whenever the muscle is stretched.'],
    ['Lies in series with the muscle fibres, where the muscle joins the tendon', 1, 'The GTO sits at the muscle&ndash;tendon junction, so it feels every pull the muscle puts on the tendon.'],
    ['Detects a change in muscle length', 0, 'Length is the spindle&rsquo;s job.'],
    ['Detects how fast the muscle is being stretched', 0, 'Spindles respond most to fast stretch, which is why bouncing stretches trigger a reflex.'],
    ['Detects tension (force) in the tendon', 1, 'The GTO senses tension, not length.'],
    ['Sends signals on fast type Ia sensory fibres', 0, 'Ia fibres are among the fastest sensory fibres in the body.'],
    ['Sends signals on type Ib sensory fibres', 1, 'The GTO uses Ib fibres.'],
    ['Makes the stretched muscle contract (stretch reflex)', 0, 'The Ia fibre synapses directly on the alpha motor neuron: one synapse.'],
    ['Makes the contracting muscle relax (autogenic inhibition)', 1, 'The Ib fibre excites an inhibitory interneuron, which inhibits the alpha motor neuron.'],
    ['Has its own gamma motor neurons to keep it taut and sensitive', 0, 'Gamma motor neurons tighten the spindle as the muscle shortens, so it never goes slack.'],
    ['Protects the muscle from being over-stretched', 0, 'Contracting against a sudden stretch protects the muscle.'],
    ['Protects the tendon from too much tension', 1, 'Relaxing the muscle under very high tension protects the tendon.'],
    ['A proprioceptor that sends information in to the CNS', 2, 'Both are proprioceptors carried on afferent (sensory) fibres.'],
    ['Can produce a reflex in the spinal cord without waiting for the brain', 2, 'Both reflexes are organised in the spinal cord, and the brain is told afterwards.'],
    ['Also changes the opposite (antagonist) muscle', 2, 'Spindle: the antagonist relaxes (reciprocal inhibition). GTO: the antagonist is excited.']
  ];
  const BINS = [['Muscle spindle', '#0284c7'], ['Golgi tendon organ', '#15803d'], ['Both', '#7c3aed']];
  const SUMTAB = '<table class="sum cmp"><tr><th></th><th>Muscle spindle</th><th>Golgi tendon organ (GTO)</th></tr>'
    + '<tr><td>Where</td><td>Inside the muscle belly, <strong>in parallel</strong> with the fibres</td><td>At the muscle&ndash;tendon junction, <strong>in series</strong> with the fibres</td></tr>'
    + '<tr><td>Senses</td><td><strong>Length</strong>, and how <strong>fast</strong> it is stretched</td><td><strong>Tension</strong> (force)</td></tr>'
    + '<tr><td>Sensory fibre</td><td>Type Ia (very fast)</td><td>Type Ib</td></tr>'
    + '<tr><td>Pathway</td><td>Ia synapses directly on the alpha motor neuron (monosynaptic)</td><td>Ib excites an inhibitory interneuron, which inhibits the alpha motor neuron</td></tr>'
    + '<tr><td>Response</td><td>The stretched muscle <strong>contracts</strong> (stretch reflex)</td><td>The muscle <strong>relaxes</strong> (autogenic inhibition)</td></tr>'
    + '<tr><td>Opposite muscle</td><td>Relaxes (reciprocal inhibition)</td><td>Is excited</td></tr>'
    + '<tr><td>Protects</td><td>The muscle from over-stretching</td><td>The tendon from too much tension</td></tr>'
    + '<tr><td>In sport</td><td>Landing, ankle roll, ballistic stretching</td><td>Maximal lifts, PNF stretching</td></tr></table>';
  let placed = {}, pick = null;
  const ORDER = [3, 12, 1, 8, 5, 10, 14, 0, 6, 11, 2, 9, 13, 4, 7];
  function pre(el) {
    const left = ORDER.filter((i) => placed[i] === undefined), done = !left.length;
    el.innerHTML = '<div class="prehead"><span class="tag">Part A</span><h3>Sort it first: spindle, GTO or both?</h3><span class="muted small">' + (CARDS.length - left.length) + ' of ' + CARDS.length + '</span></div>'
      + '<p class="small muted" style="margin:.1rem 0 .5rem">Click a card, then click the box it belongs in. Do it in pairs before you watch the animation.</p>'
      + '<div class="spool">' + left.map((i) => '<button type="button" class="schip' + (pick === i ? ' sel' : '') + '" data-k="' + i + '">' + CARDS[i][0] + '</button>').join('') + (done ? '<span class="small" style="color:#15803d;font-weight:700">All sorted. Now compare with the table below.</span>' : '') + '</div>'
      + '<div class="sbins">' + BINS.map(([n, col], b) => '<button type="button" class="sbin" data-b="' + b + '" style="border-color:' + col + '"><strong style="color:' + col + '">' + n + '</strong>' + CARDS.map((c, i) => (placed[i] === b ? '<span class="schip ok">' + c[0] + '</span>' : '')).join('') + '</button>').join('') + '</div>'
      + '<p class="snote" id="snote">' + (el.dataset.msg || '&nbsp;') + '</p>'
      + (done ? '<details class="cmpd" open><summary>The answer table</summary>' + SUMTAB + '</details>' : '<details class="cmpd"><summary>Lecturer: show the answer table</summary>' + SUMTAB + '</details>')
      + '<div class="srow"><button type="button" class="btn ghost" id="sreset">Reset the cards</button>' + (done ? '' : '<button type="button" class="btn ghost" id="sall">Place all the cards</button>') + '<span class="grow"></span><span class="small muted"><strong>Part B</strong>: then watch it happen in the animation below &darr;</span></div>';
    el.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { pick = +b.dataset.k; el.dataset.msg = 'Where does <strong>' + CARDS[pick][0].toLowerCase() + '</strong> go?'; pre(el); }));
    el.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => {
      if (pick === null) { el.dataset.msg = 'Click a card first.'; return pre(el); }
      const bin = +b.dataset.b;
      if (CARDS[pick][1] === bin) { placed[pick] = bin; el.dataset.msg = '<strong>Yes.</strong> ' + CARDS[pick][2]; pick = null; }
      else el.dataset.msg = '<strong>Not there.</strong> Think again: ' + (CARDS[pick][1] === 2 ? 'could it be true of both?' : 'is it about length or tension?');
      pre(el);
    }));
    el.querySelector('#sreset').onclick = () => { placed = {}; pick = null; el.dataset.msg = ''; pre(el); };
    const all = el.querySelector('#sall'); if (all) all.onclick = () => { CARDS.forEach((c, i) => (placed[i] = c[1])); pick = null; el.dataset.msg = 'All cards placed.'; pre(el); };
  }
  function clearSim() { tt = 0; reflex = 0; inhib = 0; lastS = null; vel = 0; acc = [0, 0, 0]; spikes.forEach((a) => (a.length = 0)); trav.length = 0; held = false; }
  // One step of the simulation: stretch and force from the scenario, spindle and GTO firing, reflexes and travelling signals.
  function sim(dt) {
    tt += dt; now += dt; const S = SCN[sc], t = tt % S.cyc, st = S.st(t), f = S.f(t);
    if (lastS === null) lastS = st; vel = dt > 0 ? lerp(vel, (st - lastS) / Math.max(dt, 0.001), 0.2) : vel; lastS = st;
    const r = rates(st, f);
    reflex = r[0] > 110 ? Math.min(1, reflex + dt * 4) : Math.max(0, reflex - dt * 0.9);
    inhib = r[1] > 95 ? Math.min(1, inhib + dt * 2) : Math.max(0, inhib - dt * 1.5);
    const act = clamp(f + 0.55 * reflex - 0.3 * inhib);
    r.push(3 + 70 * act);
    const g = geo(st), P = paths(g), PL = [P.sp, P.gt, P.mo];
    r.forEach((rt, i) => { acc[i] += rt * dt; while (acc[i] >= 1) { acc[i] -= 1; spikes[i].push(now); if (now - lastTrav[i] > 0.09) { lastTrav[i] = now; trav.push({ i, t0: now }); } } spikes[i] = spikes[i].filter((s) => now - s < 4); });
    while (trav.length && now - trav[0].t0 > 0.7) trav.shift();
    K.st = st; K.f = f; K.act = act; K.r = r;
  }
  // Go to the start of phase i: replay the scenario quickly up to that point so the reflex state is right.
  function jump(i) {
    const S = SCN[sc]; pi = clamp(i, 0, S.ph.length - 1); clearSim();
    const start = phStart(S, pi); while (tt < start - 1e-6) sim(Math.min(1 / 60, start - tt));
    held = false;
  }
  // Clicking a phase in the NOW box switches to phase-by-phase view at that phase.
  document.addEventListener('click', (e) => { const b = e.target.closest('#nowNote [data-ph]'); if (!b || ST[cur].title !== 'Sensing your body' || sc === 'free') return; view = 'phase'; jump(+b.dataset.ph); refreshCtrls(); });
  const rates = (st, f) => [6 + 55 * st + Math.min(170, 240 * Math.max(0, vel)), 2 + 120 * Math.max(0, f - 0.1)];
  const geo = (st) => { const L = 360 + 130 * st, M0 = 170, M1 = M0 + L; return { L, M0, M1, sx: (M0 + M1) / 2, gx: M1 + 42 }; };
  const paths = (g) => ({
    sp: [[g.sx, cyM - 10], [g.sx, 190], [260, 120], [150, 76], [CX + 14, CY - 22]],
    gt: [[g.gx, cyM - 8], [g.gx, 160], [300, 92], [CX + 22, CY - 14]],
    mo: [[CX + 10, CY + 26], [150, 170], [220, 214], [g.M0 + 70, cyM - 30]]
  });
  return {
    title: 'Sensing your body',
    pre,
    reset() { if (view === 'phase' && sc !== 'free') jump(pi); else clearSim(); },
    controls: () => '<span class="lbl">Scenario:</span>' + pickBtns('sc', Object.entries(SCN).map(([k, v]) => [k, v.n]), sc)
      + (sc === 'free' ? '<label class="lbl" for="sl1">Stretch</label><input type="range" id="sl1" min="0" max="100" value="' + Math.round(fs * 100) + '"><label class="lbl" for="sl2">Contract</label><input type="range" id="sl2" min="0" max="100" value="' + Math.round(ff * 100) + '">'
        : '<span class="lbl">View:</span>' + pickBtns('vw', [['smooth', 'Smooth animation'], ['phase', 'Phase by phase']], view)
          + (view === 'phase' ? '<button type="button" class="btn ghost" id="phb"' + (pi ? '' : ' disabled') + '>&larr; Phase</button><output id="pho">Phase ' + (pi + 1) + ' of ' + SCN[sc].ph.length + '</output><button type="button" class="btn" id="phn"' + (pi < SCN[sc].ph.length - 1 ? '' : ' disabled') + '>Next phase &rarr;</button><button type="button" class="btn ghost" id="phr">Replay phase</button>' : '')),
    bind(el) {
      bindPick(el, 'sc', (v) => { sc = v; pi = 0; if (view === 'phase' && v !== 'free') jump(0); else clearSim(); refreshCtrls(); });
      bindPick(el, 'vw', (v) => { view = v; if (v === 'phase') jump(phaseAt(SCN[sc], tt % SCN[sc].cyc)); held = false; refreshCtrls(); });
      const a = el.querySelector('#sl1'), b = el.querySelector('#sl2'); if (a) { a.oninput = () => (fs = a.value / 100); b.oninput = () => (ff = b.value / 100); }
      const pb = el.querySelector('#phb'), pn = el.querySelector('#phn'), pr = el.querySelector('#phr');
      if (pb) pb.onclick = () => { jump(pi - 1); refreshCtrls(); };
      if (pn) pn.onclick = () => { jump(pi + 1); refreshCtrls(); };
      if (pr) pr.onclick = () => jump(pi);
    },
    tick(dt) {
      if (view !== 'phase' || sc === 'free') return sim(dt);
      if (held) return;
      const S = SCN[sc], end = S.ph[pi][0], speed = Math.min(1, (end - phStart(S, pi)) / 2.5);
      let d = dt * speed; if (tt + d >= end - 1e-4) { d = Math.max(0, end - 1e-4 - tt); held = true; }
      sim(d);
    },
    note() {
      const S = SCN[sc], t = tt % S.cyc, i = view === 'phase' && sc !== 'free' ? pi : phaseAt(S, t), p = S.ph[i];
      const strip = S.ph.length > 1 ? '<div class="phs">' + S.ph.map((q, k) => '<button type="button" data-ph="' + k + '" class="' + (k === i ? 'on' : k < i ? 'done' : '') + '">' + (k + 1) + '. ' + q[1] + '</button>').join('') + '</div>' : '';
      return strip + '<h3>' + S.n + (S.ph.length > 1 ? ', phase ' + (i + 1) + ' of ' + S.ph.length + ', ' + p[1] : '') + '</h3><p>' + p[2] + '</p><p class="tp"><strong>Teaching point.</strong> ' + p[3] + '</p>' + (p[4] ? '<p class="tq"><strong>Ask.</strong> ' + p[4] + '</p>' : '')
        + (view === 'phase' && held ? '<p class="small muted">End of this phase. Press <strong>Next phase</strong>, or click any phase above.</p>' : '');
    },
    draw(x) {
      const S = SCN[sc], t = tt % S.cyc, st = K.st ?? S.st(t), act = K.act ?? S.f(t), r = K.r || [...rates(st, S.f(t)), 3], g = geo(st), P = paths(g), PL = [P.sp, P.gt, P.mo];
      // spinal cord
      x.beginPath(); x.ellipse(CX, CY, 64, 54, 0, 0, 7); x.fillStyle = '#f8fafc'; x.fill(); x.strokeStyle = '#94a3b8'; x.lineWidth = 1.5; x.stroke();
      x.beginPath(); x.ellipse(CX, CY, 30, 34, 0, 0, 7); x.fillStyle = '#e7e5e4'; x.fill();
      txt(x, 'Spinal cord', CX, 26, { size: 13, w: 700, align: 'center', col: C.muted });
      // inhibitory interneuron
      if (inhib > 0.05) dot(x, CX + 20, CY + 4, 7 + 6 * inhib, hexA(C.inter, 0.25 * inhib)); dot(x, CX + 20, CY + 4, 7, C.inter); if (inhib > 0.05) { txt(x, '−', CX + 34, CY + 10, { size: 22, w: 800, col: '#dc2626' }); }
      dot(x, CX + 10, CY + 24, 8, C.mot);
      // bones, tendons, muscle
      rr(x, 30, cyM - 70, 40, 140, 10, '#e7e5e4', '#a8a29e'); rr(x, g.M1 + 84, cyM - 70, 40, 140, 10, '#e7e5e4', '#a8a29e');
      line(x, [[70, cyM], [g.M0, cyM]], '#d6d3d1', 12); line(x, [[g.M1, cyM], [g.M1 + 84, cyM]], '#d6d3d1', 12);
      const thick = 1 + 0.35 * act - 0.22 * st;
      x.beginPath(); x.ellipse(g.sx, cyM, g.L / 2, 48 * thick, 0, 0, 7); x.fillStyle = 'rgb(' + Math.round(lerp(254, 220, act)) + ',' + Math.round(lerp(202, 38, act)) + ',' + Math.round(lerp(202, 38, act)) + ')'; x.fill(); x.strokeStyle = '#b91c1c'; x.lineWidth = 1.5; x.stroke();
      for (let i = -2; i <= 2; i++) line(x, [[g.M0 + 34, cyM + i * 15 * thick], [g.M1 - 34, cyM + i * 15 * thick]], 'rgba(127,29,29,.18)', 1.5);
      // spindle with a coiled sensory ending that opens up when stretched
      x.beginPath(); x.ellipse(g.sx, cyM, 62 + 40 * st, 11 - 3 * st, 0, 0, 7); x.fillStyle = '#dbeafe'; x.fill(); x.strokeStyle = C.sens; x.lineWidth = 2; x.stroke();
      for (let i = -4; i <= 4; i++) { x.beginPath(); x.ellipse(g.sx + i * (8 + 6 * st), cyM, 3 + 2 * st, 7 - 2 * st, 0, 0, 7); x.strokeStyle = C.sens; x.lineWidth = 1.6; x.stroke(); }
      tag(x, 'Muscle spindle', g.sx, cyM + 48 * thick + 26, C.sens, 'center');
      // GTO: collagen strands squeeze the nerve endings as tension rises
      const tens = clamp(act + 0.15 * st), amp = 6 * (1 - tens) + 1;
      for (let j = -1; j <= 1; j++) { const pts = []; for (let i = 0; i <= 12; i++) pts.push([g.gx - 28 + i * 4.7, cyM + j * 6 + (i % 2 ? amp : -amp) * 0.5]); line(x, pts, '#a8a29e', 1.6); }
      for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(g.gx - 16 + i * 11, cyM, 3.5, 9 - 3 * tens, 0, 0, 7); x.strokeStyle = '#15803d'; x.lineWidth = 2; x.stroke(); }
      tag(x, 'GTO (in the tendon)', g.gx, cyM + 96, '#15803d', 'center');
      // nerve paths with travelling signals
      line(x, P.sp, C.sens, 2.5); line(x, P.gt, '#15803d', 2.5); line(x, P.mo, inhib > 0.3 ? '#fcd34d' : C.mot, 2.5);
      txt(x, 'Ia fibre from the spindle', 262, 142, { size: 11, w: 700, col: C.sens }); txt(x, 'Ib fibre from the GTO', 178, 68, { size: 11, w: 700, col: '#15803d' }); txt(x, 'alpha motor neuron', 226, 200, { size: 11, w: 700, col: C.mot });
      dot(x, 10, 160, 4, C.inter); txt(x, 'inhibitory interneuron', 17, 164, { size: 10, w: 700, col: C.inter });
      const cols = [C.sens, '#15803d', C.mot];
      trav.forEach((v) => { const u = (now - v.t0) / 0.7; if (u <= 1) dot(x, ...along(PL[v.i], u), 4.5, cols[v.i]); });
      // gauges
      [['Stretch', st, C.sens], ['Tension', tens, '#15803d']].forEach(([l, v, col], i) => { const X = 470 + i * 160; txt(x, l, X, 30, { size: 12, w: 700, col }); rr(x, X, 38, 130, 14, 7, '#f1f5f9', '#cbd5e1', 1); rr(x, X, 38, Math.max(8, 130 * clamp(v)), 14, 7, col); });
      // response
      const resp = inhib > 0.3 ? ['Relax this muscle', 'Autogenic inhibition (GTO, Ib, via interneuron)', '#be123c'] : reflex > 0.3 ? ['Contract this muscle', 'Stretch reflex (spindle, Ia, one synapse)', '#b45309'] : ['No reflex', 'Just keeping the CNS informed', C.muted];
      rr(x, 456, 64, 330, 58, 10, '#fff', resp[2], 2); txt(x, 'Spinal cord says: ' + resp[0], 468, 88, { size: 14, w: 800, col: resp[2] }); txt(x, resp[1], 468, 110, { size: 12, col: C.muted });
      // spike trains
      [['Spindle', C.sens, 392, 0], ['GTO', '#15803d', 428, 1]].forEach(([l, col, y, i]) => {
        txt(x, l, 40, y + 5, { size: 13, w: 800, col }); rr(x, 110, y - 14, 600, 28, 6, '#f8fafc', '#e2e8f0');
        spikes[i].forEach((s) => { const X = 710 - (now - s) / 4 * 600; if (X > 110) line(x, [[X, y + 10], [X, y - 10]], col, 1.6); });
        txt(x, Math.round(r[i]) + '/s', 760, y + 5, { size: 12, w: 700, col, align: 'right' });
      });
      txt(x, 'Each line = one action potential sent to the spinal cord', 410, 456, { size: 11, col: C.muted, align: 'center' });
      const i = view === 'phase' && sc !== 'free' ? pi : phaseAt(S, t); caption(x, (S.ph.length > 1 ? (i + 1) + '. ' : '') + S.ph[i][1] + (view === 'phase' && held ? ' (paused at the end of this phase)' : ''));
    },
    body: learn(['Describe where muscle spindles and Golgi tendon organs are, and what each detects', 'Explain the reflex pathway each one uses, including the fibres and neurons involved', 'Apply this to landing, stretching and lifting'])
      + '<p class="big">To control movement, the CNS needs to know what each muscle is doing. <strong>Proprioceptors</strong> are sensors in muscles, tendons and joints. The two that matter most here are the <strong>muscle spindle</strong> (stretch sensor) and the <strong>Golgi tendon organ</strong> (tension sensor).</p>'
      + box('look', 'Teach it in two parts', '<ol class="steps"><li><strong>Part A, sort it (about 5 minutes).</strong> In pairs, students sort the cards above the animation into spindle, GTO or both. Then open the answer table and go through it.</li><li><strong>Part B, watch it (about 8 minutes).</strong> Run the scenarios in order: <strong>Quick stretch</strong>, <strong>Slow stretch</strong>, <strong>Heavy lift</strong>, then <strong>PNF</strong>. Choose <strong>Phase by phase</strong> to play one phase at a time in slow motion; it pauses at the end of each phase so you can use its teaching point and question. Point to the gauges, the coloured pathways and the &ldquo;Spinal cord says&rdquo; box. Switch back to <strong>Smooth animation</strong> to see the whole scenario flow.</li></ol>')
      + NOW
      + keypts(['<strong>Where</strong>: the spindle lies <strong>in parallel</strong> with the fibres inside the muscle; the GTO lies <strong>in series</strong> at the muscle&ndash;tendon junction.', '<strong>Stretch reflex</strong>: a fast stretch makes the spindle fire on its <strong>Ia</strong> fibre, which synapses <strong>directly</strong> on the <strong>alpha motor neuron</strong> (monosynaptic), so the same muscle contracts.', '<strong>Reciprocal inhibition</strong>: at the same time the opposite muscle is inhibited, so it does not fight the movement.', '<strong>Speed matters</strong>: spindles respond most to <em>fast</em> stretch. A slow stretch gives a gentle, steady signal and little reflex.', '<strong>Gamma motor neurons</strong> keep the spindle taut as the muscle shortens, so it stays sensitive.', '<strong>Autogenic inhibition</strong>: high tension makes the GTO fire on its <strong>Ib</strong> fibre, which excites an <strong>inhibitory interneuron</strong>; this inhibits the alpha motor neuron, so the muscle relaxes and the tendon is protected.', 'Both reflexes run through the <strong>spinal cord</strong>; the brain is informed and can override them.'])
      + askRoom('Why are slow, held stretches used in a cool-down rather than fast, bouncing (ballistic) stretches?', 'Fast stretches make the spindles fire hard and trigger the stretch reflex, so the muscle contracts against the stretch. Slow stretches keep spindle firing low, so the muscle stays relaxed and can lengthen.')
      + oops('Putting the GTO in the muscle belly, or saying it senses length. It sits at the muscle&ndash;tendon junction and senses <strong>tension</strong>. The spindle, inside the muscle, senses length.')
      + stuck('<p><strong>Inside the spindle.</strong> A spindle is a capsule of small <strong>intrafusal</strong> fibres. Their middle cannot contract but can stretch, and that is where the Ia sensory ending wraps around. The ordinary working fibres are called <strong>extrafusal</strong>. When the alpha motor neuron fires, the gamma motor neurons fire too (<strong>alpha&ndash;gamma co-activation</strong>), so the spindle shortens with the muscle.</p><p><strong>PNF.</strong> Much of the extra range after PNF stretching is now thought to come from a greater tolerance of the stretch, not only from autogenic inhibition.</p><p>Other receptors matter too: joint receptors sense joint angle, free nerve endings sense touch, pain and temperature, and baroreceptors and chemoreceptors in blood vessels sense blood pressure and blood chemistry.</p>')
      + chips(['Proprioceptor', 'Muscle spindle', 'Golgi tendon organ', 'Ia and Ib fibres', 'Alpha motor neuron', 'Gamma motor neuron', 'Stretch reflex', 'Reciprocal inhibition', 'Autogenic inhibition', 'PNF'])
      + say('<p>Muscle spindles sit inside the muscle and sense its length and how fast it is being stretched. A fast stretch triggers the stretch reflex, making the muscle contract. Golgi tendon organs sit in the tendon and sense tension. High tension makes the muscle relax, protecting the tendon.</p>'),
    q: { q: 'During a very heavy lift the tension in a tendon gets extremely high. Which sensor responds, and what does it do?', o: ['GTO: relaxes the muscle', 'Spindle: contracts the muscle', 'GTO: contracts the muscle'], a: 0, why: 'The Golgi tendon organ senses tension and, through an inhibitory interneuron, tells the muscle to relax, which helps protect the tendon.' }
  };
})();

// ---------- 9. reflexes ----------
const S9 = (() => {
  let mode = 0; const SP = 1.5, CYC = 5.2 * SP, CX = 400, CY = 105;
  const HB = [[-12, -50], [-34, -56], [-30, -20], [-12, -8], [-12, 8], [-44, 24], [-42, 50], [-12, 32], [12, 32], [42, 50], [44, 24], [12, 8], [12, -8], [30, -20], [34, -56], [12, -50]];
  function cord(x) { x.beginPath(); x.ellipse(CX, CY, 88, 72, 0, 0, 7); x.fillStyle = '#f8fafc'; x.fill(); x.strokeStyle = '#94a3b8'; x.lineWidth = 1.5; x.stroke(); x.beginPath(); HB.forEach(([a, b], i) => (i ? x.lineTo(CX + a, CY + b) : x.moveTo(CX + a, CY + b))); x.closePath(); x.fillStyle = '#d6d3d1'; x.fill(); txt(x, 'Spinal cord', CX, 26, { size: 13, w: 700, align: 'center', col: C.muted }); }
  function knee(x, ph) {
    const sens = [[590, 276], [590, 200], [560, 70], [455, 52], [428, 72], [422, 118]], mot = [[422, 128], [445, 175], [530, 240], [586, 270]], inh = [[422, 118], [448, 140], [452, 250], [490, 334], [560, 322]];
    const kick = ease(seg(ph, 2.1, 2.5)) * (1 - ease(seg(ph, 2.8, 3.6))), th = 0.75 * kick, K = [700, 300], F = [K[0] + 130 * Math.sin(th), K[1] + 130 * Math.cos(th)];
    line(x, [[500, 300], K], '#e7e5e4', 26); line(x, [K, F], '#e7e5e4', 22); line(x, [F, [F[0] + 36 * Math.cos(th), F[1] - 36 * Math.sin(th)]], '#e7e5e4', 16);
    const qOn = ph > 2.0 && ph < 2.9, hOff = ph > 1.9 && ph < 3.0;
    x.beginPath(); x.ellipse(600, 283, 90, 14, 0, 0, 7); x.fillStyle = qOn ? '#ef4444' : '#fca5a5'; x.fill();
    x.beginPath(); x.ellipse(600, 317, 90, 12, 0, 0, 7); x.fillStyle = hOff ? '#fecdd3' : '#fda4af'; x.fill();
    txt(x, 'Quadriceps', 650, 262, { size: 12, w: 700, col: '#b91c1c', align: 'center' }); txt(x, 'Hamstrings', 600, 348, { size: 12, w: 700, col: '#be185d', align: 'center' });
    if (hOff) txt(x, '(relaxing)', 600, 364, { size: 11, col: '#be185d', align: 'center' });
    x.beginPath(); x.ellipse(590, 281, 24, 6, 0, 0, 7); x.fillStyle = '#bfdbfe'; x.fill(); x.strokeStyle = C.sens; x.lineWidth = 1.5; x.stroke();
    const hs = 1 - ease(seg(ph, 0, 0.35)) + ease(seg(ph, 0.45, 1.0)); x.save(); x.translate(780, 250); x.rotate(-0.9 * clamp(hs) + 0.15); line(x, [[0, 0], [-55, 55]], '#78716c', 5); rr(x, -72, 46, 30, 20, 5, '#57534e'); x.restore();
    line(x, sens, C.sens, 3); line(x, mot, C.mot, 3); line(x, inh, '#be185d', 2.5, [6, 5]); dot(x, 448, 140, 7, C.inter);
    dot(x, 422, 128, 8, C.mot); txt(x, 'from the spindle', 598, 196, { size: 11, w: 700, col: C.sens }); txt(x, 'to the quads', 545, 225, { size: 11, w: 700, col: C.mot });
    if (ph > 0.4 && ph < 1.2) pulse(x, along(sens, seg(ph, 0.4, 1.2)), C.sens);
    if (ph > 1.3 && ph < 2.1) { pulse(x, along(mot, seg(ph, 1.3, 2.1)), C.mot); pulse(x, along(inh, seg(ph, 1.3, 2.1)), '#be185d'); }
    return ph < 0.45 ? '1. The hammer stretches the quadriceps (and its spindles)' : ph < 1.2 ? '2. A sensory neuron carries it into the spinal cord' : ph < 1.3 ? '3. One synapse, straight onto the motor neuron' : ph < 2.1 ? '4. Motor neuron to the quads; hamstrings told to relax' : ph < 3.0 ? '5. The quads contract: the leg kicks' : 'Monosynaptic: only one synapse, so it is very fast';
  }
  function step(x, ph) {
    const lift = ease(seg(ph, 2.2, 2.6)) * (1 - ease(seg(ph, 3.6, 4.4))), RK = [512 + 40 * lift, 330 - 20 * lift], RF = [500, 430 - 70 * lift];
    line(x, [[330, 240], [330, 330], [330, 430]], lift ? '#f59e0b' : '#e7e5e4', 24); line(x, [[330, 430], [365, 430]], lift ? '#f59e0b' : '#e7e5e4', 14);
    line(x, [[470, 240], RK, RF], '#e7e5e4', 24); line(x, [RF, [RF[0] + 35, RF[1]]], '#e7e5e4', 14);
    x.beginPath(); x.moveTo(508, 452); x.lineTo(520, 430); x.lineTo(532, 452); x.closePath(); x.fillStyle = '#334155'; x.fill(); txt(x, 'stud', 548, 450, { size: 12, col: C.muted });
    const sens = [[515, 425], [600, 330], [600, 120], [470, 50], [430, 70], [418, 100]], i1 = [[418, 100], [410, 118]], motR = [[410, 118], [440, 150], [500, 200], [500, 280]], cross = [[410, 118], [392, 122]], motL = [[392, 122], [372, 150], [345, 200], [338, 280]];
    line(x, sens, C.sens, 3); line(x, motR, C.mot, 3); line(x, motL, C.mot, 3); line(x, [...i1, ...cross.slice(1)], C.inter, 3);
    dot(x, 410, 118, 7, C.inter); dot(x, 392, 122, 7, C.inter);
    txt(x, 'Flexors pull the foot up', 610, 300, { size: 12, w: 700, col: lift ? '#b45309' : C.muted }); txt(x, 'Other leg straightens', 140, 300, { size: 12, w: 700, col: lift ? '#b45309' : C.muted }); txt(x, 'to take your weight', 140, 316, { size: 12, col: C.muted });
    if (ph > 0.2 && ph < 1.1) pulse(x, along(sens, seg(ph, 0.2, 1.1)), C.sens);
    if (ph > 1.1 && ph < 1.4) pulse(x, along([[418, 100], [410, 118], [392, 122]], seg(ph, 1.1, 1.4)), C.inter);
    if (ph > 1.4 && ph < 2.2) { pulse(x, along(motR, seg(ph, 1.4, 2.2)), C.mot); pulse(x, along(motL, seg(ph, 1.4, 2.2)), C.mot); }
    return ph < 0.2 ? '1. Pain receptors in the foot detect the stud' : ph < 1.1 ? '2. A sensory neuron carries it into the spinal cord' : ph < 1.4 ? '3. Interneurons pass it on, and across to the other side' : ph < 2.2 ? '4. Motor neurons fire to both legs' : ph < 3.6 ? '5. One leg lifts away, the other straightens to support you' : 'Polysynaptic: several synapses, so a little slower';
  }
  return {
    title: 'Reflexes',
    controls: () => '<span class="lbl">Reflex:</span>' + pickBtns('m', [[0, 'Knee jerk (stretch reflex)'], [1, 'Stepping on a stud (withdrawal)']], mode),
    bind(el) { bindPick(el, 'm', (v) => { mode = +v; restart(); }); },
    draw(x, t) {
      const ph = (t % CYC) / SP; cord(x);
      txt(x, 'back (dorsal): sensory in', CX - 96, 60, { size: 11, w: 600, col: C.sens, align: 'right' }); txt(x, 'front (ventral): motor out', CX - 96, 160, { size: 11, w: 600, col: C.mot, align: 'right' });
      dot(x, 40, 22, 6, C.sens); txt(x, 'Sensory', 52, 27, { size: 12, w: 600 }); dot(x, 40, 44, 6, C.inter); txt(x, 'Interneuron', 52, 49, { size: 12, w: 600 }); dot(x, 40, 66, 6, C.mot); txt(x, 'Motor', 52, 71, { size: 12, w: 600 });
      caption(x, mode ? step(x, ph) : knee(x, ph));
    },
    body: learn(['Describe the five parts of a reflex arc', 'Compare monosynaptic and polysynaptic reflexes', 'Explain reciprocal inhibition and the crossed extensor reflex'])
      + '<p class="big">A <strong>reflex</strong> is a fast, automatic response that does not wait for the brain. The spinal cord handles it, so it is quicker than a decision.</p>'
      + box('look', 'Try it', '<p>Show the knee jerk first and point out the single synapse, then the withdrawal reflex and the signal crossing to the other leg. Pause on each numbered stage.</p>')
      + '<p><strong>The reflex arc</strong> has five parts:</p><ol class="steps"><li><strong>Receptor</strong> detects the stimulus</li><li><strong>Sensory neuron</strong> carries it in through the dorsal root</li><li><strong>Integration centre</strong> in the grey matter of the spinal cord</li><li><strong>Motor neuron</strong> carries the response out through the ventral root</li><li><strong>Effector</strong> (the muscle) responds</li></ol>'
      + '<table class="sum"><tr><th></th><th>Knee jerk</th><th>Withdrawal</th></tr><tr><td>Synapses</td><td>One (monosynaptic)</td><td>Several (polysynaptic)</td></tr><tr><td>Receptor</td><td>Muscle spindle</td><td>Pain receptors</td></tr><tr><td>Speed</td><td>Fastest</td><td>A little slower</td></tr></table>'
      + keypts(['Receptor &rarr; sensory neuron &rarr; spinal cord &rarr; motor neuron &rarr; muscle.', '<strong>Monosynaptic</strong> (knee jerk): one synapse, so very fast.', '<strong>Polysynaptic</strong> (withdrawal): goes through interneurons, so slightly slower but more flexible.', '<strong>Reciprocal inhibition</strong>: while the quads contract, the hamstrings are told to relax.', '<strong>Crossed extensor</strong>: as one leg lifts, the other straightens to take your weight.'])
      + askRoom('Why does the brain not need to be involved in pulling your foot off a stud?', 'Speed. Going via the brain would add processing time. The spinal cord responds first, and the brain is told just after, which is when you feel the pain.')
      + oops('Thinking reflexes are part of the autonomic system because they are automatic. These reflexes use skeletal muscle, so they are somatic.')
      + stuck('<p><strong>In sport.</strong> Stretch reflexes help you recover when an ankle starts to roll on landing. They may also add to the stretch-shortening cycle in a countermovement jump, although muscle fascicles barely lengthen in some jumps, so how much they add is still debated.</p>')
      + chips(['Reflex arc', 'Monosynaptic', 'Polysynaptic', 'Interneuron', 'Reciprocal inhibition', 'Crossed extensor'])
      + say('<p>A reflex arc goes from a receptor, along a sensory neuron into the spinal cord, to a motor neuron and out to a muscle. The knee jerk has one synapse (monosynaptic). The withdrawal reflex goes through interneurons (polysynaptic) and also straightens the other leg.</p>'),
    q: { q: 'Why is the knee jerk faster than the withdrawal reflex?', o: ['It has only one synapse', 'It goes through the brain', 'It uses thinner neurons'], a: 0, why: 'Each synapse adds a small delay. The knee jerk has one synapse, the withdrawal reflex has several interneurons.' }
  };
})();

// ---------- 10. motor pathways: corticospinal and reticulospinal ----------
const SMP = (() => {
  let mode = 0, trained = false; const SP = 1.3;
  const M = [300, 48], RF = [400, 192], MNR = [414, 404], MNL = [386, 404], INR = [408, 374], INL = [392, 374];
  const CST = [M, [326, 96], [378, 146], [388, 200], [390, 232], [412, 254], [440, 284], [440, 352]];
  const ANT = [[390, 232], [374, 252], [360, 284], [360, 350]];
  const CR = [M, [326, 96], [372, 150], RF];
  const RSR = [RF, [412, 262], [428, 292], [428, 352]], RSL = [RF, [388, 262], [372, 292], [372, 352]];
  const AXR = [MNR, [452, 412], [522, 416]], AXL = [MNL, [348, 412], [280, 416]];
  const COL = { cst: C.brain, rs: '#0f766e', inh: '#dc2626', mono: '#16a34a' };
  const CY = [8, 8, 6, 6], MODES = [[0, 'Corticospinal'], [1, 'Reticulospinal'], [2, 'Brakes and boosters'], [3, 'Measure it (TMS)']];
  function scene(x, lw) {
    // brain, seen from the front
    x.beginPath(); x.ellipse(400, 86, 200, 64, 0, 0, 7); x.fillStyle = '#eef2ff'; x.fill(); x.strokeStyle = C.brain; x.lineWidth = 2; x.stroke();
    [[250, 70, 290, 50, 330, 76], [470, 76, 510, 50, 550, 70], [240, 108, 290, 92, 340, 116], [460, 116, 510, 92, 560, 108]].forEach((c) => { x.beginPath(); x.moveTo(c[0], c[1]); x.quadraticCurveTo(c[2], c[3], c[4], c[5]); x.strokeStyle = 'rgba(99,102,241,.3)'; x.lineWidth = 2; x.stroke(); });
    line(x, [[400, 24], [400, 148]], 'rgba(99,102,241,.45)', 2);
    txt(x, 'Left hemisphere', 300, 128, { size: 12, w: 700, align: 'center', col: '#3730a3' }); txt(x, 'Right hemisphere', 500, 128, { size: 12, w: 700, align: 'center', col: '#3730a3' });
    tag(x, 'Left motor cortex', 254, 40, '#3730a3', 'right');
    // brainstem
    rr(x, 372, 140, 56, 124, 18, '#f5f5f4', '#a8a29e');
    txt(x, 'Brainstem', 442, 166, { size: 12, w: 700, col: C.muted }); txt(x, 'Medulla (pyramids)', 442, 246, { size: 12, w: 700, col: C.muted });
    for (let i = 0; i < 7; i++) dot(x, RF[0] - 12 + (i % 4) * 8, RF[1] - 6 + Math.floor(i / 4) * 12, 3, hexA(COL.rs, mode === 1 ? 0.9 : 0.35));
    // spinal cord, seen from the front
    rr(x, 350, 262, 100, 196, 22, '#f8fafc', '#94a3b8'); rr(x, 382, 270, 36, 180, 12, '#e7e5e4', null);
    txt(x, 'Spinal cord', 340, 300, { size: 12, w: 700, align: 'right', col: C.muted });
    txt(x, 'Ventral horn', 342, 372, { size: 11, w: 600, align: 'right', col: '#57534e' });
    // muscles
    const mus = (cx, lab, on) => { x.beginPath(); x.ellipse(cx, 418, 108, 24, 0, 0, 7); x.fillStyle = on ? '#ef4444' : '#fecaca'; x.fill(); x.strokeStyle = '#f87171'; x.lineWidth = 1.5; x.stroke(); txt(x, lab, cx, 386, { size: 12, w: 700, align: 'center', col: '#9f1239' }); };
    return mus;
  }
  function legend(x) {
    const rows = [[COL.cst, 'Corticospinal tract'], [COL.rs, 'Reticulospinal tract'], [C.inter, 'Spinal interneuron'], [C.mot, 'Alpha motor neuron'], [COL.inh, 'Brake (inhibition)'], [COL.mono, 'Booster (serotonin, noradrenaline)']];
    rows.forEach(([c, l], i) => { line(x, [[36, 158 + i * 22], [58, 158 + i * 22]], c, 4); txt(x, l, 66, 163 + i * 22, { size: 12, w: 600 }); });
  }
  function emg(x, title, fn, axis) {
    rr(x, 578, 236, 206, 126, 10, '#fff', '#cbd5e1');
    txt(x, title, 590, 256, { size: 12, w: 700, col: '#1d4ed8' });
    line(x, [[590, 304], [772, 304]], '#e5e7eb', 1);
    x.beginPath(); for (let i = 0; i <= 180; i++) { const X = 591 + i, Y = 304 - clamp(fn(i / 180), -44, 44); i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.strokeStyle = '#1d4ed8'; x.lineWidth = 1.6; x.stroke();
    if (axis) txt(x, axis, 681, 352, { size: 11, align: 'center', col: C.muted });
  }
  const spikes = (u, rate, amp, seed) => { let v = 0; const n = Math.floor(u * rate); for (let k = 0; k <= n; k++) { const d = (u * rate - k) * 6; if (d >= 0 && d < 1) v += amp * Math.sin(2 * Math.PI * d) * (1 + 0.25 * Math.sin(k * 7.3 + seed)); } return v; };
  const NOTES = {
    0: ['<p><strong>Corticospinal tract.</strong> An <strong>upper motor neuron</strong> in the left motor cortex sends its axon down through the brainstem. At the pyramids of the medulla about 90% of the fibres <strong>cross</strong> (decussate) and run down the <strong>lateral corticospinal tract</strong> on the other side. The rest stay on the same side (dashed) and mainly supply trunk muscles.</p><p>In the ventral horn the tract releases glutamate onto the <strong>alpha motor neuron</strong> (the lower motor neuron), directly or through an interneuron.</p>', '<p><strong>After training:</strong> a stronger, more excitable pathway, so more drive reaches the motor neurons and the EMG burst is bigger.</p>'],
    1: ['<p><strong>Reticulospinal tract.</strong> The cortex also signals to the <strong>reticular formation</strong> in the brainstem (corticoreticular connections). Reticulospinal fibres run down <strong>both sides</strong> of the cord to interneurons and alpha motor neurons, so they act on muscles on both sides of the body. They help with posture and big, forceful efforts.</p>', '<p><strong>After training:</strong> work in monkeys suggests reticulospinal output grows with strength training, and it may explain part of the early strength gain (Glover and Baker, 2020).</p>'],
    2: ['<p><strong>Brakes and boosters</strong> decide how hard the motor neuron fires. <strong>Brakes:</strong> intracortical inhibition (GABA interneurons in the cortex) and <strong>Renshaw cells</strong>, which the motor neuron excites through a side branch and which then inhibit it back. <strong>Boosters:</strong> serotonin and noradrenaline from the brainstem make the motor neuron more excitable through <strong>persistent inward currents</strong>, like turning up a volume knob (Heckman et al., 2008).</p>', '<p><strong>After training:</strong> less inhibition and more excitable motor neurons, so the motor neuron fires faster (rate coding) for the same command.</p>'],
    3: ['<p><strong>Measure it.</strong> A <strong>TMS</strong> coil on the scalp gives a brief magnetic pulse that fires the motor cortex. The volley runs down the corticospinal tract and makes the muscle twitch. EMG records it as a <strong>motor evoked potential (MEP)</strong> about 25 to 30 ms later for a leg muscle. A bigger MEP means a more excitable pathway.</p>', '<p><strong>After training:</strong> the MEP is often bigger. TMS alone cannot say whether the change is in the cortex or the spinal cord, so it is combined with spinal tests such as the H-reflex (Di Lazzaro and Ziemann, 2013).</p>']
  };
  return {
    title: 'Motor pathways',
    controls: () => '<span class="lbl">Show:</span>' + pickBtns('mp', MODES, mode) + '<span class="lbl" style="margin-left:.6rem">Athlete:</span>' + pickBtns('tr', [[0, 'Untrained'], [1, 'Trained']], trained ? 1 : 0),
    bind(el) { bindPick(el, 'mp', (v) => { mode = +v; restart(); }); bindPick(el, 'tr', (v) => { trained = v === '1'; }); },
    note: () => '<h3>' + MODES[mode][1] + (trained ? ' (trained athlete)' : ' (untrained)') + '</h3>' + NOTES[mode][0] + (trained ? NOTES[mode][1] : '<p class="small"><strong>Ask:</strong> what do you think changes after a few weeks of strength training? Then click Trained.</p>'),
    draw(x, t) {
      const ph = (t / SP) % CY[mode], g = trained ? 1.4 : 1, lw = trained ? 5 : 3.2;
      const mus = scene(x); legend(x);
      let cap = '', onR = false, onL = false;
      if (mode === 0) {
        line(x, CST, hexA(COL.cst, 0.85), lw); line(x, ANT, hexA(COL.cst, 0.5), 2, [6, 5]);
        line(x, [[440, 352], [418, 398]], hexA(COL.cst, 0.85), lw * 0.8); line(x, [[440, 344], INR], hexA(COL.cst, 0.85), lw * 0.8); line(x, [INR, MNR], C.inter, 2.5);
        txt(x, 'about 90% cross', 362, 236, { size: 12, w: 700, align: 'right', col: COL.cst }); txt(x, 'Lateral tract', 456, 330, { size: 12, w: 700, col: COL.cst });
        dot(x, ...INR, 6, C.inter); line(x, AXR, C.mot, 3.2); line(x, AXL, hexA(C.mot, 0.35), 2.4); dot(x, ...MNR, 8, C.mot); dot(x, ...MNL, 7, hexA(C.mot, 0.4));
        dot(x, ...M, 9, COL.cst, ph < 0.8 ? 'rgba(99,102,241,.35)' : null);
        if (ph > 0.8 && ph < 3.3) pulse(x, along(CST, seg(ph, 0.8, 3.3)), COL.cst);
        if (ph > 3.3 && ph < 3.8) pulse(x, along([[440, 352], [418, 398]], seg(ph, 3.3, 3.8)), COL.cst);
        if (ph > 3.3 && ph < 4.1) pulse(x, along([[440, 344], INR, MNR], seg(ph, 3.3, 4.1)), C.inter);
        if (ph > 4.1 && ph < 5.0) pulse(x, along(AXR, seg(ph, 4.1, 5.0)), C.mot);
        onR = ph > 5.0 && ph < 6.6;
        cap = ph < 0.8 ? '1. An upper motor neuron in the left motor cortex fires' : ph < 2.0 ? '2. Its axon runs down through the brainstem' : ph < 2.6 ? '3. At the medulla about 90% of fibres cross to the other side' : ph < 3.3 ? '4. Down the lateral corticospinal tract' : ph < 4.1 ? '5. Glutamate onto the alpha motor neuron, directly or via an interneuron' : ph < 5.0 ? '6. The alpha (lower) motor neuron carries it out to the muscle' : ph < 6.6 ? '7. The muscle on the RIGHT side contracts' : 'The left motor cortex controls the right side of the body';
        emg(x, 'EMG, right-side muscle', (u) => (onR ? spikes(u, 14, 26 * g, 1) * Math.min(1, (ph - 5.0) * 3) : 0), 'live');
      } else if (mode === 1) {
        line(x, CST, hexA(COL.cst, 0.18), 2.4);
        line(x, CR, hexA(COL.rs, 0.85), lw * 0.8); line(x, RSR, hexA(COL.rs, 0.85), lw); line(x, RSL, hexA(COL.rs, 0.85), lw);
        line(x, [[428, 352], INR, MNR], hexA(C.inter, 0.9), 2.5); line(x, [[372, 352], INL, MNL], hexA(C.inter, 0.9), 2.5);
        txt(x, 'Reticular formation', 442, 206, { size: 12, w: 700, col: COL.rs }); txt(x, 'Both sides', 456, 330, { size: 12, w: 700, col: COL.rs });
        dot(x, ...INR, 6, C.inter); dot(x, ...INL, 6, C.inter); line(x, AXR, C.mot, 3.2); line(x, AXL, C.mot, 3.2); dot(x, ...MNR, 8, C.mot); dot(x, ...MNL, 8, C.mot);
        dot(x, ...M, 9, COL.cst, ph < 0.8 ? 'rgba(99,102,241,.35)' : null);
        if (ph > 0.8 && ph < 1.8) pulse(x, along(CR, seg(ph, 0.8, 1.8)), COL.rs);
        if (ph > 1.8 && ph < 2.4) dot(x, ...RF, 16, hexA(COL.rs, 0.25));
        if (ph > 2.4 && ph < 3.6) { pulse(x, along(RSR, seg(ph, 2.4, 3.6)), COL.rs); pulse(x, along(RSL, seg(ph, 2.4, 3.6)), COL.rs); }
        if (ph > 3.6 && ph < 4.2) { pulse(x, along([[428, 352], INR, MNR], seg(ph, 3.6, 4.2)), C.inter); pulse(x, along([[372, 352], INL, MNL], seg(ph, 3.6, 4.2)), C.inter); }
        if (ph > 4.2 && ph < 5.0) { pulse(x, along(AXR, seg(ph, 4.2, 5.0)), C.mot); pulse(x, along(AXL, seg(ph, 4.2, 5.0)), C.mot); }
        onR = onL = ph > 5.0 && ph < 6.6;
        cap = ph < 0.8 ? '1. The motor cortex fires' : ph < 1.8 ? '2. It signals to the reticular formation in the brainstem' : ph < 2.4 ? '3. The reticular formation adds its own drive' : ph < 3.6 ? '4. Reticulospinal fibres run down BOTH sides of the cord' : ph < 4.2 ? '5. Mostly through interneurons to alpha motor neurons' : ph < 5.0 ? '6. Motor neurons fire on both sides' : ph < 6.6 ? '7. Muscles on both sides contract: posture and big efforts' : 'Reticulospinal: both sides, posture and forceful efforts';
        emg(x, 'EMG, right-side muscle', (u) => (onR ? spikes(u, 12, 22 * g, 2) * Math.min(1, (ph - 5.0) * 3) : 0), 'live');
      } else if (mode === 2) {
        const rate = trained ? 22 : 14, inhA = trained ? 0.35 : 0.95, monoA = trained ? 0.95 : 0.55;
        line(x, CST, hexA(COL.cst, 0.85), lw); line(x, [[440, 352], [418, 398]], hexA(COL.cst, 0.85), lw * 0.8);
        line(x, AXR, C.mot, 3.2); dot(x, ...MNR, 8, C.mot); dot(x, ...M, 9, COL.cst);
        for (let k = 0; k < 3; k++) { const u = ((t / SP) * 0.7 + k / 3) % 1; pulse(x, along(CST, u), COL.cst); }
        // intracortical inhibition
        line(x, [[338, 64], [312, 50]], hexA(COL.inh, inhA), 3); dot(x, 342, 66, 8, hexA(COL.inh, inhA)); txt(x, '−', 342, 71, { size: 15, w: 800, align: 'center', col: '#fff' });
        txt(x, 'Intracortical inhibition (GABA)', 348, 26, { size: 12, w: 700, col: COL.inh });
        // Renshaw loop
        line(x, [[436, 412], [432, 440], [404, 444]], hexA(COL.inh, inhA), 2.5); line(x, [[404, 444], [408, 412]], hexA(COL.inh, inhA), 2.5); dot(x, 404, 444, 6, hexA(COL.inh, inhA));
        txt(x, 'Renshaw cell', 340, 448, { size: 11, w: 700, align: 'right', col: COL.inh });
        // monoamines drifting down from the brainstem
        for (let i = 0; i < 16; i++) { const u = ((t / SP) * 0.25 + i / 16) % 1, X = 392 + 16 * Math.sin(i * 2.1 + u * 6), Y = 214 + u * 190; dot(x, X, Y, 3.4, hexA(COL.mono, monoA * (1 - u * 0.4))); }
        txt(x, 'Serotonin and noradrenaline', 442, 206, { size: 12, w: 700, col: COL.mono });
        const fire = ((t / SP) * rate / 3) % 1 < 0.18; if (fire) dot(x, ...MNR, 14, 'rgba(217,119,6,.3)');
        onR = true;
        txt(x, 'Motor neuron: about ' + rate + ' per second', 681, 226, { size: 12, w: 700, align: 'center', col: '#b45309' });
        cap = trained ? 'Trained: weaker brakes, stronger boosters, faster firing' : 'Brakes (red) and boosters (green) set how hard the motor neuron fires';
        emg(x, 'EMG, right-side muscle', (u) => spikes(u + (t / SP) * 0.5 % 1, rate / 1.6, 24 * (trained ? 1.15 : 1), 3), 'live');
      } else {
        const fired = ph > 0.5, lat = 27, amp = trained ? 40 : 28;
        x.beginPath(); x.arc(286, 12, 12, 0, 7); x.arc(314, 12, 12, 0, 7); x.strokeStyle = '#334155'; x.lineWidth = 4; x.stroke(); txt(x, 'TMS coil', 352, 18, { size: 12, w: 700, col: '#334155' });
        if (ph > 0.5 && ph < 0.9) { x.beginPath(); x.arc(300, 40, 12 + (ph - 0.5) * 80, 0, 7); x.strokeStyle = 'rgba(234,179,8,' + (1 - (ph - 0.5) / 0.4) + ')'; x.lineWidth = 3; x.stroke(); }
        line(x, CST, hexA(COL.cst, 0.85), lw); line(x, [[440, 352], [418, 398]], hexA(COL.cst, 0.85), lw * 0.8); line(x, AXR, C.mot, 3.2); dot(x, ...MNR, 8, C.mot); dot(x, ...M, 9, COL.cst);
        if (ph > 0.6 && ph < 1.9) pulse(x, along([...CST, [418, 398]], seg(ph, 0.6, 1.9)), COL.cst);
        if (ph > 1.9 && ph < 2.6) pulse(x, along(AXR, seg(ph, 1.9, 2.6)), C.mot);
        onR = ph > 2.6 && ph < 3.2;
        const shown = clamp(seg(ph, 0.5, 3.4));
        emg(x, 'EMG after the pulse (MEP)', (u) => { if (!fired || u > shown) return 0; const ms = u * 50; let v = ms < 1.2 ? 30 * Math.sin(ms * 5) * (1 - ms / 1.2) : 0; const d = (ms - lat) / 9; if (d > 0 && d < 1) v += amp * Math.sin(2 * Math.PI * d) * Math.sin(Math.PI * d) * 1.6; return v; }, '0 to 50 ms after the pulse');
        if (ph > 3.4) txt(x, 'MEP ' + (trained ? 'bigger after training' : 'size = pathway excitability'), 681, 226, { size: 11, w: 700, align: 'center', col: '#1d4ed8' });
        cap = ph < 0.5 ? 'A TMS coil sits over the left motor cortex' : ph < 1.9 ? '1. A magnetic pulse fires the motor cortex: a volley runs down the tract' : ph < 2.6 ? '2. The alpha motor neuron fires' : ph < 3.4 ? '3. The muscle twitches: EMG shows a motor evoked potential' : trained ? 'Trained: a bigger MEP for the same pulse' : 'Bigger MEP = more excitable corticospinal pathway';
      }
      mus(170, 'Left side of body', onL); mus(630, 'Right side of body', onR);
      txt(x, 'alpha motor neuron', 456, 397, { size: 11, w: 700, col: '#b45309' });
      caption(x, cap);
    },
    body: learn(['Describe the route from the motor cortex to the muscle, naming the upper and lower motor neurons', 'Explain why the left side of the brain controls the right side of the body', 'Compare the corticospinal and reticulospinal tracts', 'Describe the brakes and boosters that set how hard a motor neuron fires', 'Describe how TMS and EMG are used to test the pathway, and where strength training may change it'])
      + '<p class="big">A voluntary movement needs at least two motor neurons in a row. An <strong>upper motor neuron</strong> in the motor cortex sends its axon down the <strong>corticospinal tract</strong>. In the spinal cord it passes the command to a <strong>lower motor neuron</strong>, the alpha motor neuron, which carries it out to the muscle.</p>'
      + box('look', 'Try it', '<p>Start with <strong>Corticospinal</strong> and pause on the crossing. Then compare <strong>Reticulospinal</strong>, which reaches both sides. Use <strong>Brakes and boosters</strong> to show what sets how hard a motor neuron fires, then <strong>Measure it</strong> to show how researchers test the pathway. Switch between Untrained and Trained each time.</p>')
      + NOW
      + '<table class="sum"><tr><th>Pathway</th><th>Starts in</th><th>Crosses over?</th><th>Mainly controls</th></tr><tr><td>Lateral corticospinal</td><td>Motor cortex</td><td>Yes, about 90%, at the medulla</td><td>Skilled limb movements, especially the hands</td></tr><tr><td>Anterior corticospinal</td><td>Motor cortex</td><td>Not at the medulla (about 10%)</td><td>Trunk muscles</td></tr><tr><td>Reticulospinal</td><td>Brainstem (reticular formation), driven by the cortex</td><td>Reaches both sides</td><td>Posture and big, forceful efforts</td></tr></table>'
      + keypts(['Motor cortex (<strong>upper motor neuron</strong>) &rarr; corticospinal tract &rarr; ventral horn &rarr; alpha motor neuron (<strong>lower motor neuron</strong>) &rarr; muscle.', 'About 90% of corticospinal fibres <strong>cross over (decussate)</strong> at the pyramids of the medulla, so the left motor cortex controls the right side of the body.', 'Corticospinal neurons release <strong>glutamate</strong>. A few synapse <strong>directly</strong> on alpha motor neurons (corticomotoneuronal connections, strongest for the hand); most work through <strong>spinal interneurons</strong>.', 'The <strong>reticulospinal tract</strong> runs from the brainstem to both sides of the cord and helps with posture and forceful, whole-body efforts.', '<strong>Brakes</strong>: intracortical inhibition (GABA) and Renshaw cells. <strong>Boosters</strong>: serotonin and noradrenaline, which amplify the motor neuron through persistent inward currents.', '<strong>TMS</strong> over the motor cortex gives a <strong>motor evoked potential (MEP)</strong> on the EMG, a measure of how excitable the corticospinal pathway is.'])
      + box('key', 'Where might strength training change the pathway?', '<table class="sum"><tr><th>Level</th><th>Possible adaptation</th></tr><tr><td>Motor cortex</td><td>Less intracortical inhibition, stronger drive at the start of a contraction</td></tr><tr><td>Descending tracts</td><td>More excitable corticospinal pathway (bigger MEP) and more reticulospinal output</td></tr><tr><td>Spinal cord</td><td>Less inhibition from interneurons and Renshaw cells, more boost from serotonin and noradrenaline</td></tr><tr><td>Motor units</td><td>More recruited, firing faster and more together (step 12)</td></tr></table><p class="small">The start of a fast contraction seems to depend mostly on drive from the cortex; later force depends more on feedback from the muscle and its contractile properties. Much of the evidence comes from animals, and studies that combine TMS with motor unit recordings are still scarce (Škarabot et al., 2021).</p>')
      + askRoom('A player has a small stroke affecting the left motor cortex. Which side of the body becomes weak, and why?', 'The right side. About 90% of corticospinal fibres cross over at the medulla, so the left motor cortex controls muscles on the right side of the body.')
      + oops('Thinking the brain connects straight to the muscle. There are always at least two motor neurons in a row: the upper motor neuron in the brain and the lower (alpha) motor neuron in the spinal cord.')
      + stuck('<p><strong>Separating brain from spinal cord.</strong> An MEP reflects the whole pathway: cortex, tract and motor neurons. Stimulating lower down, at the junction of the brainstem and spinal cord, or using the <strong>H-reflex</strong> (an electrically evoked stretch reflex) helps show whether a change is in the brain or the spinal cord (Di Lazzaro and Ziemann, 2013; Klomjai, Katz and Lackmy-Vallée, 2015).</p><p><strong>Interneurons.</strong> Excitatory spinal interneurons mostly use glutamate; inhibitory ones use GABA or glycine. The alpha motor neuron itself releases acetylcholine at the muscle (Part 2).</p>')
      + chips(['Upper motor neuron', 'Lower motor neuron', 'Corticospinal tract', 'Decussation', 'Reticulospinal tract', 'Spinal interneuron', 'Renshaw cell', 'Intracortical inhibition', 'Persistent inward current', 'TMS and MEP'])
      + say('<p>An upper motor neuron in the motor cortex sends its axon down the corticospinal tract. Most fibres cross at the medulla, so each side of the brain controls the opposite side of the body. In the ventral horn they excite the alpha motor neuron, directly or through interneurons, and it carries the command to the muscle. The reticulospinal tract from the brainstem reaches both sides and helps with posture and forceful efforts. Inhibition acts as a brake and serotonin and noradrenaline as boosters. TMS with EMG measures how excitable the pathway is.</p>'),
    q: { q: 'The left motor cortex sends the command to kick a ball. Which leg kicks?', o: ['The right leg', 'The left leg', 'Both legs equally'], a: 0, why: 'About 90% of corticospinal fibres cross over at the medulla, so the left motor cortex controls the right side of the body.' }
  };
})();

// ---------- 11. race day: the autonomic system ----------
const S10 = (() => {
  let sym = 0.2, beat = 0; const PRE = [['Asleep', 0.05], ['On the start line', 0.7], ['Racing', 1], ['Ten minutes after', 0.3]];
  const tile = (x, X, Y, title, status, on) => { rr(x, X, Y, 236, 196, 14, '#fff', on ? '#be185d' : '#cbd5e1', on ? 2.2 : 1.4); txt(x, title, X + 118, Y + 24, { size: 15, w: 800, align: 'center' }); txt(x, status, X + 118, Y + 184, { size: 13, w: 600, align: 'center', col: on ? '#9d174d' : '#0f766e' }); };
  return {
    title: 'Race day',
    controls: () => '<label class="lbl" for="sy">Rest and digest</label><input type="range" id="sy" min="0" max="100" value="' + Math.round(sym * 100) + '"><span class="lbl">Fight or flight</span><span class="grow"></span>' + PRE.map(([l, v]) => '<button type="button" class="btn ghost" data-pre="' + v + '">' + l + '</button>').join(''),
    bind(el) { const r = el.querySelector('#sy'); r.oninput = () => (sym = r.value / 100); el.querySelectorAll('[data-pre]').forEach((b) => (b.onclick = () => { sym = +b.dataset.pre; r.value = Math.round(sym * 100); })); },
    tick(dt) { beat += dt * (55 + 130 * sym) / 60; },
    draw(x, t) {
      const on = sym > 0.5, hr = Math.round(55 + 130 * sym), b = 1 + 0.12 * Math.exp(-((beat % 1) * 9));
      tile(x, 22, 30, 'Heart', hr + ' beats per min', on);
      x.save(); x.translate(140, 128); x.scale(b, b); x.beginPath(); x.moveTo(0, 30); x.bezierCurveTo(-60, -8, -30, -52, 0, -22); x.bezierCurveTo(30, -52, 60, -8, 0, 30); x.fillStyle = '#e11d48'; x.fill(); x.restore();
      tile(x, 282, 30, 'Airways', on ? 'Widen: more air in' : 'Narrower at rest', on);
      const aw = 6 + 12 * sym; line(x, [[400, 70], [400, 130]], '#fda4af', aw * 2); line(x, [[400, 130], [350, 190]], '#fda4af', aw * 1.6); line(x, [[400, 130], [450, 190]], '#fda4af', aw * 1.6);
      tile(x, 542, 30, 'Eyes', on ? 'Pupils widen' : 'Pupils smaller', on);
      x.beginPath(); x.ellipse(660, 128, 70, 38, 0, 0, 7); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#64748b'; x.lineWidth = 2; x.stroke(); dot(x, 660, 128, 30, '#0e7490'); dot(x, 660, 128, 8 + 16 * sym, '#0f172a');
      tile(x, 22, 240, 'Gut', on ? 'Digestion slows' : 'Digesting food', on);
      const amp = 16 * (1 - sym) + 2, pts = []; for (let i = 0; i <= 60; i++) pts.push([50 + i * 3, 330 + amp * Math.sin(i / 5 - t * (4 - 3 * sym))]); line(x, pts, '#f59e0b', 12);
      tile(x, 282, 240, 'Blood flow', on ? 'Sent to working muscles' : 'More to the gut', on);
      arrow(x, [310, 300], [480, 300], '#dc2626', 4 + 16 * sym); txt(x, 'to muscles', 395, 286, { size: 12, w: 700, align: 'center', col: '#991b1b' });
      arrow(x, [310, 370], [480, 370], '#f59e0b', 4 + 16 * (1 - sym)); txt(x, 'to gut', 395, 356, { size: 12, w: 700, align: 'center', col: '#92400e' });
      tile(x, 542, 240, 'Sweat glands', on ? 'Sweating more' : 'Little sweat', on);
      const n = Math.round(1 + 9 * sym); for (let i = 0; i < n; i++) { const X = 575 + (i * 47) % 170, Y = 290 + ((t * 40 + i * 31) % 120); x.beginPath(); x.moveTo(X, Y - 12); x.quadraticCurveTo(X + 9, Y + 2, X, Y + 6); x.quadraticCurveTo(X - 9, Y + 2, X, Y - 12); x.fillStyle = '#38bdf8'; x.fill(); }
      caption(x, sym < 0.35 ? 'Parasympathetic in charge: rest and digest' : sym > 0.65 ? 'Sympathetic in charge: fight or flight' : 'Both active: the balance is shifting');
    },
    body: learn(['Describe the roles of the sympathetic and parasympathetic branches', 'Describe how the balance between them changes before, during and after exercise'])
      + '<p class="big">You do not decide to raise your heart rate before a race. The <strong>autonomic nervous system</strong> does it for you, controlling the heart, smooth muscle and glands without you thinking about it.</p>'
      + box('look', 'Try it', '<p>Click through the buttons in order: asleep, on the start line, racing, ten minutes after. Ask the room to predict each tile before you click.</p>')
      + '<table class="sum"><tr><th>Sympathetic</th><th>Parasympathetic</th></tr><tr><td>&ldquo;Fight or flight&rdquo;</td><td>&ldquo;Rest and digest&rdquo;</td></tr><tr><td>Heart rate and force up</td><td>Heart rate down (vagus nerve)</td></tr><tr><td>Airways and pupils widen</td><td>Airways and pupils narrow</td></tr><tr><td>Blood to muscles, digestion slows</td><td>Blood to the gut, digestion</td></tr></table>'
      + keypts(['<strong>Sympathetic</strong> prepares the body for action: fight or flight.', '<strong>Parasympathetic</strong> calms it down: rest and digest, mainly through the <strong>vagus nerve</strong>.', 'Most organs are supplied by both (<strong>dual innervation</strong>), like an accelerator and a brake.', 'Heart rate often rises on the start line before moving: an <strong>anticipatory</strong> sympathetic response.', 'After exercise the parasympathetic system brings heart rate back down. Fitter athletes usually recover faster.'])
      + askRoom('Why might eating a big meal just before a race cause stomach discomfort?', 'During the race the sympathetic system sends blood away from the gut to the working muscles and slows digestion, so food sits in the stomach.')
      + oops('Thinking the two branches switch on and off like a light. Both are active all the time. What changes is the balance between them.')
      + stuck('<p>Heart rate recovery and heart rate variability are used to monitor training, because they reflect how quickly the parasympathetic system takes back control. The autonomic system also helps control body temperature, for example sweating in the heat and shivering in the cold.</p>')
      + chips(['Autonomic', 'Sympathetic', 'Parasympathetic', 'Dual innervation', 'Vagus nerve'])
      + say('<p>The autonomic nervous system controls the heart, smooth muscle and glands automatically. The sympathetic branch prepares the body for action (fight or flight) and the parasympathetic branch calms it down (rest and digest). Most organs get both.</p>'),
    q: { q: 'A swimmer&rsquo;s heart rate drops quickly in the first minute after a race. Which branch is mainly responsible?', o: ['Parasympathetic', 'Sympathetic', 'Somatic'], a: 0, why: 'The parasympathetic branch (vagus nerve) acts as the brake on the heart, and it comes back quickly once exercise stops.' }
  };
})();

// ---------- 12. training the nervous system ----------
const S11 = (() => {
  let wk = null; const WMAX = 24, GX0 = 100, GX1 = 730, GY0 = 410, GY1 = 70, MAXG = 45;
  const neural = (w) => 16 * (1 - Math.exp(-w / 2.6));
  const hyper = (w) => Math.max(0, 26 / (1 + Math.exp(-(w - 11) / 2.8)) - 26 / (1 + Math.exp(11 / 2.8)));
  const X = (w) => GX0 + w / WMAX * (GX1 - GX0), Y = (g) => GY0 - g / MAXG * (GY0 - GY1);
  return {
    title: 'Training the nervous system',
    controls: () => '<label class="lbl" for="wk">Week of training</label><input type="range" id="wk" min="0" max="' + WMAX + '" step="0.5" value="' + (wk ?? 0) + '"><output id="wko">auto</output><button type="button" class="btn ghost" id="auto">Play</button>',
    bind(el) { const r = el.querySelector('#wk'), o = el.querySelector('#wko'); r.oninput = () => { wk = +r.value; o.textContent = wk; }; el.querySelector('#auto').onclick = () => { wk = null; o.textContent = 'auto'; restart(); }; },
    draw(x, t) {
      const w = wk ?? Math.min(WMAX, t * 1.6), n = neural(w), h = hyper(w);
      [0, 10, 20, 30, 40].forEach((g) => { line(x, [[GX0, Y(g)], [GX1, Y(g)]], '#eef2f7', 1); txt(x, g + '%', GX0 - 8, Y(g) + 4, { size: 11, align: 'right', col: C.muted }); });
      for (let i = 0; i <= WMAX; i += 4) txt(x, String(i), X(i), GY0 + 18, { size: 11, align: 'center', col: C.muted });
      txt(x, 'Weeks of strength training', (GX0 + GX1) / 2, GY0 + 38, { size: 12, w: 600, align: 'center', col: C.muted });
      x.save(); x.translate(44, (GY0 + GY1) / 2); x.rotate(-Math.PI / 2); txt(x, 'Strength gain', 0, 0, { size: 12, w: 600, align: 'center', col: C.muted }); x.restore();
      const band = (f, g, col) => { x.beginPath(); for (let i = 0; i <= w; i += 0.25) x.lineTo(X(i), Y(g(i))); for (let i = w; i >= 0; i -= 0.25) x.lineTo(X(i), Y(f(i))); x.closePath(); x.fillStyle = col; x.fill(); };
      band(() => 0, neural, 'rgba(99,102,241,.55)'); band(neural, (i) => neural(i) + hyper(i), 'rgba(234,88,12,.5)');
      line(x, [[X(w), GY1], [X(w), GY0]], '#0f172a', 1.5, [4, 4]);
      rr(x, 120, 80, 250, 66, 10, '#fff', '#cbd5e1'); dot(x, 138, 102, 7, 'rgba(99,102,241,.85)'); txt(x, 'Nervous system adaptations', 152, 107, { size: 13, w: 700 }); dot(x, 138, 128, 7, 'rgba(234,88,12,.8)'); txt(x, 'Bigger muscles (hypertrophy)', 152, 133, { size: 13, w: 700 });
      const tot = n + h, pn = tot > 0.2 ? Math.round(100 * n / tot) : 0;
      txt(x, 'Week ' + (Math.round(w * 2) / 2), X(w) + (w > 18 ? -8 : 8), GY1 + 14, { size: 13, w: 800, align: w > 18 ? 'right' : 'left' });
      txt(x, 'Illustrative shape based on Moritani and deVries (1979) and Sale (1988)', GX1, GY1 - 12, { size: 11, align: 'right', col: C.muted });
      caption(x, w < 0.5 ? 'Start training…' : pn > 65 ? 'Week ' + Math.round(w) + ': about ' + pn + '% of the gain so far is the nervous system' : pn > 40 ? 'Week ' + Math.round(w) + ': muscle growth is catching up' : 'Week ' + Math.round(w) + ': most new gains now come from bigger muscles');
    },
    body: learn(['Explain why early strength gains are mainly neural', 'Describe four neural adaptations to strength training', 'Explain how EMG lets us measure them'])
      + '<p class="big">Strength goes up within a few weeks of starting training, before muscles have had time to grow. Most of that early gain comes from the <strong>nervous system</strong> learning to use the muscle better (Moritani and deVries, 1979; Sale, 1988).</p>'
      + box('look', 'Try it', '<p>Press Play, or drag through the weeks. Compare the blue band (nervous system) with the orange band (muscle size) at week 4 and at week 20.</p>')
      + keypts(['<strong>Recruit more motor units</strong>, including the big high-threshold ones.', '<strong>Fire them faster</strong> (higher discharge rate, called rate coding).', '<strong>Fire them more together</strong> (better synchronisation).', '<strong>Relax the opposite muscle</strong> more (less co-activation), and coordinate the movement better.', '<strong>Change the pathway itself</strong>: less inhibition in the motor cortex and spinal cord, a more excitable corticospinal tract and more reticulospinal drive (step 10).', 'Early gains are mostly neural. Later gains come more from muscle growth.'])
      + askRoom('A novice&rsquo;s squat goes up 20% in four weeks, but their thigh measurement has not changed. Explain how.', 'The nervous system has adapted: more motor units recruited, firing faster and more together, with less resistance from the hamstrings and better technique. Muscle growth takes longer to show.')
      + oops('Thinking neural adaptation stops after a few weeks. It keeps going, especially when learning new or faster movements. It is just that muscle growth makes up more of the later gains.')
      + stuck('<p>Motor unit studies have found more motor units recruited and higher firing rates after just four weeks of strength training (Del Vecchio et al., 2019). Exactly where in the nervous system these changes happen, brain, spinal cord or motor neuron, is still being worked out, and much of the evidence comes from animals (Škarabot et al., 2021).</p><p><strong>Do you need to lift heavy?</strong> The biggest, high-threshold motor units are recruited last (Henneman&rsquo;s size principle). Heavy loads recruit them straight away, but light loads lifted to failure also recruit them as fatigue builds, with similar muscle fibre activation (Morton et al., 2019). Blood flow restriction can add to this, for example in rehabilitation.</p>')
      + box('eq', 'How do we know?', '<p>We cannot see neurons firing during a squat, but we can listen in. Every time a motor unit fires, its muscle fibres make a tiny electrical signal that a sensor on the skin can pick up. That is <strong>electromyography (EMG)</strong>. Part 2 shows exactly where that signal comes from.</p>')
      + chips(['Neural adaptation', 'Recruitment', 'Rate coding', 'Synchronisation', 'Co-activation', 'Hypertrophy'])
      + say('<p>In the first weeks of strength training, strength rises mainly because of the nervous system: more motor units are recruited, they fire faster and more together, and the opposite muscle relaxes more. Muscle growth contributes more later on.</p>'),
    q: { q: 'A novice&rsquo;s squat goes up 15% in the first four weeks. What is the most likely main reason?', o: ['Nervous system adaptations', 'Much bigger muscles', 'Stronger tendons'], a: 0, why: 'Muscle growth takes weeks to show up. Early gains come mainly from recruiting and firing motor units better.' }
  };
})();

// ---------- 13. put it in order ----------
const S12 = (() => {
  const CHAIN = ['Receptors in the ear detect the sound of the gun', 'A sensory neuron carries the signal to the brain', 'The brain recognises the gun and decides to go', 'The motor cortex sends the command down the corticospinal tract', 'An alpha motor neuron fires and the impulse jumps node to node along its axon', 'Neurotransmitter crosses the gap at the muscle', 'The muscle fibres contract and the sprinter drives out of the blocks'];
  let got = 0, order = [], miss = 0;
  const shuffle = () => { order = CHAIN.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } got = 0; miss = 0; };
  shuffle();
  function paint(el) {
    el.innerHTML = '<h3>Bang! Click the steps in the right order</h3><div class="pool">' + order.filter((i) => !el.dataset['d' + i]).map((i) => '<button type="button" data-c="' + i + '">' + CHAIN[i] + '</button>').join('') + '</div>'
      + '<h3>From the gun to the first push</h3><ol class="chain">' + CHAIN.map((_, k) => { const i = el.dataset['p' + k]; return '<li class="' + (i !== undefined ? 'ok' : '') + '">' + (i !== undefined ? CHAIN[+i] : '') + '</li>'; }).join('') + '</ol>'
      + (got === CHAIN.length ? '<div class="done-msg"><strong>Done' + (miss ? '' : ', first time') + '!</strong> Now label each step: <em>input</em> (1 to 2), <em>integration</em> (3), <em>output</em> (4 to 7). Then try it for a goalkeeper save.</div>' : '')
      + '<p style="margin-top:.8rem"><button type="button" class="btn ghost" id="again">Shuffle and start again</button></p>';
    el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.c;
      if (i === got) { el.dataset['p' + got] = i; el.dataset['d' + i] = 1; got++; paint(el); } else { miss++; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
    }));
    el.querySelector('#again').onclick = () => { Object.keys(el.dataset).forEach((k) => delete el.dataset[k]); shuffle(); paint(el); };
  }
  return {
    title: 'Put it in order', board: true,
    paint,
    body: learn(['Put the events from stimulus to response in order', 'Link each event to input, integration or output'])
      + '<p class="big">Can you follow one signal all the way from the starting gun to the first push out of the blocks?</p>'
      + box('look', 'Run it as a class', '<p>Ask students to call out the next step before you click it. A wrong click shakes, so the room can see when they are off track.</p>')
      + box('short', 'Say it as a chant', '<p>Receptor &rarr; sensory neuron &rarr; brain &rarr; corticospinal tract &rarr; alpha motor neuron &rarr; synapse &rarr; muscle.</p>')
      + askRoom('Which steps in this chain could training make faster or more effective?', 'Integration (recognising the gun and releasing the start sooner, through practice), recruiting and firing motor units faster (neural adaptation), and the muscle producing force more quickly. Conduction speed along the neurons does not really change.')
      + box('look', 'Now zoom in', '<p>Part 2 picks up at the motor neuron and slows the last few steps right down: how the message crosses to the muscle, how the muscle fibre fires, and what an EMG sensor actually picks up.</p>')
      + box('ask', 'Escape the Neuro Lab', '<p>Test everything from Part 1 in a top-down escape room. Walk room to room, solve the puzzles to find the door codes, and escape before the 30 minute lockdown ends. Best played in teams of three or four.</p><p style="margin:.6rem 0 .2rem"><a class="btn" href="escape-room.html">Play the escape room &rarr;</a></p>')
      + '<p><a class="btn" href="origin.html">Part 2: Where the signal comes from &rarr;</a></p>'
      + '<details class="stuck"><summary>References</summary><div class="refs">'
      + '<p>Betts, J.G. et al. (2013) <em>Anatomy and physiology</em>. Houston, TX: OpenStax. Available at: <a href="https://openstax.org/books/anatomy-and-physiology/pages/12-1-basic-structure-and-function-of-the-nervous-system" target="_blank" rel="noopener">openstax.org</a> (Accessed: 8 December 2026).</p>'
      + '<p>Del Vecchio, A. et al. (2019) &lsquo;The increase in muscle force after 4 weeks of strength training is mediated by adaptations in motor unit recruitment and rate coding&rsquo;, <em>The Journal of Physiology</em>, 597(7), pp. 1873&ndash;1887.</p>'
      + '<p>Di Lazzaro, V. and Ziemann, U. (2013) &lsquo;The contribution of transcranial magnetic stimulation in the functional evaluation of microcircuits in human motor cortex&rsquo;, <em>Frontiers in Neural Circuits</em>, 7, 18.</p>'
      + '<p>Dr Matt and Dr Mike (2019a) <em>Action potential | Neuron</em>. Available at: <a href="https://www.youtube.com/watch?v=BB0qVcp7FOQ" target="_blank" rel="noopener">YouTube</a> (Accessed: 8 December 2026).</p>'
      + '<p>Dr Matt and Dr Mike (2019b) <em>Synaptic transmission | Neuron</em>. Available at: <a href="https://www.youtube.com/watch?v=fhiJo1QYGtA" target="_blank" rel="noopener">YouTube</a> (Accessed: 8 December 2026).</p>'
      + '<p>Glover, I.S. and Baker, S.N. (2020) &lsquo;Cortical, corticospinal, and reticulospinal contributions to strength training&rsquo;, <em>Journal of Neuroscience</em>, 40(30), pp. 5820&ndash;5832.</p>'
      + '<p>Heckman, C.J. et al. (2008) &lsquo;Persistent inward currents in spinal motoneurons and their influence on human motoneuron firing patterns&rsquo;, <em>The Neuroscientist</em>, 14(3), pp. 264&ndash;275.</p>'
      + '<p>Klomjai, W., Katz, R. and Lackmy-Vallée, A. (2015) &lsquo;Basic principles of transcranial magnetic stimulation (TMS) and repetitive TMS (rTMS)&rsquo;, <em>Annals of Physical and Rehabilitation Medicine</em>, 58(4), pp. 208&ndash;213.</p>'
      + '<p>Moritani, T. and deVries, H.A. (1979) &lsquo;Neural factors versus hypertrophy in the time course of muscle strength gain&rsquo;, <em>American Journal of Physical Medicine</em>, 58(3), pp. 115&ndash;130.</p>'
      + '<p>Morton, R.W. et al. (2019) &lsquo;Muscle fibre activation is unaffected by load and repetition duration when resistance exercise is performed to task failure&rsquo;, <em>The Journal of Physiology</em>, 597(17), pp. 4601&ndash;4613.</p>'
      + '<p>Sale, D.G. (1988) &lsquo;Neural adaptation to resistance training&rsquo;, <em>Medicine and Science in Sports and Exercise</em>, 20(5 Suppl), pp. S135&ndash;S145.</p>'
      + '<p>Sharman, M.J., Cresswell, A.G. and Riek, S. (2006) &lsquo;Proprioceptive neuromuscular facilitation stretching: mechanisms and clinical implications&rsquo;, <em>Sports Medicine</em>, 36(11), pp. 929&ndash;939.</p>'
      + '<p>Škarabot, J. et al. (2021) &lsquo;The knowns and unknowns of neural adaptations to resistance training&rsquo;, <em>European Journal of Applied Physiology</em>, 121(3), pp. 675&ndash;685.</p>'
      + '<p>World Athletics (2024) <em>Competition and technical rules</em>. Monaco: World Athletics.</p>'
      + '</div></details>'
  };
})();

// ---------- page ----------
// Change the order of the steps here.
const ST = [S1, S2, S3, S4, S5, S6, S7, S8, S9, SMP, S10, S11, S12];
let cur = 0, T = 0, last = null, playing = true, lastNote = '';
function restart() { T = 0; if (ST[cur].reset) ST[cur].reset(); }
function bindVideos(root) {
  root.querySelectorAll('details.vid').forEach((d) => {
    const frame = d.querySelector('.vframe'), id = d.dataset.id;
    const load = (start, auto) => { frame.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?rel=0' + (start ? '&start=' + start : '') + (auto ? '&autoplay=1' : '') + '" title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>'; };
    d.addEventListener('toggle', () => { if (d.open && !frame.firstChild) load(0, false); });
    d.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { load(+b.dataset.t, true); }));
  });
}
function refreshCtrls() {
  const st = ST[cur]; if (st.board) return;
  $('ctrls').innerHTML = st.controls() + '<span class="grow"></span><button type="button" class="btn ghost" id="pp">' + (playing ? 'Pause' : 'Play') + '</button><button type="button" class="btn ghost" id="rp">Replay</button>';
  if (st.bind) st.bind($('ctrls'));
  $('pp').onclick = () => { playing = !playing; $('pp').textContent = playing ? 'Pause' : 'Play'; };
  $('rp').onclick = () => { restart(); playing = true; $('pp').textContent = 'Pause'; };
}
function render() {
  const st = ST[cur];
  $('progress').innerHTML = ST.map((s, k) => '<button type="button" data-s="' + k + '" class="' + (k === cur ? 'cur' : k < cur ? 'done' : '') + '">' + (k + 1) + '. ' + s.title + '</button>').join('');
  $('stepCount').textContent = 'Step ' + (cur + 1) + ' of ' + ST.length;
  $('stepTitle').textContent = st.title;
  const q = st.q;
  $('stepBody').innerHTML = st.body + (q ? '<div class="quiz"><p class="q">Quick check: ' + q.q + '</p><div class="opts">' + q.o.map((o, k) => '<button type="button" data-o="' + k + '">' + o + '</button>').join('') + '</div><p class="fb" hidden></p></div>' : '');
  $('stepBody').querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
    const k = +b.dataset.o, fb = $('stepBody').querySelector('.fb');
    $('stepBody').querySelectorAll('[data-o]').forEach((o) => o.classList.remove('right', 'wrong'));
    b.classList.add(k === q.a ? 'right' : 'wrong'); fb.hidden = false; fb.innerHTML = (k === q.a ? '<strong>Yes.</strong> ' : '<strong>Not quite.</strong> ') + q.why;
  }));
  bindVideos($('stepBody')); lastNote = '';
  $('pre').hidden = !st.pre; if (st.pre) st.pre($('pre'));
  $('wrap').closest('.graphcard').classList.toggle('has-pre', !!st.pre);
  $('wrap').hidden = !!st.board; $('ctrls').hidden = !!st.board; $('board').hidden = !st.board;
  $('cv').style.cursor = st.click ? 'pointer' : 'default';
  if (st.board) st.paint($('board')); else refreshCtrls();
  $('back').disabled = cur === 0; $('next').disabled = cur === ST.length - 1;
  history.replaceState(null, '', '#' + (cur + 1));
}
function go(k) { cur = Math.max(0, Math.min(ST.length - 1, k)); restart(); render(); }
function view() { const cv = $('cv'), W = cv.clientWidth, H = cv.clientHeight, s = Math.min(W / VW, H / VH); return { cv, W, H, s, ox: (W - VW * s) / 2, oy: (H - VH * s) / 2 }; }
function frame(ts) {
  const dt = last === null ? 0 : Math.min(0.05, (ts - last) / 1000); last = ts;
  const st = ST[cur];
  if (!st.board) {
    if (playing) { T += dt; if (st.tick) st.tick(dt); }
    const { cv, W, H, s, ox, oy } = view(), dpr = window.devicePixelRatio || 1;
    if (W && H) {
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      const x = cv.getContext('2d');
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
      x.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
      st.draw(x, T);
    }
    if (st.note) { const h = st.note(), el = $('nowNote'); if (el && h !== lastNote) { el.innerHTML = h; lastNote = h; } }
  }
  requestAnimationFrame(frame);
}
function setPresent(on) { document.body.classList.toggle('present', on); const b = $('presentBtn'); if (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? 'Exit presenter view' : 'Presenter view'; } }
$('cv').addEventListener('pointerdown', (e) => { const st = ST[cur]; if (!st.click) return; const { cv, s, ox, oy } = view(), r = cv.getBoundingClientRect(); st.click((e.clientX - r.left - ox) / s, (e.clientY - r.top - oy) / s); });
$('progress').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) go(+b.dataset.s); });
$('back').addEventListener('click', () => go(cur - 1));
$('next').addEventListener('click', () => { go(cur + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); });
if ($('presentBtn')) $('presentBtn').addEventListener('click', () => setPresent(!document.body.classList.contains('present')));
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || ''))) return;
  if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); }
  else if (e.key === 'p' || e.key === 'P') setPresent(!document.body.classList.contains('present'));
});
window.addEventListener('hashchange', () => { const m = location.hash.match(/^#(\d+)$/); if (m && +m[1] - 1 !== cur) go(+m[1] - 1); });
const m0 = location.hash.match(/^#(\d+)$/); if (m0) cur = Math.max(0, Math.min(ST.length - 1, +m0[1] - 1));
if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) playing = false;
render(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
