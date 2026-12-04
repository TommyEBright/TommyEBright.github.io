// Shared by every analysis tool in the suite (Force, Kinematic, EMG, COP, Projectile).
//  1. Back / Next buttons under the step tabs, stepping through the numbered tabs, so every tool moves the same way.
//  2. A Cite button for tools that don't have their own.
(function () {
  // Back / Next beside the status line for tools that number their tabs ("1 · Setup", "2. Points"...). EMG has its own.
  function stepNav() {
    const list = document.querySelector('.tabs[role=tablist]');
    if (!list || document.getElementById('stepNext') || document.getElementById('suiteNext')) return;
    const tabs = () => [...list.querySelectorAll('.tab[data-t]')].filter((b) => /^\s*\d/.test(b.textContent));
    const cur = () => tabs().findIndex((b) => b.getAttribute('aria-selected') === 'true');
    const mk = (id, cls, txt) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'btn small ' + cls + ' suitenav'; b.innerHTML = txt; return b; };
    const back = mk('suiteBack', 'ghost', '&lsaquo; Back'), next = mk('suiteNext', 'accent', 'Next &rsaquo;');
    const row = document.createElement('div'); row.className = 'suitenavrow'; row.appendChild(back); row.appendChild(next);
    list.parentNode.insertBefore(row, list.nextSibling);
    const label = (b) => b.textContent.replace(/^\s*\d+\s*[.·]\s*/, '').replace(/\s*\(.*$/, '').trim();
    const update = () => {
      const T = tabs(), j = cur();
      back.classList.toggle('hidden', j <= 0); next.classList.toggle('hidden', j < 0 || j >= T.length - 1);
      if (j > 0) back.innerHTML = '&lsaquo; Back: ' + label(T[j - 1]);
      if (j >= 0 && j < T.length - 1) next.innerHTML = 'Next: ' + label(T[j + 1]) + ' &rsaquo;';
    };
    const go = (d) => { const T = tabs(), j = cur(), k = j + d; if (j >= 0 && k >= 0 && k < T.length) { T[k].click(); T[k].scrollIntoView({ block: 'nearest' }); } };
    back.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
    new MutationObserver(update).observe(list, { subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
    update();
  }
  // A "Cite" button and dialog for tools that don't have their own (set <meta name="suite-tool" content="Name|url">).
  function cite() {
    const meta = document.querySelector('meta[name=suite-tool]'); if (!meta || document.getElementById('citeBtn')) return;
    const [name, url] = meta.content.split('|'), yr = '2026';
    const ver = () => ((document.getElementById('ver') || {}).textContent || '').replace(/[^\d.]/g, '').split('.').slice(0, 2).join('.') || '1.0';
    const btn = document.createElement('button'); btn.className = 'btn light'; btn.id = 'citeBtn'; btn.type = 'button'; btn.innerHTML = '&#10077; Cite';
    const acts = document.querySelector('.top .actions, .top .modes'); if (!acts) return;
    const inst = document.getElementById('installBtn'); acts.insertBefore(btn, inst && inst.parentNode === acts ? inst : null);
    const d = document.createElement('dialog'); d.className = 'suitedlg'; d.setAttribute('aria-label', 'Cite ' + name);
    document.body.appendChild(d);
    btn.addEventListener('click', () => {
      const v = ver(), today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), key = name.toLowerCase().replace(/\W+/g, '_');
      const R = { 'APA 7th': 'Bright, T. E. (' + yr + '). ' + name + ' (Version ' + v + ') [Computer software]. Plymouth Marjon University. ' + url,
        Harvard: 'Bright, T.E. (' + yr + ') ' + name + ' (Version ' + v + ') [Computer program]. Plymouth Marjon University. Available at: ' + url + ' (Accessed: ' + today + ').',
        BibTeX: '@software{bright_' + key + '_' + yr + ',\n  author = {Bright, Thomas E.},\n  title = {' + name + '},\n  version = {' + v + '},\n  year = {' + yr + '},\n  publisher = {Plymouth Marjon University},\n  url = {' + url + '}\n}' };
      d.innerHTML = '<div class="sd-head"><h2>&#10077; Cite ' + name + '</h2><button type="button" class="btn small ghost" data-x>Close</button></div><p class="muted">If you use ' + name + ' in a lab report, dissertation, paper or presentation, please cite it.</p>'
        + Object.entries(R).map(([k, t], j) => '<h3>' + k + '</h3><pre id="sdc' + j + '"></pre><button type="button" class="btn small" data-c="sdc' + j + '">Copy</button>').join('');
      Object.values(R).forEach((t, j) => { d.querySelector('#sdc' + j).textContent = t; });
      d.querySelector('[data-x]').onclick = () => d.close();
      d.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { navigator.clipboard.writeText(d.querySelector('#' + b.dataset.c).textContent).then(() => { b.textContent = 'Copied'; }, () => {}); }; });
      d.showModal();
    });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  }

  const css = document.createElement('style');
  css.textContent = '.suitenavrow{display:flex;justify-content:space-between;gap:.5rem;padding:.45rem .9rem;border-bottom:1px solid #dde3e8;background:#fff}.suitenav.hidden{visibility:hidden}.suitedlg{max-width:min(680px,94vw);border:1px solid #cbd5e1;border-radius:.7rem;padding:1rem 1.2rem}.suitedlg::backdrop{background:rgba(15,23,42,.45)}.suitedlg pre{white-space:pre-wrap;background:#f4f6f8;padding:.5rem .6rem;border-radius:.4rem;font-size:.85rem}.suitedlg h3{margin:.8rem 0 .3rem;font-size:.95rem}.sd-head{display:flex;justify-content:space-between;align-items:center;gap:1rem}.sd-head h2{margin:0;font-size:1.1rem}';
  document.head.appendChild(css);
  const boot = () => { stepNav(); cite(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.Suite = {};
})();
