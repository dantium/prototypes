/* Prototype layer: module notes, footer accordions, no form submits. Not part of the shop. */
(() => {
  const notes = JSON.parse(document.getElementById('module-notes').textContent);
  document.querySelectorAll('[data-note]').forEach((row) => {
    const n = notes[row.dataset.note];
    if (!n) return;
    const [name, setup, live, change, sources] = n;
    const d = document.createElement('details');
    d.className = 'mnote' + (live && !['marks', 'c19', 'c20', 'c21'].includes(row.dataset.note) ? '' : ' warn');
    if (row.matches('.wmf-slider, [class*="wmf-text-image"]') || row.querySelector('[data-content-type="wmf-video"]')) d.classList.add('in');
    d.innerHTML = `<summary><i></i>${name}</summary><div><p>${setup}</p>${change ? `<p>${change}</p>` : ''}<p>${live ? `<a href="${live}" target="_blank" rel="noopener">See it live on wmf.com</a>` : 'No live example found'}</p>${sources ? `<p>Sources: ${sources.map(([l, u]) => `<a href="${u}" target="_blank" rel="noopener">${l}</a>`).join(', ')}</p>` : ''}</div>`;
    row.appendChild(d);
  });
  const btn = document.querySelector('.ptoggle');
  const set = (on) => {
    document.body.classList.toggle('no-notes', !on);
    btn.setAttribute('aria-pressed', on);
    btn.textContent = on ? 'Module notes on' : 'Module notes off';
  };
  set(new URLSearchParams(location.search).get('notes') !== '0');
  btn.addEventListener('click', () => set(document.body.classList.contains('no-notes')));
  document.querySelectorAll('.footer__links-items h4').forEach((h) => h.addEventListener('click', () => h.parentElement.classList.toggle('open')));
  document.querySelectorAll('form').forEach((f) => f.addEventListener('submit', (e) => e.preventDefault()));
})();
