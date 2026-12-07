// Start-up: wires the page together.
import { openIntro, maybeIntro } from './guide.js?v=1.6.4';
import { A, $, esc, status, persist, restoreSession, loadPrefs, savePrefs, VERSION, trialLabel, muscle, defaultSet, W, SET } from './state.js?v=1.6.4';
import { findSet, moveSignal } from './events.js?v=1.6.4';
import { renderFigure, figureViewChanged } from './figure.js?v=1.6.4';
import { analyse, references, forget } from './emg.js?v=1.6.4';
import { initTrace, redraw, wholeRange } from './trace.js?v=1.6.4';
import { renderTrialBar } from './trialbar.js?v=1.6.4';
import { renderPoints } from './points.js?v=1.6.4';
import { renderResults } from './results.js?v=1.6.4';
import { renderSetup, colourMuscles } from './setup.js?v=1.6.4';
import { initSession, renderSession, addText } from './session.js?v=1.6.4';
import { renderCompare } from './compare.js?v=1.6.4';
import { initExport } from './export.js?v=1.6.4';
import { renderSteps, stepsView, renderFatigue, renderRor, renderOnOff } from './deeper.js?v=1.6.4';

const curTab = () => { const b = $('stepbar').querySelector('.tab[data-t][aria-selected=true]'); return b ? b.getAttribute('data-t') : 'setup'; };
const STEPS = ['setup', 'events', 'results', 'compare', 'figure', 'files'];
const STEP_NAME = { setup: 'Files and set-up', events: 'Reps', results: 'Results', compare: 'Compare', figure: 'Figure', files: 'Export' };

// ---------- analysis and redrawing ----------
function refresh(o) {
  o = o || {};
  const S = A.S;
  if (!S) { A.R = null; showEmpty(true); renderTab(); stepGuide(); return; }
  showEmpty(false);
  try { A.R = analyse(S); } catch (e) { A.R = { ok: false, error: 'Could not analyse this file: ' + esc(e.message || e) }; console.error(e); }
  const ok = A.R.ok;
  if (ok && (!o.keepView || !A.view)) A.view = wholeRange();
  if (ok && A.cursor >= A.R.n) A.cursor = -1;
  if (ok && A.lane >= A.R.pr.ch.length) A.lane = -1;
  $('traceWrap').classList.toggle('hide', !ok);
  if (ok) redraw();
  $('tabPts').innerHTML = '2 &middot; Reps' + (S.role === 'mvic' ? ' (optional)' : '');
  if (o.quick) { if (curTab() === 'results') renderResults(); if (curTab() === 'events') renderPoints(); return; }
  showChips(); renderSession(); renderTab(); sessionSummaries(); badge(); stepGuide();
  if (!o.keepStatus) status(!ok ? '<span class="bad">' + A.R.error + '</span>' : nextStep());
}
// One clear next step for the student.
function nextStep() {
  const R = A.R, t = A.S, set = A.session.set;
  if (R.mvic) return (t.mvicFor && t.mvicFor.length) ? 'MVIC file for <strong>' + t.mvicFor.map((k) => esc(muscle(k).short)).join(', ') + '</strong>. Nothing to mark: open a task trial next.' : 'This is an MVIC file. Tick which muscle it is for in <strong>Step 1 (Set up)</strong>.';
  const w = W(), cyc = set.activity === 'gait' || set.activity === 'cycling';
  if (set.norm === 'mvic' && R.missing.length) return 'No MVIC yet for <strong>' + R.missing.map((k) => esc(muscle(k).short)).join(', ') + '</strong>: add the MVIC files (and set their Type to MVIC) so the EMG can be shown as %MVIC.';
  if (set.norm === 'ref' && R.missing.length) return 'No reference trial yet for <strong>' + R.missing.map((k) => esc(muscle(k).short)).join(', ') + '</strong>: set the reference trial&rsquo;s <strong>Type</strong> to Reference in Your files' + (cyc ? ' and find its ' + w.many : '') + '.';
  if (!R.reps.length) return 'Next: open <strong>Step 2 (Reps and phases)</strong> and press <strong>Find ' + w.many + '</strong> (or mark them by hand), then check them on the graph.';
  return R.reps.length + ' ' + (R.reps.length > 1 ? w.many : w.one) + (R.phases.length ? ', each split into phases' : '') + '. Check them on the graph, then look at <strong>Step 3 (Results)</strong> for this file and <strong>Step 4 (Compare)</strong> for every file together.';
}
function badge() { const R = A.R, w = W(); $('tabRes').innerHTML = '3 &middot; Results' + (R && R.ok && !R.mvic && R.reps.length ? ' (' + R.reps.length + ' ' + (R.reps.length > 1 ? w.many : w.one) + ')' : ''); }
function showEmpty(on) { $('empty').classList.toggle('hide', !on); if (on) { $('traceWrap').classList.add('hide'); $('readout').innerHTML = ''; $('trialName').textContent = ''; $('showChips').innerHTML = ''; } }

