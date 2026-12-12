(function () {
  var nav = document.querySelector('.sidebar');
  if (!nav) return;

  var btn = document.createElement('button');
  btn.className = 'menu-toggle';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Menu');
  btn.textContent = '☰';

  var overlay = document.createElement('div');
  overlay.className = 'menu-overlay';

  document.body.appendChild(btn);
  document.body.appendChild(overlay);

  function toggle(open) {
    nav.classList.toggle('open', open);
    overlay.classList.toggle('show', open);
  }

  btn.addEventListener('click', function () { toggle(!nav.classList.contains('open')); });
  overlay.addEventListener('click', function () { toggle(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(false); });
})();