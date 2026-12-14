// Start-up: wires the page together. Jumps use the automatic jump analysis (analyse.js); everything else
// (walking, running, landing, isometric, any force-time data) uses points marked by hand (generic.js).
import { A, $, esc, status, persist, restoreSession, loadPrefs, savePrefs, VERSION, trialLabel } from './state.js?v=2.11.0';
import { buildData } from './parse.js?v=2.11.0';
import { analyse, JUMPS } from './analyse.js?v=2.11.0';
import { computeVars, display } from './vars.js?v=2.11.0';
import { initTrace, redraw, setView, jumpRange, cursorChanged, togglePlay } from './trace.js?v=2.11.0';
import { initInteg, refreshInteg, integCursor, render as renderInteg } from './integ.js?v=2.11.0';
import { initFilter, renderFilter, syncFilterInputs } from './filterview.js?v=2.11.0';
import { keyStats, warnings, renderResults } from './results.js?v=2.11.0';
import { initEvents, renderEvents } from './events.js?v=2.11.0';
import { initSetup, syncSetup } from './setup.js?v=2.11.0';
import { initSettings } from './settings.js?v=2.11.0';
import { initSession, renderSession, addText, splitTrial } from './session.js?v=2.11.0';
import { initCompare, renderCompare, analyseTrial } from './compare.js?v=2.11.0';
import { renderTrialBar } from './trialbar.js?v=2.11.0';
import { initExport } from './export.js?v=2.11.0';
import { analyseGeneric, TYPES } from './generic.js?v=2.11.0';
import { initGTrace, gRedraw, setGView, wholeRange, gCursorChanged } from './gtrace.js?v=2.11.0';
import { renderPoints } from './gpanel.js?v=2.11.0';
import { renderFigBuilder } from './figbuild.js?v=2.11.0';

function quick(R) {
  if (R.jump === 'hop') { const b = R.hopOrder.slice(0, 5); return '10/5 RSI ' + (b.reduce((x, h) => x + h.rsi, 0) / b.length).toFixed(2) + ' (' + R.hops.length + ' hops)'; }
  if (R.jump === 'pushup') return 'flight ' + ((R.LD - R.TO) / R.fs).toFixed(3) + ' s, take-off ' + R.v[R.TO].toFixed(2) + ' m/s, peak hand force ' + Math.max(...R.H.slice(R.onset, R.TO)).toFixed(0) + ' N';
  if (R.jump === 'res') return 'peak ' + (R.F[R.pkI] - R.BW).toFixed(0) + ' N above system weight' + (R.zeroI > 0 ? ', depth ' + (-R.s[R.zeroI] * 100).toFixed(1) + ' cm' : '');
  return '';
}
const isJump = () => !A.S || !A.S.set.type || A.S.set.type === 'jump';