function openTrial(k) {
  A.session.cur = k;
  A.S = A.session.trials[k] || null;
  A.R = null; A.cursor = -1; A.pinned = false; A.view = null;
  refresh();
  renderSession();
  $('trialName').textContent = A.S ? '(' + trialLabel(A.S) + (A.S.role === 'mvic' ? ', MVIC' : '') + ')' : '';
  renderTrialBar();
  persist();
}
function sessionSummaries() {
  const refs = {}; // per participant
  A.session.trials.forEach((t, k) => {
    let s = '';
    try {
      if (t.role === 'mvic') {
        const who = (t.labels.athlete || '').trim().toLowerCase(); const r = refs[who] || (refs[who] = references(who));
        s = (t.mvicFor || []).map((m) => { const x = r[m]; const mine = x && x.all.find((q) => q.trial === t.id); return esc(muscle(m).short) + ' ' + (mine ? (mine.v * 1e6).toFixed(0) + ' µV' + (x.trial === t.id ? ' &#10003;' : '') : ''); }).join(', ');
      } else if (t === A.S && A.R && A.R.ok) s = (t.role === 'ref' ? '<strong>reference</strong>, ' : '') + (A.R.reps.length ? A.R.reps.length + ' ' + (A.R.reps.length > 1 ? W().many : W().one) : '<span class="muted">no ' + W().many + ' yet</span>');
      else { const n = (t.points || []).filter((p) => p.type === 'rep0').length; s = n ? n + ' ' + W().start.toLowerCase() + (n > 1 ? 's' : '') : '<span class="muted">no ' + W().many + ' yet</span>'; }
    } catch (e) { s = ''; }
    t._sum = s; const el = $('sesRes' + k); if (el) el.innerHTML = s;
  });
}

// ---------- chips ----------
function showChips() {
  const el = $('showChips'); const R = A.R;
  if (!R || !R.ok) { el.innerHTML = ''; return; }
  const items = [['raw', 'Raw EMG']];
  const sensors = Object.keys(R.pr.acc), sig = moveSignal(R.pr), fnd = findSet();
  if (sig) items.push(['acc', 'Movement signal']);
  if (!R.mvic) items.push(['reps', W().Many], ['guide', 'Onset guide']);
  el.innerHTML = items.map(([k, l]) => '<button type="button" class="chip' + (A.show[k] ? ' active' : '') + '" data-s="' + k + '" aria-pressed="' + !!A.show[k] + '">' + l + '</button>').join('')
    + (sensors.length > 1 && A.show.acc && sig && sig.sensor ? '<select id="accSel" class="mini" title="Which sensor&rsquo;s accelerometer the movement signal comes from">' + sensors.map((s) => '<option value="' + esc(s) + '"' + (sig.sensor === s ? ' selected' : '') + '>' + esc(muscle(s).short || s) + ' sensor</option>').join('') + '</select>' : '');
  el.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => {
    const k = b.getAttribute('data-s'); A.show[k] = !A.show[k]; savePrefs(); showChips(); redraw();
    if (k === 'guide' && A.show.guide && !R.rest) status('The onset guide needs a rest period: mark <strong>Rest start</strong> and <strong>Rest end</strong> in <strong>Step 2 (Reps and phases)</strong> (section 3).');
  }));
  if ($('accSel')) $('accSel').addEventListener('change', function () { fnd.sensor = this.value; persist(); redraw(); if (curTab() === 'events') renderPoints(); });
}

