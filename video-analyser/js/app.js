// Start-up: wires the page together. Setup, calibration, the marker and angle builders, demos and the app install.
import { A, $, esc, clone, status, persist, points, colourOf, angleDefs, eventTypes, VERSION, APP, download, fwd, ACTIVITY_OPTS, EVENT_DEFAULTS, isObject } from './state.js?v=2.6.5';
import { tiltAngle } from './maths.js?v=2.6.5';
import { initVideo, seek, recount, render, viewDims, play, pause, isPlaying, detectFps, hasVideo, fitStage } from './video.js?v=2.6.5';
import { initOverlay, draw, renderChips, updateDigiCount, renderMeasures, renderRefs, undo } from './overlay.js?v=2.6.5';
import { initTracking, clearFlag, renderFlags } from './tracking.js?v=2.6.5';
import { initEvents, renderEventBtns, renderEvents } from './events.js?v=2.6.5';
import { initResults, compute, drawResults, live, renderNorm } from './results.js?v=2.6.5';
import { initExport, renderExportPoints, renderPhotoOpts } from './export.js?v=2.6.5';
import { initSession, addFiles, renderSession } from './session.js?v=2.6.5';
import { initCompare, renderCompare } from './compare.js?v=2.6.5';
import { initBuilder, renderBuilder } from './builder.js?v=2.6.5';
import { initConvert } from './convert.js?v=2.6.5';
import { initForce, renderForce, forceKey } from './force.js?v=2.6.5';
import { initSettings } from './settings.js?v=2.6.5';
import { renderFigBuilder, clearFigCache } from './figbuild.js?v=2.6.5';

Object.assign(A.fn, { draw, syncInputs, showCalib, compute, drawResults, clearFlag, renderFlags, live, renderPhotoOpts, renderNorm, renderDigiMode });

// ---------- setup ----------
function syncInputs() {
  const S = A.S;
  $('fps').value = S.fps; $('slow').value = S.slow; document.querySelectorAll('.actSel').forEach((el) => { el.value = S.activity; }); $('dir').value = S.dir;
  $('rot').value = String(S.rot); $('flip').checked = !!S.flip;
  $('every').value = String(S.every); $('advance').value = String(S.advance); $('snap').checked = !!S.snap; $('trkChecks').checked = S.checks !== false;
  $('calShow').checked = S.showCal !== false; activityHelp();
  $('cutoff').value = S.cutoff; $('filtOn').checked = S.filt;
  if (S.calib) $('calLen').value = S.calib.len;
  $('vertCheck').checked = !!S.tilt; $('grid').value = String(S.grid || 0);
  if (A.nFrames) $('trkTo').value = Math.max(0, A.nFrames - 1);
  showCalib(); renderChips(); renderEventBtns(); renderEvents(); renderMeasures(); renderRefs(); updateDigiCount(); renderFlags();
  renderTemplateEditor(); renderAngles(); renderExportPoints(); renderBuilder(); renderPhotoOpts(); renderDigiMode(); renderForce(); live();
  if (A.results) compute(); else { $('resBody').classList.add('hide'); $('resMsg').innerHTML = 'Digitise some frames, then press <strong>Update results</strong>.'; }
}
function initSetup() {
  $('fpsChips').innerHTML = [25, 30, 50, 60, 120, 240].map((v) => '<button type="button" class="chip" data-f="' + v + '">' + v + '</button>').join('');
  $('fpsChips').querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => { $('fps').value = b.getAttribute('data-f'); $('fps').dispatchEvent(new Event('change')); }));
  [['fps', parseFloat], ['slow', parseFloat], ['every', (v) => parseInt(v, 10)], ['advance', (v) => parseInt(v, 10)], ['cutoff', parseFloat]].forEach(([id, p]) => {
    $(id).addEventListener('change', function () {
      const v = p(this.value); if (!(v > 0 || (id === 'advance' && v === 0))) return;
      A.S[id] = v; if (A.S.duration) recount(); persist();
      if ((id === 'fps' || id === 'slow') && A.S.duration) { seek(Math.min(A.cur, A.nFrames - 1)); renderEvents(); if (A.results) compute(); }
    });
  });
  $('detect').addEventListener('click', () => detectFps(false));
  document.querySelectorAll('.actSel').forEach((el) => {
    el.innerHTML = ACTIVITY_OPTS.map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join('');
    el.addEventListener('change', function () { setActivity(this.value); });
  });
  $('dir').addEventListener('change', function () { A.S.dir = this.value; persist(); draw(); if (A.results) compute(); });
  $('snap').addEventListener('change', function () { A.S.snap = this.checked; persist(); });
  $('rot').addEventListener('change', function () { reorient(parseInt(this.value, 10), A.S.flip); });
  $('flip').addEventListener('change', function () { reorient(A.S.rot, this.checked); });
}

