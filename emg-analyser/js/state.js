// Shared state and small helpers.
// The session holds every file: MVIC files (to normalise each muscle) and task trials (the movements).
export const VERSION = '1.6.2';
export const APP = 'EMG Analysis';
export const MUSCLE_COLS = ['#1d4ed8', '#be185d', '#0f766e', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#65a30d'];
export const POINT_COL = { rep0: '#15803d', rep1: '#b91c1c', phase: '#7c3aed', on: '#0f766e', off: '#c2410c', rest0: '#64748b', rest1: '#64748b', mark: '#2563eb', hold0: '#15803d', hold1: '#b91c1c' };
export const POINT_NAME = { rep0: 'Rep start', rep1: 'Rep end', phase: 'Phase change', on: 'Onset', off: 'Offset', rest0: 'Rest start', rest1: 'Rest end', mark: 'Marker', hold0: 'MVIC start', hold1: 'MVIC end' };

export function defaultSet() {
  return {
    bpLo: 20, bpHi: 450, bpOrder: 4, envFc: 6, envOrder: 4, // the linear envelope (as the MATLAB script)
    norm: 'mvic',          // 'mvic' | 'peak' (the trial's own peak) | 'none' (volts)
    refMethod: 'peak',     // MVIC reference: 'peak' of the envelope, or 'win' (highest mean over refWin ms)
    refWin: 500,
    refStat: 'mean',       // reference trial: 100% = the 'mean' of its average rep/cycle (default) or its 'peak'
    phaseNames: ['Phase 1', 'Phase 2', 'Phase 3', 'Phase 4'],
    guide: false, guideK: 3, guideFc: 50, // onset guide line: rest mean + k SD of a 50 Hz envelope
    mains: 50,
    pairA: '', pairB: '',  // co-contraction and ratio pair (muscle keys)
    rorMs: 50,             // rate of rise window
    fatigueWin: 500,       // ms, for the sliding median frequency
    activity: 'reps',      // 'reps' (gym) | 'gait' (running/walking) | 'cycling' | 'jump' | 'iso' | 'open'
    cycleGap: 0.5,         // s, shortest time between two cycles found from the accelerometer
    onMethod: 'pct', onPct: 25, onMinMs: 30, // automatic on/off: % of the peak of the average cycle, shortest burst
    find: null             // how reps are found from a movement signal (see events.js); null = the activity's preset
  };
}

// The word for one rep, stride or cycle, so the whole tool talks about the task being analysed.
export function W() {
  const a = SET().activity;
  if (a === 'gait') return { one: 'stride', many: 'strides', One: 'Stride', Many: 'Strides', start: 'Foot strike', end: 'Stride end' };
  if (a === 'cycling') return { one: 'cycle', many: 'cycles', One: 'Cycle', Many: 'Cycles', start: 'Cycle start', end: 'Cycle end' };
  if (a === 'jump') return { one: 'jump', many: 'jumps', One: 'Jump', Many: 'Jumps', start: 'Jump start', end: 'Jump end' };
  if (a === 'iso') return { one: 'hold', many: 'holds', One: 'Hold', Many: 'Holds', start: 'Hold start', end: 'Hold end' };
  return { one: 'rep', many: 'reps', One: 'Rep', Many: 'Reps', start: 'Rep start', end: 'Rep end' };
}
export const isCyclic = () => { const a = SET().activity; return a === 'gait' || a === 'cycling'; };
export function ptName(type) { return type === 'rep0' ? W().start : type === 'rep1' ? W().end : POINT_NAME[type] || type; }
// Shading for the phases inside a rep (phase 1, 2, 3, 4), the same on every graph and figure.
export const PHASE_COLS = ['#f59e0b', '#8b5cf6', '#06b6d4', '#ef4444', '#84cc16', '#ec4899'];

export const A = {
  session: { trials: [], cur: -1, muscles: {}, set: defaultSet() },
  S: null,        // the open trial
  R: null,        // its processed signals and results
  view: null,     // {x0, x1} seconds on the main graph
  cursor: -1, pinned: false, lane: -1,
  show: { raw: false, acc: true, reps: true, guide: false },
  winType: 'reps', // which windows Results shows: reps | phases | own | whole
  fn: {}
};

export const $ = (id) => document.getElementById(id);
export function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
export function fx(x, n) { return (x === null || x === undefined || !Number.isFinite(x)) ? '' : x.toFixed(n); }
export function status(msg) { const el = $('status'); if (el) el.innerHTML = msg; }
export function clone(o) { return JSON.parse(JSON.stringify(o)); }
export const uid = () => Math.random().toString(36).slice(2, 9);
export function currentTrial() { return A.session.trials[A.session.cur] || null; }
export const SET = () => A.session.set;

// Muscles: one entry per muscle name in the files, shared by every trial (short name and colour).
export function muscle(key) { return A.session.muscles[key] || { short: key, col: '#334155', side: sideOf(key), base: baseOf(key) }; }
// Side and muscle from a name like "R SEMITENDINOSUS", "Left BF" or "ST_L": side 'L', 'R' or ''.
export function sideOf(name) {
  const u = String(name || '').toUpperCase().trim();
  const m = u.match(/^(L|R|LEFT|RIGHT)\b[\s._-]*/) || u.match(/[\s._-](L|R|LEFT|RIGHT)$/) || u.match(/\((L|R|LEFT|RIGHT)\)/);
  return m ? m[1][0] : '';
}
export function baseOf(name) {
  return String(name || '').trim().replace(/^(L|R|LEFT|RIGHT)\b[\s._-]*/i, '').replace(/[\s._-](L|R|LEFT|RIGHT)$/i, '').replace(/\s*\((L|R|LEFT|RIGHT)\)/i, '').trim() || String(name || '');
}
export const SIDE_NAME = { L: 'Left', R: 'Right', '': '' };
// Each muscle keeps one colour family: right side darker, left side lighter, so ST stays "the pink one" on both legs.
export const MUSCLE_PAIRS = [['#9d174d', '#ec4899'], ['#1e40af', '#3b82f6'], ['#115e59', '#14b8a6'], ['#92400e', '#f59e0b'], ['#5b21b6', '#8b5cf6'], ['#991b1b', '#ef4444'], ['#155e75', '#06b6d4'], ['#3f6212', '#84cc16']];
export const SIDE_COL = { L: '#2563eb', R: '#dc2626', '': '#475569' };
// Movement-only sensors (e.g. one on the trunk to find the reps) are left out unless `all` is true.
export function muscleKeys(all) { return Object.keys(A.session.muscles).filter((k) => all || !A.session.muscles[k].move).sort((a, b) => A.session.muscles[a].order - A.session.muscles[b].order); }

// ---------- saving (in this browser, with IndexedDB) ----------
const DB = 'emg-analysis', STORE = 'kv', KEY = 'session-v1';
function idb() {
  return new Promise((res, rej) => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  });
}
let saveTimer = null, warned = false;
export function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      const db = await idb();
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put({ trials: A.session.trials, cur: A.session.cur, muscles: A.session.muscles, set: A.session.set }, KEY);
      tx.onerror = () => { if (!warned) { warned = true; status('<span class="bad">The browser could not save this session. Use <strong>Export &rarr; Save project file</strong> to keep your work.</span>'); } };
    } catch (e) { /* private mode etc.: carry on without saving */ }
    savePrefs();
  }, 400);
}
export async function restoreSession() {
  try {
    const db = await idb();
    return await new Promise((res) => {
      const rq = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
      rq.onsuccess = () => { const j = rq.result; res(j && Array.isArray(j.trials) && j.trials.length ? j : null); };
      rq.onerror = () => res(null);
    });
  } catch (e) { return null; }
}
export async function forgetSession() {
  try { const db = await idb(); db.transaction(STORE, 'readwrite').objectStore(STORE).delete(KEY); } catch (e) { /* ignore */ }
}
export function savePrefs() { try { localStorage.setItem('emg-prefs1', JSON.stringify({ show: A.show, winType: A.winType })); } catch (e) { /* ignore */ } }
export function loadPrefs() { try { const p = JSON.parse(localStorage.getItem('emg-prefs1')); if (p) { if (p.show) Object.assign(A.show, p.show); if (p.winType) A.winType = p.winType; } } catch (e) { /* ignore */ } }

export function download(name, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}
const safe = (s) => String(s || '').trim().replace(/[^\w\-]+/g, '_');
export function baseName(t) {
  t = t || currentTrial(); if (!t) return 'emg';
  const L = t.labels || {};
  const lab = [L.athlete, L.condition, L.side, L.trial ? 'trial' + L.trial : ''].filter(Boolean).map(safe).join('_');
  return lab || safe((t.name || 'emg').replace(/\.[^.]+$/, '')) || 'emg';
}
export function trialLabel(t) {
  const L = t.labels || {};
  const s = [L.athlete, L.condition, SIDE_NAME[L.side] ? SIDE_NAME[L.side].toLowerCase() : '', L.trial ? 'trial ' + L.trial : ''].filter(Boolean).join(', ');
  return s || t.name;
}
export function csvCell(v) { const s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
export function toCsv(rows) { return '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n'); }