// ---------- analysis and redrawing ----------
function refresh(o) {
  o = o || {};
  const S = A.S;
  if (!S) { A.D = null; A.R = null; A.V = []; showEmpty(true); return; }
  showEmpty(false);
  const jump = isJump();
  try {
    if (o.rebuild || !A.D) A.D = buildData(S.P, S.map, S.fs);
    if (!(A.D.fs > 0)) A.R = { ok: false, error: 'The sample rate is not in the file. Enter it in Setup &rarr; Plates, columns and sample rate.' };
    else A.R = jump ? analyse(A.D, S.set) : analyseGeneric(A.D, S.set, S.set.axes || A.axes);
  } catch (e) { A.R = { ok: false, error: 'Could not analyse this file: ' + esc(e.message || e) }; }
  A.V = A.R.ok ? (A.R.generic ? A.R.V : computeVars(A.R, S.set)) : [];
  // units need a bodyweight
  const noBW = A.R.generic && !(A.R.BW > 0);
  $('units').disabled = noBW; if (noBW && A.units !== 'N') { A.unitsWas = A.units; A.units = 'N'; $('units').value = 'N'; }
  else if (!noBW && A.unitsWas) { A.units = A.unitsWas; A.unitsWas = null; $('units').value = A.units; }
  $('units').title = noBW ? 'Needs a bodyweight: mark a still period in 2 · Points, or type a body mass in 1 · Setup.' : '';
  if (A.R.ok && (!o.keepView || !A.view)) A.view = jump ? jumpRange() : wholeRange();
  if (!A.R.ok && A.D && A.D.fs > 0) A.view = A.view || { x0: 0, x1: (A.D.n - 1) / A.D.fs };
  if (A.D && A.cursor >= A.D.n) A.cursor = -1;
  layout(jump);
  if (A.R.ok) { if (jump) redraw(); else gRedraw(); }
  keyStats(); warnings();
  if (jump) renderEvents(); else renderPoints();
  if (!o.quick) {
    syncSetup(); if (jump) refreshInteg(); renderFilter(); renderResults(); showChips();
    const cur = $('panel').querySelector('.tab[aria-selected=true]'); if (cur && cur.getAttribute('data-t') === 'compare') renderCompare();
    if (cur && cur.getAttribute('data-t') === 'figure') renderFigBuilder();
    sessionSummaries();
    if (!o.keepStatus) status(!A.R.ok ? '<span class="bad">' + A.R.error + '</span>'
      : jump ? JUMPS[A.R.jump] + ' analysed. ' + (A.R.warnings.length ? '<span class="bad">Check the notes under the graph.</span>' : 'Hover over the graph to explore it, or press <strong>Play the jump</strong>.')
        : TYPES[A.R.type] + '. ' + (A.R.points.length ? A.R.windows.length + ' window' + (A.R.windows.length === 1 ? '' : 's') + ' so far; results are in <strong>3 &middot; Results</strong>.' : 'Now mark the points by hand in <strong>2 &middot; Points</strong>.'));
  } else if (jump) renderInteg(); else { renderResults(); }
}
function layout(jump) {
  const ok = A.R && A.R.ok;
  $('traceWrap').classList.toggle('hide', !(ok && jump));
  $('gWrap').classList.toggle('hide', !(ok && !jump));
  $('gPts').classList.toggle('hide', jump); $('jumpEv').classList.toggle('hide', !jump);
  $('tabPts').textContent = jump ? '2 · Events' : '2 · Points';
  $('tabInteg').classList.toggle('hide', !jump);
  $('xGen').classList.toggle('hide', jump); $('xGenHelp').classList.toggle('hide', jump);
  $('xJump').classList.toggle('hide', !jump); $('xJumpHelp').classList.toggle('hide', !jump); $('xPngI').classList.toggle('hide', !jump);
  if (!jump && document.querySelector('#panel .tab[data-t=integ]').getAttribute('aria-selected') === 'true') showTab('setup');
}
function showEmpty(on) { $('empty').classList.toggle('hide', !on); if (on) { $('traceWrap').classList.add('hide'); $('gWrap').classList.add('hide'); $('keyStats').innerHTML = ''; $('warnBox').innerHTML = ''; $('readout').innerHTML = ''; $('trialName').textContent = ''; } }

function openTrial(k) {
  if (A.play.on) togglePlay(false);
  A.session.cur = k;
  A.S = A.session.trials[k] || null;
  A.D = null; A.R = null; A.cursor = -1; A.pinned = false; A.view = null;
  if (A.S) syncFilterInputs();
  refresh();
  renderSession();
  $('trialName').textContent = A.S ? '(' + trialLabel(A.S) + ')' : '';
  renderTrialBar();
  persist();
}
function sessionSummaries() {
  A.session.trials.forEach((t, k) => {
    const { R, V } = analyseTrial(t);
    let s = '';
    if (!R.ok) s = '<span class="bad">check</span>';
    else if (R.generic) { const w = R.windows.length; s = w ? w + ' window' + (w === 1 ? '' : 's') : '<span class="muted">no points yet</span>'; const v = V.find((x) => x.key1 && /_pk$/.test(x.key)) || V.find((x) => x.key1); if (v) { const d = display(v.type, v.value, 'N', R); s += ', ' + (v.short || v.name) + ' ' + d.val + ' ' + d.unit; } }
    else if (R.jump === 'hop' || R.jump === 'res' || R.jump === 'pushup') s = quick(R);
    else if (R.jump === 'slj' && R.vh) s = R.jump === 'slj' && R.vh ? 'horizontal ' + R.vh[R.TO].toFixed(2) + ' m/s at ' + (Math.atan2(R.v[R.TO], R.vh[R.TO]) * 180 / Math.PI).toFixed(0) + '&deg;' : '';
    else { const tov = R.v[R.TO]; s = tov > 0 ? (tov * tov / 19.62 * 100).toFixed(1) + ' cm' : ''; if (R.jump === 'dj' && R.LD > 0) s += ', RSI ' + ((9.81 * ((R.LD - R.TO) / R.fs) ** 2 / 8) / ((R.TO - R.TD) / R.fs)).toFixed(2); }
    t._sum = s; const el = $('sesRes' + k); if (el) el.innerHTML = s;
  });
}