const ACT_HELP = {
  general: 'Works for any movement filmed side-on (e.g. a squat, throw, kick, lift or gait). You get linear and angular kinematics for every marker and angle, and you add your own events.',
  cycle: 'For movements that repeat (e.g. cycling, rowing, swimming strokes, walking). Mark the same event at the start of each cycle (or let the tool suggest the highest and lowest point of a marker) to get cycle time, cycle rate (e.g. cadence) and time-normalised cycles.',
  sprint: 'Adds contact, flight and step times, step length and step frequency from touchdown and toe-off events, and can suggest those events from a foot marker.',
  jump: 'Adds flight time, jump height and the phases of a vertical jump from its events, and can suggest take-off and landing from a foot marker.'
};
function activityHelp() { $('actHelp').textContent = ACT_HELP[A.S.activity] || ''; }
// One movement setting, picked in Events or in Results. Event buttons you added yourself stay.
function setActivity(v) {
  const S = A.S, old = S.activity; if (v === old || !EVENT_DEFAULTS[v]) return;
  const own = eventTypes().filter((n) => !EVENT_DEFAULTS[old].includes(n));
  S.activity = v; const list = eventTypes(); own.forEach((n) => { if (!list.includes(n)) list.push(n); });
  document.querySelectorAll('.actSel').forEach((el) => { el.value = v; });
  persist(); activityHelp(); renderEventBtns(); renderEvents(); renderBuilder(); if (A.results) compute();
}

