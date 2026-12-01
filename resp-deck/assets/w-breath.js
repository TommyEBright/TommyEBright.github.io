/* Anatomy and mechanics widgets: label the airway, drag-free sort, respiratory membrane, breathing mechanics, lung volumes, minute ventilation, control of breathing. */
(function () {
  'use strict';
  var D = window.DV, C = D.C, sv = D.sv, txt = D.txt, hx = D.hx, btn = D.btn;
  var W = window.DeckWidgets;
  function layout(el, lw) { var row = hx('div', 'row', null, el); row.style.gap = '28px'; var l = hx('div', null, null, row); l.style.flex = '0 0 ' + lw + 'px'; return { l: l, r: hx('div', 'col', null, row) }; }
  function press(list, i) { list.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); }); }
  function tabs(parent, names, fn, start) { var g = hx('div', 'btngroup', null, parent); var bs = names.map(function (n, i) { var b = btn(n, g, 'sm'); b.addEventListener('click', function () { press(bs, i); fn(i); }); return b; }); press(bs, start || 0); return bs; }
  function ctl(parent, label, min, max, step, val, unit, fn, w) {
    var row = hx('div', null, null, parent); row.style.cssText = 'display:flex;align-items:center;gap:12px;margin:6px 0';
    var r = D.slider(row, label, min, max, step, val, w || 220), o = hx('b', null, '', row); o.style.cssText = 'font-size:21px;min-width:96px';
    r.setAttribute('aria-label', label); r.parentNode.querySelector('.ctrl-label').style.cssText = 'display:inline-block;width:150px';
    function upd() { o.textContent = (+r.value) + ' ' + unit; }
    r.addEventListener('input', function () { upd(); fn(+r.value); }); upd(); return r;
  }
  window.RW = { layout: layout, tabs: tabs, ctl: ctl };

  /* ---------- label the respiratory system ---------- */
  W.airway = function (el) {
    var P = [['Nasal cavity', 330, 62], ['Pharynx', 410, 128], ['Larynx', 430, 188], ['Trachea', 430, 252], ['Primary bronchus', 378, 320], ['Bronchioles', 272, 388], ['Alveoli', 640, 428], ['Right lung', 190, 300], ['Left lung', 660, 270], ['Diaphragm', 320, 535], ['Pleural membranes', 748, 372], ['Ribs and intercostals', 112, 420]];
    var L = layout(el, 860), s = D.svgRoot(L.l, 860, 590, 'Schematic respiratory system with twelve numbered pins');
    sv('path', { d: 'M310,50 Q370,20 420,60 L425,100 Q395,100 370,92 L300,80 Z', fill: '#f7d9d2', stroke: '#b8776a', 'stroke-width': 3 }, s);
    sv('path', { d: 'M405,90 Q445,110 445,160 L415,165 Q415,125 390,100 Z', fill: '#f2c6bd', stroke: '#b8776a', 'stroke-width': 3 }, s);
    sv('rect', { x: 405, y: 165, width: 50, height: 48, rx: 12, fill: '#e8d3a8', stroke: '#9c7b4f', 'stroke-width': 3 }, s);
    sv('path', { d: 'M385,215 C220,200 150,330 140,500 Q260,470 400,505 L405,300 Z', fill: '#fbe3e8', stroke: '#b65b86', 'stroke-width': 4 }, s);
    sv('path', { d: 'M475,215 C640,200 715,330 722,500 Q610,470 500,505 Q540,420 462,390 Z', fill: '#fbe3e8', stroke: '#b65b86', 'stroke-width': 4 }, s);
    sv('path', { d: 'M377,205 C205,188 132,325 124,515 M483,205 C655,188 732,325 740,515', fill: 'none', stroke: '#7a8a91', 'stroke-width': 3, 'stroke-dasharray': '8 6' }, s);
    [250, 300, 350, 400, 450].forEach(function (y) { sv('path', { d: 'M96,' + y + ' q30,-14 62,-14 M764,' + y + ' q-30,-14 -62,-14', fill: 'none', stroke: '#c9b79c', 'stroke-width': 12, 'stroke-linecap': 'round' }, s); });
    sv('rect', { x: 415, y: 212, width: 30, height: 82, fill: '#dcecf2', stroke: '#3c7f99', 'stroke-width': 3 }, s);
    for (var y = 222; y < 292; y += 14) sv('line', { x1: 415, x2: 445, y1: y, y2: y, stroke: '#3c7f99', 'stroke-width': 4 }, s);
    function br(d, w) { sv('path', { d: d, fill: 'none', stroke: '#3c7f99', 'stroke-width': w, 'stroke-linecap': 'round' }, s); }
    br('M428,292 L360,335', 15); br('M432,292 L505,335', 15); br('M360,335 L300,360 L275,395 M360,335 L340,400 L300,445 M300,360 L240,345 M505,335 L560,360 L590,400 M505,335 L525,400 L575,445 M560,360 L630,345', 6);
    [[262, 410], [286, 458], [225, 340], [598, 412], [584, 455], [645, 342]].forEach(function (p) { [[0, 0], [11, 6], [-9, 9], [3, 15]].forEach(function (o) { sv('circle', { cx: p[0] + o[0], cy: p[1] + o[1], r: 8, fill: '#f4a9b8', stroke: '#b65b86', 'stroke-width': 1.5 }, s); }); });
    sv('path', { d: 'M105,555 Q260,470 430,520 Q600,470 758,555', fill: 'none', stroke: '#c4573b', 'stroke-width': 14, 'stroke-linecap': 'round' }, s);
    var sel = null, done = 0, wrong = 0;
    var pins = P.map(function (p, i) {
      var g = sv('g', { style: 'cursor:pointer', tabindex: 0, role: 'button', 'aria-label': 'Pin ' + (i + 1) }, s);
      var c = sv('circle', { cx: p[1], cy: p[2], r: 18, fill: C.navy, stroke: '#fff', 'stroke-width': 3 }, g);
      txt(g, p[1], p[2] + 7, i + 1, { 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 800, fill: '#fff' });
      var lab = txt(s, p[1], p[2] - 25, '', { 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 800, fill: C.tealD, stroke: '#fff', 'stroke-width': 5, 'paint-order': 'stroke', 'pointer-events': 'none' });
      function pick() { if (g.dataset.done) return; sel = i; pins.forEach(function (o) { o.c.setAttribute('stroke', '#fff'); }); c.setAttribute('stroke', C.amber); note.innerHTML = 'Pin <b>' + (i + 1) + '</b> selected. Now click its name.'; }
      g.addEventListener('click', pick); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); pick(); } });
      return { g: g, c: c, lab: lab };
    });
    var chips = hx('div', null, null, L.r); chips.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 14px'; var cb = [];
    P.map(function (_, i) { return i; }).sort(function (a, b) { return P[a][0] < P[b][0] ? -1 : 1; }).forEach(function (i) {
      var b = hx('button', 'chip', P[i][0], chips); b.type = 'button'; cb[i] = b;
      b.addEventListener('click', function () {
        if (sel == null) { note.innerHTML = 'Click a numbered pin first.'; return; }
        if (sel === i) { var o = pins[i]; o.g.dataset.done = 1; o.c.setAttribute('fill', C.green); o.c.setAttribute('stroke', '#fff'); o.lab.textContent = P[i][0]; b.disabled = true; b.classList.add('ok'); done++; sel = null; note.innerHTML = done === P.length ? '<b>All 12 named' + (wrong ? '' : ', with no mistakes') + '!</b>' : '<b>✓ Correct.</b> Pick another pin.'; }
        else { wrong++; b.classList.add('bad'); setTimeout(function () { b.classList.remove('bad'); }, 400); note.innerHTML = '<b>Not pin ' + (sel + 1) + '.</b> Try another name.'; }
      });
    });
    var note = hx('div', 'note-box', 'Click a numbered pin, then click its name.', L.r);
    var bg = hx('div', 'btngroup', null, L.r); bg.style.marginTop = '12px';
    btn('Show all', bg, 'ghost sm').addEventListener('click', function () { P.forEach(function (_, i) { if (!pins[i].g.dataset.done) { sel = i; cb[i].click(); } }); });
  };

  /* ---------- sort items into bins: {"bins":[..],"items":[[text,binIndex,why]]} ---------- */
  W.sort = function (el) {
    var spec = JSON.parse(el.querySelector('script[type="application/json"]').textContent), sel = null, done = 0;
    var pool = hx('div', null, null, el); pool.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;min-height:104px;align-content:flex-start';
    var bins = hx('div', 'row', null, el); bins.style.gap = '18px';
    var note = hx('div', 'note-box', 'Click an item, then click the box it belongs in.', el); note.style.marginTop = '14px';
    var chips = spec.items.map(function (it) { var b = hx('button', 'chip', it[0], pool); b.type = 'button'; b.addEventListener('click', function () { sel = { b: b, it: it }; pool.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('sel'); }); b.classList.add('sel'); note.innerHTML = 'Where does <b>' + it[0] + '</b> go?'; }); return b; });
    var boxes = spec.bins.map(function (name, bi) {
      var box = hx('button', 'card t-teal bin', '', bins); box.type = 'button'; box.style.cssText = 'flex:1;min-height:270px;text-align:left;cursor:pointer;font:inherit;display:flex;flex-direction:column;gap:8px;align-items:flex-start';
      hx('span', null, '<b style="font-size:23px">' + name + '</b>', box);
      box.addEventListener('click', function () {
        if (!sel) { note.innerHTML = 'Click an item first.'; return; }
        if (sel.it[1] === bi) { sel.b.remove(); var t = hx('span', 'chip ok', sel.it[0], box); t.style.cursor = 'default'; done++; note.innerHTML = '<b>✓ Yes.</b> ' + (sel.it[2] || '') + (done === chips.length ? ' <b>All sorted!</b>' : ''); sel = null; }
        else { box.style.background = '#fbe3e3'; setTimeout(function () { box.style.background = ''; }, 450); note.innerHTML = '<b>Not there.</b> Think again about ' + sel.it[0] + '.'; }
      });
      return box;
    });
    var rb = btn('Reset', el, 'ghost sm'); rb.style.marginTop = '8px';
    rb.addEventListener('click', function () { el.querySelectorAll('.row,.note-box,.btn').forEach(function () {}); var j = el.querySelector('script'); el.innerHTML = ''; el.appendChild(j); W.sort(el); });
  };

  /* ---------- respiratory membrane and Fick's law ---------- */
  W.membrane = function (el) {
    var A = 100, T = 100, G = 64, L = layout(el, 760), s = D.svgRoot(L.l, 760, 560, 'An alveolus and capillary: diffusion of oxygen and carbon dioxide across the respiratory membrane'), g = sv('g', {}, s), dots = [], ph = 0, rate = 1;
    var c = hx('div', null, null, L.r);
    ctl(c, 'Surface area', 30, 120, 5, A, '%', function (v) { A = v; draw(); });
    ctl(c, 'Thickness', 50, 300, 10, T, '%', function (v) { T = v; draw(); });
    ctl(c, 'PO₂ gradient', 10, 80, 2, G, 'mmHg', function (v) { G = v; draw(); });
    var ro = hx('div', 'readouts', null, L.r); ro.style.margin = '10px 0'; var rv = D.readout(ro, 'O₂ diffusion rate vs healthy rest', C.teal);
    var bg = hx('div', 'btngroup', null, L.r);
    [['Healthy', 100, 100, 64], ['Emphysema', 45, 100, 55], ['Fluid / fibrosis', 100, 270, 60], ['High altitude', 100, 100, 30]].forEach(function (p) { btn(p[0], bg, 'sm').addEventListener('click', function () { var r = c.querySelectorAll('input'); [p[1], p[2], p[3]].forEach(function (v, i) { r[i].value = v; r[i].dispatchEvent(new Event('input')); }); }); });
    hx('div', 'note-box', '<b>Fick’s law:</b> rate ∝ area × pressure difference ÷ thickness. <br><b>Henry’s law:</b> the amount of gas dissolving depends on its partial pressure, solubility and temperature. CO₂ is about 20 times more soluble than O₂, so it crosses easily despite a small gradient.', L.r).style.marginTop = '14px';
    function draw() {
      D.clear(g); rate = (A / 100) * (G / 64) / (T / 100); rv.textContent = Math.round(rate * 100) + '%';
      var th = 8 + T / 12, rad = 120 + A * 0.75;
      sv('circle', { cx: 300, cy: 250, r: rad + th, fill: '#d99bb0' }, g); sv('circle', { cx: 300, cy: 250, r: rad, fill: '#eaf6fb' }, g);
      txt(g, 300, 215, 'Alveolus', { 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 800 });
      txt(g, 300, 255, 'PO₂ ≈ ' + (40 + G) + ' mmHg', { 'text-anchor': 'middle', 'font-size': 21, fill: C.oxy, 'font-weight': 700 }); txt(g, 300, 288, 'PCO₂ ≈ 40 mmHg', { 'text-anchor': 'middle', 'font-size': 21, fill: C.deoxy, 'font-weight': 700 });
      sv('path', { d: 'M600,20 C520,150 520,350 600,500', fill: 'none', stroke: '#e9b4b4', 'stroke-width': 96, 'stroke-linecap': 'round' }, g);
      txt(g, 665, 60, 'Capillary', { 'font-size': 19, 'font-weight': 700 }); txt(g, 640, 105, 'in: PO₂ 40', { 'font-size': 18, fill: C.deoxy, 'font-weight': 700 }); txt(g, 640, 130, 'PCO₂ 46', { 'font-size': 18, fill: C.deoxy });
      txt(g, 640, 450, 'out: PO₂ ≈ ' + (40 + G), { 'font-size': 18, fill: C.oxy, 'font-weight': 700 }); txt(g, 640, 475, 'PCO₂ 40', { 'font-size': 18, fill: C.oxy });
      txt(g, 300, 540, 'Respiratory membrane: about 0.5 µm thick when healthy', { 'text-anchor': 'middle', 'font-size': 18, fill: C.muted });
      dots = []; var n = Math.max(1, Math.round(rate * 7));
      for (var i = 0; i < n; i++) { dots.push({ c: sv('circle', { r: 8, fill: C.oxy }, g), o: i / n, y: 160 + i * 190 / n, d: 1 }); }
      for (var j = 0; j < 3; j++) dots.push({ c: sv('circle', { r: 7, fill: C.deoxy }, g), o: j / 3 + 0.17, y: 330 + j * 28, d: -1 });
    }
    draw();
    setInterval(function () { if (!D.isCur(el)) return; ph += 0.008 * Math.min(2, Math.max(0.3, rate)); dots.forEach(function (d) { var t = (ph + d.o) % 1; if (d.d < 0) t = 1 - t; d.c.setAttribute('cx', 360 + t * 200); d.c.setAttribute('cy', d.y); }); }, 30);
  };

  /* ---------- mechanics: Boyle's law breathing ---------- */
  W.breath = function (el) {
    var forced = 0, t = 0, run = true, L = layout(el, 640), s = D.svgRoot(L.l, 640, 580, 'Animated chest: diaphragm and ribs move, changing lung volume and pressure');
    var lungs = [0, 1].map(function () { return sv('path', { fill: '#fbd5de', stroke: '#b65b86', 'stroke-width': 4 }, s); });
    var ribs = []; for (var i = 0; i < 5; i++) ribs.push(sv('path', { fill: 'none', stroke: '#c9b79c', 'stroke-width': 13, 'stroke-linecap': 'round' }, s));
    sv('rect', { x: 308, y: 30, width: 24, height: 150, fill: '#dcecf2', stroke: '#3c7f99', 'stroke-width': 3 }, s);
    var dia = sv('path', { fill: 'none', stroke: '#c4573b', 'stroke-width': 16, 'stroke-linecap': 'round' }, s);
    var air = sv('path', { fill: C.teal }, s), airT = txt(s, 352, 60, '', { 'font-size': 22, 'font-weight': 800 }), phase = txt(s, 320, 565, '', { 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 800 });
    var top = hx('div', null, null, L.r); tabs(top, ['Quiet breathing', 'Forced (exercise)'], function (i) { forced = i; });
    var pb = btn('Pause', top, 'ghost sm'); pb.style.marginLeft = '10px'; pb.addEventListener('click', function () { run = !run; pb.textContent = run ? 'Pause' : 'Play'; });
    var ro = hx('div', 'readouts', null, L.r); ro.style.margin = '14px 0';
    var vV = D.readout(ro, 'Lung volume'), vP = D.readout(ro, 'Alveolar pressure');
    var info = hx('div', 'note-box', '', L.r); info.style.minHeight = '190px';
    hx('div', 'key', '<div class="lbl">Boyle’s law</div>At a constant temperature, pressure × volume is constant. Volume up → pressure down → air flows <b>in</b>.', L.r).style.cssText = 'font-size:20px;margin-top:14px';
    var last = '';
    function frame() {
      var x = t % 1, insp = x < 0.45, e = insp ? (1 - Math.cos(Math.PI * x / 0.45)) / 2 : (1 + Math.cos(Math.PI * (x - 0.45) / 0.55)) / 2;
      var amp = forced ? 1 : 0.45, v = e * amp, w = 150 + 45 * v, b = 405 + 80 * v;
      lungs[0].setAttribute('d', 'M300,170 C' + (320 - w) + ',150 ' + (320 - w - 25) + ',320 ' + (320 - w) + ',' + b + ' Q' + (320 - w / 2) + ',' + (b - 55) + ' 300,' + (b - 20) + ' Z');
      lungs[1].setAttribute('d', 'M340,170 C' + (320 + w) + ',150 ' + (320 + w + 25) + ',320 ' + (320 + w) + ',' + b + ' Q' + (320 + w / 2) + ',' + (b - 55) + ' 340,' + (b - 20) + ' Z');
      ribs.forEach(function (r, i) { var y = 215 + i * 55 - 20 * v, o = w + 40; r.setAttribute('d', 'M' + (320 - o) + ',' + (y + 24) + ' q8,-24 50,-30 M' + (320 + o) + ',' + (y + 24) + ' q-8,-24 -50,-30'); });
      dia.setAttribute('d', 'M' + (300 - w) + ',' + (b + 28) + ' Q320,' + (b - 95 + 110 * v) + ' ' + (340 + w) + ',' + (b + 28));
      var flow = (insp ? 1 : -1) * Math.sin(Math.PI * (insp ? x / 0.45 : (x - 0.45) / 0.55)) * amp;
      air.setAttribute('d', flow > 0 ? 'M300,45 L340,45 L320,95 Z' : 'M300,95 L340,95 L320,45 Z'); air.setAttribute('opacity', Math.min(1, Math.abs(flow) * 1.6));
      airT.textContent = insp ? 'Air in' : 'Air out'; phase.textContent = insp ? 'INSPIRATION' : 'EXPIRATION';
      vV.textContent = D.fx(2.4 + v * (forced ? 3 : 1.1), 1) + ' L'; var p = -flow * (forced ? 30 : 2.2); vP.textContent = (p >= 0 ? '+' : '−') + D.fx(Math.abs(p), 1) + ' mmHg';
      var key = forced + '|' + insp;
      if (key !== last) { last = key; info.innerHTML = insp ? (forced ? '<b>Forced inspiration (active):</b> diaphragm and external intercostals contract harder, helped by sternocleidomastoid, scalenes and pectoralis minor. Chest volume rises a lot, pressure falls further.' : '<b>Quiet inspiration (active):</b> the diaphragm flattens (it does most of the work) and the external intercostals lift the ribs up and out. Pressure drops slightly below atmospheric.') : (forced ? '<b>Forced expiration (active):</b> internal intercostals pull the ribs down and abdominal muscles push the diaphragm up. Pressure rises quickly.' : '<b>Quiet expiration (passive):</b> inspiratory muscles relax and the elastic lungs recoil. Pressure rises slightly above atmospheric.'); }
    }
    frame(); setInterval(function () { if (run && D.isCur(el)) { t += forced ? 0.016 : 0.008; frame(); } }, 40);
  };

  /* ---------- lung volumes and capacities ---------- */
  W.spiro = function (el) {
    var L = layout(el, 880), s = D.svgRoot(L.l, 880, 590, 'Spirogram showing lung volumes and capacities');
    var Y = D.lin(0, 6, 540, 30);
    [0, 1, 2, 3, 4, 5, 6].forEach(function (v) { sv('line', { x1: 70, x2: 640, y1: Y(v), y2: Y(v), stroke: C.line }, s); txt(s, 60, Y(v) + 6, v + ' L', { 'text-anchor': 'end', 'font-size': 17, fill: C.muted }); });
    var band = sv('rect', { x: 70, width: 570, fill: C.amber, opacity: .28, height: 0, y: 0 }, s);
    var d = '', x; for (x = 0; x <= 570; x += 2) { var v; if (x < 220) v = 2.45 - 0.25 * Math.cos(x / 55 * 2 * Math.PI) + 0.0; else if (x < 300) v = 2.2 + 3.8 * (1 - Math.cos(Math.PI * (x - 220) / 80)) / 2; else if (x < 420) v = 6 - 4.8 * (1 - Math.cos(Math.PI * (x - 300) / 120)) / 2; else if (x < 460) v = 1.2 + 1.0 * (x - 420) / 40; else v = 2.45 - 0.25 * Math.cos((x - 460) / 55 * 2 * Math.PI); d += (x ? 'L' : 'M') + (70 + x) + ',' + Y(v); }
    sv('path', { d: d, fill: 'none', stroke: C.tealD, 'stroke-width': 4 }, s);
    var V = [['TV', 'Tidal volume', 2.2, 2.7, 0, 'Air moved in or out in one normal breath. About 0.5 L at rest; rises in exercise.'], ['IRV', 'Inspiratory reserve volume', 2.7, 6, 0, 'Extra air you can breathe in after a normal breath in. About 3 L.'], ['ERV', 'Expiratory reserve volume', 1.2, 2.2, 0, 'Extra air you can push out after a normal breath out. About 1 L.'], ['RV', 'Residual volume', 0, 1.2, 0, 'Air that stays in the lungs after a maximal breath out. About 1.2 L. A simple spirometer cannot measure it.'], ['VC', 'Vital capacity', 1.2, 6, 1, 'IRV + TV + ERV: the most you can move in one breath. FVC is vital capacity blown out as hard and fast as possible.'], ['IC', 'Inspiratory capacity', 2.2, 6, 1, 'TV + IRV.'], ['FRC', 'Functional residual capacity', 0, 2.2, 1, 'ERV + RV: air left after a normal breath out.'], ['TLC', 'Total lung capacity', 0, 6, 1, 'All four volumes added together: about 6 L in a young adult male, usually less in females.']];
    var bars = V.map(function (v, i) { var bx = 660 + [0, 0, 0, 0, 55, 110, 110, 165][i]; var g = sv('g', { style: 'cursor:pointer', tabindex: 0, role: 'button', 'aria-label': v[1] }, s); var r = sv('rect', { x: bx, y: Y(v[3]) + 2, width: 46, height: Y(v[2]) - Y(v[3]) - 4, rx: 8, fill: v[4] ? '#dcecf2' : '#e5f2e0', stroke: v[4] ? '#3c7f99' : '#5e9e2f', 'stroke-width': 2 }, g); txt(g, bx + 23, (Y(v[2]) + Y(v[3])) / 2 + 6, v[0], { 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 800 }); g.addEventListener('click', function () { pick(i); }); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); pick(i); } }); return r; });
    txt(s, 355, 578, 'Normal breaths → maximal breath in and out → normal breaths', { 'text-anchor': 'middle', 'font-size': 17, fill: C.muted });
    var box = hx('div', 'card t-teal', '', L.r); box.style.minHeight = '230px';
    function pick(i) { var v = V[i]; band.setAttribute('y', Y(v[3])); band.setAttribute('height', Y(v[2]) - Y(v[3])); bars.forEach(function (b, k) { b.setAttribute('stroke-width', k === i ? 5 : 2); }); box.innerHTML = '<span class="tag">' + (v[4] ? 'Capacity (sum of volumes)' : 'Volume') + '</span><h3 style="margin-top:8px">' + v[1] + ' (' + v[0] + ')</h3><p>' + v[5] + '</p>'; }
    hx('p', 'small', 'Click a green <b>volume</b> or a blue <b>capacity</b>. Values are typical for a young adult male; they vary with age, sex, height and ethnicity.', L.r).style.marginTop = '16px';
    pick(0);
  };

  /* ---------- minute ventilation ---------- */
  W.vent = function (el) {
    var tv = 0.5, f = 12, ds = 0.15, L = layout(el, 640), c = hx('div', null, null, L.l);
    var a = ctl(c, 'Tidal volume', 0.3, 3.5, 0.1, tv, 'L', function (v) { tv = v; draw(); }, 300), b = ctl(c, 'Breaths / min', 6, 60, 1, f, '', function (v) { f = v; draw(); }, 300);
    var bg = hx('div', 'btngroup', null, L.l); bg.style.margin = '10px 0 16px';
    [['Rest', 0.5, 12], ['Moderate', 1.8, 25], ['Maximal', 2.8, 50], ['Fast and shallow', 0.3, 40], ['Slow and deep', 1.2, 10]].forEach(function (p) { btn(p[0], bg, 'sm').addEventListener('click', function () { a.value = p[1]; b.value = p[2]; a.dispatchEvent(new Event('input')); b.dispatchEvent(new Event('input')); }); });
    var ro = hx('div', 'readouts', null, L.l), ve = D.readout(ro, 'Minute ventilation, V̇E', C.teal), va = D.readout(ro, 'Alveolar ventilation, V̇A', C.green), vd = D.readout(ro, 'Dead space share', C.red);
    var note = hx('div', 'note-box', '', L.l); note.style.marginTop = '14px';
    var s = D.svgRoot(L.r, 640, 440, 'Bar chart of alveolar and dead space ventilation'), g = sv('g', {}, s);
    function draw() {
      var VE = tv * f, VA = (tv - ds) * f, dsv = ds * f; ve.textContent = D.fx(VE, 1) + ' L/min'; va.textContent = D.fx(VA, 1) + ' L/min'; vd.textContent = Math.round(ds / tv * 100) + '%';
      D.clear(g); var k = 340 / Math.max(20, VE);
      sv('rect', { x: 120, y: 390 - VA * k, width: 220, height: VA * k, fill: C.green }, g); sv('rect', { x: 120, y: 390 - VE * k, width: 220, height: dsv * k, fill: '#c9b79c' }, g);
      txt(g, 360, 390 - VA * k / 2, 'Reaches alveoli', { 'font-size': 20, 'font-weight': 700, fill: C.green }); txt(g, 360, 396 - (VA + dsv / 2) * k, 'Dead space (≈150 mL a breath)', { 'font-size': 20, fill: C.muted, 'font-weight': 700 });
      sv('line', { x1: 90, x2: 360, y1: 390, y2: 390, stroke: C.ink, 'stroke-width': 3 }, g); txt(g, 230, 425, 'V̇E = tidal volume × breathing frequency', { 'text-anchor': 'middle', 'font-size': 21, 'font-weight': 800 });
      note.innerHTML = tv < 0.4 ? '<b>Shallow breaths waste effort:</b> much of each breath only fills the airways (dead space).' : VE > 80 ? '<b>Hard exercise:</b> both tidal volume and frequency are high. Elite athletes can exceed 180 L/min.' : VE > 20 ? '<b>Moderate exercise:</b> ventilation rises mainly through tidal volume first, then frequency.' : '<b>Rest:</b> about 6 L/min. Compare fast-shallow with slow-deep at a similar V̇E.';
    }
    draw();
  };

  /* ---------- control of breathing ---------- */
  W.control = function (el) {
    var SC = [['Rest', 40, 7.40, 100, 6, [0, 0, 0], 'Mainly the medulla’s rhythm, fine-tuned by CO₂ levels. PCO₂ is the strongest chemical driver at rest.'], ['Start of exercise', 40, 7.40, 100, 25, [0, 0, 1], 'Ventilation jumps within seconds, before blood gases change: signals from the motor cortex (central command) and from muscle and joint receptors.'], ['Hard exercise', 38, 7.28, 98, 110, [1, 1, 1], 'Lactate-related acidity (H⁺) and CO₂ stimulate chemoreceptors; temperature and muscle signals add to the drive.'], ['Breath holding', 52, 7.32, 70, 0, [1, 1, 0], 'CO₂ builds up and pH falls. The urge to breathe comes mostly from rising CO₂, sensed by central chemoreceptors.'], ['High altitude', 33, 7.46, 50, 12, [0, 1, 0], 'Low PO₂ stimulates the peripheral chemoreceptors. Breathing more blows off CO₂ and raises pH.'], ['After hyperventilating', 25, 7.55, 110, 2, [0, 0, 0], 'Low CO₂ removes the drive to breathe, so ventilation drops. Never hyperventilate before breath-hold swimming: it can cause blackout.']];
    var top = hx('div', null, null, el); tabs(top, SC.map(function (x) { return x[0]; }), draw);
    var row = hx('div', 'row', null, el); row.style.marginTop = '16px'; var l = hx('div', null, null, row); l.style.flex = '0 0 880px'; var r = hx('div', 'col', null, row);
    var s = D.svgRoot(l, 880, 460, 'Pathway from chemoreceptors and muscles to the medulla and breathing muscles'), g = sv('g', {}, s);
    var ro = hx('div', 'readouts', null, r), a = D.readout(ro, 'PaCO₂'), b = D.readout(ro, 'pH'), c = D.readout(ro, 'PaO₂'), d = D.readout(ro, 'Ventilation', C.teal);
    var note = hx('div', 'note-box', '', r); note.style.marginTop = '12px';
    function box(x, y, w, t1, t2, on) { sv('rect', { x: x, y: y, width: w, height: 92, rx: 16, fill: on ? '#fff1cc' : C.panel, stroke: on ? C.amber : C.line, 'stroke-width': on ? 5 : 2 }, g); txt(g, x + w / 2, y + 40, t1, { 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 800 }); txt(g, x + w / 2, y + 68, t2, { 'text-anchor': 'middle', 'font-size': 16, fill: C.muted }); }
    function draw(i) {
      var x = SC[i]; D.clear(g); var ah = D.arrowHead(s, D.id('ah'), C.tealD, 18);
      box(10, 20, 330, 'Central chemoreceptors', 'Medulla: CO₂ via H⁺ in CSF', x[5][0]); box(10, 180, 330, 'Peripheral chemoreceptors', 'Carotid and aortic bodies: O₂, CO₂, H⁺', x[5][1]); box(10, 340, 330, 'Muscles, joints, motor cortex', 'Movement and central command', x[5][2]);
      [66, 226, 386].forEach(function (y, k) { sv('line', { x1: 345, y1: y, x2: 435, y2: 226 + (k - 1) * 22, stroke: x[5][k] ? C.tealD : C.line, 'stroke-width': x[5][k] ? 6 : 3, 'marker-end': x[5][k] ? ah : null }, g); });
      box(445, 180, 200, 'Medulla + pons', 'Sets rate and depth', 1); sv('line', { x1: 650, y1: 226, x2: 705, y2: 226, stroke: C.tealD, 'stroke-width': 6, 'marker-end': ah }, g); box(715, 180, 160, 'Muscles', 'Diaphragm etc.', 0);
      a.textContent = x[1]; b.textContent = x[2].toFixed(2); c.textContent = x[3]; d.textContent = x[4] ? '≈' + x[4] + ' L/min' : 'held'; note.innerHTML = x[6];
    }
    draw(0);
  };
})();
