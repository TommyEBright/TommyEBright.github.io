// Shared by every tool and the lab page: the "Feedback" button (with a QR code for class) and the visit counter.
// Each stays off until its setting below is filled in.
(() => {
  const FORM = 'https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=zvgbpOZMq0Oajn1mQwRzvj_jllaF3zJJgTbBBq1JqoBUOTlBSDBHREpVT0FMREhEUExJMllaRU9KTi4u'; // Microsoft Forms share link
  const QR = '/img/feedback-qr.svg';  // QR code of FORM (remake it if the link changes)
  const COUNTER = 'tommybright'; // GoatCounter code (the "xxx" in xxx.goatcounter.com)

  // Only the biomechanics pages are counted: not the Physiology or Professional & Research Skills pages, or any page
  // that opts out with <body data-no-count>.
  const notBiomech = /(physiology|research-skills)/i.test(location.pathname);
  if (COUNTER && !notBiomech && !(document.body && document.body.hasAttribute('data-no-count'))) {
    const s = document.createElement('script');
    s.async = true; s.src = 'https://gc.zgo.at/count.js';
    s.dataset.goatcounter = 'https://' + COUNTER + '.goatcounter.com/count';
    document.head.appendChild(s);
  }

  // The Feedback button belongs to the biomechanics tools only: not on the Physiology or Professional & Research Skills
  // pages (or any page that opts out with <body data-no-feedback>).
  const notMine = notBiomech || (document.body && document.body.hasAttribute('data-no-feedback'));
  if (!FORM || notMine) return;
  const font = 'system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  const css = document.createElement('style');
  css.textContent =
    '.fb-btn{position:fixed;right:14px;bottom:14px;z-index:9998;background:#0f172a;color:#fff;font:600 14px ' + font + ';padding:.55rem .95rem;border:0;border-radius:999px;cursor:pointer;box-shadow:0 2px 10px rgba(15,23,42,.25)}' +
    '.fb-btn:hover{background:#1e3a8a}' +
    '.fb-ov{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.7);display:flex;align-items:center;justify-content:center;padding:1rem}' +
    '.fb-box{background:#fff;color:#0f172a;border-radius:.9rem;padding:1.3rem 1.5rem;text-align:center;font:16px ' + font + ';max-width:94vw;max-height:94vh;overflow:auto}' +
    '.fb-box h2{margin:0 0 .2rem;font-size:1.35rem}.fb-box p{margin:.3rem 0;color:#475569}' +
    '.fb-box img{display:block;width:min(56vh,80vw);height:auto;margin:.8rem auto;image-rendering:pixelated}' +
    '.fb-row{display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;margin-top:.6rem}' +
    '.fb-row a,.fb-row button{font:600 15px ' + font + ';padding:.55rem 1rem;border-radius:.5rem;cursor:pointer;text-decoration:none}' +
    '.fb-row a{background:#1d4ed8;color:#fff;border:1px solid #1d4ed8}.fb-row button{background:#fff;color:#1e3a8a;border:1px solid #b6c2cf}' +
    '@media print{.fb-btn,.fb-ov{display:none}}';
  document.head.appendChild(css);

  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'fb-btn'; btn.textContent = '\u{1F4AC} Feedback';
  btn.title = 'Give feedback (anonymous). Shows a QR code for the class.';
  document.body.appendChild(btn);

  let ov = null;
  const close = () => { if (ov) { ov.remove(); ov = null; } };
  btn.addEventListener('click', () => {
    ov = document.createElement('div'); ov.className = 'fb-ov';
    ov.innerHTML = '<div class="fb-box" role="dialog" aria-modal="true" aria-label="Feedback">'
      + '<h2>Tell us what you think</h2><p>Scan with your phone camera. It takes 2 minutes and is anonymous.</p>'
      + '<img src="' + QR + '" alt="QR code for the feedback form">'
      + '<div class="fb-row"><a href="' + FORM + '" target="_blank" rel="noopener">Open the form here</a><button type="button">Close</button></div></div>';
    ov.addEventListener('click', (e) => { if (e.target === ov || e.target.tagName === 'BUTTON') close(); });
    document.body.appendChild(ov);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
})();