// ---------- manual or automatic digitising ----------
function renderDigiMode() {
  const S = A.S, man = S.digiMode === 'manual', pts = points();
  document.querySelectorAll('[data-dm]').forEach((b) => { const on = b.getAttribute('data-dm') === S.digiMode; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
  $('manOnly').classList.toggle('hide', !man); $('manOpts').classList.toggle('hide', !man); $('autoOnly').classList.toggle('hide', man);
  if (S.manSet && !pts.includes(S.manSet)) S.manSet = '';
  $('manSet').innerHTML = '<option value="">Every marker, in order</option>' + pts.map((m) => '<option value="' + esc(m) + '">Only ' + esc(m) + (isObject(m) ? ' (object)' : '') + '</option>').join('');
  $('manSet').value = S.manSet || '';
  $('dmHelp').innerHTML = man
    ? 'Click the marker on each frame and the tool moves on by itself (e.g. to follow a ball for its velocity, choose <strong>Only Ball</strong> and click it on every frame it is in the air). Set how many frames to move on below.'
    : 'Click every marker once on a clear frame, then press <strong>Track forwards</strong>. The tool follows them and pauses if it loses one.';
}
function initDigiMode() {
  document.querySelectorAll('[data-dm]').forEach((b) => b.addEventListener('click', () => { A.S.digiMode = b.getAttribute('data-dm'); A.activeMarker = null; persist(); renderDigiMode(); renderChips(); draw(); }));
  $('manSet').addEventListener('change', function () { A.S.manSet = this.value; A.activeMarker = null; persist(); renderChips(); draw(); });
}

// Rotating or flipping the picture moves every stored coordinate with it.
function toSrc(p, rot, flip, W, H) {
  let [x, y] = p; if (flip) x = W - x;
  if (rot === 90) return [y, W - x]; if (rot === 180) return [W - x, H - y]; if (rot === 270) return [H - y, x]; return [x, y];
}
function fromSrc(s, rot, flip, W, H) {
  let v; const [x, y] = s;
  if (rot === 90) v = [W - y, x]; else if (rot === 180) v = [W - x, H - y]; else if (rot === 270) v = [y, H - x]; else v = [x, y];
  if (flip) v[0] = W - v[0]; return v;
}
function reorient(rot, flip) {
  const S = A.S; if (!S.srcW) { S.rot = rot; S.flip = flip; return; }
  const [W0, H0] = [S.vw, S.vh], [W1, H1] = viewDims(rot, S.srcW, S.srcH);
  const map = (p) => fromSrc(toSrc(p, S.rot, S.flip, W0, H0), rot, flip, W1, H1);
  [S.frames].forEach((L) => Object.values(L).forEach((fr) => Object.keys(fr).forEach((m) => { fr[m] = map(fr[m]); })));
  if (S.calib) { S.calib.p1 = map(S.calib.p1); S.calib.p2 = map(S.calib.p2); }
  if (S.origin) S.origin = map(S.origin);
  S.measures.forEach((m) => { m.pts = m.pts.map(map); });
  (S.refLines || []).forEach((l) => { l.pts = l.pts.map(map); });
  S.rot = rot; S.flip = flip; S.vw = W1; S.vh = H1;
  $('ov').width = W1; $('ov').height = H1;
  persist(); render(); draw(); showCalib(); if (A.results) compute();
  status('Picture ' + (rot ? 'rotated ' + rot + '°' : 'not rotated') + (flip ? ' and mirrored' : '') + '. Any points you had moved with it.' + (flip ? ' Remember to check <strong>Which way is the participant facing?</strong>' : ''));
}

// ---------- calibration ----------
function showCalib() {
  const S = A.S;
  if (!S.calib) { $('calInfo').textContent = 'Not calibrated yet. Results will be in pixels.'; $('tiltInfo').textContent = ''; return; }
  const a = S.calib.p1, b = S.calib.p2, px = Math.hypot(b[0] - a[0], b[1] - a[1]);
  $('calInfo').textContent = 'Calibrated: ' + S.calib.len + ' m = ' + px.toFixed(1) + ' px (1 px = ' + (S.calib.len / px * 1000).toFixed(2) + ' mm)' + (S.tilt ? '. Corrected for ' + Math.abs(tiltAngle() * 180 / Math.PI).toFixed(1) + '° of camera tilt.' : '');
  const ang = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI) % 90, off = Math.min(ang, 90 - ang);
  $('tiltInfo').textContent = 'Your calibration line is ' + off.toFixed(1) + '° off vertical/horizontal' + (off > 3 ? '. If the object really is upright (or level), your camera may be tilted: tick the box above to correct for it.' : ', which is fine.');
}
function initCalib() {
  $('calStart').addEventListener('click', function () { if (!A.S.vw) return; A.mode = 'calib'; A.pending = []; this.classList.add('on'); status('Click one end of your known length, then the other end. Use the magnifier.'); });
  $('origStart').addEventListener('click', function () { if (!A.S.vw) return; A.mode = 'origin'; A.pending = []; this.classList.add('on'); status('Click where you want (0, 0) to be (e.g. on the floor at the start line).'); });
  $('calClear').addEventListener('click', () => { A.S.calib = null; A.S.origin = null; persist(); showCalib(); draw(); if (A.results) compute(); });
  $('vertCheck').addEventListener('change', function () { A.S.tilt = this.checked; persist(); showCalib(); draw(); if (A.results) compute(); });
  $('calShow').addEventListener('change', function () { A.S.showCal = this.checked; persist(); draw(); });
  $('grid').addEventListener('change', function () { A.S.grid = parseFloat(this.value) || 0; if (A.S.grid && !A.S.calib) status('Calibrate first to see the grid.'); persist(); draw(); });
}

// ---------- points (templates) ----------
function renameEverywhere(oldN, newN) {
  const S = A.S;
  [S.frames, S.conf].forEach((L) => Object.values(L).forEach((fr) => { if (fr && fr[oldN] !== undefined) { fr[newN] = fr[oldN]; delete fr[oldN]; } }));
  if (S.footMarker === oldN) S.footMarker = newN; if (S.hipMarker === oldN) S.hipMarker = newN;
  Object.values(S.flags).forEach((arr) => arr.forEach((x) => { if (x.m === oldN) x.m = newN; }));
  S.template.links.forEach((l) => { if (l[0] === oldN) l[0] = newN; if (l[1] === oldN) l[1] = newN; });
  S.template.objects = (S.template.objects || []).map((p) => (p === oldN ? newN : p)); if (S.manSet === oldN) S.manSet = newN;
  (S.angles || []).forEach((d) => ['a', 'b', 'c'].forEach((k) => { if (d[k] === oldN) d[k] = newN; }));
  S.graph.points = S.graph.points.map((p) => (p === oldN ? newN : p));
  if (S.exp && S.exp.markers) S.exp.markers = S.exp.markers.map((p) => (p === oldN ? newN : p));
}
function removeEverywhere(n) {
  const S = A.S;
  [S.frames, S.conf].forEach((L) => Object.keys(L).forEach((f) => { if (L[f]) { delete L[f][n]; if (!Object.keys(L[f]).length) delete L[f]; } }));
  S.template.links = S.template.links.filter((l) => l[0] !== n && l[1] !== n);
  S.template.objects = (S.template.objects || []).filter((p) => p !== n); if (S.manSet === n) S.manSet = '';
  if (S.angles) S.angles = S.angles.filter((d) => ![d.a, d.b, d.c].includes(n));
}
function afterTemplateChange() { A.activeMarker = null; A.results = null; persist(); syncInputs(); draw(); }
function renderTemplateEditor() {
  const S = A.S, pts = points();
  if (!pts.length) $('ptList').innerHTML = '<li class="muted">No markers yet. Type a name below (e.g. Hip) and press Add, in the order you will click them.</li>';
  else $('ptList').innerHTML = pts.map((m, i) => '<li><span class="dot" style="background:' + colourOf(m) + '"></span><input type="text" class="mini" value="' + esc(m) + '" data-ren="' + i + '" aria-label="Marker name"><select class="mini" data-kind="' + i + '" aria-label="Marker or object" style="width:auto"><option value="body">Body marker</option><option value="obj"' + (isObject(m) ? ' selected' : '') + '>Object (e.g. ball)</option></select><button type="button" class="btn ghost small" data-up="' + i + '" title="Move up"' + (i ? '' : ' disabled') + '>&uarr;</button><button type="button" class="btn ghost small" data-rm="' + i + '">Remove</button></li>').join('');
  $('ptList').querySelectorAll('[data-ren]').forEach((inp) => inp.addEventListener('change', () => {
    const i = +inp.getAttribute('data-ren'), oldN = pts[i], newN = inp.value.trim();
    if (!newN || newN === oldN) { inp.value = oldN; return; }
    if (pts.includes(newN)) { status('There is already a marker called ' + esc(newN) + '.'); inp.value = oldN; return; }
    renameEverywhere(oldN, newN); pts[i] = newN; afterTemplateChange();
  }));
  $('ptList').querySelectorAll('[data-kind]').forEach((sel) => sel.addEventListener('change', () => {
    const n = pts[+sel.getAttribute('data-kind')], ob = S.template.objects || (S.template.objects = []);
    const i = ob.indexOf(n); if (sel.value === 'obj' && i < 0) ob.push(n); if (sel.value !== 'obj' && i >= 0) ob.splice(i, 1);
    persist(); renderDigiMode(); status(esc(n) + (sel.value === 'obj' ? ' is an object: clicks stay where you click.' : ' is a body marker: clicks auto-centre on it (if auto-centre is on).'));
  }));
  $('ptList').querySelectorAll('[data-up]').forEach((b) => b.addEventListener('click', () => { const i = +b.getAttribute('data-up'); [pts[i - 1], pts[i]] = [pts[i], pts[i - 1]]; afterTemplateChange(); }));
  $('ptList').querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => {
    const i = +b.getAttribute('data-rm'), n = pts[i];
    const has = Object.values(S.frames).some((fr) => fr[n]);
    if (has && !confirm('Remove ' + n + ' and all its digitised positions?')) return;
    removeEverywhere(n); pts.splice(i, 1); afterTemplateChange();
  }));
  $('linkList').innerHTML = S.template.links.length ? S.template.links.map((l, i) => '<li>' + esc(l[0]) + ' &ndash; ' + esc(l[1]) + ' <button type="button" class="btn ghost small" data-lrm="' + i + '">Remove</button></li>').join('') : '<li class="muted">No segments (optional: lines drawn between two markers, also used for the quality checks).</li>';
  $('linkList').querySelectorAll('[data-lrm]').forEach((b) => b.addEventListener('click', () => { S.template.links.splice(+b.getAttribute('data-lrm'), 1); afterTemplateChange(); }));
  const opts = pts.map((m) => '<option>' + esc(m) + '</option>').join('');
  $('linkA').innerHTML = opts; $('linkB').innerHTML = opts; if (pts.length > 1) $('linkB').selectedIndex = 1;
}
// ---------- marker sets (save and reuse) ----------
function saveSet() {
  const S = A.S; if (!points().length) { status('Add some markers first.'); return; }
  const j = { kind: 'kinematic-analysis-marker-set', markers: S.template.points, segments: S.template.links, objects: S.template.objects || [], angles: S.angles, foot: S.footMarker, hip: S.hipMarker };
  const nm = ($('setName').value.trim() || 'marker_set').replace(/[^\w\-]+/g, '_');
  download(nm + '.json', new Blob([JSON.stringify(j, null, 1)], { type: 'application/json' }));
  status('Marker set saved. Load it at the start of any analysis to skip setting the markers up again.');
}
function applySet(j) {
  const S = A.S, had = Object.keys(S.frames).length;
  if (had && !confirm('Replace this video\u2019s markers with this set? Markers that are not in the set will be removed with their positions.')) return;
  points().filter((m) => !j.markers.includes(m)).forEach(removeEverywhere);
  S.template = { points: j.markers.slice(), links: (j.segments || []).filter((l) => j.markers.includes(l[0]) && j.markers.includes(l[1])), objects: (j.objects || []).filter((m) => j.markers.includes(m)) };
  S.angles = (j.angles || []).filter((d) => [d.a, d.b, d.c].filter(Boolean).every((m) => j.markers.includes(m)));
  if (j.foot) S.footMarker = j.foot; if (j.hip) S.hipMarker = j.hip;
  if (j.dir) { S.dir = j.dir; if ($('dir')) $('dir').value = j.dir; }
  afterTemplateChange(); status('Marker set loaded: ' + esc(j.markers.join(', ')) + '.' + (j.msg ? ' ' + j.msg : ''));
}
// Ready-made marker sets, named so Joint Moment Analysis recognises them
const QUICK = {
  side: { markers: ['Shoulder', 'Hip', 'Knee', 'Ankle', 'Heel', 'Toe'], segments: [['Shoulder', 'Hip'], ['Hip', 'Knee'], ['Knee', 'Ankle'], ['Ankle', 'Heel'], ['Heel', 'Toe'], ['Ankle', 'Toe']], angles: [{ name: 'Knee', type: 'joint', a: 'Hip', b: 'Knee', c: 'Ankle', on: true, video: true, flex: true }, { name: 'Hip', type: 'joint', a: 'Shoulder', b: 'Hip', c: 'Knee', on: true, video: false, flex: true }], msg: 'Side view of one leg: shoulder (acromion), hip (greater trochanter), knee (lateral epicondyle), ankle (lateral malleolus), heel, toe (5th metatarsal head).' },
  front: { markers: ['R Hip', 'R Knee', 'R Ankle', 'L Hip', 'L Knee', 'L Ankle'], segments: [['R Hip', 'R Knee'], ['R Knee', 'R Ankle'], ['L Hip', 'L Knee'], ['L Knee', 'L Ankle'], ['R Hip', 'L Hip']], angles: [], dir: 'none', msg: 'Front view of both legs: hip (front of the thigh, just below the hip crease), knee (middle of the kneecap), ankle (front of the ankle, between the malleoli). Direction set to No fixed direction, so + x is to the right of the screen. Their right leg is on the left of the picture.' }
};
function loadSet(file) {
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const j = JSON.parse(rd.result); if (!Array.isArray(j.markers)) throw new Error('bad');
      applySet(j);
    } catch (e) { status('That file is not a marker set.'); }
  };
  rd.readAsText(file);
}
function initTemplates() {
  $('setSave').addEventListener('click', saveSet);
  $('setLoad').addEventListener('change', function () { const f = this.files[0]; if (f) loadSet(f); this.value = ''; });
  document.querySelectorAll('[data-quick]').forEach((b) => b.addEventListener('click', () => applySet(QUICK[b.dataset.quick])));
  $('ptAdd').addEventListener('click', () => {
    const n = $('ptNew').value.trim(); if (!n) return;
    if (points().includes(n)) { status('There is already a marker called ' + esc(n) + '.'); return; }
    points().push(n); $('ptNew').value = ''; afterTemplateChange();
  });
  $('ptNew').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('ptAdd').click(); } });
  $('linkAdd').addEventListener('click', () => {
    const a = $('linkA').value, b = $('linkB').value; if (!a || !b || a === b) return;
    if (!A.S.template.links.some((l) => (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a))) A.S.template.links.push([a, b]);
    afterTemplateChange();
  });
}

