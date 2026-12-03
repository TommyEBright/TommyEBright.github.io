// The session: adding files, saying which are MVICs, labelling trials and moving between them.
import { A, $, esc, persist, status, uid, muscle, muscleKeys, forgetSession, defaultSet, SET, W, isCyclic } from './state.js?v=1.6.1';
import { findSet, runFinder, activityChanged, presetPhaseNames } from './events.js?v=1.6.1';
import { parseText } from './parse.js?v=1.6.1';
import { registerMuscles, guessMvicFor, sideOfFile, colourMuscles } from './setup.js?v=1.6.1';
import { forget, proc, repWindows } from './emg.js?v=1.6.1';

function readText(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsText(file); }); }

export async function addFiles(files) {
  const list = Array.from(files || []); if (!list.length) return;
  let added = 0, firstNew = -1;
  for (const f of list) {
    if (/\.(hpf|emg|c3d|mat)$/i.test(f.name)) { status('<span class="bad">' + esc(f.name) + ' is a binary file. In EMGworks, export the raw EMG as a text file (.txt or .csv) and add that.</span>'); continue; }
    try {
      status('Reading ' + esc(f.name) + '&hellip;');
      const txt = await readText(f);
      addText(txt, f.name);
      if (firstNew < 0) firstNew = A.session.trials.length - 1;
      added++;
    } catch (e) { status('<span class="bad">Could not read ' + esc(f.name) + ': ' + esc(e.message || e) + '</span>'); }
  }
  if (added) {
    nameParticipants(A.session.trials.slice(firstNew));
    if (isCyclic()) findAll(A.session.trials.slice(firstNew));
    A.fn.openTrial(firstNew);
    const nm = A.session.trials.slice(firstNew).filter((t) => t.role === 'mvic').length;
    status('Added ' + added + ' file' + (added > 1 ? 's' : '') + (nm ? ' (' + nm + ' look like MVICs)' : '') + '. Check <strong>Type</strong> in Your files: MVIC or Reference files set 100% for each muscle.');
  }
}

export function addText(txt, name, opts) {
  opts = opts || {};
  const P = parseText(txt, name);
  if (!P.emg.length) throw new Error(P.warnings[0] || 'no EMG found');
  registerMuscles(P);
  const prev = A.session.trials[A.session.cur];
  const tr = {
    id: 't' + Date.now().toString(36) + uid(), name, P, points: [], wins: [], fsOverride: 0, scale: 1,
    labels: { athlete: prev ? prev.labels.athlete : '', condition: '', trial: '', side: sideOfFile(name) }
  };
  const base = name.replace(/\.[^.]+$/, '');
  const m = base.match(/(?:^|[_\-\s])(?:t|trial|rep)?\s*(\d{1,2})$/i) || base.match(/trial[_\-\s]?(\d{1,2})/i); if (m) tr.labels.trial = m[1];
  tr.role = opts.role || (/mvi?c|max(imal)?[_\s-]?(vol|effort)/i.test(name) ? 'mvic' : 'task');
  if (tr.role === 'mvic') tr.mvicFor = opts.mvicFor || guessMvicFor(tr);
  else tr.labels.condition = exerciseOf(name);
  if (opts.labels) Object.assign(tr.labels, opts.labels);
  if (opts.points) tr.points = opts.points.map((p) => Object.assign({ id: uid() }, p));
  A.session.trials.push(tr);
  persist();
  return tr;
}

// Exercise names read from the file name ("P01_nordic_L.csv" -> Nordic hamstring). Students can change them.
const EX = [[/nordic|\bnhe\b/, 'Nordic hamstring'], [/\brdl\b|romanian/, 'Romanian deadlift'], [/\bsl ?rdl\b/, 'Single-leg RDL'], [/deadlift|\bdl\b/, 'Deadlift'],
  [/split ?squat|bulgarian/, 'Split squat'], [/squat/, 'Squat'], [/lunge/, 'Lunge'], [/hip ?thrust/, 'Hip thrust'], [/bridge/, 'Bridge'], [/leg ?curl|ham(string)? ?curl/, 'Leg curl'],
  [/good ?morning/, 'Good morning'], [/\bcmj\b|counter ?movement/, 'Countermovement jump'], [/drop ?jump|\bdj\b/, 'Drop jump'], [/sprint/, 'Sprint'], [/\brun|jog/, 'Running'], [/walk/, 'Walking'], [/cycl|\bbike/, 'Cycling']];
