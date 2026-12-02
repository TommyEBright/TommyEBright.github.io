// Shared by every tool and the lab page: the "Feedback" button and the visit counter.
// Each stays off until its setting below is filled in.
(() => {
  const FORM = '';    // Microsoft Forms share link
  const COUNTER = 'tommybright'; // GoatCounter code (the "xxx" in xxx.goatcounter.com)

  if (COUNTER) {
    const s = document.createElement('script');
    s.async = true; s.src = 'https://gc.zgo.at/count.js';
    s.dataset.goatcounter = 'https://' + COUNTER + '.goatcounter.com/count';
    document.head.appendChild(s);
  }

  if (FORM) {
    const css = document.createElement('style');
    css.textContent = '.fb-btn{position:fixed;right:14px;bottom:14px;z-index:9999;background:#0f172a;color:#fff;font:600 14px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;padding:.55rem .95rem;border-radius:999px;text-decoration:none;box-shadow:0 2px 10px rgba(15,23,42,.25)}.fb-btn:hover{background:#1e3a8a}@media print{.fb-btn{display:none}}';
    document.head.appendChild(css);
    const a = document.createElement('a');
    a.href = FORM; a.target = '_blank'; a.rel = 'noopener'; a.className = 'fb-btn';
    a.textContent = '\u{1F4AC} Feedback'; a.title = 'Tell us what helped and what could be better (anonymous)';
    document.body.appendChild(a);
  }
})();
