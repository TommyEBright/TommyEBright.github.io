// The docked video: when the video scrolls out of view (e.g. while reading the graphs in Results), a small copy of
// it, with the markers and the frame controls, stays in the corner, so the video and the results can be used together.
const $ = (id) => document.getElementById(id);
let on = false, closed = false, size = 1, raf = 0;
const SIZES = [260, 360, 480];
try { closed = localStorage.getItem('kva-dock-off') === '1'; size = Math.min(2, Math.max(0, +(localStorage.getItem('kva-dock-size') || 1))); } catch (e) { /* ignore */ }
const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } };

function build() {
  const d = document.createElement('div');
  d.id = 'dock'; d.className = 'dock hide'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Video, kept in view');
  d.innerHTML = '<div class="dock-head"><span>Video</span><span class="dock-btns">'
    + '<button type="button" class="dbtn" id="dkSize" title="Bigger or smaller">&#8645; Size</button>'
    + '<button type="button" class="dbtn" id="dkUp" title="Scroll back up to the full video">&uarr; Full video</button>'
    + '<button type="button" class="dbtn" id="dkClose" title="Hide the docked video" aria-label="Hide the docked video">&times;</button></span></div>'
    + '<canvas id="dkCv"></canvas>'
    + '<div class="dock-ctrls"><button type="button" class="dbtn" data-dk="bBack10">&laquo;</button><button type="button" class="dbtn" data-dk="bBack1">&lsaquo;</button><button type="button" class="dbtn" data-dk="bPlay" id="dkPlay">Play</button><button type="button" class="dbtn" data-dk="bFwd1">&rsaquo;</button><button type="button" class="dbtn" data-dk="bFwd10">&raquo;</button>'
    + '<input type="range" id="dkSlider" min="0" max="0" value="0" aria-label="Frame"></div>'
    + '<div class="dock-read" id="dkRead"></div>';
  document.body.appendChild(d);
  const pill = document.createElement('button');
  pill.type = 'button'; pill.id = 'dockPill'; pill.className = 'dockpill hide'; pill.innerHTML = '&#9654; Show the video here';
  document.body.appendChild(pill);
  d.querySelectorAll('[data-dk]').forEach((b) => b.addEventListener('click', () => { const t = $(b.getAttribute('data-dk')); if (t) t.click(); }));
  $('dkSlider').addEventListener('input', function () { const s = $('slider'); s.value = this.value; s.dispatchEvent(new Event('input')); });
  $('dkUp').addEventListener('click', () => $('stagewrap').scrollIntoView({ behavior: 'smooth', block: 'center' }));
  $('dkClose').addEventListener('click', () => { closed = true; store('kva-dock-off', '1'); update(); });
  $('dkSize').addEventListener('click', () => { size = (size + 1) % SIZES.length; store('kva-dock-size', String(size)); fit(); });
  pill.addEventListener('click', () => { closed = false; store('kva-dock-off', '0'); update(); });
}
function fit() { $('dock').style.width = Math.min(SIZES[size], window.innerWidth - 24) + 'px'; }

// copy the frame and the marker layer into the dock
function paint() {
  raf = 0; if (!on) return;
  const v = $('view'), o = $('ov'), c = $('dkCv');
  if (v && v.width) {
    const w = c.clientWidth || SIZES[size], h = Math.round(w * v.height / v.width), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.height = h + 'px'; }
    const ctx = c.getContext('2d'); ctx.clearRect(0, 0, c.width, c.height);
    try { ctx.drawImage(v, 0, 0, c.width, c.height); if (o && o.width) ctx.drawImage(o, 0, 0, c.width, c.height); } catch (e) { /* not ready */ }
  }
  const s = $('slider'), ds = $('dkSlider');
  if (s && ds) { if (ds.max !== s.max) ds.max = s.max; if (document.activeElement !== ds) ds.value = s.value; }
  const r = $('readout'); if (r) $('dkRead').textContent = r.textContent;
  const p = $('bPlay'); if (p) $('dkPlay').textContent = p.textContent;
  raf = requestAnimationFrame(paint);
}

let stageOut = false;
function update() {
  const loaded = $('stage') && !$('stage').classList.contains('hide');
  const want = loaded && stageOut && !(document.querySelector('#fsCard.isfull'));
  on = want && !closed;
  $('dock').classList.toggle('hide', !on);
  $('dockPill').classList.toggle('hide', !(want && closed));
  if (on) { fit(); if (!raf) raf = requestAnimationFrame(paint); }
}

function init() {
  if (!$('stagewrap')) return;
  build();
  // the dock shows once more than half of the video has scrolled up out of view
  let tick = 0;
  const check = () => { tick = 0; const r = $('stagewrap').getBoundingClientRect(); const out = r.height > 0 && r.bottom < r.height * 0.5; if (out !== stageOut) { stageOut = out; update(); } };
  window.addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(check); }, { passive: true });
  new MutationObserver(update).observe($('stage'), { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', () => { check(); if (on) fit(); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