export function exerciseOf(name) {
  const n = ' ' + String(name).toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[_\-.]+/g, ' ') + ' ';
  const hit = EX.find(([re]) => re.test(n)); return hit ? hit[1] : '';
}
// A participant's name is the first word that every file of theirs starts with ("Kieron_hammy_L_RDL", "kieron_MVC_L_BF").
// Only used when two or more new files share it, and never a word that describes the test.
const NOT_NAME = /^(mvi?c|max|trial|test|emg|data|session|left|right|l|r|t?\d+|hammy|hamstrings?|quads?|glutes?|calf|ref|reference|rest|baseline|pre|post)$/i;
function nameParticipants(list) {
  const first = (t) => (t.name.replace(/\.[^.]+$/, '').split(/[_\-\s.]+/)[0] || '').trim();
  const count = {};
  list.forEach((t) => { const w = first(t).toLowerCase(); if (w) count[w] = (count[w] || 0) + 1; });
  list.forEach((t) => {
    const w = first(t), lw = w.toLowerCase();
    if (count[lw] < 2 || NOT_NAME.test(w) || exerciseOf(w) || !/^[a-z]/i.test(w)) return;
    if (!t.labels.athlete || t.labels.athlete.toLowerCase() !== lw) t.labels.athlete = w[0].toUpperCase() + w.slice(1);
  });
  persist();
}

// Finds the reps (strides, cycles...) in one file from its movement signal, with the session's finder settings
// (events.js). Points found before are replaced; points marked by hand are kept. `again` = a setting was changed.
export function findIn(t, again) {
  const pr = proc(t); if (!pr.ok) return { n: 0, why: 'This file could not be processed.' };
  const f = findSet(), r = runFinder(pr, f), pc = (t.points || []).find((p) => p.pct !== undefined);
  t.points = (t.points || []).filter((p) => !p.auto);
  t.found = Object.assign({}, r.info || {}, { n: (r.info && r.info.n) || 0 });
  if (!t.found.n) return { n: 0, why: r.why };
  t.points = t.points.concat(r.pts.map((p) => Object.assign({ id: uid(), auto: true }, p))).sort((a, b) => a.t - b.t);
  // phase changes that were placed at a % of every rep move with the new reps
  if (pc && !r.info.phases) t.points = t.points.concat(repWindows(t, pr.fs, pr.n).map((w) => ({ id: uid(), type: 'phase', t: (w.i0 + (w.i1 - w.i0) * pc.pct / 100) / pr.fs, auto: true, pct: pc.pct }))).sort((a, b) => a.t - b.t);
  if (!again && r.info.phases) presetPhaseNames(f.preset);
  return { n: r.info.n, T: r.info.T, phases: r.info.phases };
}
// The same in several files; files with reps marked by hand are left alone. Returns how many files had some found.
export function findAll(list) {
  let n = 0;
  list.forEach((t) => {
    if (t.role === 'mvic' || (t.points || []).some((p) => p.type === 'rep0' && !p.auto)) return;
    if (findIn(t).n) n++;
  });
  persist();
  return n;
}

