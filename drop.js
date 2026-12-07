// Drag and drop for the analysis tools: drop files anywhere on the page and each one goes to the file box that accepts it
// (data files to "Add files", .json to "Open project", videos to "Add videos"), exactly as if it had been chosen there.
(() => {
  const SKIP = ['sesRelink', 'setLoad'];
  const ext = (f) => (f.name.match(/\.[^.]+$/) || [''])[0].toLowerCase();
  const fits = (inp, f) => (inp.accept || '').split(',').map((s) => s.trim().toLowerCase()).some((a) => a && (a[0] === '.' ? a === ext(f) : a.endsWith('/*') ? (f.type || '').startsWith(a.slice(0, -1)) : a === f.type));
  const box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;inset:10px;z-index:9999;display:none;align-items:center;justify-content:center;border:3px dashed #1d4ed8;border-radius:16px;background:rgba(239,246,255,.92);font:700 1.4rem system-ui,sans-serif;color:#1d4ed8;pointer-events:none;text-align:center;padding:1rem';
  box.textContent = 'Drop your files to load them';
  const toast = (msg) => { box.textContent = msg; box.style.display = 'flex'; clearTimeout(toast.t); toast.t = setTimeout(() => { box.style.display = 'none'; box.textContent = 'Drop your files to load them'; }, 2600); };
  let depth = 0;
  const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(box));
  document.addEventListener('dragenter', (e) => { if (!hasFiles(e)) return; depth++; box.style.display = 'flex'; });
  document.addEventListener('dragleave', (e) => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) box.style.display = 'none'; });
  document.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
  document.addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); depth = 0; box.style.display = 'none';
    const inputs = Array.from(document.querySelectorAll('input[type=file]')).filter((i) => !SKIP.includes(i.id) && !i.disabled);
    const groups = new Map(), missed = [];
    Array.from(e.dataTransfer.files).forEach((f) => {
      const inp = inputs.find((i) => fits(i, f));
      if (!inp) { missed.push(f.name); return; }
      if (!groups.has(inp)) groups.set(inp, []);
      if (inp.multiple || !groups.get(inp).length) groups.get(inp).push(f);
    });
    groups.forEach((fs, inp) => { const dt = new DataTransfer(); fs.forEach((f) => dt.items.add(f)); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); });
    if (missed.length) toast(groups.size ? 'Loaded the rest, but this page can’t open ' + missed.join(', ') : 'This page can’t open ' + missed.join(', ') + ' here. Use the buttons to choose the file instead.');
  });
})();
