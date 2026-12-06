// Collect: how to film a throw (or record a jump) so the analysis can be trusted, then a checklist for the day.
// How projectile motion works is taught in the separate explainer, Release to Landing (../projectile-explainer/).
// Colours never change: forwards (horizontal) orange, upwards (vertical) purple, the ball's actual direction blue,
// gravity red.
import { G, rad, deg, fromPolar, pos, tAtHeight, minSpeedToTarget, fitFlight } from './maths.js?v=1.8.2';
import { panel, line, dots, arrow, label, rightMark, arc, fmt, COL } from './plot.js?v=1.8.2';

const C = { v: '#1d4ed8', fwd: '#d97706', up: '#7c3aed', g: '#dc2626', ghost: '#cbd5e1', ball: '#e2701e' };
const REL = { x: 0.35, y: 2.10 }, HOOP = { x: 4.225, y: 3.05 }, RIM_R = 0.2286, BALL_R = 0.119;
const L = { film: 'perfect', play: true, t0: performance.now(), tt: 0, sv: 7.0, sth: 52, gv: 6.6, gth: 45, gh: 2.10, tries: [], noise: 6, seed: 1, P: null };
let app;

// ---------- HTML helpers ----------
const big = (html) => '<div class="lead">' + html + '</div>';
const maths = (html) => '<details class="maths"><summary>Show me the maths</summary><div class="mb">' + html + '</div></details>';
const eqn = (h) => '<p class="eqn">' + h + '</p>';
const v = (s) => '<var>' + s + '</var>';
const sub = (a, b) => v(a) + '<sub>' + b + '</sub>';
const key = (rows) => '<dl class="key">' + rows.map(([a, b]) => '<dt>' + a + '</dt><dd>' + b + '</dd>').join('') + '</dl>';
function setNums(id, html) { const el = document.getElementById(id); if (el && el._h !== html) { el.innerHTML = html; el._h = html; } }
function slider(k, lab, min, max, step, unit) { const d = String(step).includes('.') ? String(step).split('.')[1].length : 0; return '<div class="slider"><label for="s_' + k + '">' + lab + '</label><input type="range" id="s_' + k + '" data-k="' + k + '" data-u="' + unit + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + L[k] + '"><b id="o_' + k + '">' + (+L[k]).toFixed(d) + ' ' + unit + '</b></div>'; }
function wireCommon() {
  document.querySelectorAll('input[data-k]').forEach((el) => {
    el.addEventListener('input', () => { const k = el.dataset.k, d = el.step.includes('.') ? el.step.split('.')[1].length : 0; L[k] = +el.value; document.getElementById('o_' + k).textContent = (+el.value).toFixed(d) + ' ' + el.dataset.u; app.redraw(); });
  });
  document.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => { ACT[b.dataset.act](); if (b.dataset.act !== 'analyse') app.render(); }));
}
const ACT = {
  play: () => { L.play = !L.play; if (L.play) L.t0 = performance.now() - L.tt * 1000; },
  replay: () => { L.play = true; L.t0 = performance.now(); L.tt = 0; },
  reseed: () => { L.seed++; L.play = true; L.t0 = performance.now(); L.tt = 0; },
  clearTries: () => { L.tries = []; },
  analyse: () => { app.setMode('analyse'); },
};