// ---------- angle builder ----------
const TYPE_TXT = { joint: 'Joint (relative) angle at the middle marker', vertical: 'Segment (absolute) angle from vertical', horizontal: 'Segment (absolute) angle from horizontal' };
function describe(d) {
  if (d.type === 'joint') return esc(d.a) + ' &ndash; <strong>' + esc(d.b) + '</strong> &ndash; ' + esc(d.c) + ' <span class="muted">(joint, relative)</span>';
  if (d.type === 'vertical') return esc(d.a) + ' &rarr; ' + esc(d.b) + ' from vertical <span class="muted">(segment, absolute; + = ' + esc(d.b) + ' ' + fwd() + ')</span>';
  return esc(d.a) + ' &rarr; ' + esc(d.b) + ' from horizontal <span class="muted">(segment, absolute; anticlockwise +)</span>';
}
function optSelect(d, i) {
  if (d.type === 'joint') {
    const v = d.mode === 'ccw' ? 'ccw' : d.flex ? 'flex' : 'inc';
    return '<br><select class="mini" data-opt="' + i + '" aria-label="How the angle is measured"><option value="inc"' + (v === 'inc' ? ' selected' : '') + '>0&ndash;180&deg;, 180&deg; = straight</option><option value="flex"' + (v === 'flex' ? ' selected' : '') + '>Flexion, 0&deg; = straight</option><option value="ccw"' + (v === 'ccw' ? ' selected' : '') + '>0&ndash;360&deg; anticlockwise (shows hyperextension)</option></select>';
  }
  if (d.type === 'horizontal') return '<br><select class="mini" data-opt="' + i + '" aria-label="Range"><option value="180"' + (d.range !== '360' ? ' selected' : '') + '>&minus;180&deg; to +180&deg;</option><option value="360"' + (d.range === '360' ? ' selected' : '') + '>0&deg; to 360&deg;</option></select>';
  return '';
}
function renderAngles() {
  const defs = angleDefs(), pts = points();
  $('angList').innerHTML = defs.length ? '<tr><th>Use</th><th>Name</th><th>Markers</th><th>On video</th><th></th></tr>' + defs.map((d, i) =>
    '<tr><td><input type="checkbox" data-on="' + i + '"' + (d.on ? ' checked' : '') + ' aria-label="Use this angle"></td><td><input type="text" class="mini" data-an="' + i + '" value="' + esc(d.name) + '" aria-label="Angle name"></td><td>' + describe(d) + optSelect(d, i) + '</td><td><input type="checkbox" data-vid="' + i + '"' + (d.video ? ' checked' : '') + ' aria-label="Show on video"></td><td><button type="button" class="btn ghost small" data-adel="' + i + '">Delete</button></td></tr>').join('') : '<tr><td class="muted">' + (pts.length >= 2 ? 'No angles yet. Build one below.' : 'Add at least two markers first, then build angles here.') + '</td></tr>';
  const after = () => { persist(); renderAngles(); draw(); live(); if (A.results) compute(); };
  $('angList').querySelectorAll('[data-on]').forEach((c) => c.addEventListener('change', () => { defs[+c.getAttribute('data-on')].on = c.checked; after(); }));
  $('angList').querySelectorAll('[data-vid]').forEach((c) => c.addEventListener('change', () => { defs[+c.getAttribute('data-vid')].video = c.checked; after(); }));
  $('angList').querySelectorAll('[data-opt]').forEach((c) => c.addEventListener('change', () => {
    const d = defs[+c.getAttribute('data-opt')];
    if (d.type === 'joint') { d.flex = c.value === 'flex'; d.mode = c.value === 'ccw' ? 'ccw' : ''; } else d.range = c.value;
    after();
  }));
  $('angList').querySelectorAll('[data-an]').forEach((inp) => inp.addEventListener('change', () => { defs[+inp.getAttribute('data-an')].name = inp.value.trim() || 'Angle'; after(); }));
  $('angList').querySelectorAll('[data-adel]').forEach((b) => b.addEventListener('click', () => { defs.splice(+b.getAttribute('data-adel'), 1); after(); }));
  const opts = pts.map((m) => '<option>' + esc(m) + '</option>').join('');
  ['angA', 'angB', 'angC'].forEach((id, k) => { const el = $(id), old = el.value; el.innerHTML = opts; if (pts.includes(old)) el.value = old; else el.selectedIndex = Math.min(k, pts.length - 1); });
  angTypeUI();
}
function angTypeUI() {
  const t = $('angType').value;
  $('angCWrap').classList.toggle('hide', t !== 'joint');
  $('angLabA').textContent = t === 'joint' ? 'End marker (proximal)' : t === 'vertical' ? 'Lower end' : 'Proximal end';
  $('angLabB').textContent = t === 'joint' ? 'Joint (middle)' : t === 'vertical' ? 'Upper end' : 'Distal end';
  $('angTypeHelp').textContent = TYPE_TXT[t] + (t === 'joint' ? ': the angle between the two segments that meet at the middle marker (e.g. hip, knee, ankle for the knee). Robertson et al. (2014) call this a relative angle.' : t === 'vertical' ? ': how far the segment leans from upright (e.g. ankle to knee for the shank, or hip to shoulder for the trunk).' : ': the segment\u2019s orientation measured anticlockwise from the horizontal, at its proximal end (e.g. knee to ankle for the shank, or heel to toe for the foot). This is the absolute angle in Robertson et al. (2014).');
}
function initAngles() {
  $('angType').addEventListener('change', angTypeUI);
  $('angAdd').addEventListener('click', () => {
    const t = $('angType').value, a = $('angA').value, b = $('angB').value, c = $('angC').value;
    if (!a || !b || a === b || (t === 'joint' && (!c || c === a || c === b))) { status('Pick a different marker for each end.'); return; }
    const name = $('angName').value.trim() || (t === 'joint' ? b + ' angle' : a + '–' + b + (t === 'vertical' ? ' from vertical' : ' from horizontal'));
    const d = { name, type: t, a, b, on: true, flex: false, video: false }; if (t === 'joint') d.c = c;
    angleDefs().push(d); $('angName').value = ''; persist(); renderAngles(); draw(); if (A.results) compute();
  });
}