// ---------- show chips ----------
function showChips() {
  const el = $('showChips'); const R = A.R;
  if (!R || !R.ok) { el.innerHTML = ''; return; }
  let items, store;
  if (R.generic) {
    store = A.gshow;
    const multi = R.used.length > 1, has = (k) => R.ch.some((c) => c.kind === k);
    items = multi ? [[R.type === 'walk' || R.type === 'run' ? 'totG' : 'tot', 'Total Fz'], ['plates', 'Each plate Fz']] : [];
    if (has('ap')) items.push(['ap', 'Front–back']); if (has('ml')) items.push(['ml', 'Side to side']);
    if (has('fx')) items.push(['fx', 'Fx']); if (has('fy')) items.push(['fy', 'Fy']);
    items.push(['wins', 'Windows']);
  } else {
    store = A.show;
    const multi = R.plates.length > 1, hasX = R.plates.some((p) => p.fx), hasY = R.plates.some((p) => p.fy);
    items = [['total', multi ? 'Total Fz' : 'Fz']];
    if (multi) items.push(['plates', 'Each plate']);
    if (hasX) items.push(['fx', 'Fx']); if (hasY) items.push(['fy', 'Fy']);
    if (R.filtered) items.push(['raw', 'Raw']);
    items.push(['phases', 'Phases'], ['impulse', 'Net impulse'], ['figure', 'Jumper']);
  }
  el.innerHTML = items.map(([k, l]) => '<button type="button" class="chip' + (store[k] ? ' active' : '') + '" data-s="' + k + '" aria-pressed="' + !!store[k] + '">' + l + '</button>').join('');
  el.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => { const k = b.getAttribute('data-s'); store[k] = !store[k]; persist(); showChips(); if (R.generic) gRedraw(); else redraw(); }));
}

// ---------- tabs ----------
function showTab(t) {
  document.querySelectorAll('#panel .tab').forEach((b) => b.setAttribute('aria-selected', String(b.getAttribute('data-t') === t)));
  document.querySelectorAll('#panel .pane').forEach((p) => p.classList.toggle('hide', p.getAttribute('data-p') !== t));
  if (t === 'integ') refreshInteg();
  if (t === 'filter') renderFilter();
  if (t === 'compare') renderCompare();
  if (t === 'figure') renderFigBuilder();
  if (t === 'results') renderResults();
  if (t === 'events') { if (isJump()) renderEvents(); else renderPoints(); }
}

// ---------- demos ----------
const DEMOS = {
  cmj: { file: 'demo/demo-cmj.txt', labels: { athlete: 'Demo', condition: 'CMJ', trial: '1' }, set: { type: 'jump', jump: 'cmj' } },
  sj: { file: 'demo/demo-squat-jump.txt', labels: { athlete: 'Demo', condition: 'Squat jump', trial: '1' }, set: { type: 'jump', jump: 'sj' } },
  cmjlab: { files: [['demo/demo-cmj-lab-normal.txt', 'Normal'], ['demo/demo-cmj-lab-hip.txt', 'Hip-dominant']], labels: { athlete: 'Demo', condition: '', trial: '1' }, set: { type: 'jump', jump: 'cmj' } },
  dj: { file: 'demo/demo-drop-jump.txt', labels: { athlete: 'Demo', condition: 'Drop jump', trial: '1' }, set: { type: 'jump', jump: 'dj' } },
  slj: { file: 'demo/demo-slj.txt', labels: { athlete: 'Demo', condition: 'Standing long jump', trial: '1' }, set: { type: 'jump', jump: 'slj' } },
  slj1: { file: 'demo/demo-slj-single-leg.txt', labels: { athlete: 'Demo', condition: 'Standing long jump, left leg', trial: '1' }, set: { type: 'jump', jump: 'slj' } },
  hop: { file: 'demo/demo-10-5-hops.txt', labels: { athlete: 'Demo', condition: '10/5 hops', trial: '1' }, set: { type: 'jump', jump: 'hop' } },
  res: { files: [['demo/demo-res-bodyweight.txt', 'Bodyweight'], ['demo/demo-res-40.txt', '40% body mass'], ['demo/demo-res-80.txt', '80% body mass']], labels: { athlete: 'Demo', condition: '', trial: '1' }, set: { type: 'jump', jump: 'res' } },
  pushup: { files: [['demo/demo-pushup-3-plates-1.txt', 'Hands + feet on plates', { roles: ['left', 'right', 'feet'] }], ['demo/demo-pushup-3-plates-2.txt', 'Hands + feet on plates', { roles: ['left', 'right', 'feet'] }, '2'], ['demo/demo-pushup-hands-only.txt', 'Hands only', { roles: ['left', 'right'], bwMode: 'mass', mass: 76.4 }]], labels: { athlete: 'Demo', condition: '', trial: '1' }, set: { type: 'jump', jump: 'pushup' } },
  imtp: { file: 'demo/demo-imtp.txt', labels: { athlete: 'Demo', condition: 'IMTP', trial: '1' }, set: { type: 'iso' } },
  walk: { file: 'demo/demo-walk-two-plates.txt', labels: { athlete: 'Demo', condition: 'Walking', trial: '1' }, set: { type: 'walk' } },
  walk4: { file: 'demo/demo-walk-four-trials.txt', labels: { athlete: 'Demo', condition: 'Walking (right foot)', trial: '' }, set: { type: 'walk' } }
};
async function demo(k) {
  try {
    status('Loading the demo&hellip;');
    const D = DEMOS[k], files = D.files || [[D.file, D.labels.condition]];
    let first = -1;
    for (const [f, cond, extra, trial] of files) {
      const have = A.session.trials.findIndex((t) => t.name === f.split('/').pop()); // already open: don't add it twice
      if (have >= 0) { if (first < 0) first = have; continue; }
      const r = await fetch(f); if (!r.ok) throw new Error('not found');
      addText(await r.text(), f.split('/').pop(), null, { labels: Object.assign({}, D.labels, { condition: cond }, trial ? { trial } : {}), set: Object.assign({}, D.set, extra || {}) });
      if (first < 0) first = A.session.trials.length - 1;
    }
    openTrial(first);
    if (k === 'pushup') status('Demo loaded: three plyometric push-ups from our lab, Kistler plates at 1000 Hz. Trials 1 and 2: one plate under each hand and one under the feet, so the whole body&rsquo;s force is measured. Trial 3: the hands only, with the body mass typed in (76.4 kg, from trials 1 and 2), so the feet are assumed to keep their share of body weight. Compare them in <strong>Compare</strong>: the hand forces agree, but the hands-only trial overestimates velocity and power (Sha and Dai, 2021).');
    if (k === 'res') status('Demo loaded: three reflexive eccentric squats from our lab (bodyweight, and holding dumbbells of 40% and 80% of body mass), two Kistler plates at 1000 Hz. Switch between them with the trial bar above the graph, or compare them in <strong>Compare</strong>.');
    if (k === 'cmjlab') status('Demo loaded: two countermovement jumps (hands on chest) from our lab, one foot on each of two Kistler plates at 1000 Hz: a normal jump and a <strong>hip-dominant</strong> one (more trunk lean, less knee bend). Compare them in <strong>Compare</strong>. The same jumps, filmed, are in Kinematic Analysis and Joint Moment Analysis.');
  } catch (e) { status('<span class="bad">Could not load the demo (' + esc(e.message) + '). Demos need the tool to be opened from a web address, not straight from a file.</span>'); }
}

