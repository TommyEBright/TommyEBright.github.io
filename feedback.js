// "Feedback" button shown on every tool and the lab page. It stays hidden until FORM holds the Microsoft Forms link.
(() => {
  const FORM = '';
  if (!FORM) return;
  const css = document.createElement('style');
  css.textContent = '.fb-btn{position:fixed;right:14px;bottom:14px;z-index:9999;background:#0f172a;color:#fff;font:600 14px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;padding:.55rem .95rem;border-radius:999px;text-decoration:none;box-shadow:0 2px 10px rgba(15,23,42,.25)}.fb-btn:hover{background:#1e3a8a}@media print{.fb-btn{display:none}}';
  document.head.appendChild(css);
  const a = document.createElement('a');
  a.href = FORM; a.target = '_blank'; a.rel = 'noopener'; a.className = 'fb-btn';
  a.textContent = '\u{1F4AC} Feedback'; a.title = 'Tell us what helped and what could be better (anonymous)';
  document.body.appendChild(a);
})();
