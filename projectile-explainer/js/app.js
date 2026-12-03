// Release to Landing: the page shell. One list of steps; each has a title, a body (HTML for the right-hand card),
// a quick check, and a figure drawn on the canvas.
import { hidpi } from './plot.js?v=1.0.0';
import { EXPLAIN } from './explain.js?v=1.0.0';

const $ = (id) => document.getElementById(id);
const S = { k: 0, seen: {} };
const app = { $, redraw, render, go: (k) => go(k), S };
EXPLAIN.init(app);
const steps = () => EXPLAIN.steps();
const cur = () => steps()[S.k];

function render() {
  const st = steps(), s = st[S.k];
  $('progress').innerHTML = st.map((x, i) => '<button type="button" data-s="' + i + '" class="' + (i === S.k ? 'cur' : S.seen[i] ? 'done' : '') + '">' + (i + 1) + '. ' + (x.short || x.title) + '</button>').join('');
  $('stepTitle').textContent = (S.k + 1) + '. ' + s.title;
  $('stepCount').textContent = 'Step ' + (S.k + 1) + ' of ' + st.length;
  $('viewTitle').textContent = s.figTitle ? s.figTitle() : s.title;
  $('viewHint').textContent = s.hint ? s.hint() : '';
  $('viewTools').innerHTML = s.tools ? s.tools() : '';
  $('stepBody').innerHTML = s.body() + (s.q ? quiz(s.q) : '');
  $('back').disabled = S.k === 0;
  $('next').disabled = S.k === st.length - 1;
  S.seen[S.k] = true;
  wireQuiz(s);
  if (s.wire) s.wire();
  redraw();
  try { history.replaceState(null, '', '#' + (S.k + 1)); } catch (e) { /* ignore */ }
}
function quiz(q) { return '<div class="quiz" data-q><p class="q">Quick check: ' + q.q + '</p><div class="opts">' + q.o.map((o, j) => '<button type="button" data-o="' + j + '">' + o + '</button>').join('') + '</div><p class="fb" hidden></p></div>'; }
function wireQuiz(s) {
  document.querySelectorAll('[data-q] [data-o]').forEach((b) => b.addEventListener('click', () => {
    const k = +b.getAttribute('data-o'), box = b.closest('[data-q]'), fb = box.querySelector('.fb');
    box.querySelectorAll('[data-o]').forEach((x) => x.classList.remove('right', 'wrong'));
    b.classList.add(k === s.q.a ? 'right' : 'wrong'); fb.hidden = false;
    fb.innerHTML = (k === s.q.a ? '<strong style="color:var(--good)">Yes.</strong> ' : '<strong style="color:var(--bad)">Not quite.</strong> ') + s.q.why;
  }));
}
let raf = 0;
function redraw() {
  const s = cur(); cancelAnimationFrame(raf);
  const frame = (ts) => { const { ctx, w, h } = hidpi($('cv')); if (s.draw) s.draw(ctx, w, h, ts); if (s.animate && s.animate()) raf = requestAnimationFrame(frame); };
  raf = requestAnimationFrame(frame);
}
function go(k) { if (k < 0 || k >= steps().length) return; if (cur().leave) cur().leave(); S.k = k; if (cur().enter) cur().enter(); render(); window.scrollTo({ top: Math.min(window.scrollY, $('progress').offsetTop - 8), behavior: 'smooth' }); }

$('progress').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) go(+b.dataset.s); });
$('back').addEventListener('click', () => go(S.k - 1));
$('next').addEventListener('click', () => go(S.k + 1));
window.addEventListener('resize', () => redraw());

(function start() {
  const m = /^#(\d+)$/.exec(location.hash);
  if (m) S.k = Math.max(0, Math.min(steps().length - 1, +m[1] - 1));
  if (cur().enter) cur().enter();
  render();
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