// ---------- video controls, tabs, keys ----------
function togglePlay() { if (!hasVideo()) return; if (isPlaying()) pause(); else play(+$('rate').value); }
function initControls() {
  $('slider').addEventListener('input', function () { if (isPlaying()) pause(); seek(+this.value); });
  [['bBack1', -1], ['bFwd1', 1], ['bBack10', -10], ['bFwd10', 10]].forEach(([id, d]) => $(id).addEventListener('click', () => { if (isPlaying()) pause(); seek(A.cur + d); }));
  $('bPlay').addEventListener('click', togglePlay);
  document.addEventListener('keydown', (e) => {
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (forceKey(e)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); if (isPlaying()) pause(); seek(A.cur + (e.shiftKey ? 10 : 1)); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); if (isPlaying()) pause(); seek(A.cur - (e.shiftKey ? 10 : 1)); }
    else if (e.key === ' ') { e.preventDefault(); togglePlay(); }
    else if (e.key === 'z' || e.key === 'Z') undo();
    else if (e.key === 'Escape') { A.mode = 'digi'; A.pending = []; document.querySelectorAll('.btn.on').forEach((b) => b.classList.remove('on')); draw(); status('Cancelled.'); }
  });
  $('zoom').addEventListener('change', () => fitStage());
  document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((x) => x.setAttribute('aria-selected', String(x === t)));
    document.querySelectorAll('.pane').forEach((p) => p.classList.toggle('hide', p.getAttribute('data-p') !== t.getAttribute('data-t')));
    A.tab = t.getAttribute('data-t');
    if (A.tab === 'digi') { A.mode = 'digi'; A.pending = []; }
    if (A.tab === 'force') renderForce();
    draw();
    if (t.getAttribute('data-t') === 'files') { renderExportPoints(); renderBuilder(); renderPhotoOpts(); }
  }));
  $('trail').addEventListener('change', draw);
}

