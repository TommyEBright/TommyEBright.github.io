/* Nervous system deck widgets. The sort widget is copied from the respiratory deck (w-breath.js). */
(function () {
  'use strict';
  var D = window.DV, hx = D.hx, btn = D.btn, W = window.DeckWidgets;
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
})();