async function start() {
  $('ver').textContent = 'v' + VERSION; if ($('verFoot')) $('verFoot').textContent = VERSION;
  loadPrefs();
  $('units').value = A.units;
  Object.assign(A.fn, {
    refresh, openTrial, showTab, splitTrial,
    setView: (a, b) => (isJump() ? setView(a, b) : setGView(a, b)),
    cursorChanged: () => (isJump() ? cursorChanged() : gCursorChanged()),
    zoomJump: () => { if (A.R && A.R.ok && !A.R.generic) { const r = jumpRange(); setView(r.x0, r.x1); } },
    viewChanged: () => { renderFilter(); if (isJump()) renderInteg(); },
    cursorMoved: () => integCursor(),
    labelsChanged: () => { $('trialName').textContent = A.S ? '(' + trialLabel(A.S) + ')' : ''; renderTrialBar(); },
    redrawMain: () => { if (A.R && A.R.ok) { if (A.R.generic) gRedraw(); else redraw(); } },
    trialBar: () => renderTrialBar(),
    playStopped: () => {}
  });
  initTrace(); initGTrace(); initInteg(); initFilter(); initEvents(); initSetup(); initSettings(); initSession(); initCompare(); initExport();
  document.querySelectorAll('#panel .tab').forEach((b) => b.addEventListener('click', () => showTab(b.getAttribute('data-t'))));
  $('units').addEventListener('change', function () { A.units = this.value; A.unitsWas = null; savePrefs(); if (A.R && A.R.ok) { if (A.R.generic) gRedraw(); else { redraw(); cursorChanged(); } keyStats(); renderResults(); } });
  $('demoSel').addEventListener('change', function () { const k = this.value; this.value = ''; if (k) demo(k); });
  const saved = await restoreSession();
  if (saved) {
    saved.trials.forEach((t) => { if (!t.set.type) t.set.type = 'jump'; if (!t.set.g) t.set.g = { points: [], windows: [] }; });
    A.session = saved; openTrial(Math.max(0, Math.min(saved.trials.length - 1, saved.cur || 0))); status('Your last session was restored (' + saved.trials.length + ' trial' + (saved.trials.length > 1 ? 's' : '') + ').');
  } else openTrial(-1);
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $('installBtn').classList.remove('hide'); });
  $('installBtn').addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('installBtn').classList.add('hide'); });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__FA = A;
}
start();
