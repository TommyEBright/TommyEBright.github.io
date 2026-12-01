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
    var ex = 0, top = hx('div', null, null, el); R.tabs(top, ['At rest', 'Hard exercise'], function (i) { ex = i; draw(); });
    var show = 0, b = btn('Show diffusion directions', top, 'ghost sm'); b.style.marginLeft = '12px'; b.addEventListener('click', function () { show = !show; draw(); });
    var s = D.svgRoot(el, 1320, 470, 'Partial pressures of oxygen and carbon dioxide from the air to the muscle'), g = sv('g', {}, s);
    var note = hx('div', 'note-box', '', el);
    function node(x, y, title, o, c) { sv('rect', { x: x, y: y, width: 250, height: 130, rx: 18, fill: C.panel, stroke: C.teal, 'stroke-width': 3 }, g); txt(g, x + 125, y + 36, title, { 'text-anchor': 'middle', 'font-size': 21, 'font-weight': 800 }); txt(g, x + 125, y + 74, 'PO₂ ' + o, { 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 800, fill: C.oxy }); txt(g, x + 125, y + 108, 'PCO₂ ' + c, { 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 800, fill: C.deoxy }); }
    function arrow(x1, y1, x2, y2, col, lab, lx, ly) { sv('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: col, 'stroke-width': 7, 'marker-end': D.arrowHead(s, D.id('g'), col, 20) }, g); if (lab) txt(g, lx, ly, lab, { 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700, fill: col }); }
    function draw() {
      D.clear(g); var v = ex ? '20' : '40', vc = ex ? '60' : '46';
      node(30, 20, 'Inspired air', '159', '0.3'); node(380, 20, 'Alveoli', ex ? '≈105' : '≈104', '40'); node(730, 20, 'Arterial blood', '≈100', '40');
      node(730, 300, 'Muscle tissue', ex ? '<15' : '≈40', ex ? '>60' : '≈46'); node(380, 300, 'Mixed venous blood', '≈' + v, '≈' + vc);
      txt(g, 1160, 90, 'values in mmHg', { 'text-anchor': 'middle', 'font-size': 18, fill: C.muted });
      if (show) {
        arrow(285, 85, 368, 85, C.oxy, 'O₂ in', 328, 65); arrow(635, 62, 718, 62, C.oxy, 'O₂', 678, 45); arrow(718, 125, 635, 125, C.deoxy, '', 0, 0); arrow(855, 158, 855, 288, C.oxy, 'O₂', 890, 230); arrow(718, 365, 645, 365, C.deoxy, 'CO₂', 682, 345); arrow(505, 288, 505, 158, C.deoxy, 'CO₂ to lungs', 590, 230);
        txt(g, 1160, 330, 'Lung O₂ gradient', { 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700 }); txt(g, 1160, 375, '104 − ' + v + ' = ' + (104 - +v) + ' mmHg', { 'text-anchor': 'middle', 'font-size': 28, 'font-weight': 800, fill: C.oxy }); txt(g, 1160, 420, 'CO₂: ' + vc + ' − 40 = ' + (+vc - 40) + ' mmHg', { 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 800, fill: C.deoxy });
      }
      note.innerHTML = show ? (ex ? 'In exercise the muscle uses more O₂ and makes more CO₂, so <b>both gradients grow</b>. With more capillaries open and more blood flow, diffusion rises many times over.' : 'Gases move from <b>high to low</b> partial pressure. At rest about 21 mL O₂ per minute crosses for every 1 mmHg of difference (lung diffusing capacity).') : 'Predict first: which way will O₂ and CO₂ move at each step? Then press <b>Show diffusion directions</b>.';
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