// The step-by-step guide at the top of the session: one line per job, ticked when done.
function renderGuide() {
  const el = $('sesGuide'); if (!el) return;
  const T = A.session.trials, set = SET(), w = W(), act = set.activity, cyc = act === 'gait' || act === 'cycling';
  if (!T.length) { el.innerHTML = ''; return; }
  const work = T.filter((t) => t.role !== 'mvic');
  const trialNums = [...new Set(work.map((t) => t.labels.trial || '').filter(Boolean))].sort((a, b) => (+a || 0) - (+b || 0));
  const byNum = !!trialNums.length && work.every((t) => t.labels.trial);
  const keys = muscleKeys();
  const nCyc = (t) => { const P = t.points || [], n0 = P.filter((p) => p.type === 'rep0').length; return P.some((p) => p.type === 'rep1') ? Math.min(n0, P.filter((p) => p.type === 'rep1').length) + 1 : n0; };
  const steps = [];
  // 1 what
  steps.push({ ok: true, title: 'What are you analysing?', body: '<select id="gAct">' + [['reps', 'A gym exercise (reps)'], ['gait', 'Running or walking'], ['cycling', 'Cycling'], ['jump', 'Jumping'], ['iso', 'Isometric holds'], ['open', 'Something else']].map(([v, l]) => '<option value="' + v + '"' + (act === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' });
  // 2 normalise
  if (set.norm === 'ref' || cyc) {
    const refT = work.filter((t) => t.role === 'ref'), covered = keys.every((k) => refT.some((t) => t.P.emg.some((e) => e.key === k)));
    const cur = byNum ? (refT.length && refT.every((t) => t.labels.trial === refT[0].labels.trial) ? refT[0].labels.trial : '') : '';
    steps.push({ ok: set.norm === 'ref' && covered, title: 'Which trial sets 100%?',
      body: set.norm !== 'ref' ? '<span>Normalising to ' + (set.norm === 'mvic' ? 'MVICs' : set.norm === 'peak' ? 'the session peak' : 'nothing') + '.</span><button type="button" class="btn small" id="gUseRef">Use a reference trial instead</button>'
        : byNum ? '<label class="inline" for="gRef" style="margin:0">Reference</label><select id="gRef"><option value="">Choose&hellip;</option>' + trialNums.map((n) => '<option value="' + esc(n) + '"' + (cur === n ? ' selected' : '') + '>Trial ' + esc(n) + '</option>').join('') + '</select><span class="muted">Every muscle in it becomes 100%' + (covered ? '' : '; ' + (refT.length ? '<span class="bad">not every muscle has one yet</span>' : 'e.g. the preferred or slowest speed')) + '.</span>'
          : '<span class="muted">Set the <strong>Type</strong> of the reference file(s) to <strong>Reference</strong> in the table below (one for each muscle).</span>' + (covered ? '' : ' <span class="bad">Not every muscle has one yet.</span>') });
  } else {
    const has = keys.every((k) => T.some((t) => t.role === 'mvic' && (t.mvicFor || []).includes(k)));
    steps.push({ ok: set.norm !== 'mvic' || has, title: 'What sets 100%?', body: set.norm === 'mvic' ? (has ? '<span>Every muscle has an MVIC.</span>' : '<span class="muted">Set each MVIC file&rsquo;s <strong>Type</strong> to MVIC in the file list; <span class="bad">not every muscle has one yet</span>.</span>') : '<span class="muted">Change this under the graph: <strong>Normalise to</strong>.</span>' });
  }
  // 3 conditions
  const condOk = work.every((t) => t.labels.condition);
  steps.push({ ok: condOk, title: 'Name each ' + (act === 'reps' ? 'exercise' : 'condition'),
    body: byNum ? trialNums.map((n) => { const v = work.find((t) => t.labels.trial === n && t.labels.condition); return '<label class="inline" style="margin:0">Trial ' + esc(n) + '</label><input type="text" class="mini cond" data-cond="' + esc(n) + '" value="' + esc(v ? v.labels.condition : '') + '" placeholder="' + (act === 'reps' ? 'e.g. RDL' : 'e.g. 9 km/h') + '">'; }).join('') + '<span class="muted small">Files with the same name are grouped together in Compare.</span>'
      : condOk ? '<span>' + [...new Set(work.map((t) => t.labels.condition))].map(esc).join(', ') + '</span>' : '<span class="muted">Type it in the <em>Exercise</em> column of the file list. Files with the same name are grouped in Compare.</span>' });
  // 4 cycles
  const done = work.filter((t) => nCyc(t) >= 2).length;
  steps.push({ ok: work.length && done === work.length, title: 'Find the ' + w.many + ' in every file',
    body: '<span><strong>' + done + ' of ' + work.length + '</strong> files.</span>' + (done === work.length && work.length ? '' : '<button type="button" class="btn small accent" id="gFind">Find ' + w.many + ' in every file</button><span class="muted small">then check them in Step 2</span>') });
  let first = steps.findIndex((x) => !x.ok);
  el.innerHTML = '<p class="lab" style="margin:.2rem 0 .3rem">Before you start' + (steps.every((x) => x.ok) ? ': <span style="color:var(--accent)">all done. Check the file list, then press <strong>Next</strong></span>' : '') + '</p><ol class="guide compact">' + steps.map((x, j) => '<li class="' + (x.ok ? 'ok' : j === first ? 'now' : '') + '"><span class="gn">' + (x.ok ? '&#10003;' : '') + '</span><div><p class="gt">' + x.title + '</p><div class="gb">' + x.body + '</div></div></li>').join('') + '</ol>';
  const re = (msg) => { persist(); forget(); A.fn.refresh({ keepView: true, keepStatus: !!msg }); if (msg) status(msg); };
  $('gAct').addEventListener('change', function () {
    set.activity = this.value;
    const anyMvic = T.some((q) => q.role === 'mvic');
    if ((set.activity === 'gait' || set.activity === 'cycling') && set.norm === 'mvic' && !anyMvic) set.norm = 'ref';
    presetPhaseNames(activityChanged().preset);
    let msg = '';
    if (set.activity === 'gait' || set.activity === 'cycling') { const n = findAll(T); if (n) msg = 'Found the ' + W().many + ' in ' + n + ' file' + (n > 1 ? 's' : '') + '. Check them on the graph.'; }
    re(msg);
  });
  if ($('gUseRef')) $('gUseRef').addEventListener('click', () => { set.norm = 'ref'; re(); });
  if ($('gRef')) $('gRef').addEventListener('change', function () {
    const n = this.value;
    work.forEach((t) => { if (t.labels.trial === n && n) t.role = 'ref'; else if (t.role === 'ref') t.role = 'task'; });
    re(n ? 'Trial ' + esc(n) + ' is the reference: each muscle&rsquo;s average ' + W().one + ' in it is 100%.' : '');
  });
  el.querySelectorAll('[data-cond]').forEach((i) => i.addEventListener('change', function () {
    const n = this.getAttribute('data-cond'), v = this.value.trim();
    work.forEach((t) => { if (t.labels.trial === n) t.labels.condition = v; });
    re();
  }));
  if ($('gFind')) $('gFind').addEventListener('click', () => {
    const n = findAll(work);
    A.show.acc = true; A.show.reps = true;
    re(n ? 'Found the ' + W().many + ' in ' + n + ' file' + (n > 1 ? 's' : '') + '. Open each file and check them on the graph (files with ' + W().many + ' marked by hand were left alone).' : '<span class="bad">No ' + W().many + ' found. Open a file and look at <strong>Step 2 (Reps and phases)</strong>: change how they are found, or mark them by hand.</span>');
  });
}

export function renderSession() {
  renderGuide();
  if (A.fn.trialBar) A.fn.trialBar();
  const T = A.session.trials, el = $('sesTab');
  const nM = T.filter((t) => t.role === 'mvic').length, nR = T.filter((t) => t.role === 'ref').length, nT = T.length - nM - nR;
  $('sesCount').textContent = T.length ? '(' + T.length + ': ' + nT + ' task trial' + (nT === 1 ? '' : 's') + (nR ? ', ' + nR + ' reference' : '') + (nM ? ', ' + nM + ' MVIC' + (nM === 1 ? '' : 's') : '') + ')' : '';
  if (!T.length) { el.innerHTML = '<tr><td class="muted">No files yet. Press <strong>Add files</strong> (add the MVIC files and the task trials together), or try the demo.</td></tr>'; return; }
  let h = '<thead><tr><th>#</th><th>File</th><th>Type</th><th>Participant</th><th>Exercise or condition</th><th title="The leg (or arm) tested, if the trial is one-sided">Side</th><th>Trial</th><th>Summary</th><th></th></tr></thead><tbody>';
  const sideSel = (k, t) => '<td><select class="mini" data-side="' + k + '" style="width:auto" aria-label="side"><option value="">&ndash;</option><option value="L"' + (t.labels.side === 'L' ? ' selected' : '') + '>Left</option><option value="R"' + (t.labels.side === 'R' ? ' selected' : '') + '>Right</option></select></td>';
  T.forEach((t, k) => {
    const cur = k === A.session.cur, mv = t.role === 'mvic';
    h += '<tr class="' + (cur ? 'current' : '') + (mv ? ' mvrow' : '') + '"><td>' + (k + 1) + '</td><td class="small">' + esc(t.name) + '</td>'
      + '<td><select class="mini" data-role="' + k + '" style="width:auto">' + [['task', 'Task'], ['ref', 'Reference'], ['mvic', 'MVIC']].map(([v, l]) => '<option value="' + v + '"' + ((t.role || 'task') === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></td>'
      + '<td><input type="text" class="mini" data-k="' + k + '" data-f="athlete" value="' + esc(t.labels.athlete || '') + '" aria-label="participant"></td>'
      + (mv ? '<td colspan="3" class="small">for ' + ((t.mvicFor || []).map((m) => '<strong style="color:' + muscle(m).col + '">' + esc(muscle(m).short) + '</strong>').join(', ') || '<span class="bad">tick the muscle under the graph</span>') + '</td>'
        : '<td><input type="text" class="mini" data-k="' + k + '" data-f="condition" value="' + esc(t.labels.condition || '') + '" aria-label="exercise or condition" placeholder="e.g. RDL, 9 km/h"></td>' + sideSel(k, t)
          + '<td><input type="text" class="mini" data-k="' + k + '" data-f="trial" value="' + esc(t.labels.trial || '') + '" aria-label="trial" style="min-width:3rem;width:3.5rem"></td>')
      + '<td class="small" id="sesRes' + k + '">' + (t._sum || '') + '</td><td class="nowrap">'
      + (cur ? '<span class="muted small">open</span>' : '<button class="btn small" type="button" data-open="' + k + '">Open</button>')
      + ' <button class="btn small ghost" type="button" data-rm="' + k + '" title="Remove from the session">&times;</button></td></tr>';
  });
  el.innerHTML = h + '</tbody>';
  renderSensors();
  el.querySelectorAll('input[data-f]').forEach((i) => i.addEventListener('change', function () {
    const t = T[+this.getAttribute('data-k')]; t.labels[this.getAttribute('data-f')] = this.value.trim(); persist();
    A.fn.refresh({ keepView: true });
  }));
  el.querySelectorAll('[data-side]').forEach((s) => s.addEventListener('change', function () { T[+this.getAttribute('data-side')].labels.side = this.value; persist(); A.fn.refresh({ keepView: true }); }));
  el.querySelectorAll('[data-role]').forEach((s) => s.addEventListener('change', function () {
    const t = T[+this.getAttribute('data-role')]; t.role = this.value;
    if (t.role === 'mvic' && !(t.mvicFor && t.mvicFor.length)) t.mvicFor = guessMvicFor(t);
    persist(); A.fn.refresh({ keepView: true });
  }));
  el.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => A.fn.openTrial(+b.getAttribute('data-open'))));
  el.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => {
    const k = +b.getAttribute('data-rm');
    forget(T[k]); T.splice(k, 1);
    if (!T.length) { A.session.cur = -1; A.fn.openTrial(-1); }
    else A.fn.openTrial(Math.min(k <= A.session.cur ? Math.max(0, A.session.cur - 1) : A.session.cur, T.length - 1));
    persist();
  }));
}

// Each sensor is a muscle (EMG analysed) or movement only (e.g. one on the trunk, used just to find the reps).
function renderSensors() {
  const el = $('sensBox'); if (!el) return;
  const keys = muscleKeys(true);
  el.innerHTML = keys.length ? '<span class="lab inl">Sensors</span>' + keys.map((k) => { const m = muscle(k); return '<label class="sens"><span class="swatch" style="background:' + m.col + '"></span>' + esc(m.short) + ' <select class="mini" data-mv-k="' + esc(k) + '" style="width:auto"><option value="">Muscle</option><option value="1"' + (m.move ? ' selected' : '') + '>Movement only</option></select></label>'; }).join('')
    + '<span class="muted small">Movement only: no EMG results or MVIC, just its accelerometer for finding reps (e.g. a sensor on the trunk for RDLs).</span>' : '';
  el.querySelectorAll('[data-mv-k]').forEach((s) => s.addEventListener('change', function () {
    const k = this.getAttribute('data-mv-k'), m = A.session.muscles[k]; if (!m) return;
    m.move = !!this.value; colourMuscles();
    if (m.move) { const f = findSet(); f.sensor = k; }
    forget(); persist(); A.fn.refresh({ keepView: true, keepStatus: true });
    status(m.move ? '<strong>' + esc(m.short) + '</strong> is now a movement sensor: its accelerometer finds the reps. Press <strong>Find reps</strong> again (Step 2).' : '<strong>' + esc(m.short) + '</strong> is a muscle again.');
  }));
}

export function initSession() {
  const onFiles = function () { addFiles(this.files); this.value = ''; };
  $('file').addEventListener('change', onFiles);
  $('file2').addEventListener('change', onFiles);
  $('sesNew').addEventListener('click', () => {
    if (A.session.trials.length && !confirm('Start a new session? The files in this session will be cleared from the browser (save a project file first if you want to keep them).')) return;
    A.session = { trials: [], cur: -1, muscles: {}, set: defaultSet() }; forget(); forgetSession(); A.fn.openTrial(-1);
  });
  document.addEventListener('dragover', (e) => { e.preventDefault(); });
  document.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) addFiles(e.dataTransfer.files); });
}
