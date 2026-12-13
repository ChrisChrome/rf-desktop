// Adds the two-button bar (Installer / Codeplug Editor) at the top of every page.
(function () {
  var items = [['Installer', '/flash/'], ['Codeplug Editor', '/codeplug/']];
  var bar = document.createElement('nav');
  bar.id = 'rf-app-bar';
  bar.setAttribute('aria-label', 'App');
  items.forEach(function (it) {
    var a = document.createElement('a');
    a.href = it[1];
    a.textContent = it[0];
    var here = location.pathname.indexOf(it[1]) === 0;
    a.className = 'btn' + (here ? ' btn-primary' : '');
    if (here) a.setAttribute('aria-current', 'page');
    bar.appendChild(a);
  });
  document.body.insertBefore(bar, document.body.firstChild);
})();
