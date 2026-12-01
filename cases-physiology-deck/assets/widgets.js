/* CASES deck widgets. Attach with data-widget="name"; each is initialised the first time its slide is shown. */
(function () {
  'use strict';

  function hx(tag, cls, html, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  }
  function btn(label, parent, cls) {
    var b = hx('button', 'btn' + (cls ? ' ' + cls : ''), label, parent);
    b.type = 'button';
    return b;
  }

  var W = {};

  /* ---------- countdown timer: data-seconds="600" ---------- */
  W.timer = function (el) {
    var secs = +(el.dataset.seconds || 300), left = secs, t = null;
    var box = hx('div', 'timer', null, el);
    var disp = hx('span', 't', '', box);
    disp.setAttribute('role', 'timer');
    var go = btn('Start', box, 'sm'), rs = btn('Reset', box, 'ghost sm');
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

  /* ---------- multiple-choice knowledge check: JSON in a child script tag ---------- */
  W.quiz = function (el) {
    var spec = JSON.parse(el.querySelector('script[type="application/json"]').textContent);
    var grid = hx('div', 'quiz' + (el.dataset.cols === '3' ? ' three' : ''), null, el);
    spec.forEach(function (it, qi) {
      var card = hx('div', 'qcard', null, grid);
      hx('div', 'q', '<span class="qnum">' + (qi + 1) + '.</span>' + it.q, card);
      var opts = hx('div', 'opts', null, card);
      var why = hx('div', 'why', '', card); why.style.display = 'none';
      var bs = it.options.map(function (o, oi) {
        var b = btn(o, opts);
        b.addEventListener('click', function () {
          bs.forEach(function (bb, k) { bb.disabled = true; if (k === it.answer) bb.classList.add('right'); });
          var ok = oi === it.answer; if (!ok) b.classList.add('wrong');
          why.className = 'why' + (ok ? '' : ' no');
          why.innerHTML = '<b>' + (ok ? 'Yes. ' : 'Not quite. ') + '</b>' + it.why;
          why.style.display = '';
        });
        return b;
      });
      card._reset = function () { bs.forEach(function (bb) { bb.disabled = false; bb.classList.remove('right', 'wrong'); }); why.style.display = 'none'; };
    });
    var r = btn('Reset answers', el, 'ghost sm'); r.style.marginTop = '10px';
    r.addEventListener('click', function () { grid.querySelectorAll('.qcard').forEach(function (c) { c._reset(); }); });
  };


  /* ---------- shared chart helpers ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function svText(x, y, txt, attrs, parent) { var t = sv('text', Object.assign({ x: x, y: y }, attrs || {}), parent); t.textContent = txt; return t; }
  function niceTicks(lo, hi, n) {
    var span = hi - lo, step = Math.pow(10, Math.floor(Math.log10(span / n))), err = span / n / step;
    if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
    var a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step, t = [];
    for (var v = a; v <= b + step / 2; v += step) t.push(+v.toFixed(6));
    return t;
  }
  function corr(xs, ys) {
    var n = xs.length, mx = 0, my = 0, i;
    for (i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
    mx /= n; my /= n;
    var sxy = 0, sxx = 0, syy = 0;
    for (i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) * (xs[i] - mx); syy += (ys[i] - my) * (ys[i] - my); }
    return { r: sxy / Math.sqrt(sxx * syy), slope: sxy / sxx, icpt: my - sxy / sxx * mx };
  }
  function rWord(r) {
    var a = Math.abs(r);
    return a < 0.1 ? 'no real relationship' : a < 0.3 ? 'weak' : a < 0.5 ? 'moderate' : a < 0.7 ? 'strong' : a < 0.9 ? 'very strong' : 'nearly perfect';
  }
  var VARS = {
    mass: { label: 'Body mass', unit: 'kg' },
    force: { label: 'Strength (peak force)', unit: 'N' },
    relforce: { label: 'Strength for your size', unit: 'N/kg' },
    jump: { label: 'Jump height', unit: 'cm' },
    power: { label: 'Peak power', unit: 'W' },
    relpower: { label: 'Peak power for your size', unit: 'W/kg' },
    rsi: { label: 'Reactive strength index', unit: 'RSI', short: 'RSI' }
  };
  var SPORT = { 'Rugby': '#2d6bee', 'Sprints and jumps': '#e8820e', 'Netball and basketball': '#0b8f80' };

  function plot(svg, pts, o) {
    var W = o.w, H = o.h, L = o.l || 66, R = 14, T = 12, B = 50;
    var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; });
    var xt = niceTicks(Math.min.apply(null, xs), Math.max.apply(null, xs), 5), yt = niceTicks(Math.min.apply(null, ys), Math.max.apply(null, ys), 4);
    var x0 = xt[0], x1 = xt[xt.length - 1], y0 = yt[0], y1 = yt[yt.length - 1];
    var X = function (v) { return L + (v - x0) / (x1 - x0) * (W - L - R); }, Y = function (v) { return H - B - (v - y0) / (y1 - y0) * (H - B - T); };
    xt.forEach(function (t) { sv('line', { x1: X(t), x2: X(t), y1: T, y2: H - B, stroke: '#eef0f6' }, svg); svText(X(t), H - B + 22, t, { 'text-anchor': 'middle', 'font-size': 15 }, svg); });
    yt.forEach(function (t) { sv('line', { x1: L, x2: W - R, y1: Y(t), y2: Y(t), stroke: '#eef0f6' }, svg); svText(L - 8, Y(t) + 5, t, { 'text-anchor': 'end', 'font-size': 15 }, svg); });
    sv('path', { d: 'M' + L + ' ' + T + 'V' + (H - B) + 'H' + (W - R), stroke: '#8d97b5', fill: 'none', 'stroke-width': 1.5 }, svg);
    svText((L + W - R) / 2, H - 8, o.xl, { 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700 }, svg);
    svText(16, (T + H - B) / 2, o.yl, { 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, transform: 'rotate(-90 16 ' + (T + H - B) / 2 + ')' }, svg);
    if (o.fit) {
      var c = corr(xs, ys), a = Math.min.apply(null, xs), b = Math.max.apply(null, xs);
      sv('line', { x1: X(a), y1: Y(c.icpt + c.slope * a), x2: X(b), y2: Y(c.icpt + c.slope * b), stroke: '#141833', 'stroke-width': 2, 'stroke-dasharray': '7 6', opacity: .55 }, svg);
    }
    pts.forEach(function (p) {
      sv('circle', { cx: X(p.x), cy: Y(p.y), r: o.r || 7, fill: p.c || '#2d6bee', 'fill-opacity': .85, stroke: '#fff', 'stroke-width': 1.5 }, svg);
      if (p.hl) {
        sv('circle', { cx: X(p.x), cy: Y(p.y), r: 13, fill: 'none', stroke: '#141833', 'stroke-width': 2.5 }, svg);
        var right = X(p.x) > W * 0.7;
        svText(X(p.x) + (right ? -16 : 16), Y(p.y) - 12, p.hl, { 'font-size': 16, 'font-weight': 800, fill: '#141833', 'text-anchor': right ? 'end' : 'start', stroke: '#fff', 'stroke-width': 4, 'paint-order': 'stroke' }, svg);
      }
    });
  }

  /* ---------- squad scatter: data-x, data-y, data-hl="1,9" ---------- */
  W.scatter = function (el) {
    var D = window.SQUAD || [], xk = el.dataset.x, yk = el.dataset.y, vx = VARS[xk], vy = VARS[yk];
    var hl = (el.dataset.hl || '').split(',').filter(Boolean).map(Number);
    var c = corr(D.map(function (d) { return d[xk]; }), D.map(function (d) { return d[yk]; }));
    hx('h3', null, (vy.short || vy.label) + ' and ' + (vx.short || vx.label).toLowerCase().replace('rsi', 'RSI'), el);
    hx('p', 'rline', 'r = <b>' + c.r.toFixed(2) + '</b> &middot; ' + rWord(c.r), el);
    var svg = sv('svg', { viewBox: '0 0 600 330', width: '100%', role: 'img', 'aria-label': vy.label + ' against ' + vx.label + ', r = ' + c.r.toFixed(2) }, el);
    plot(svg, D.map(function (d) { return { x: d[xk], y: d[yk], c: SPORT[d.sport], hl: hl.indexOf(d.id) > -1 ? 'Athlete ' + d.id : '' }; }),
      { w: 600, h: 330, xl: vx.label + ' (' + vx.unit + ')', yl: vy.label + (vy.unit === 'RSI' ? '' : ' (' + vy.unit + ')'), fit: true });
    var lg = hx('div', 'legend', null, el);
    Object.keys(SPORT).forEach(function (k) { hx('span', null, '<i style="background:' + SPORT[k] + '"></i>' + k, lg); });
  };

  /* ---------- three example relationships ---------- */
  W.rdemo = function (el) {
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function gauss() { return Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd()); }
    [['Positive', 0.85], ['No relationship', 0], ['Negative', -0.8]].forEach(function (spec) {
      var box = hx('div', 'chart', null, el), pts = [], i;
      var gx = [], gz = [];
      for (i = 0; i < 24; i++) { gx.push(gauss()); gz.push(gauss()); }
      var st = function (a) { var m = a.reduce(function (s, v) { return s + v; }, 0) / a.length, sd = Math.sqrt(a.reduce(function (s, v) { return s + (v - m) * (v - m); }, 0) / a.length); return a.map(function (v) { return (v - m) / sd; }); };
      gx = st(gx); gz = st(gz);
      var k = gz.reduce(function (s, v, j) { return s + v * gx[j]; }, 0) / gx.length;
      gz = st(gz.map(function (v, j) { return v - k * gx[j]; }));
      for (i = 0; i < 24; i++) pts.push({ x: gx[i], y: spec[1] * gx[i] + Math.sqrt(1 - spec[1] * spec[1]) * gz[i] });
      var c = corr(pts.map(function (p) { return p.x; }), pts.map(function (p) { return p.y; }));
      hx('h3', null, spec[0], box);
      hx('p', 'rline', 'r = <b>' + c.r.toFixed(2) + '</b> &middot; ' + rWord(c.r), box);
      var svg = sv('svg', { viewBox: '0 0 400 250', width: '100%', 'aria-hidden': 'true' }, box);
      var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; });
      var mnx = Math.min.apply(null, xs), mxx = Math.max.apply(null, xs), mny = Math.min.apply(null, ys), mxy = Math.max.apply(null, ys);
      sv('path', { d: 'M20 10V230H390', stroke: '#8d97b5', fill: 'none', 'stroke-width': 1.5 }, svg);
      pts.forEach(function (p) { sv('circle', { cx: 36 + (p.x - mnx) / (mxx - mnx) * 340, cy: 216 - (p.y - mny) / (mxy - mny) * 196, r: 7, fill: '#0b8f80', 'fill-opacity': .85, stroke: '#fff', 'stroke-width': 1.5 }, svg); });
    });
  };

  /* ---------- force-velocity and power ---------- */
  W.fv = function (el) {
    var left = hx('div', 'chart', null, el), ctrl = hx('div', 'fvctrl', null, el);
    hx('h3', null, 'Force and power at different speeds', left);
    hx('p', 'rline', '<b style="color:#141833">Force</b> (dark) and <b style="color:#e8820e">power</b> (orange). Dashed lines show where you started.', left);
    var svg = sv('svg', { viewBox: '0 0 640 360', width: '100%', role: 'img', 'aria-label': 'Force-velocity and power-velocity curves' }, left);
    var card = hx('div', 'card', null, ctrl);
    card.innerHTML = '<label for="fvS">Stronger muscles <span class="val" id="fvSv">+0%</span></label><input id="fvS" type="range" min="0" max="40" step="5" value="0">' +
      '<label for="fvF" style="margin-top:14px">More fast-twitch fibres <span class="val" id="fvFv">+0%</span></label><input id="fvF" type="range" min="0" max="30" step="5" value="0">' +
      '<div class="readouts"><div class="readout"><div class="k">Top force</div><div class="v" id="fvRf">100%</div></div><div class="readout"><div class="k">Peak power</div><div class="v" id="fvRp" style="color:var(--yellow)">100%</div></div></div>' +
      '<p class="small">Power = force &times; speed. On the Wattbike, force is the push on the pedals and speed is how fast they turn. Peak power comes at about a third of top speed.</p>';
    var L = 70, R = 70, T = 14, B = 52, Wd = 640, Hd = 360, VX = 1.4, FY = 1.5, PY = 200;
    var X = function (v) { return L + v / VX * (Wd - L - R); }, YF = function (f) { return Hd - B - f / FY * (Hd - B - T); }, YP = function (p) { return Hd - B - p / PY * (Hd - B - T); };
    function F(v, F0, V0) { var a = 0.25 * F0, b = 0.25 * V0; return Math.max(0, (F0 + a) * b / (v + b) - a); }
    var P0 = 0; for (var v = 0; v <= 1; v += 0.002) P0 = Math.max(P0, v * F(v, 1, 1));
    [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4].forEach(function (t) { sv('line', { x1: X(t), x2: X(t), y1: T, y2: Hd - B, stroke: '#eef0f6' }, svg); svText(X(t), Hd - B + 22, Math.round(t * 100) + '%', { 'text-anchor': 'middle', 'font-size': 15 }, svg); });
    [0, 0.5, 1, 1.5].forEach(function (t) { sv('line', { x1: L, x2: Wd - R, y1: YF(t), y2: YF(t), stroke: '#eef0f6' }, svg); svText(L - 8, YF(t) + 5, Math.round(t * 100) + '%', { 'text-anchor': 'end', 'font-size': 15 }, svg); });
    [0, 50, 100, 150, 200].forEach(function (t) { svText(Wd - R + 8, YP(t) + 5, t + '%', { 'font-size': 15, fill: '#c2650a' }, svg); });
    sv('path', { d: 'M' + L + ' ' + T + 'V' + (Hd - B) + 'H' + (Wd - R) + 'V' + T, stroke: '#8d97b5', fill: 'none', 'stroke-width': 1.5 }, svg);
    svText((L + Wd - R) / 2, Hd - 8, 'Speed of shortening (% of starting top speed)', { 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700 }, svg);
    svText(16, (T + Hd - B) / 2, 'Force (% of starting top force)', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, transform: 'rotate(-90 16 ' + (T + Hd - B) / 2 + ')' }, svg);
    svText(Wd - 12, (T + Hd - B) / 2, 'Power (% of starting peak)', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#c2650a', transform: 'rotate(90 ' + (Wd - 12) + ' ' + (T + Hd - B) / 2 + ')' }, svg);
    function path(F0, V0, power) {
      var d = '', v;
      for (v = 0; v <= Math.min(VX, V0) + 1e-9; v += 0.01) {
        var f = F(v, F0, V0), y = power ? YP(v * f / P0 * 100) : YF(f);
        d += (d ? 'L' : 'M') + X(v).toFixed(1) + ' ' + y.toFixed(1);
      }
      return d;
    }
    sv('path', { d: path(1, 1, false), stroke: '#141833', 'stroke-width': 2, fill: 'none', 'stroke-dasharray': '6 6', opacity: .45 }, svg);
    sv('path', { d: path(1, 1, true), stroke: '#e8820e', 'stroke-width': 2, fill: 'none', 'stroke-dasharray': '6 6', opacity: .55 }, svg);
    var fLine = sv('path', { stroke: '#141833', 'stroke-width': 4, fill: 'none' }, svg);
    var pLine = sv('path', { stroke: '#e8820e', 'stroke-width': 4, fill: 'none' }, svg);
    var dot = sv('circle', { r: 7, fill: '#e8820e', stroke: '#fff', 'stroke-width': 2 }, svg);
    var sI = card.querySelector('#fvS'), fI = card.querySelector('#fvF');
    function draw() {
      var F0 = 1 + sI.value / 100, V0 = 1 + fI.value / 100, best = 0, bv = 0;
      for (var v = 0; v <= V0; v += 0.002) { var p = v * F(v, F0, V0); if (p > best) { best = p; bv = v; } }
      fLine.setAttribute('d', path(F0, V0, false)); pLine.setAttribute('d', path(F0, V0, true));
      dot.setAttribute('cx', X(bv)); dot.setAttribute('cy', YP(best / P0 * 100));
      card.querySelector('#fvSv').textContent = '+' + sI.value + '%'; card.querySelector('#fvFv').textContent = '+' + fI.value + '%';
      card.querySelector('#fvRf').textContent = Math.round(F0 * 100) + '%'; card.querySelector('#fvRp').textContent = Math.round(best / P0 * 100) + '%';
    }
    [sI, fI].forEach(function (i) { i.addEventListener('input', draw); i.addEventListener('keydown', function (e) { e.stopPropagation(); }); });
    draw();
  };

  window.DeckWidgets = W;
})();