// ---------- tabs ----------
function renderTab() {
  const t = curTab();
  if (t === 'setup') renderSetup();
  if (t === 'events') renderPoints();
  if (t === 'results') renderResults();
  if (t === 'compare') renderCompare();
  if (t === 'figure') renderFigure();
  if (t === 'steps') renderSteps();
  if (t === 'fatigue') renderFatigue();
  if (t === 'ror') renderRor();
  if (t === 'onoff') renderOnOff();
}
function showTab(t) {
  document.querySelectorAll('#stepbar .tab[data-t]').forEach((b) => b.setAttribute('aria-selected', String(b.getAttribute('data-t') === t)));
  document.querySelectorAll('#panel .pane').forEach((p) => p.classList.toggle('hide', p.getAttribute('data-p') !== t));
  if (['steps', 'fatigue', 'onoff', 'ror'].includes(t)) $('stepbar').classList.add('showdeep');
  renderTab(); stepGuide();
  if (A.R && A.R.ok) {
    const R = A.R, w = W(), n = R.reps ? R.reps.length : 0, nn = n + ' ' + (n === 1 ? w.one : w.many);
    status(R.mvic || !n ? nextStep()
      : t === 'results' ? 'Results for <strong>' + nn + '</strong> in this file. The first three sections are the ones most lab reports need.'
      : t === 'figure' ? 'Making a figure from ' + nn + '. Press <strong>Show the graph</strong> if you want to zoom in on part of the trial first.'
      : t === 'files' ? 'Ready to save the data for ' + nn + '.'
      : t === 'compare' ? 'Every task file in the session, side by side.'
      : nextStep());
  }
  const si = $('stepIntro'), bar = $('stepbar');
  if (si && bar) window.scrollTo({ top: Math.max(0, si.getBoundingClientRect().top + window.scrollY - bar.offsetHeight - 10), behavior: 'smooth' });
}
// The graph matters while setting up and finding reps; for results, figures and exports it folds away (one click brings it back).
const GRAPH_TABS = ['setup', 'events', 'steps', 'fatigue', 'onoff', 'ror'];
function graphFold() {
  const t = curTab(), card = $('traceCard'), btn = $('graphTgl');
  const open = A.graphOpen !== undefined && A.graphTab === t ? A.graphOpen : GRAPH_TABS.includes(t);
  const was = card.classList.contains('folded');
  card.classList.toggle('folded', !open);
  btn.textContent = open ? 'Hide the graph' : 'Show the graph';
  if (was && open && A.R && A.R.ok) redraw();
}
// Back and Next, the short "what's happening / what to do" box for each step, and the caption above the graph.
function stepGuide() {
  const t = curTab(), j = STEPS.indexOf(t), w = W(), back = $('stepBack'), next = $('stepNext');
  const prev = j > 0 ? STEPS[j - 1] : j < 0 ? 'results' : null, nxt = j >= 0 && j < STEPS.length - 1 ? STEPS[j + 1] : null;
  back.classList.toggle('hide', !prev); next.classList.toggle('hide', !nxt);
  if (prev) back.innerHTML = '&lsaquo; Back' + (j < 0 ? ' to Results' : '');
  if (nxt) next.innerHTML = 'Next: ' + STEP_NAME[nxt] + ' &rsaquo;';
  back.onclick = () => prev && showTab(prev); next.onclick = () => nxt && showTab(nxt);
  const I = intro(t, w);
  $('stepIntro').innerHTML = I ? '<div class="si"><p><span class="what">' + I[0] + '</span> <span class="do">' + I[1] + '</span>' + (I[2] ? ' <details class="why"><summary>Why?</summary><p>' + I[2] + '</p></details>' : '') + '</p></div>' : '';
  $('filesCard').classList.toggle('hide', t !== 'setup' || !A.session.trials.length);
  const cap = $('graphCap'); if (cap) cap.innerHTML = caption(t, w);
  if (A.graphTab !== t) { A.graphTab = t; A.graphOpen = undefined; }
  graphFold();
  const fb = $('introFind');
  if (fb) fb.onclick = () => { const b = [...document.querySelectorAll('#ptsBox button')].find((x) => /^Find /.test(x.textContent.trim())); if (b) b.click(); };
}
function intro(t, w) {
  const R = A.R, mv = R && R.ok && R.mvic, norm = SET().norm;
  const ref = norm === 'mvic' ? 'its MVIC' : norm === 'ref' ? 'your reference trial' : norm === 'peak' ? 'its highest value in the session' : 'nothing (µV)';
  if (t === 'setup') return ['Check the files, and what 100% is for each muscle (now: ' + ref + ').',
    mv ? 'This is an MVIC file: tick the muscle it is for under the graph.' : 'Most of the list is read from the file names. Fix anything wrong, then press Next.',
    'Raw EMG (in µV) depends on the skin, the fat underneath and exactly where the sensor sits, so it can&rsquo;t be compared between muscles, people or days. Dividing by a reference (an MVIC, or a normal trial of the task) puts every muscle on the same scale.'];
  if (t === 'events') return ['Every result is worked out inside each ' + w.one + '.',
    mv ? 'MVIC files don&rsquo;t need ' + w.many + '. Open a task trial instead.' : 'Press <button type="button" class="btn small accent" id="introFind">Find ' + w.many + '</button> and check each shaded box covers one whole ' + w.one + '. Drag any label that looks wrong.',
    'The tool looks at the accelerometer inside the sensor (e.g. the knock of each foot strike, or how far the thigh tilts) to find each ' + w.one + '. It&rsquo;s a good estimate, not a perfect one, which is why you check it by eye.'];
  if (t === 'results') return ['Results for the open file, ' + w.one + ' by ' + w.one + '.',
    'Start with the first three sections. The methods paragraph can go straight into a lab report.',
    'Everything comes from the smoothed envelope shown on the graph. The strip at the top shows what happened to the raw signal to get there.'];
  if (t === 'compare') return ['Every file side by side.', 'Choose what to compare: left vs right, one muscle vs another, or one exercise vs another.',
    'Each value is the average of every ' + w.one + ' in the files that match, so check the ' + w.many + ' in each file first (Step 2). Everything is in %MVIC (or your chosen 100%), which is what makes muscles and sides comparable.'];
  if (t === 'figure') return ['Build a figure from the open file.', 'Pick a view, switch muscles and labels on or off, then save it as a PNG.', ''];
  if (t === 'files') return ['Save your numbers for Excel, SPSS or R.', '<strong>Discrete</strong> = one number per ' + w.one + ' (for statistics). <strong>Continuous</strong> = the whole curve (for graphs).', ''];
  return null;
}
function caption(t, w) {
  if (t === 'setup') return '<strong>What you&rsquo;re looking at:</strong> each coloured lane is one muscle&rsquo;s activity (its smoothed envelope). The bottom lane is the movement signal from the sensor. Press <strong>Raw EMG</strong> above the graph to see the signal before processing.';
  if (t === 'events') return '<strong>What you&rsquo;re looking at:</strong> each shaded box is one ' + w.one + ' the tool found. Each box should cover one whole ' + w.one + '. Drag a label to move it.';
  return '<strong>What you&rsquo;re looking at:</strong> the whole trial. The results come from inside each shaded ' + w.one + '.';
}

