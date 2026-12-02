/* Gas exchange widgets: Dalton, pressure gradients, dissociation curve. */
(function () {
  'use strict';
  var D = window.DV, C = D.C, sv = D.sv, txt = D.txt, hx = D.hx, btn = D.btn, R = window.RW, W = window.DeckWidgets;

  W.dalton = function (el) {
    var alt = 0, L = R.layout(el, 760), c = hx('div', null, null, L.l);
    R.ctl(c, 'Altitude', 0, 8800, 100, 0, 'm', function (v) { alt = v; draw(); }, 360);
    var s = D.svgRoot(L.l, 760, 480, 'Partial pressures of nitrogen, oxygen and carbon dioxide add up to total pressure'), g = sv('g', {}, s);
    var ro = hx('div', 'readouts', null, L.r), pt = D.readout(ro, 'Total pressure', C.teal), po = D.readout(ro, 'PO₂', C.oxy);
    hx('div', 'formula', 'P<sub>total</sub> = PN₂ + PO₂ + PCO₂', L.r).style.cssText = 'margin:14px 0;font-size:28px';
    var n = hx('div', 'note-box', '', L.r);
    hx('p', 'small', '<b>Partial pressure</b> = fraction of the gas × total pressure. At sea level: 0.2093 × 760 = <b>159 mmHg</b> of oxygen.', L.r).style.marginTop = '12px';
    function draw() {
      var P = 760 * Math.pow(1 - 2.2558e-5 * alt, 5.2559), parts = [['Nitrogen 79.04%', 0.7904, '#8aa4ad'], ['Oxygen 20.93%', 0.2093, C.oxy], ['Carbon dioxide 0.03%', 0.0003, C.deoxy]], y = 440;
      D.clear(g); sv('rect', { x: 180, y: 40, width: 180, height: 400, fill: 'none', stroke: C.line, 'stroke-dasharray': '6 5', 'stroke-width': 2 }, g);
      parts.forEach(function (p, i) { var h = Math.max(2, p[1] * P / 760 * 400); y -= h; sv('rect', { x: 180, y: y, width: 180, height: h, fill: p[2] }, g); var ly = i === 2 ? y - 14 : y + h / 2 + 7; txt(g, 385, ly, p[0] + ': ' + (i === 2 ? (p[1] * P).toFixed(2) : Math.round(p[1] * P)) + ' mmHg', { 'font-size': 20, 'font-weight': 700 }); });
      txt(g, 165, 46, '760', { 'text-anchor': 'end', 'font-size': 17, fill: C.muted }); txt(g, 165, 446, '0', { 'text-anchor': 'end', 'font-size': 17, fill: C.muted });
      pt.textContent = Math.round(P) + ' mmHg'; po.textContent = Math.round(0.2093 * P) + ' mmHg';
      n.innerHTML = alt < 100 ? 'Move the altitude slider. Which changes: the <b>percentage</b> of oxygen, or its <b>pressure</b>?' : 'The percentages are <b>unchanged</b>. Total pressure falls, so the partial pressure of oxygen falls, and so does the gradient that drives it into the blood.';
    }
    draw();
  };

  W.gradient = function (el) {
    var ex = 0, show = 0, top = hx('div', null, null, el);
    R.tabs(top, ['At rest', 'Hard exercise'], function (i) { ex = i; draw(); });
    var tb = btn('Show gradients', top, 'ghost sm'); tb.style.marginLeft = '12px'; tb.addEventListener('click', function () { show = !show; tb.textContent = show ? 'Hide gradients' : 'Show gradients'; draw(); });
    var s = D.svgRoot(el, 1320, 480, 'Blood loop: partial pressures of oxygen and carbon dioxide in the lungs and in the muscle'), g = sv('g', {}, s);
    var note = hx('div', 'note-box', '', el); note.style.marginTop = '6px';
    var ah = D.arrowHead(s, 'gradflow', '#ffffff', 16);
    function vessel(d, col) { sv('path', { d: d, fill: 'none', stroke: col, 'stroke-width': 50, 'stroke-linejoin': 'round', 'stroke-linecap': 'butt', opacity: .9 }, g); }
    function flow(d) { sv('path', { d: d, fill: 'none', stroke: '#fff', 'stroke-width': 4, 'marker-end': ah }, g); }
    function lab(x, y, o, c, anchor, fs) { fs = fs || 22; txt(g, x, y, 'PO₂ ' + o, { 'text-anchor': anchor || 'middle', 'font-size': fs, 'font-weight': 800, fill: C.oxy }); txt(g, x, y + fs + 5, 'PCO₂ ' + c, { 'text-anchor': anchor || 'middle', 'font-size': fs, 'font-weight': 800, fill: C.deoxy }); }
    function bed(cx, cy, title, o, c, lung) {
      sv('circle', { cx: cx, cy: cy, r: 92, fill: '#a07896' }, g); sv('circle', { cx: cx, cy: cy, r: 62, fill: lung ? '#eaf6fb' : '#f6d6d6' }, g);
      txt(g, cx, cy - 22, title, { 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 800 }); lab(cx, cy + 10, o, c, 'middle', 18);
    }
    function arr(x, y1, y2, col, t, tx) { sv('line', { x1: x, y1: y1, x2: x, y2: y2, stroke: col, 'stroke-width': 6, 'marker-end': D.arrowHead(s, D.id('ga'), col, 14) }, g); txt(g, tx, (y1 + y2) / 2 + 6, t, { 'text-anchor': tx < x ? 'end' : 'start', 'font-size': 18, 'font-weight': 800, fill: col }); }
    function draw() {
      D.clear(g); var vP = ex ? '≈20' : '≈40', vC = ex ? '≈60' : '≈46', vp = ex ? 20 : 40, vc = ex ? 60 : 46;
      vessel('M660,372 H200 V118 H560', '#4a7fd1'); vessel('M760,118 H1120 V372 H760', '#cf4040');
      flow('M520,372 H330'); flow('M200,300 V220'); flow('M300,118 H400'); flow('M900,118 H1010'); flow('M1120,220 V300'); flow('M1010,372 H900');
      bed(660, 118, 'Alveoli', '105', '40', 1); bed(660, 372, 'Muscle', vP, vC, 0);
      txt(g, 660, 16, 'Inspired air: PO₂ 159, PCO₂ 0.3', { 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700, fill: C.tealD });
      arr(630, 184, 206, C.oxy, 'O₂', 620); arr(692, 206, 184, C.deoxy, 'CO₂', 702);
      arr(630, 284, 306, C.oxy, 'O₂', 620); arr(692, 306, 284, C.deoxy, 'CO₂', 702);
      txt(g, 380, 176, 'Blood from the body', { 'text-anchor': 'middle', 'font-size': 18, fill: C.muted }); txt(g, 380, 200, '(pulmonary artery)', { 'text-anchor': 'middle', 'font-size': 18, fill: C.muted });
      lab(380, 50, '40', '46', 'middle'); lab(940, 50, '≈100', '40', 'middle');
      txt(g, 940, 176, 'To the left heart', { 'text-anchor': 'middle', 'font-size': 18, fill: C.muted }); txt(g, 940, 200, '(pulmonary veins)', { 'text-anchor': 'middle', 'font-size': 18, fill: C.muted });
      txt(g, 400, 420, 'Systemic veins', { 'text-anchor': 'middle', 'font-size': 18, fill: C.muted }); lab(400, 446, vp === 40 ? '≈40' : '≈20', vC, 'middle');
      txt(g, 930, 420, 'Systemic arteries', { 'text-anchor': 'middle', 'font-size': 18, fill: C.muted }); lab(930, 446, '≈100', '40', 'middle');
      if (show) {
        var b = function (x, y, h, l1, l2) { sv('rect', { x: x, y: y, width: 300, height: 100, rx: 14, fill: '#fff8e3', stroke: C.amber, 'stroke-width': 3 }, g); txt(g, x + 150, y + 28, h, { 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 800, fill: '#7a5600' }); txt(g, x + 150, y + 58, l1, { 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 800, fill: C.oxy }); txt(g, x + 150, y + 86, l2, { 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 800, fill: C.deoxy }); };
        b(230, 232, 'Lungs: gradient into the blood', 'O₂: 105 − ' + vp + ' = ' + (105 - vp) + ' mmHg', 'CO₂ out: ' + vc + ' − 40 = ' + (vc - 40) + ' mmHg');
        b(790, 232, 'Muscle: gradient into the tissue', 'O₂: 100 − ' + vp + ' = ' + (100 - vp) + ' mmHg', 'CO₂ out: ' + vc + ' − 40 = ' + (vc - 40) + ' mmHg');
      }
      note.innerHTML = show ? (ex ? 'In hard exercise the muscle uses more O₂ and makes more CO₂, so the blood leaving it has <b>lower PO₂ and higher PCO₂</b>. Both gradients grow, so more gas moves.' : 'Gases move from <b>high to low</b> partial pressure. The O₂ gradient (65 mmHg) is much bigger than the CO₂ gradient (6 mmHg), but CO₂ is far more soluble, so it still crosses easily.') : 'Follow the blood round: <b>blue</b> = low in O₂, <b>red</b> = high in O₂. Predict which way O₂ and CO₂ move at each capillary bed, then press <b>Show gradients</b>.';
    }
    draw();
  };

  W.odc = function (el) {
    var ph = 7.4, pco = 40, T = 37, po = 40, L = R.layout(el, 760), s = D.svgRoot(L.l, 760, 590, 'Oxyhaemoglobin dissociation curve that shifts with pH, carbon dioxide and temperature'), g = sv('g', {}, s);
    var X = D.lin(0, 110, 80, 730), Y = D.lin(0, 100, 510, 30);
    [0, 20, 40, 60, 80, 100].forEach(function (v) { sv('line', { x1: 80, x2: 730, y1: Y(v), y2: Y(v), stroke: C.line }, s); txt(s, 70, Y(v) + 6, v, { 'text-anchor': 'end', 'font-size': 17, fill: C.muted }); txt(s, X(v), 538, v, { 'text-anchor': 'middle', 'font-size': 17, fill: C.muted }); });
    txt(s, 405, 575, 'Partial pressure of oxygen, PO₂ (mmHg)', { 'text-anchor': 'middle', 'font-size': 19, 'font-weight': 700 }); txt(s, 22, 270, 'Haemoglobin saturation (%)', { 'text-anchor': 'middle', 'font-size': 19, 'font-weight': 700, transform: 'rotate(-90 22 270)' });
    s.appendChild(g);
    var c = hx('div', null, null, L.r);
    var r = [R.ctl(c, 'pH', 7.1, 7.6, 0.02, ph, '', function (v) { ph = v; draw(); }), R.ctl(c, 'PCO₂', 20, 80, 2, pco, 'mmHg', function (v) { pco = v; draw(); }), R.ctl(c, 'Temperature', 33, 41, 0.5, T, '°C', function (v) { T = v; draw(); }), R.ctl(c, 'Read at PO₂', 10, 105, 1, po, 'mmHg', function (v) { po = v; draw(); })];
    var bg = hx('div', 'btngroup', null, L.r); bg.style.margin = '8px 0';
    [['Resting', 7.4, 40, 37], ['Exercising muscle', 7.2, 60, 40], ['Cold, alkaline', 7.56, 26, 34]].forEach(function (x) { btn(x[0], bg, 'sm').addEventListener('click', function () { [x[1], x[2], x[3]].forEach(function (v, i) { r[i].value = v; r[i].dispatchEvent(new Event('input')); }); }); });
    var ro = hx('div', 'readouts', null, L.r), sat = D.readout(ro, 'Saturation', C.teal), p5 = D.readout(ro, 'P50'), un = D.readout(ro, 'Extra O₂ released', C.oxy);
    var n = hx('div', 'note-box', '', L.r); n.style.marginTop = '10px';
    function S(p, q) { return 100 / (1 + Math.pow(q / p, 2.7)); }
    function draw() {
      var q = 26.8 * Math.pow(10, -0.48 * (ph - 7.4) + 0.06 * Math.log(pco / 40) / Math.LN10 + 0.024 * (T - 37));
      D.clear(g); [[26.8, '#9aa9af', '7 6', 3], [q, C.oxy, null, 5]].forEach(function (k) { var d = ''; for (var p = 1; p <= 110; p++) d += (d ? 'L' : 'M') + X(p) + ',' + Y(S(p, k[0])); sv('path', { d: d, fill: 'none', stroke: k[1], 'stroke-width': k[3], 'stroke-dasharray': k[2] }, g); });
      var v = S(po, q); sv('line', { x1: X(po), x2: X(po), y1: 510, y2: Y(v), stroke: C.tealD, 'stroke-dasharray': '4 4', 'stroke-width': 2 }, g); sv('line', { x1: 80, x2: X(po), y1: Y(v), y2: Y(v), stroke: C.tealD, 'stroke-dasharray': '4 4', 'stroke-width': 2 }, g); sv('circle', { cx: X(po), cy: Y(v), r: 9, fill: C.tealD, stroke: '#fff', 'stroke-width': 3 }, g);
      txt(g, 560, 470, '– – resting curve', { 'font-size': 17, fill: C.muted });
      sat.textContent = Math.round(v) + '%'; p5.textContent = D.fx(q, 1) + ' mmHg'; var ex = S(po, 26.8) - v; un.textContent = (ex >= 0 ? '+' : '−') + D.fx(Math.abs(ex), 0) + ' pts';
      n.innerHTML = q > 28 ? '<b>Right shift</b> (Bohr effect: ↓pH, ↑CO₂, ↑temperature): haemoglobin lets go of oxygen more easily, just where muscles are working.' : q < 25.6 ? '<b>Left shift</b> (↑pH, ↓CO₂, ↓temperature): haemoglobin holds oxygen more tightly. Good for loading, harder to unload.' : '<b>Flat top</b> (lungs, ≈100 mmHg → ≈98%): small drops in PO₂ barely matter. <b>Steep middle</b> (tissues, 20–50 mmHg): a small drop releases a lot of oxygen.';
    }
    draw();
  };

})();