// ---------- demo clips ----------
const DEMOS = {
  cmj: {
    file: 'demo/demo-cmj-2026-120fps', name: 'demo-cmj-120fps',
    preset: { state: { fps: 120, fpsSet: true, slow: 1, activity: 'jump', dir: 'right', every: 1 }, labels: { athlete: 'Demo', condition: 'CMJ', trial: '1' },
      msg: 'Demo loaded: a computer-made countermovement jump (hands on hips) filmed at <strong>120 fps</strong>, with a 1 m pole on the left for calibration and five markers on the body (shoulder, hip, knee, ankle, toe). Add those markers in the <strong>Markers</strong> tab, calibrate on the pole, click the markers on one frame, then <strong>Track forwards</strong>. To practise syncing with force data from the same jump, open <strong>6 &middot; Force</strong> and press <strong>Demo CMJ force data</strong>.' }
  },
  lab: {
    // Tommy Bright's lab: a countermovement jump (hands on chest) filmed side on at 200 fps (Quintic, face blurred), one
    // foot on each of two Kistler plates at 1000 Hz. Comes ready digitised (markers tracked from the video), calibrated in
    // the plane of the leg and lined up with the force at landing, so it can go straight to Joint Moment Analysis.
    file: 'demo/demo-cmj-lab-200fps', name: 'demo-cmj-lab-200fps', stateUrl: 'demo/demo-cmj-lab-state.json', forceUrl: 'demo/demo-cmj-lab-force.txt',
    preset: { state: {}, labels: { athlete: 'Demo', condition: 'CMJ (lab)', trial: '1' },
      msg: 'Demo loaded: a real countermovement jump (hands on chest) from our lab, filmed side on at <strong>200 fps</strong>, with one foot on each of two force plates (1000 Hz). It is <strong>ready to go</strong>: six markers tracked (shoulder, hip, knee, ankle, heel, toe), calibrated in the plane of the leg (the plate edge is about 15 cm nearer the camera than the leg, so it is not used as the scale), the origin at the middle of the plate on its surface, and the force lined up at landing. Press <strong>Play</strong>, look at <strong>Results</strong>, or go to <strong>Export &rarr; Open in Joint Moment Analysis</strong> to get the joint moments, powers and work.' }
  },
  land: {
    // Tommy Bright's lab: a single-leg drop landing (left leg) filmed from the front at 200 fps, brightened, landing on
    // Kistler plate FP2 (1000 Hz). Ready digitised: nine markers tracked from the video, with the knee and ankle joint
    // centres as the midpoints of the lateral and medial markers. Video and force had separate clocks, so they are lined
    // up at foot contact (first force sample above 10 N on FP2).
    file: 'demo/demo-landing-front-200fps', name: 'demo-landing-front-200fps', stateUrl: 'demo/demo-landing-front-state.json', forceUrl: 'demo/demo-landing-front-force.txt',
    preset: { state: {}, labels: { athlete: 'Demo', condition: 'Drop landing (front)', trial: '1' },
      msg: 'Demo loaded: a real single-leg drop landing (left leg) from our lab, filmed <strong>from the front</strong> at <strong>200 fps</strong> onto a force plate (1000 Hz). It is <strong>ready to go</strong>: markers on the ASIS, thigh, both femoral epicondyles, both malleoli and the foot, tracked automatically. <strong>L Knee</strong> and <strong>L Ankle</strong> are the joint centres, halfway between the lateral and medial markers, and the ASIS stands in for the hip. Calibrated on the plate&rsquo;s front edge (0.40 m, entered as 0.43 m because the edge is about 30 cm nearer the camera than the leg), the origin at the middle of the plate on its surface, and the force lined up at foot contact. Go to <strong>Export &rarr; Open in Joint Moment Analysis</strong>, then in its Setup choose the <strong>frontal plane</strong>, the <strong>left</strong> leg, camera <strong>in front</strong>, force plate <strong>FP2</strong>, a <strong>10 N</strong> contact threshold and centre of pressure direction <strong>Flipped</strong> (this plate&rsquo;s side-to-side axis points to the left of the picture) to get the knee abduction and adduction moments.' }
  },
  sprint: {
    file: 'demo/demo-sprint-240fps-slowed8x', name: 'demo-sprint-240fps-slowed8x',
    preset: { state: { fps: 30, fpsSet: true, slow: 8, activity: 'sprint', dir: 'left', every: 1, snap: false }, labels: { athlete: 'Demo', condition: 'Sprint', trial: '1' },
      msg: 'Demo loaded: a real sprint, filmed in slow motion at <strong>240 fps</strong> but saved as a <strong>30 fps</strong> file that plays 8&times; slower. That is why <strong>Slowed down by</strong> is set to 8 in Setup: without it every time would be 8&times; too long. There are no markers on the runner and nothing of known length in the picture, so use it for timing events (contact, flight, step) and for clicking joints by hand (auto-centre is off for this clip because there are no markers to centre on).' }
  }
};
async function loadDemo(k) {
  const d = DEMOS[k], v = $('vid');
  const ext = v.canPlayType('video/mp4; codecs="avc1.640028"') ? '.mp4' : '.webm';
  status('Loading the demo clip\u2026');
  try {
    const r = await fetch(d.file + ext); if (!r.ok) throw new Error(r.status);
    const b = await r.blob();
    let preset = d.preset;
    if (d.stateUrl) {
      const [rs, rf] = await Promise.all([fetch(d.stateUrl), fetch(d.forceUrl)]); if (!rs.ok || !rf.ok) throw new Error('demo data');
      preset = Object.assign({}, d.preset, { state: Object.assign({}, d.preset.state, await rs.json()) });
      A.forceRaw = { name: d.forceUrl.split('/').pop(), text: await rf.text() }; // so it can be sent to Joint Moment Analysis
    }
    addFiles([new File([b], d.name + ext, { type: b.type || (ext === '.mp4' ? 'video/mp4' : 'video/webm') })], preset);
  } catch (e) { status('The demo clip could not be loaded. It needs to sit in the <code>demo</code> folder next to this page.'); }
}