// ---------- demo: a hamstring session (7 MVICs, a Romanian deadlift and a Nordic hamstring exercise) ----------
const MV = [['SM_Flex', 'R SEMIMEMBRANOSUS'], ['SM_Ext', 'R SEMIMEMBRANOSUS'], ['ST_Flex', 'R SEMITENDINOSUS'], ['ST_Ext', 'R SEMITENDINOSUS'], ['BF_Flex', 'R BICEPS FEMORIS'], ['BF_Ext_1', 'R BICEPS FEMORIS'], ['BF_Ext_2', 'R BICEPS FEMORIS']];
const SM = 'R SEMIMEMBRANOSUS', ST = 'R SEMITENDINOSUS', BF = 'R BICEPS FEMORIS';
const reps = (pairs) => [].concat(...pairs.map(([a, b]) => [{ type: 'rep0', t: a }, { type: 'rep1', t: b }]));
const MARKS = {
  RDL: reps([[2.39, 4.919], [4.92, 7.199], [7.2, 9.539], [9.54, 12.079], [12.08, 15.199], [15.2, 17.0]]),
  NHE: reps([[1.2, 5.88], [6.4, 11.4], [11.53, 15.85], [15.86, 20.0]]).concat(
    [4.563, 10.388, 14.729, 19.103].map((t) => ({ type: 'phase', t })),
    [{ type: 'rest0', t: 5.95 }, { type: 'rest1', t: 6.35 }],
    [[SM, 2.624, 5.313], [ST, 1.934, 5.493], [BF, 1.529, 5.325], [SM, 7.877, 10.948], [ST, 7.598, 10.98], [BF, 7.144, 10.984]].flatMap(([m, a, b]) => [{ type: 'on', m, t: a }, { type: 'off', m, t: b }]))
};
async function demo(marked) {
  try {
    if (A.session.trials.length && !confirm('Load the demo session? It replaces the files open now (save a project file first if you want to keep them).')) return;
    A.session = { trials: [], cur: -1, muscles: {}, set: defaultSet() }; forget();
    if (marked) A.session.set.phaseNames = ['Lowering', 'Catch and return', 'Phase 3', 'Phase 4'];
    const get = async (f) => { const r = await fetch('demo/' + f); if (!r.ok) throw new Error(f + ' not found'); return r.text(); };
    for (let j = 0; j < MV.length; j++) {
      status('Loading the demo: MVIC ' + (j + 1) + ' of ' + MV.length + '&hellip;');
      addText(await get('demo-mvic-' + MV[j][0] + '.txt'), 'MVIC_' + MV[j][0] + '.txt', { role: 'mvic', mvicFor: [MV[j][1]], labels: { athlete: 'Demo', trial: '' } });
    }
    for (const ex of ['RDL', 'NHE']) {
      status('Loading the demo: ' + ex + '&hellip;');
      addText(await get('demo-' + ex + '.txt'), ex + '.txt', { role: 'task', labels: { athlete: 'Demo', condition: ex === 'RDL' ? 'Romanian deadlift' : 'Nordic hamstring', trial: '1' }, points: marked ? MARKS[ex] : [] });
    }
    persist();
    openTrial(A.session.trials.length - (marked ? 1 : 2));
    status(marked ? 'Demo loaded with the reps already marked (and, in the Nordic, onsets and offsets for the first two reps). Look through <strong>Step 3 (Results)</strong>, then try marking the rest yourself.' : 'Demo loaded: 7 MVIC files and two exercises. Start with the <strong>Romanian deadlift</strong>: open <strong>Step 2 (Reps)</strong> and press <strong>Find reps</strong>.');
  } catch (e) { status('<span class="bad">Could not load the demo (' + esc(e.message) + '). Demos need the tool to be opened from a web address, not straight from a file.</span>'); }
}

