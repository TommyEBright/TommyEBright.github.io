/* SESH54 ASR deck widgets. Attached with data-widget="name"; deck.js runs each one the
   first time its slide is shown. No libraries and no data collected. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var C = { teal: '#0f8b8d', tealL: '#bfe3e3', navy: '#0b3a4c', amber: '#f2a900', red: '#d64545', ink: '#1d2b33', muted: '#4f626b', faint: '#7a8a91', line: '#d2dfe2', aer: '#1f8fc4', fat: '#e08a2a' };
  function el(tag, cls, html, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
  function sv(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function txt(parent, x, y, s, attrs) { var a = { x: x, y: y, 'font-size': 20 }; for (var k in attrs || {}) a[k] = attrs[k]; var t = sv('text', a, parent); t.textContent = s; return t; }
  function f(v, d) { return Number(v).toFixed(d == null ? 1 : d); }

  window.DeckWidgets = window.DeckWidgets || {};
  var W = window.DeckWidgets;

  /* ---------- countdown timer: data-seconds="600" ---------- */
  W.timer = function (host) {
    var secs = +(host.dataset.seconds || 240), left = secs, t = null;
    var box = el('div', 'timer', null, host), disp = el('span', 't', '', box);
    var go = el('button', 'btn sm', 'Start', box), rs = el('button', 'btn ghost sm', 'Reset', box);
    go.type = rs.type = 'button';
    function show() { disp.textContent = Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2); box.classList.toggle('done', left === 0); }
    function stop() { clearInterval(t); t = null; go.textContent = 'Start'; }
    go.addEventListener('click', function () {
      if (t) { stop(); return; }
      if (left === 0) left = secs;
      go.textContent = 'Pause';
      t = setInterval(function () { left = Math.max(0, left - 1); show(); if (left === 0) stop(); }, 1000);
    });
    rs.addEventListener('click', function () { stop(); left = secs; show(); });
    show();
  };

  /* ---------- reserve: move MAS and MSS, see 120% MAS against 20% ASR ---------- */
  W.reserve = function (host) {
    var S = { mas: 15.84, mss: 29.51 };
    var top = el('div', null, null, host); top.style.cssText = 'display:flex;gap:26px;align-items:center;flex-wrap:wrap';
    function slider(label, key, min, max) {
      var w = el('label', null, null, top); w.style.cssText = 'display:flex;align-items:center;gap:10px;font-size:20px;font-weight:700;color:' + C.ink;
      el('span', 'ctrl-label', label, w);
      var r = el('input', null, null, w); r.type = 'range'; r.min = min; r.max = max; r.step = 0.1; r.style.width = '260px';
      var v = el('span', null, '', w); v.style.cssText = 'min-width:120px;font-variant-numeric:tabular-nums';
      r.addEventListener('input', function () { S[key] = +r.value; if (key === 'mas' && S.mss < S.mas + 2) S.mss = S.mas + 2; if (key === 'mss' && S.mss < S.mas + 2) S.mas = S.mss - 2; draw(); });
      return { r: r, v: v };
    }
    var sMas = slider('MAS', 'mas', 12, 22), sMss = slider('MSS', 'mss', 22, 36);
    var pre = el('div', 'btngroup', null, top);
    [['Speed player', 16, 32], ['Endurance player', 18, 27], ['Worked example', 15.84, 29.51]].forEach(function (p) {
      var b = el('button', 'btn sm', p[0], pre); b.type = 'button';
      b.addEventListener('click', function () { S.mas = p[1]; S.mss = p[2]; draw(); });
    });

    var svg = sv('svg', { viewBox: '0 0 1320 250', width: 1320, height: 250, role: 'img', 'aria-label': 'Running speed scale from below MAS to MSS' }, host);
    svg.style.marginTop = '18px';
    var defs = sv('defs', {}, svg), g = sv('linearGradient', { id: 'asrGrad', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
    sv('stop', { offset: '0%', 'stop-color': C.teal }, g); sv('stop', { offset: '100%', 'stop-color': C.amber }, g);
    var layer = sv('g', {}, svg);

    var ro = el('div', 'readouts', null, host); ro.style.marginTop = '8px';
    function card(k) { var c = el('div', 'readout', null, ro); el('div', 'k', k, c); return el('div', 'v', '', c); }
    var rAsr = card('ASR'), rSrr = card('SRR'), r120 = card('120% MAS uses'), r20 = card('MAS + 20% ASR'), rDist = card('15 s rep at 20% ASR');
    var note = el('div', 'note-box', '', host); note.style.marginTop = '12px';

    function draw() {
      sMas.r.value = S.mas; sMss.r.value = S.mss;
      sMas.v.textContent = f(S.mas) + ' km/h'; sMss.v.textContent = f(S.mss) + ' km/h';
      while (layer.firstChild) layer.removeChild(layer.firstChild);
      var lo = 10, hi = 38, L = 20, R = 1300, X = function (v) { return L + (v - lo) / (hi - lo) * (R - L); };
      var asr = S.mss - S.mas, y = 110, h = 34;
      sv('rect', { x: X(lo), y: y, width: X(S.mas) - X(lo), height: h, fill: C.tealL, rx: 6 }, layer);
      sv('rect', { x: X(S.mas), y: y, width: X(S.mss) - X(S.mas), height: h, fill: 'url(#asrGrad)', rx: 6 }, layer);
      for (var v = 10; v <= 38; v += 2) { sv('line', { x1: X(v), x2: X(v), y1: y + h + 4, y2: y + h + 10, stroke: C.faint }, layer); txt(layer, X(v), y + h + 30, v, { 'text-anchor': 'middle', 'font-size': 17, fill: C.faint }); }
      txt(layer, R, y + h + 54, 'km·h⁻¹', { 'text-anchor': 'end', 'font-size': 16, fill: C.faint });
      txt(layer, X(S.mas), y - 12, 'MAS', { 'text-anchor': 'middle', 'font-size': 19, 'font-weight': 700, fill: C.ink });
      txt(layer, X(S.mss), y - 12, 'MSS', { 'text-anchor': 'middle', 'font-size': 19, 'font-weight': 700, fill: C.ink });
      txt(layer, (X(S.mas) + X(S.mss)) / 2, y + h / 2 + 7, 'ASR ' + f(asr) + ' km/h', { 'text-anchor': 'middle', 'font-size': 19, 'font-weight': 800, fill: '#ffffff' });
      var v120 = S.mas * 1.2, v20 = S.mas + 0.2 * asr, p120 = (v120 - S.mas) / asr * 100;
      // 120% MAS marker (below the bar)
      sv('line', { x1: X(v120), x2: X(v120), y1: y - 2, y2: y + h + 2, stroke: C.navy, 'stroke-width': 3 }, layer);
      sv('circle', { cx: X(v120), cy: y + h + 62, r: 9, fill: C.navy }, layer);
      txt(layer, X(v120), y + h + 92, '120% MAS = ' + f(p120, 0) + '% of ASR', { 'text-anchor': 'middle', 'font-size': 19, 'font-weight': 700, fill: C.navy });
      // 20% ASR marker (above the bar)
      sv('path', { d: 'M' + X(v20) + ' ' + (y - 34) + ' l-10 -16 h20 z', fill: C.amber }, layer);
      sv('line', { x1: X(v20), x2: X(v20), y1: y - 34, y2: y, stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '4 3' }, layer);
      txt(layer, X(v20), y - 58, 'MAS + 20% ASR', { 'text-anchor': X(v20) > X(v120) ? 'start' : 'end', 'font-size': 18, 'font-weight': 700, fill: '#a27100' });
      rAsr.textContent = f(asr) + ' km/h'; rSrr.textContent = f(S.mss / S.mas, 2);
      r120.textContent = f(p120, 0) + '% ASR'; r120.style.color = p120 >= 35 ? C.red : C.ink;
      r20.textContent = f(v20) + ' km/h'; rDist.textContent = f(v20 / 3.6 * 15, 0) + ' m';
      note.innerHTML = p120 >= 35
        ? '<b>Small reserve.</b> 120% MAS takes ' + f(p120, 0) + '% of this athlete\'s reserve, a heavy anaerobic demand. Setting the run at MAS + 20% ASR would be ' + f(v20) + ' km/h instead.'
        : p120 <= 15 ? '<b>Large reserve.</b> 120% MAS uses only ' + f(p120, 0) + '% of the reserve, so the session may be easier than intended. MAS + 20% ASR would be ' + f(v20) + ' km/h.'
        : '120% MAS uses ' + f(p120, 0) + '% of the reserve. Setting every athlete at the same %ASR gives each the same relative demand above MAS.';
    }
    draw();
  };
})();
