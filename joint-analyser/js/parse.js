// Reading files: marker coordinates (Kinematic Analysis CSV, a TRC file from Qualisys / Vicon / OpenSim, or any table
// with a time column and x, y columns per marker) and force platform data (BioWare text export, QTM, or any table with
// forces and centre of pressure).
const numv = (s) => { s = String(s).trim(); if (s === '') return NaN; const v = Number(s); return Number.isFinite(v) ? v : NaN; };
function splitter(line) {
  if (line.indexOf('\t') >= 0) return (l) => l.split('\t');
  if (line.indexOf(';') >= 0 && line.indexOf(',') < 0) return (l) => l.split(';');
  if (line.indexOf(',') >= 0) return (l) => l.split(',');
  return (l) => l.trim().split(/\s+/);
}
// a data row: mostly numbers (text cells such as 'clicked' or 'tracked' are allowed, and become blanks)
const isNum = (cells) => { const ne = cells.filter((c) => String(c).trim() !== ''), nn = ne.filter((c) => Number.isFinite(Number(String(c).trim()))).length; return cells.length > 1 && nn >= 2 && nn >= 0.6 * ne.length; };

// A generic table: {names, cols: Float64Array[], head: {key: [values]}, n}
export function readTable(text) {
  const lines = text.replace(/^﻿/, '').replace(/\r/g, '').split('\n');
  const head = {}; let first = -1, sp = null;
  for (let i = 0; i < Math.min(lines.length, 200); i++) {
    const l = lines[i]; if (!l.trim() || /^\s*#/.test(l)) continue;
    const s = splitter(l), c = s(l);
    // the data start at the first row of numbers whose first cell is a number too (so header rows such as BioWare's
    // 'Samples (#):  6000  6000' or 'Rate (Hz):  1000' are read as header, not data), followed by another such row
    const lead = (cc) => { const v = String(cc[0]).trim(); return v !== '' && Number.isFinite(Number(v)); };
    if (isNum(c) && lead(c)) { const nx = lines[i + 1] || ''; if (!nx.trim() || (isNum(s(nx)) && lead(s(nx)))) { first = i; sp = s; break; } }
    const k = String(c[0]).trim().replace(/:$/, ''); if (k) head[k.toLowerCase()] = c.slice(1).map((x) => String(x).trim());
  }
  if (first < 0) throw new Error('No rows of numbers were found');
  const nData = sp(lines[first]).length;
  let names = [];
  for (let i = first - 1; i >= 0 && i >= first - 5; i--) {
    const l = lines[i]; if (!l.trim() || /^\s*#/.test(l)) continue;
    const c = sp(l);
    if (c.filter((x) => /[a-z]/i.test(x)).length >= 2 && c.length >= nData - 1) {
      const units = c.every((x) => /^\s*(n|nm|n\s*\.?\s*m|n\s*m|m|mm|s|ms|deg|v|mv|kg|%|\(.*\)|\[.*\])?\s*$/i.test(x));
      if (!units) { names = c.map((x) => String(x).trim()); break; }
    }
  }
  const rows = [];
  for (let i = first; i < lines.length; i++) { const l = lines[i]; if (!l.trim() || /^\s*#/.test(l)) continue; const r = sp(l).map(numv); if (r.every((v) => Number.isNaN(v))) continue; rows.push(r); }
  const nc = Math.max(...rows.slice(0, 30).map((r) => r.length)), n = rows.length;
  const cols = []; for (let j = 0; j < nc; j++) cols.push(Float64Array.from(rows, (r) => (r[j] === undefined ? NaN : r[j])));
  for (let j = 0; j < nc; j++) if (!names[j]) names[j] = 'Column ' + (j + 1);
  return { names: names.slice(0, nc), cols, head, n };
}
function rateFrom(T) {
  const tj = T.names.findIndex((x) => /^(abs\s*)?time|^t\s*\(|^time_s$|^time\b|^x \[s\]/i.test(x));
  if (tj >= 0) { const t = T.cols[tj]; let a = -1, b = -1; for (let i = 0; i < t.length; i++) if (Number.isFinite(t[i])) { if (a < 0) a = i; b = i; } if (b > a && t[b] > t[a]) { const fs = (b - a) / (t[b] - t[a]); return { fs: Math.abs(fs - Math.round(fs)) < 0.02 * fs ? +fs.toFixed(3) : fs, tj }; } } // rate from the whole time column, so rounded times (e.g. 4 decimals) don't bias it
  for (const k of Object.keys(T.head)) if (/rate|frequency|freq/.test(k)) { const v = parseFloat(T.head[k][0]); if (v > 0) return { fs: v, tj: -1 }; }
  return { fs: 0, tj: -1 };
}

// ---------- markers ----------
// Returns { kind, fs, t: Float64Array, markers: { name: {x, y, z?} }, dims: 2|3, units, note }
export function parseKinematics(text, name) {
  if (/^PathFileType/i.test(text.trim())) return parseTrc(text);
  const T = readTable(text), { fs, tj } = rateFrom(T);
  const M = {};
  // Kinematic Analysis export: <marker>_x_m, <marker>_y_m (also _x_filtered_m). Generic: <marker>_x / <marker> x / <marker>.X
  T.names.forEach((nm, j) => {
    let m = nm.match(/^(.*?)[\s_.:-]*(x|y|z)(?:_(m|mm|cm))?$/i);
    if (/_px$|filtered|_source|_confidence/i.test(nm)) m = null;
    if (!m || !m[1]) return;
    const key = m[1].trim(), ax = m[2].toLowerCase(), sc = m[3] === 'mm' ? 0.001 : m[3] === 'cm' ? 0.01 : 1;
    (M[key] = M[key] || { sc }); M[key][ax] = j;
  });
  const markers = {}; let mm = false;
  Object.keys(M).forEach((k) => { const e = M[k]; if (e.x === undefined || e.y === undefined) return; markers[k] = { x: T.cols[e.x].map((v) => v * e.sc), y: T.cols[e.y].map((v) => v * e.sc), z: e.z !== undefined ? T.cols[e.z].map((v) => v * e.sc) : null }; });
  if (!Object.keys(markers).length) throw new Error('No marker columns were found (expected e.g. Hip_x_m and Hip_y_m)');
  // units: if positions look like millimetres, convert
  const any = Object.values(markers)[0]; let big = 0; for (let i = 0; i < any.y.length; i += 7) if (Number.isFinite(any.y[i])) big = Math.max(big, Math.abs(any.y[i]), Math.abs(any.x[i]));
  if (big > 20) { mm = true; Object.values(markers).forEach((p) => { p.x = p.x.map((v) => v / 1000); p.y = p.y.map((v) => v / 1000); if (p.z) p.z = p.z.map((v) => v / 1000); }); }
  const dims = Object.values(markers).some((p) => p.z) ? 3 : 2;
  const t = tj >= 0 ? T.cols[tj] : Float64Array.from({ length: T.n }, (_, i) => i / (fs || 1));
  // Kinematic Analysis writes the lining up it did with a force file into the header: 'video time = force time + 0.01510 s'
  const sy = text.slice(0, 4000).match(/video time = force time ([+-])\s*([\d.]+)\s*s/);
  const syncOffset = sy ? (sy[1] === '-' ? -1 : 1) * parseFloat(sy[2]) : null;
  return { kind: 'table', fs, t, markers, dims, units: mm ? 'mm (changed to m)' : 'm', note: syncOffset !== null ? 'Lined up with the force in Kinematic Analysis' : '', syncOffset };
}
function parseTrc(text) {
  const L = text.replace(/\r/g, '').split('\n');
  const keys = L[1].split('\t'), vals = L[2].split('\t'), meta = {}; keys.forEach((k, i) => { meta[k.trim()] = (vals[i] || '').trim(); });
  const fs = parseFloat(meta.DataRate || meta.CameraRate), units = (meta.Units || 'mm').toLowerCase(), sc = units === 'mm' ? 0.001 : units === 'cm' ? 0.01 : 1;
  const names = L[3].split('\t').slice(2).filter((x) => x.trim() !== '');
  const markers = {}, rows = [];
  for (let i = 5; i < L.length; i++) { if (!L[i].trim()) continue; rows.push(L[i].split('\t').map(numv)); }
  const t = Float64Array.from(rows, (r) => r[1]);
  names.forEach((nm, k) => { const c = 2 + 3 * k; markers[nm.trim()] = { x: Float64Array.from(rows, (r) => r[c] * sc), y: Float64Array.from(rows, (r) => r[c + 1] * sc), z: Float64Array.from(rows, (r) => r[c + 2] * sc) }; });
  return { kind: 'trc', fs, t, markers, dims: 3, units, note: 'TRC file, ' + names.length + ' markers at ' + fs + ' Hz' };
}

// ---------- force ----------
// Returns { fs, t, cols: [{name, y}], guess: {fx, fy, fz, ax, ay} (indices into cols), note }
export function parseForce(text, name) {
  let T;
  if (/^\[Force Data\]/i.test(text.trim())) { // Vicon / OpenSim .forces
    const L = text.replace(/\r/g, '').split('\n'), ix = L.findIndex((l) => /^#?Sample\t/i.test(l));
    T = readTable(L.slice(ix).join('\n').replace(/^#/, ''));
    const rate = L.find((l) => /SampleRate/i.test(l)); T.head.rate = [rate ? rate.split('=')[1] : '0'];
  } else T = readTable(text);
  const { fs, tj } = rateFrom(T);
  if (!(fs > 0)) throw new Error('The sample rate could not be found. The file needs a time column (in seconds) or a header with the rate');
  const cols = T.names.map((nm, j) => ({ name: nm, y: T.cols[j], j })).filter((c, j) => j !== tj);
  // BioWare (Kistler) exports with several plates repeat the names (Fx, Fy, Fz, ...) and say which plate each column
  // belongs to in a 'Device:' header row (e.g. 'FP1 9286BA'), one entry per column after the time column
  const dev = T.head.device;
  if (dev && dev.length >= T.names.length - 1) {
    cols.forEach((c) => { const d = String(dev[c.j - 1] || '').trim(); c.plate = d ? d.split(/\s+/)[0] : ''; });
    if (new Set(cols.map((c) => c.plate)).size > 1) cols.forEach((c) => { if (c.plate) c.name += ' (' + c.plate + ')'; });
  }
  const t = tj >= 0 ? Float64Array.from(T.cols[tj], (v) => v - T.cols[tj][0]) : Float64Array.from({ length: T.n }, (_, i) => i / fs);
  // plates: names ending in a number (Fz1, FZ2, Force.Fz3) are grouped; use the plate with the biggest vertical force
  const plateOf = (c) => { if (c.plate !== undefined) return c.plate; const m = c.name.match(/(\d+)\s*$/); return m ? m[1] : ''; };
  const base = (nm) => nm.replace(/\s*\[.*\]|\s*\(.*\)|_n$|_m$|_mm$/ig, '').replace(/\d+\s*$/, '').replace(/^.*[.:]/, '').trim().toLowerCase();
  const plates = [...new Set(cols.map((c) => plateOf(c)))];
  const fv = /^\[Force Data\]/i.test(text.trim());
  const guessFor = (pl) => {
    const find = (re) => cols.findIndex((c) => plateOf(c) === pl && re.test(base(c.name)));
    const g = { fx: find(/^(f[ _]?x|fx|force[ _]?x)$/), fy: find(/^(f[ _]?y|fy|force[ _]?y)$/), fz: find(/^(f[ _]?z|fz|force[ _]?z)$/), ax: find(/^(a[ _]?x|ax|cop[ _]?x|x|px)$/), ay: find(/^(a[ _]?y|ay|cop[ _]?y|y|py|z)$/) };
    if (fv) { g.fz = find(/^fy$/); g.fy = find(/^fz$/); g.ax = find(/^x$/); g.ay = find(/^z$/); } // .forces: Y vertical, X and Z the COP in the lab
    return g;
  };
  const P = plates.map((pl) => { const g = guessFor(pl); let m = 0; if (g.fz >= 0) for (const v of cols[g.fz].y) if (Number.isFinite(v)) m = Math.max(m, Math.abs(v)); return { id: pl, g, max: m }; }).filter((q) => q.g.fz >= 0 && q.max > 20);
  if (!P.length) throw new Error('No vertical force column (Fz) was found');
  const best = P.slice().sort((a, b) => b.max - a.max)[0].id, g = P.find((q) => q.id === best).g;
  // COP in mm?
  P.forEach((q) => [q.g.ax, q.g.ay].forEach((j) => { if (j < 0 || cols[j].mm !== undefined) return; let m = 0; for (const v of cols[j].y) if (Number.isFinite(v)) m = Math.max(m, Math.abs(v)); cols[j].mm = m > 20; if (cols[j].mm) { cols[j].y = cols[j].y.map((v) => v / 1000); cols[j].name += ' (mm to m)'; } }));
  return { fs, t, cols, guess: g, plates: P, plate: best, bioware: !!T.head.bioware || /bioware/i.test(text.slice(0, 200)), note: (/bioware/i.test(text.slice(0, 200)) ? 'Kistler BioWare export' + (P.length > 1 ? ', ' : '') : '') + (P.length > 1 ? P.length + ' loaded plates in the file' : '') };
}

// Which marker is which: guesses from the names.
export const ROLES = [
  ['hip', 'Hip (greater trochanter or hip joint centre)', /hip|gtr|troch|^gt$/i],
  ['knee', 'Knee (lateral femoral epicondyle)', /knee|epicon|lfe|kjc/i],
  ['ankle', 'Ankle (lateral malleolus)', /ankle|mall|lma|ajc/i],
  ['heel', 'Heel', /heel|calc/i],
  ['toe', 'Toe (5th or 2nd metatarsal head, or toe tip)', /toe|mt5|mt2|meta|mtp|5th|fifth/i],
  ['asis', 'Pelvis front (ASIS), for the hip angle and power', /asis|ilios/i],
  ['psis', 'Pelvis back (PSIS)', /psis/i],
  ['shoulder', 'Shoulder (acromion): the trunk&rsquo;s line, and the top of the arm', /should|acrom/i],
  ['elbow', 'Elbow (lateral epicondyle of the humerus), optional', /elbow|elb\b|lhe\b/i],
  ['wrist', 'Wrist (styloid), optional', /wrist|styl|wri\b/i]
];
export function guessRoles(names, side) {
  const out = {}, S = side === 'L' ? /^l[._\s]|left|^l(?=[A-Z])/i : side === 'R' ? /^r[._\s]|right|^r(?=[A-Z])/i : null;
  ROLES.forEach(([k, , re]) => {
    let c = names.filter((n) => re.test(n) && !/medial|med\b|mm\b/i.test(n));
    if (S && c.some((n) => S.test(n))) c = c.filter((n) => S.test(n));
    if (!S && c.length > 1 && c.some((n) => /^r[._\s]|right/i.test(n))) c = c.filter((n) => /^r[._\s]|right/i.test(n));
    out[k] = c[0] || '';
  });
  return out;
}