// ---------- demo: left vs right hamstrings (one participant, 4 MVICs, Nordics and RDLs on each leg) ----------
// Recorded in a Marjon biomechanics practical. MVICs prone, knee at ~30° of flexion, a maximal 5 s isometric pull into a
// fixed object: foot turned out for biceps femoris, foot neutral for semitendinosus. In the Nordics a rep is the lowering
// (from the start until the hands catch the fall); in the RDLs it is the whole rep, split at the bottom.
const LRF = [
  ['P01_MVIC_R_BF.csv', 'R BICEPS FEMORIS'], ['P01_MVIC_R_ST.csv', 'R SEMITENDINOSUS'], ['P01_MVIC_L_BF.csv', 'L BICEPS FEMORIS'], ['P01_MVIC_L_ST.csv', 'L SEMITENDINOSUS'],
  ['P01_Nordic_R.csv', '', 'Nordic hamstring', 'R', [[0.56, 8.37]]],
  ['P01_Nordic_L.csv', '', 'Nordic hamstring', 'L', [[1.35, 8.07]]],
  ['P01_RDL_R.csv', '', 'Romanian deadlift', 'R', [[0.68, 6.36, 4.34], [7.72, 12.68, 11.01], [13.26, 17.86, 16.78]]],
  ['P01_RDL_L.csv', '', 'Romanian deadlift', 'L', [[0.36, 5.79, 3.66], [5.94, 11.22, 9.47], [11.43, 16.09, 14.6]]]
];
async function demoLR() {
  try {
    if (A.session.trials.length && !confirm('Load the demo session? It replaces the files open now (save a project file first if you want to keep them).')) return;
    A.session = { trials: [], cur: -1, muscles: {}, set: defaultSet() }; forget();
    A.session.set.phaseNames = ['Lowering', 'Lifting', 'Phase 3', 'Phase 4'];
    for (let j = 0; j < LRF.length; j++) {
      const [f, mv, ex, side, R] = LRF[j];
      status('Loading the demo: file ' + (j + 1) + ' of ' + LRF.length + '&hellip;');
      const r = await fetch('demo/' + f); if (!r.ok) throw new Error(f + ' not found');
      const pts = R ? [].concat(...R.map(([a, b, c]) => [{ type: 'rep0', t: a }, { type: 'rep1', t: b }].concat(c ? [{ type: 'phase', t: c }] : []))) : [];
      addText(await r.text(), f, mv ? { role: 'mvic', mvicFor: [mv], labels: { athlete: 'P01', side: mv[0] } } : { role: 'task', labels: { athlete: 'P01', condition: ex, side, trial: '1' }, points: pts });
    }
    persist();
    A.cmpView = 'side';
    openTrial(4);
    showTab('compare');
    status('Demo loaded: one participant, 4 MVICs, and a Nordic and an RDL on each leg, with the reps marked. This is <strong>Step 4 (Compare)</strong>: try <em>Left vs right</em> and <em>Muscle vs muscle</em>.');
  } catch (e) { status('<span class="bad">Could not load the demo (' + esc(e.message) + '). Demos need the tool to be opened from a web address, not straight from a file.</span>'); }
}

