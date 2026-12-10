/* SESH54 fatigue deck widgets. Attached with data-widget="name"; deck.js runs each one the
   first time its slide is shown. No libraries and no data collected. */
(function () {
  'use strict';
  function el(tag, cls, html, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }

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

  /* ---------- "Which model explains it best?" quiz ---------- */
  var FINDINGS = [
    { q: 'In the heat, power and muscle activation fell early, while core temperature, heart rate and RPE were still the same as on a cool day.',
      a: 'zig', why: 'Strongest card for Zig. The slowing came before perceived effort changed, which looks like a subconscious, anticipatory brake (Tucker et al., 2004).' },
    { q: 'Riders “exhausted” at 242 W produced 731 W in a 5 s sprint straight afterwards.',
      a: 'sam', why: 'Sam\'s headline study. The muscles could still produce far more power, so stopping looks like a decision driven by effort (Marcora and Staiano, 2010). But fresh power was 1075 W, so the muscles were tired.' },
    { q: 'Two weeks of motivational self-talk lengthened time to exhaustion and lowered RPE.',
      a: 'sam', why: 'A purely psychological tool lowered perceived effort and improved endurance, as Sam predicts (Blanchfield et al., 2014).' },
    { q: 'Cyclists sped up in the final minute of every 4 km time trial, with muscle activation rising too.',
      a: 'both', why: 'Zig reads it as a held-back reserve released when safe. Sam reads it as motivation rising near the finish. Both explain it (Ansley et al., 2004).' },
    { q: 'Runners told “10 more minutes” at the 10 minute mark rated effort higher straight away, at the same speed.',
      a: 'both', why: 'Effort depends on expectation. Zig says the regulator re-planned for a new end point; Sam says perception of effort is shaped by expectation (Baden et al., 2005).' },
    { q: 'Blocking muscle sensory nerves made cyclists start faster, fade more and finish with more muscle fatigue.',
      a: 'zig', why: 'Body signals clearly regulate how hard athletes push, which supports Zig\'s feedback loop (Amann et al., 2009). Sam replies that these signals drive discomfort, not the effort signal itself.' }
  ];
  var LABEL = { zig: 'Zig', sam: 'Sam', both: 'Both' };

  W.whichmodel = function (host) {
    var grid = el('div', 'quiz three', null, host);
    var score = el('div', 'note-box', 'Click Zig, Sam or Both for each finding. Score 0 of ' + FINDINGS.length + '.', host);
    score.style.marginTop = '12px';
    var right = 0, done = 0;
    FINDINGS.forEach(function (f, i) {
      var c = el('div', 'qcard', null, grid);
      el('div', 'q', '<span class="qnum">' + (i + 1) + '</span>' + f.q, c);
      var opts = el('div', 'opts', null, c);
      var why = el('div', 'why', '', c); why.hidden = true;
      ['zig', 'sam', 'both'].forEach(function (k) {
        var b = el('button', 'btn', LABEL[k], opts); b.type = 'button';
        b.addEventListener('click', function () {
          if (c.dataset.done) return;
          c.dataset.done = '1'; done++;
          var ok = k === f.a; if (ok) right++;
          b.classList.add(ok ? 'right' : 'wrong');
          opts.querySelectorAll('.btn').forEach(function (x) { x.disabled = true; if (x.textContent === LABEL[f.a]) x.classList.add('right'); });
          why.hidden = false; why.className = 'why' + (ok ? '' : ' no');
          why.innerHTML = '<b>' + LABEL[f.a] + '.</b> ' + f.why;
          score.innerHTML = 'Score <b>' + right + ' of ' + done + '</b>' + (done === FINDINGS.length ? '. Most findings can be read both ways. The heat study is the hardest one for Sam.' : '.');
        });
      });
    });
  };
})();