// ---------- install as an app ----------
let installEvt = null;
function initPWA() {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('installBtn').classList.remove('hide'); });
  $('installBtn').addEventListener('click', async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; $('installBtn').classList.add('hide'); });
  window.addEventListener('appinstalled', () => $('installBtn').classList.add('hide'));
}

function start() {
  A.fn.renderFig = () => { clearFigCache(); renderFigBuilder(); };
  initVideo(); initOverlay(); initTracking(); initSettings(); initEvents(); initResults(); initExport(); initBuilder(); initCompare();
  initSetup(); initCalib(); initTemplates(); initAngles(); initControls(); initPWA(); initSession(); initConvert(); initDigiMode(); initForce();
  $('demoCmj').addEventListener('click', () => loadDemo('cmj'));
  $('demoSprint').addEventListener('click', () => loadDemo('sprint'));
  if ($('demoLab')) $('demoLab').addEventListener('click', () => loadDemo('lab'));
  if ($('demoLand')) $('demoLand').addEventListener('click', () => loadDemo('land'));
  $('ver').textContent = 'v' + VERSION; document.title = APP;
  syncInputs(); if (A.S.duration) recount(); renderSession(); renderCompare();
  window.__KVA = A; window.__KVA_compute = compute; window.__KVA_demo = loadDemo; window.__KVA_seek = seek;
  window.__KVA_place = (f, m, x, y) => { if (!A.S.frames[f]) A.S.frames[f] = {}; A.S.frames[f][m] = [x, y]; persist(); draw(); };
}
start();