async function start() {
  $('ver').textContent = 'v' + VERSION; if ($('verFoot')) $('verFoot').textContent = 'v' + VERSION;
  loadPrefs();
  Object.assign(A.fn, {
    refresh, openTrial, showTab, references,
    laneChanged: () => { redraw(); const t = curTab(); if (t === 'events') renderPoints(); if (t === 'fatigue') renderFatigue(); if (t === 'steps') renderSteps(); },
    viewChanged: () => { const t = curTab(); if (t === 'steps') stepsView(); if (t === 'fatigue') renderFatigue(); if (t === 'figure') figureViewChanged(); },
    cursorMoved: () => {},
    redrawMain: () => { if (A.R && A.R.ok) redraw(); },
    trialBar: () => renderTrialBar()
  });
  initTrace(); initSession(); initExport();
  document.querySelectorAll('#stepbar .tab[data-t]').forEach((b) => b.addEventListener('click', () => showTab(b.getAttribute('data-t'))));
  $('graphTgl').addEventListener('click', () => { const card = $('traceCard'); A.graphTab = curTab(); A.graphOpen = card.classList.contains('folded'); graphFold(); });
  $('deepBtn').addEventListener('click', function () { const on = $('stepbar').classList.toggle('showdeep'); this.setAttribute('aria-expanded', String(on)); });
  $('demoSel').addEventListener('change', function () { const k = this.value; this.value = ''; if (k === 'lr') demoLR(); else if (k) demo(k === 'marked'); });
  if ($('introBtn')) $('introBtn').addEventListener('click', () => openIntro(0));
  const saved = await restoreSession();
  if (saved) {
    A.session = { trials: saved.trials, cur: saved.cur, muscles: saved.muscles || {}, set: Object.assign(defaultSet(), saved.set || {}) };
    colourMuscles();
    openTrial(Math.max(0, Math.min(saved.trials.length - 1, saved.cur || 0)));
    status('Your last session was restored (' + saved.trials.length + ' file' + (saved.trials.length > 1 ? 's' : '') + ').');
  } else openTrial(-1);
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $('installBtn').classList.remove('hide'); });
  $('installBtn').addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('installBtn').classList.add('hide'); });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__EMG = A;
}
start().then(() => setTimeout(maybeIntro, 300));
