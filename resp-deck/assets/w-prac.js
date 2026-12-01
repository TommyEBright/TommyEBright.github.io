/* Practical widgets: peak flow, forced spirometry, ratio interpretation, RER, VO2max protocol and criteria. */
(function () {
  'use strict';
  var D = window.DV, C = D.C, sv = D.sv, txt = D.txt, hx = D.hx, btn = D.btn, R = window.RW, W = window.DeckWidgets;
  function num(parent, label, value, step, width) {
    var w = hx('label', null, '<span class="ctrl-label">' + label + '</span>', parent); w.style.cssText = 'display:flex;flex-direction:column;gap:3px';
    var i = hx('input', null, null, w); i.type = 'number'; i.value = value; i.step = step || 1; i.min = 0; i.style.width = (width || 130) + 'px'; return i;
  }
  function val(i) { var v = parseFloat(i.value); return isFinite(v) && v > 0 ? v : null; }
  function flex(parent, gap) { var d = hx('div', null, null, parent); d.style.cssText = 'display:flex;flex-wrap:wrap;gap:' + (gap || 16) + 'px;align-items:flex-end'; return d; }

  W.pef = function (el) {
    var L = R.layout(el, 620);
    hx('h3', null, 'Your three blows (L/min)', L.l).style.margin = '0 0 8px';
    var f = flex(L.l), a = [num(f, 'Blow 1', ''), num(f, 'Blow 2', ''), num(f, 'Blow 3', '')];
    var ref = num(f, 'Predicted or best', '', 5, 190);
    var ex = btn('Load example', L.l, 'ghost sm'); ex.style.marginTop = '10px';
    var ro = hx('div', 'readouts', null, L.l); ro.style.margin = '14px 0'; var best = D.readout(ro, 'Record the highest', C.teal), pc = D.readout(ro, '% of reference'), sp = D.readout(ro, 'Spread');
    var n = hx('div', 'note-box', '', L.l);
    var s = D.svgRoot(L.r, 640, 500, 'Peak flow zones: green, yellow and red'), g = sv('g', {}, s);
    function draw() {
      var v = a.map(val).filter(Boolean), b = v.length ? Math.max.apply(null, v) : null, rf = val(ref), p = b && rf ? b / rf * 100 : null;
      best.textContent = b ? b + ' L/min' : '–'; pc.textContent = p ? Math.round(p) + '%' : '–'; var spread = v.length > 1 ? b - Math.min.apply(null, v) : null; sp.textContent = spread == null ? '–' : spread + ' L/min';
      D.clear(g); [['Green: 80–100%', '#bfe6cc', 20, 150], ['Yellow: 50–79%', '#ffe7a3', 170, 160], ['Red: below 50%', '#f6c0c0', 330, 140]].forEach(function (z) { sv('rect', { x: 120, y: z[2], width: 400, height: z[3], fill: z[1] }, g); txt(g, 320, z[2] + z[3] / 2 + 7, z[0], { 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 800 }); });
      if (p) { var y = p >= 80 ? 170 - Math.min(20, p - 80) / 20 * 150 : p >= 50 ? 330 - (p - 50) / 30 * 160 : 470 - p / 50 * 140; sv('path', { d: 'M110,' + y + ' l-34,-17 v34 z', fill: C.navy }, g); sv('line', { x1: 120, x2: 520, y1: y, y2: y, stroke: C.navy, 'stroke-width': 4, 'stroke-dasharray': '8 5' }, g); txt(g, 530, y + 7, Math.round(p) + '%', { 'font-size': 22, 'font-weight': 800 }); }
      n.innerHTML = !b ? 'Enter three readings. The recorded value is the <b>highest</b>, not the average.' : (spread > 40 ? '<b>Large difference between blows:</b> check technique and take another. ' : '') + (!p ? 'Add a predicted value (from the norm chart for age, sex and height) or personal best.' : p >= 80 ? '<b>Green zone.</b>' : p >= 50 ? '<b>Yellow zone: caution.</b> Airways may be narrowed. Tell your tutor; in someone with asthma follow their action plan.' : '<b>Red zone.</b> Check technique first. If real, or if the person feels unwell, stop and get medical help.');
    }
    a.concat(ref).forEach(function (i) { i.addEventListener('input', draw); });
    ex.addEventListener('click', function () { a[0].value = 520; a[1].value = 545; a[2].value = 535; ref.value = 590; draw(); });
    draw();
  };

  W.fvc = function (el) {
    var K = [['Healthy', 5.0, 4.1, 'FEV₁ is most of FVC (ratio about 0.82): air leaves quickly.'], ['Obstructive (e.g. asthma, COPD)', 4.4, 2.4, 'Narrowed airways slow the air: FEV₁ falls much more than FVC, so the ratio is low. The curve climbs slowly.'], ['Restrictive pattern (e.g. fibrosis)', 2.8, 2.4, 'The lungs cannot fill fully: FVC and FEV₁ both fall, so the ratio is normal or high.'], ['Poor effort / early stop', 3.6, 3.1, 'Stopping early shrinks FVC and can make the ratio look deceptively good. No plateau: repeat the blow.']];
    var cur = 0, prog = 0, timer = null, top = hx('div', null, null, el); R.tabs(top, K.map(function (k) { return k[0]; }), function (i) { cur = i; run(); });
    var go = btn('Blow', top, 'sm'); go.style.marginLeft = '12px'; go.addEventListener('click', run);
    var row = hx('div', 'row', null, el); row.style.marginTop = '14px'; var l = hx('div', null, null, row); l.style.flex = '0 0 860px'; var r = hx('div', 'col', null, row);
    var s = D.svgRoot(l, 860, 490, 'Volume against time during a forced expiration'), X = D.lin(0, 6, 80, 830), Y = D.lin(0, 6, 420, 20);
    [0, 1, 2, 3, 4, 5, 6].forEach(function (v) { sv('line', { x1: 80, x2: 830, y1: Y(v), y2: Y(v), stroke: C.line }, s); txt(s, 68, Y(v) + 6, v, { 'text-anchor': 'end', 'font-size': 17, fill: C.muted }); txt(s, X(v), 446, v, { 'text-anchor': 'middle', 'font-size': 17, fill: C.muted }); });
    txt(s, 455, 482, 'Time (s)', { 'text-anchor': 'middle', 'font-weight': 700, 'font-size': 19 }); txt(s, 24, 220, 'Volume breathed out (L)', { 'text-anchor': 'middle', 'font-weight': 700, 'font-size': 19, transform: 'rotate(-90 24 220)' });
    sv('line', { x1: X(1), x2: X(1), y1: 20, y2: 420, stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '7 5' }, s); txt(s, X(1) + 8, 36, '1 second', { 'font-size': 17, fill: '#9a6c00', 'font-weight': 700 });
    var path = sv('path', { fill: 'none', stroke: C.teal, 'stroke-width': 5 }, s), dot = sv('circle', { r: 8, fill: C.teal }, s);
    var ro = hx('div', 'readouts', null, r), a = D.readout(ro, 'FEV₁', C.teal), b = D.readout(ro, 'FVC', C.teal), c = D.readout(ro, 'FEV₁ / FVC', C.oxy);
    var n = hx('div', 'note-box', '', r); n.style.marginTop = '14px';
    function vol(t) { var k = K[cur], tau = 1 / -Math.log(1 - k[2] / k[1]); if (cur === 3) t = Math.min(t, 2.2); return k[1] * (1 - Math.exp(-t / tau)); }
    function run() {
      clearInterval(timer); prog = 0; var k = K[cur]; a.textContent = b.textContent = c.textContent = '…'; n.innerHTML = 'Blast out hard and fast… keep going…';
      timer = setInterval(function () { prog = Math.min(6, prog + 0.08); var end = cur === 3 ? Math.min(prog, 2.2) : prog, d = ''; for (var t = 0; t <= end + 1e-6; t += 0.05) d += (d ? 'L' : 'M') + X(t) + ',' + Y(vol(t)); path.setAttribute('d', d); dot.setAttribute('cx', X(end)); dot.setAttribute('cy', Y(vol(end)));
        if (prog >= 1) a.textContent = D.fx(k[2], 1) + ' L'; if (end >= (cur === 3 ? 2.2 : 6)) { clearInterval(timer); var fvc = cur === 3 ? vol(2.2) : k[1]; b.textContent = D.fx(fvc, 1) + ' L'; c.textContent = D.fx(k[2] / fvc, 2); n.innerHTML = k[3]; } }, 30);
    }
    run();
  };

  W.interp = function (el) {
    var L = R.layout(el, 640);
    hx('h3', null, 'Best values (litres)', L.l).style.margin = '0 0 8px';
    var f = flex(L.l), fev = num(f, 'FEV₁', '', 0.01), fvc = num(f, 'FVC', '', 0.01); hx('h3', null, 'Predicted for age, sex, height', L.l).style.margin = '14px 0 8px';
    var f2 = flex(L.l), pf = num(f2, 'FEV₁ predicted', '', 0.01, 180), pv = num(f2, 'FVC predicted', '', 0.01, 180);
    var bg = hx('div', 'btngroup', null, L.l); bg.style.marginTop = '14px';
    [['Participant A', 3.9, 4.7, 4.1, 4.9], ['Participant B', 2.4, 4.3, 3.9, 4.6], ['Participant C', 2.3, 2.7, 3.8, 4.5], ['Clear', '', '', '', '']].forEach(function (x) { btn(x[0], bg, 'sm').addEventListener('click', function () { fev.value = x[1]; fvc.value = x[2]; pf.value = x[3]; pv.value = x[4]; draw(); }); });
    var ro = hx('div', 'readouts', null, L.r), rr = D.readout(ro, 'FEV₁ / FVC', C.teal), a = D.readout(ro, 'FEV₁ % predicted'), b = D.readout(ro, 'FVC % predicted');
    var res = hx('div', 'card t-teal', '', L.r); res.style.cssText = 'margin-top:16px;min-height:220px';
    hx('p', 'small', 'Teaching rule: a ratio below <b>0.70</b> suggests obstruction; clinics increasingly use the age-specific lower limit of normal, because the ratio falls with age. This is <b>screening, not diagnosis</b>.', L.r).style.marginTop = '12px';
    function draw() {
      var x = val(fev), y = val(fvc), p = val(pf), q = val(pv), bad = x && y && x > y, r = x && y && !bad ? x / y : null, ap = x && p ? x / p * 100 : null, bp = y && q ? y / q * 100 : null;
      rr.textContent = r ? D.fx(r, 2) : '–'; a.textContent = ap ? Math.round(ap) + '%' : '–'; b.textContent = bp ? Math.round(bp) + '%' : '–';
      res.innerHTML = bad ? '<h3>Check the numbers</h3><p>FEV₁ cannot be larger than FVC.</p>' : !r ? '<h3>Enter FEV₁ and FVC</h3><p>Or load a participant and decide on the pattern before reading the answer.</p>' : r < 0.7 ? '<h3 style="color:#a23a1a">Obstructive pattern</h3><p>The ratio is below 0.70: air leaves slowly. Check technique, repeat, and advise the participant to see their GP, especially with wheeze, cough or breathlessness.</p>' : bp == null ? '<h3>Ratio in the usual range</h3><p>Add predicted values to check whether FVC is reduced.</p>' : bp < 80 ? '<h3 style="color:#7a5600">Possible restrictive pattern</h3><p>Normal ratio but FVC below 80% of predicted. Poor effort gives the same picture, so repeat first; only full lung volume testing can confirm restriction.</p>' : '<h3 style="color:#1f7a45">Within the expected range</h3><p>Ratio at least 0.70 and FVC at least 80% of predicted.</p>';
    }
    [fev, fvc, pf, pv].forEach(function (i) { i.addEventListener('input', draw); }); draw();
  };

  W.rer = function (el) {
    var vo = 2.0, vc = 1.7, L = R.layout(el, 640), c = hx('div', null, null, L.l);
    R.ctl(c, 'V̇O₂', 0.2, 4.5, 0.05, vo, 'L/min', function (v) { vo = v; draw(); }, 280); R.ctl(c, 'V̇CO₂', 0.15, 5.2, 0.05, vc, 'L/min', function (v) { vc = v; draw(); }, 280);
    var ro = hx('div', 'readouts', null, L.l); ro.style.margin = '12px 0'; var r = D.readout(ro, 'RER = V̇CO₂ ÷ V̇O₂', C.teal), cho = D.readout(ro, 'Energy from carbohydrate', C.cho);
    var n = hx('div', 'note-box', '', L.l);
    hx('div', 'formula', 'C₆H₁₂O₆ + 6 O₂ → 6 CO₂ + 6 H₂O · RER 1.00', L.l).style.cssText = 'font-size:23px;margin-top:14px;display:block';
    hx('div', 'formula', 'C₁₆H₃₂O₂ + 23 O₂ → 16 CO₂ + 16 H₂O · RER 0.70', L.l).style.cssText = 'font-size:23px;margin-top:8px;display:block';
    var s = D.svgRoot(L.r, 640, 340, 'Respiratory exchange ratio scale from fat to carbohydrate'), g = sv('g', {}, s), X = D.lin(0.65, 1.25, 30, 610);
    function draw() {
      var x = vc / vo; r.textContent = D.fx(x, 2); var p = D.clamp((x - 0.7) / 0.3 * 100, 0, 100); cho.textContent = x > 1.02 || x < 0.69 ? '–' : '≈' + Math.round(p) + '%';
      D.clear(g); [[0.7, 0.85, '#fbe2c4', 'Mostly fat'], [0.85, 1.0, '#dcefcd', 'Mostly carbohydrate'], [1.0, 1.25, '#f6c0c0', 'Non-steady state']].forEach(function (z) { sv('rect', { x: X(z[0]), y: 130, width: X(z[1]) - X(z[0]), height: 70, fill: z[2] }, g); txt(g, (X(z[0]) + X(z[1])) / 2, 172, z[3], { 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700 }); });
      [0.7, 0.8, 0.9, 1.0, 1.1, 1.2].forEach(function (v) { txt(g, X(v), 230, v.toFixed(2), { 'text-anchor': 'middle', 'font-size': 17, fill: C.muted }); });
      var xx = X(D.clamp(x, 0.65, 1.25)); sv('path', { d: 'M' + xx + ',125 l-16,-30 h32 z', fill: C.navy }, g); txt(g, xx, 80, D.fx(x, 2), { 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 800 });
      n.innerHTML = x > 1.15 ? '<b>Above 1.15:</b> one of the criteria for a maximal effort. Extra CO₂ comes from buffering acid and from hyperventilation.' : x > 1.0 ? '<b>Above 1.00:</b> RER no longer reflects the fuel used in the cells.' : x < 0.69 ? 'Below 0.70 is unusual: check the gas analyser.' : 'In <b>steady-state</b> exercise RER estimates which fuel is mainly being used. At the end of a maximal test it is expected to rise well above 1.00.';
    }
    draw();
  };

  W.vo2protocol = function (el) {
    var L = R.layout(el, 640), rows = '<tr><td>Warm-up</td><td>5 min</td><td>6 km/h</td><td>0%</td></tr>';
    for (var i = 0; i < 8; i++) rows += '<tr><td>' + (i + 1) + '</td><td>' + (i * 2) + '–' + (i * 2 + 2) + ' min</td><td>Fixed</td><td><b>' + (i * 2.5) + '%</b></td></tr>';
    L.l.innerHTML = '<table class="data" style="width:100%;font-size:20px"><thead><tr><th>Stage</th><th>Time</th><th>Speed</th><th>Gradient</th></tr></thead><tbody>' + rows + '</tbody></table><p class="small" style="margin-top:8px">Carry on adding 2.5% every 2 minutes until exhaustion.</p>';
    hx('div', 'card t-teal', '<h3>Record in the final 30 s of each stage</h3><ul><li><b>V̇O₂</b>, <b>RER</b> and <b>V̇E</b></li><li><b>Heart rate</b> and <b>RPE</b> (Borg 6–20)</li></ul><p style="margin-top:6px">Blood lactate at rest and <b>3 min after</b> the test.</p>', L.r);
    hx('div', 'card t-red', '<h3>Stop the test if</h3><ul><li>The participant reaches <b>exhaustion</b>, cannot keep up or asks to stop</li><li>Chest pain, dizziness, wheeze or unusual breathlessness</li><li>Equipment fails</li></ul>', L.r).style.marginTop = '12px';
    var tm = hx('div', null, null, L.r); tm.style.marginTop = '12px'; tm.dataset.seconds = 120; hx('div', 'ctrl-label', '2-minute stage timer', tm); W.timer(tm);
  };

  W.vo2max = function (el) {
    var L = R.layout(el, 700);
    var f = flex(L.l), age = num(f, 'Age', 20, 1, 100), mass = num(f, 'Mass (kg)', 70, 0.5, 120), bla = num(f, 'Lactate at 3 min', '', 0.1, 170);
    var ex = btn('Load example', f, 'ghost sm'), cl = btn('Clear', f, 'ghost sm');
    var grid = hx('div', null, null, L.l); grid.style.cssText = 'display:grid;grid-template-columns:60px 80px repeat(4,1fr);gap:4px 12px;align-items:center;margin-top:10px;font-size:18px';
    ['Stage', 'Grade', 'V̇O₂ (mL/kg/min)', 'RER', 'HR (bpm)', 'RPE'].forEach(function (h) { hx('b', null, h, grid); });
    var rows = [];
    for (var i = 0; i < 8; i++) { hx('span', null, String(i + 1), grid); hx('span', null, (i * 2.5) + '%', grid); rows.push(['VO2', 'RER', 'heart rate', 'RPE'].map(function (k) { var x = hx('input', null, null, grid); x.type = 'number'; x.min = 0; x.step = k === 'RER' ? 0.01 : k === 'VO2' ? 0.1 : 1; x.style.cssText = 'width:100%;font-size:18px;padding:3px 8px'; x.setAttribute('aria-label', 'Stage ' + (i + 1) + ' ' + k); x.addEventListener('input', draw); return x; })); }
    var ro = hx('div', 'readouts', null, L.r), rel = D.readout(ro, 'Highest V̇O₂', C.teal), ab = D.readout(ro, 'Absolute'), met = D.readout(ro, 'Criteria met');
    var list = hx('div', null, null, L.r); list.style.cssText = 'margin-top:12px;display:flex;flex-direction:column;gap:7px';
    var n = hx('div', 'note-box', '', L.r); n.style.marginTop = '12px';
    function draw() {
      var data = rows.map(function (r) { return r.map(val); }).filter(function (r) { return r[0]; });
      function top(k) { var v = data.map(function (r) { return r[k]; }).filter(Boolean); return v.length ? Math.max.apply(null, v) : null; }
      var vo = top(0), rer = top(1), hr = top(2), rpe = top(3), m = val(mass), a = val(age), la = val(bla), rise = data.length > 1 ? data[data.length - 1][0] - data[data.length - 2][0] : null;
      var K = [['Plateau: last rise in V̇O₂ ≤ 2 mL/kg/min', rise == null ? null : rise <= 2, rise == null ? '' : 'rise ' + D.fx(rise, 1)], ['RER ≥ 1.15', rer == null ? null : rer >= 1.15, rer ? D.fx(rer, 2) : ''], ['HR within 10 bpm of 220 − age', hr == null || !a ? null : hr >= 210 - a, hr && a ? hr + ' vs ' + (220 - a) : ''], ['RPE of 20', rpe == null ? null : rpe >= 20, rpe || ''], ['Lactate ≥ 8 mmol/L at 3 min', la == null ? null : la >= 8, la || '']];
      var yes = K.filter(function (k) { return k[1]; }).length;
      rel.textContent = vo ? D.fx(vo, 1) : '–'; ab.textContent = vo && m ? D.fx(vo * m / 1000, 2) + ' L/min' : '–'; met.textContent = data.length ? yes + ' of 5' : '–';
      list.innerHTML = K.map(function (k) { var c = k[1] == null ? '#f2f7f8' : k[1] ? '#dff3e7' : '#fbe3e3'; return '<div style="background:' + c + ';border-radius:10px;padding:7px 14px;font-size:19px">' + (k[1] == null ? '○' : k[1] ? '✓' : '✗') + ' ' + k[0] + (k[2] ? ' <b>(' + k[2] + ')</b>' : '') + '</div>'; }).join('');
      n.innerHTML = !data.length ? 'Enter your stage data, or load the example. At least <b>three</b> criteria are needed for a true V̇O₂max.' : yes >= 3 ? '<b>Accept as V̇O₂max:</b> at least three criteria met. Compare with the normative values.' : '<b>Report as V̇O₂peak:</b> fewer than three criteria met. Think about effort, familiarisation and protocol.';
    }
    ex.addEventListener('click', function () { var d = [[32.1, 0.86, 128, 9], [36.4, 0.91, 142, 11], [40.9, 0.97, 155, 13], [45.2, 1.02, 167, 15], [48.8, 1.08, 178, 17], [51.6, 1.13, 187, 18], [52.4, 1.18, 193, 19]]; rows.forEach(function (r, i) { r.forEach(function (x, k) { x.value = d[i] ? d[i][k] : ''; }); }); bla.value = 9.4; age.value = 20; mass.value = 70; draw(); });
    cl.addEventListener('click', function () { rows.forEach(function (r) { r.forEach(function (x) { x.value = ''; }); }); bla.value = ''; draw(); });
    [age, mass, bla].forEach(function (x) { x.addEventListener('input', draw); });
    draw();
  };
})();