// ---------- the court ----------
function court(ctx, w, h, view) {
  const P = L.P = panel(ctx, { rect: { x: 0, y: 0, w, h }, x: view ? view.x : [-0.9, 5.3], y: view ? view.y : [-0.15, 4.3], equal: true, xl: 'Distance from the free-throw line (m)', yl: 'Height (m)' });
  ctx.save(); ctx.beginPath(); ctx.rect(P.r.L, P.r.T, P.r.R - P.r.L, P.r.B - P.r.T); ctx.clip();
  ctx.fillStyle = '#eef2f6'; ctx.fillRect(P.r.L, P.r.T, P.r.R - P.r.L, P.Y(0) - P.r.T);
  ctx.fillStyle = '#d9b48a'; ctx.fillRect(P.r.L, P.Y(0), P.r.R - P.r.L, P.r.B - P.Y(0));
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(P.X(0), P.Y(0)); ctx.lineTo(P.X(0), P.Y(0) + 8); ctx.stroke();
  // backboard, post and rim
  ctx.fillStyle = '#64748b'; ctx.fillRect(P.X(4.6), P.Y(3.95), Math.max(3, P.X(4.64) - P.X(4.6)), P.Y(2.9) - P.Y(3.95));
  ctx.fillRect(P.X(4.64), P.Y(3.45), P.X(5.0) - P.X(4.64), Math.max(3, P.Y(3.4) - P.Y(3.45))); ctx.fillRect(P.X(4.95), P.Y(3.45), Math.max(4, P.X(5.03) - P.X(4.95)), P.Y(0) - P.Y(3.45));
  ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(P.X(HOOP.x - RIM_R), P.Y(HOOP.y)); ctx.lineTo(P.X(4.6), P.Y(HOOP.y)); ctx.stroke();
  ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.5; for (let k = 0; k <= 4; k++) { const a = HOOP.x - RIM_R + k * RIM_R / 2; ctx.beginPath(); ctx.moveTo(P.X(a), P.Y(HOOP.y)); ctx.lineTo(P.X(HOOP.x - 0.1 + k * 0.05), P.Y(HOOP.y - 0.4)); ctx.stroke(); }
  // the shooter
  const px = (x, y) => [P.X(x), P.Y(y)], ft = px(-0.15, 0), kn = px(-0.1, 0.5), hip = px(-0.15, 0.98), sh = px(-0.1, 1.48), hd = px(-0.08, 1.7);
  ctx.strokeStyle = '#334155'; ctx.lineWidth = Math.max(4, P.X(0.09) - P.X(0)); ctx.beginPath(); ctx.moveTo(...ft); ctx.lineTo(...kn); ctx.lineTo(...hip); ctx.lineTo(...sh); ctx.stroke();
  ctx.lineWidth = Math.max(3, P.X(0.06) - P.X(0)); ctx.beginPath(); ctx.moveTo(...sh); ctx.lineTo(...px(0.12, 1.62)); ctx.lineTo(...px(REL.x - 0.03, REL.y - 0.1)); ctx.stroke();
  ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.arc(hd[0], hd[1], P.X(0.11) - P.X(0), 0, 2 * Math.PI); ctx.fill();
  ctx.restore();
  return P;
}
function ball(ctx, P, x, y, a = 1) {
  const r = Math.max(5, P.X(BALL_R) - P.X(0)); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = C.ball; ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(P.X(x), P.Y(y), r, 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(P.X(x) - r, P.Y(y)); ctx.lineTo(P.X(x) + r, P.Y(y)); ctx.moveTo(P.X(x), P.Y(y) - r); ctx.lineTo(P.X(x), P.Y(y) + r); ctx.stroke(); ctx.restore();
}
function path(Pp, t1, n = 100) { const xs = [], ys = []; for (let i = 0; i <= n; i++) { const p = pos(Pp, t1 * i / n); xs.push(p[0]); ys.push(p[1]); } return [xs, ys]; }
// stop the ball before it reaches the backboard or drops far below the rim
function shotEnd(Pp) { let t = tAtHeight(Pp, HOOP.y - 0.45); if (!Number.isFinite(t)) t = tAtHeight(Pp, 0); const tb = Pp.vx > 0 ? (4.5 - Pp.x0) / Pp.vx : Infinity; return Math.min(t, tb); }
function clock(ts, loop) { if (L.play) L.tt = ((ts - L.t0) / 1000) % loop; return L.tt; }
function verdict(Pp) {
  const t = tAtHeight(Pp, HOOP.y, true); if (!Number.isFinite(t)) return { txt: 'Never reaches the hoop', cls: 'bad', miss: NaN };
  const x = Pp.x0 + Pp.vx * t, miss = x - HOOP.x, entry = deg(Math.atan2(G * t - Pp.vy, Pp.vx)), room = entry > 0 ? RIM_R - BALL_R / Math.sin(rad(entry)) : -1;
  if (room <= 0) return { txt: 'Too flat to drop in', cls: 'bad', miss, entry, room };
  if (Math.abs(miss) <= room) return { txt: 'In!', cls: 'good', miss, entry, room };
  return { txt: (miss > 0 ? 'Long' : 'Short') + ' by ' + Math.round(Math.abs(miss) * 100) + ' cm', cls: 'bad', miss, entry, room };
}

// ---------- the steps ----------
const STEPS = [
  {
    key: 'film', short: 'Film it right', title: 'Film it right: the perfect set-up', figTitle: () => FILM[L.film].fig, hint: () => 'Top: what the camera sees. Bottom: the view from above.',
    tools: () => Object.keys(FILM).map((k) => '<button type="button" class="btn small ' + (L.film === k ? '' : 'ghost') + '" data-film="' + k + '">' + FILM[k].btn + '</button>').join(''),
    body: () => {
      const M = FILM[L.film], ok = (k) => L.film === 'perfect' || L.film !== k;
      const item = (k, html) => '<li class="chk ' + (ok(k) ? 'done' : 'cur') + '"><span>' + (ok(k) ? '&#10003;' : '&#10007;') + '</span><div>' + html + '</div></li>';
      return big('<p>Your results can only be as good as your video. This is the <b>perfect set-up</b>. Press the buttons under the picture to see what goes wrong when one thing is off.</p>')
        + '<ol class="checklist">' + item('angle', '<b>Side-on and square</b>: the camera points straight at the plane of the shot, and is <b>level</b>')
        + item('close', '<b>Far back</b> (8 to 10 m), zoomed in a little, so the release, the whole flight and the target are all in shot')
        + item('stick', '<b>Something of known length in the plane of the shot</b>: a 1 m stick held upright where the athlete stands is easiest, but any measured distance in that plane works (e.g. floor to rim, 3.05 m)')
        + item('slow', '<b>100 frames per second or more</b>, in good light, so the ball is sharp in every frame')
        + '<li class="chk done"><span>&#10003;</span><div>Camera on a <b>tripod</b> that does not move</div></li></ol>'
        + (L.film === 'perfect' ? '<div class="light-good"><b>This gives you</b> 90 or more sharp frames of flight, an exact scale, and a target to check the prediction against. The free throw video in Analyse was filmed exactly like this.</div>' : '<div class="light-bad"><b>What goes wrong:</b> ' + M.what + '</div>')
        + maths('<p>A camera turns distances in the world into pixels. That only works with one scale when everything you measure is the <b>same distance from the camera</b>: the plane of the shot. Anything nearer looks bigger and anything further away looks smaller, by the ratio of the distances. Pointing the camera at an angle shrinks horizontal distances by cos &theta; (cos 45&deg; = 0.71), and the scale is then wrong across the picture.</p><p>Frame rate sets how many points you get in the flight: a 1 s flight gives 25 points at 25 fps but 100 at 100 fps, and more points mean a much more precise fit.</p>')
        + '';
    },
    q: { q: 'A student films from 3 m away and the ball leaves the picture 3 frames after release. What should they change?', o: ['Use a higher frame rate', 'Move the camera further back (or zoom out)', 'Hold the stick nearer the camera'], a: 1, why: 'The camera is too close, so the flight leaves the picture almost at once. Further back, the whole flight (and the target) stays in shot. A higher frame rate only gives a few more frames of the same short bit.' },
    wire: () => { document.querySelectorAll('[data-film]').forEach((b) => b.addEventListener('click', () => { L.film = b.dataset.film; L.t0 = performance.now(); L.play = true; app.render(); })); },
    animate: () => true,
    draw(ctx, w, h, ts) { drawFilm(ctx, w, h, ts); },
  },
  {
    key: 'day', short: 'On the day', title: 'On the day: what to record', figTitle: () => 'The perfect set-up', hint: () => 'Top: what the camera sees. Bottom: the view from above.',
    tools: () => '',
    body: () => big('<p>Work down this list before the first trial. Most problems in Analyse come from something that was missed here, and it cannot be fixed afterwards.</p>')
      + '<h3 class="sub">Video (a throw, a shot, or a jump filmed side-on)</h3><ol class="checklist">'
      + '<li class="chk"><span>1</span><div>Camera on a <b>tripod</b>, level, <b>side-on</b> to the line of the throw, 8 to 10 m back. Lock the zoom and focus.</div></li>'
      + '<li class="chk"><span>2</span><div>Set <b>100 fps or more</b> (or the lab camera at 100 or 200 fps). Check the light: pause a test clip and the ball should be a sharp circle, not a streak.</div></li>'
      + '<li class="chk"><span>3</span><div>Film a <b>1 m stick held upright where the athlete releases</b> (in the plane of the throw) at the start of each clip, or measure a distance in that plane (e.g. floor to rim, 3.05 m).</div></li>'
      + '<li class="chk"><span>4</span><div>Start recording <b>before the movement starts</b> and stop after the ball lands or reaches the target, so release and the whole flight are in the clip.</div></li>'
      + '<li class="chk"><span>5</span><div><b>Note each trial</b> as you go: participant, condition (e.g. cue A or B), trial number, and the outcome (made or missed, distance from a tape).</div></li>'
      + '<li class="chk"><span>6</span><div>Copy the files off the camera and <b>name them by trial</b> (e.g. <code>P01_freethrow_3.mp4</code>). MP4 opens straight away; Motion JPEG AVI from the lab cameras also works.</div></li></ol>'
      + '<h3 class="sub">Force platforms (a standing long jump or vertical jump)</h3><ol class="checklist">'
      + '<li class="chk"><span>1</span><div><b>Zero the plates</b> with nobody on them before each trial.</div></li>'
      + '<li class="chk"><span>2</span><div>The athlete <b>stands completely still for at least 1 s</b> before moving. This is how the tool weighs them, and every velocity depends on it.</div></li>'
      + '<li class="chk"><span>3</span><div>Both feet fully on the plate(s), <b>1000 Hz</b>, and export from BioWare as text with Fx, Fy and Fz.</div></li>'
      + '<li class="chk"><span>4</span><div>A force platform gives take-off velocity but <b>not the height of the centre of mass</b>. Film it side-on too, or note a typical value (about 0.9 m for an adult standing long jump), and measure the jump with a tape.</div></li></ol>'
      + maths('<p>Why the still period matters: the tool works out velocity by adding up (net force &divide; mass) over time, from rest. Bodyweight is taken off every sample, so a bodyweight 1% too high or low is added into every sample of the push and the take-off velocity drifts. See <a href="../force-explainer/">Force to Motion</a> for this step by step.</p>'),
    q: { q: 'You film a free throw but forget the 1 m stick. What can you still do?', o: ['Nothing, start again', 'Use another measured distance in the same plane (e.g. floor to rim), or the ball itself', 'Use any object in the picture'], a: 1, why: 'Anything of known length in the plane of the throw gives the scale. Objects nearer or further from the camera give the wrong scale. The ball is a last resort, because a pixel is a big share of a small ball.' },
    animate: () => true,
    draw(ctx, w, h, ts) { L.film = 'perfect'; drawFilm(ctx, w, h, ts); },
  },
];
// ---------- filming: a simple pinhole camera looking at the plane of the shot ----------
const FILM = {
  perfect: { btn: 'Perfect set-up', fig: 'The perfect set-up', cam: { x: 2.1, z: -9, h: 2.0, aim: [2.1, 0] }, stickZ: 0, fps: 100 },
  close: { btn: 'Too close', fig: 'Camera too close (3.5 m)', cam: { x: 0.6, z: -3.5, h: 1.7, aim: [0.6, 0] }, stickZ: 0, fps: 100,
    what: 'from 3.5 m the camera only sees about 3 m of the scene, so the ball leaves the top of the picture a few frames after release. You get about 10 points instead of 90 (and with a real camera this close, often only 3 or 4), rough release values, no gravity check and no target in shot.' },
  angle: { btn: 'Not side-on', fig: 'Camera at 45° to the shot', cam: { x: 2.1 - 9 * Math.SQRT1_2, z: -9 * Math.SQRT1_2, h: 2.0, aim: [2.1, 0] }, stickZ: 0, fps: 100,
    what: 'at 45°, horizontal distances look about 30% shorter (cos 45° = 0.71) and the scale changes across the picture. Forwards speed comes out too low, so release speed is too low and the release angle too steep, and the gravity check fails.' },
  stick: { btn: 'Stick too near', fig: 'Stick 1.5 m nearer the camera than the shot', cam: { x: 2.1, z: -9, h: 2.0, aim: [2.1, 0] }, stickZ: -1.5, stickX: -0.6, fps: 100,
    what: 'a stick 1.5 m nearer the camera looks 20% bigger (9 ÷ 7.5 = 1.2), so the tool thinks there are more pixels in a metre than there really are. Every distance and speed comes out about 17% too small, and gravity comes out at about 8.2 m/s² instead of 9.81.' },
  slow: { btn: 'Low frame rate', fig: 'Filmed at 25 fps in poor light', cam: { x: 2.1, z: -9, h: 2.0, aim: [2.1, 0] }, stickZ: 0, fps: 25,
    what: 'at 25 fps there are only about 23 frames in the flight instead of 90, and in poor light each one is a blurred streak, so it is hard to click the middle of the ball. The fit is much less precise, and release can be up to 40 ms out.' },
};
function drawFilm(ctx, w, h, ts) {
  const M = FILM[L.film], Cm = M.cam, Pp = fromPolar(6.98, 52, REL.y, REL.x), T = tAtHeight(Pp, HOOP.y - 0.3), loop = T + 1.2;
  if (L.play) L.tt = ((ts - L.t0) / 1000) % loop; const t = Math.min(L.tt, T);
  // camera geometry: looking from (x, z) at the aim point, level, 45 degree horizontal field of view
  const dx = Cm.aim[0] - Cm.x, dz = Cm.aim[1] - Cm.z, dl = Math.hypot(dx, dz), fw = [dx / dl, dz / dl], rt = [fw[1], -fw[0]], half = Math.tan(rad(22.5));
  const camH = h * 0.6, camW = Math.min(w - 24, camH * 1.6), ox = (w - camW) / 2, oy = 8, k = camW / 2 / half;
  const proj = (x, y, z = 0) => { const vx = x - Cm.x, vz = z - Cm.z, f = vx * fw[0] + vz * fw[1], r = vx * rt[0] + vz * rt[1]; return f <= 0.05 ? null : [ox + camW / 2 + k * r / f, oy + camH / 2 - k * (y - Cm.h) / f]; };
  ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, camW, camH); ctx.clip();
  const g0 = proj(-20, 0), g1 = proj(25, 0), gy = g0 && g1 ? Math.min(g0[1], g1[1]) : oy + camH;
  ctx.fillStyle = M.fps < 50 ? '#9aa3ad' : '#e9eef3'; ctx.fillRect(ox, oy, camW, camH);
  ctx.fillStyle = M.fps < 50 ? '#8a6f52' : '#d9b48a'; ctx.beginPath(); const a1 = proj(-6, 0, 3), a2 = proj(12, 0, 3), a3 = proj(12, 0, -2.5), a4 = proj(-6, 0, -2.5);
  [a1, a2, a3, a4].forEach((p, i) => { if (p) (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); }); ctx.closePath(); ctx.fill();
  const seg = (a, b, col, wd) => { const p = proj(...a), q = proj(...b); if (!p || !q) return; ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); };
  // hoop, board, post (in the plane of the shot)
  seg([4.95, 0], [4.95, 3.45], '#64748b', 4); seg([4.6, 2.9], [4.6, 3.95], '#64748b', 5); seg([HOOP.x - RIM_R, HOOP.y], [4.6, HOOP.y], '#ea580c', 4);
  // the 1 m stick, in the plane of the shot or nearer the camera
  for (let i = 0; i < 10; i++) seg([M.stickX || -0.95, i * 0.1, M.stickZ], [M.stickX || -0.95, (i + 1) * 0.1, M.stickZ], i % 2 ? '#1f2937' : '#facc15', Math.max(3, k * 0.05 / Math.abs(0 - Cm.z)));
  // shooter
  [[[-0.15, 0], [-0.1, 0.5]], [[-0.1, 0.5], [-0.15, 0.98]], [[-0.15, 0.98], [-0.1, 1.48]], [[-0.1, 1.48], [0.12, 1.62]], [[0.12, 1.62], [REL.x - 0.03, REL.y - 0.1]]].forEach(([a, b]) => seg(a, b, '#334155', Math.max(3, k * 0.08 / Math.abs(Cm.z))));
  const hd = proj(-0.08, 1.7); if (hd) { ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.arc(hd[0], hd[1], Math.max(4, k * 0.11 / Math.abs(Cm.z)), 0, 2 * Math.PI); ctx.fill(); }
  // the ball: every frame it is filmed so far, the latest one brightest
  const dt = 1 / M.fps, rb = Math.max(3, k * BALL_R / Math.abs(Cm.z));
  for (let tk = 0; tk <= t + 1e-9; tk += dt) {
    const p = pos(Pp, tk), q = proj(p[0], p[1]); if (!q) continue; const last = tk + dt > t;
    ctx.globalAlpha = last ? 1 : 0.25; ctx.fillStyle = C.ball;
    if (M.fps < 50) { const vy = Pp.vy - G * tk, q2 = proj(p[0] - Pp.vx * 0.02, p[1] - vy * 0.02); if (q2) { ctx.strokeStyle = C.ball; ctx.lineWidth = rb * 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(q2[0], q2[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); } }
    else { ctx.beginPath(); ctx.arc(q[0], q[1], rb, 0, 2 * Math.PI); ctx.fill(); }
  }
  ctx.globalAlpha = 1; ctx.restore();
  ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3; ctx.strokeRect(ox, oy, camW, camH);
  ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(ox + 16, oy + 16, 6, 0, 2 * Math.PI); ctx.fill();
  label(ctx, 'REC ' + M.fps + ' fps', ox + 28, oy + 16, '#0f172a', { align: 'left', size: 12 });
  const inShot = []; for (let tk = 0; tk <= T; tk += dt) { const p = pos(Pp, tk), q = proj(p[0], p[1]); if (q && q[0] > ox && q[0] < ox + camW && q[1] > oy && q[1] < oy + camH) inShot.push(tk); }
  label(ctx, inShot.length + ' frames of flight in shot', ox + camW - 10, oy + camH - 14, inShot.length >= 30 ? '#047857' : '#b91c1c', { align: 'right', size: 13 });
  // the view from above
  const py0 = oy + camH + 14, ph = h - py0 - 4, sx = Math.min((w - 40) / 17, ph / 12.5), cx0 = w / 2 - sx * 2.1;
  const Q = (x, z) => [cx0 + x * sx, py0 + 1.5 * sx + (-z) * sx];
  ctx.fillStyle = '#f8fafc'; ctx.fillRect(8, py0, w - 16, ph); ctx.strokeStyle = '#e2e8f0'; ctx.strokeRect(8, py0, w - 16, ph); ctx.save(); ctx.beginPath(); ctx.rect(8, py0, w - 16, ph); ctx.clip();
  label(ctx, 'From above', 14, py0 + 12, '#475569', { align: 'left', size: 12 });
  const L1 = Q(-0.9, 0), L2 = Q(5.2, 0); ctx.strokeStyle = '#94a3b8'; ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(...L1); ctx.lineTo(...L2); ctx.stroke(); ctx.setLineDash([]);
  label(ctx, 'plane of the shot', L2[0] + 6, L2[1], '#64748b', { size: 11, bold: false, align: 'left' });
  const dot = (p, col, r, txt2, dy = -13, al) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 2 * Math.PI); ctx.fill(); if (txt2) label(ctx, txt2, p[0], p[1] + dy, col, { size: 11, align: al }); };
  dot(Q(-0.1, 0), '#334155', 6, 'shooter', -13, 'left'); dot(Q(HOOP.x, 0), '#ea580c', 6, 'hoop'); dot(Q(M.stickX || -0.95, M.stickZ), '#ca8a04', 5, M.stickZ ? 'stick (too near)' : 'stick', 13, 'right');
  const cp = Q(Cm.x, Cm.z); const ray = (ang) => { const c = Math.cos(ang), s2 = Math.sin(ang), d = [fw[0] * c - fw[1] * s2, fw[0] * s2 + fw[1] * c]; return Q(Cm.x + d[0] * 12, Cm.z + d[1] * 12); };
  ctx.fillStyle = 'rgba(29,78,216,.08)'; ctx.beginPath(); ctx.moveTo(...cp); ctx.lineTo(...ray(rad(22.5))); ctx.lineTo(...ray(-rad(22.5))); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(29,78,216,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...cp); ctx.lineTo(...ray(rad(22.5))); ctx.moveTo(...cp); ctx.lineTo(...ray(-rad(22.5))); ctx.stroke();
  ctx.fillStyle = '#1d4ed8'; ctx.fillRect(cp[0] - 9, cp[1] - 6, 18, 12); label(ctx, 'camera, ' + fmt(Math.hypot(Cm.x - Cm.aim[0], Cm.z - Cm.aim[1]), 1) + ' m away', cp[0], cp[1] + 16, '#1d4ed8', { size: 11 });
  ctx.restore();
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function gss(r) { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }

export const COLLECT = {
  init(a) {
    app = a;
    STEPS.forEach((s) => {
      const w = s.wire; s.wire = () => { wireCommon(); if (w) w(); };
      s.enter = () => { L.play = true; L.t0 = performance.now(); L.tt = 0; };
    });
  },
  steps: () => STEPS,
};
