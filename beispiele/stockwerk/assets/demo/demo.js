// Beispielprojekt: Anrufen, Schreiben und Absenden sind bewusst ohne Wirkung. Es verlassen keine Daten den Browser.
(function () {
  // Eingebettet in die Vorschau: Die Kennzeichnung steht dort schon in der Fensterleiste
  if (window.self !== window.top) document.documentElement.classList.add('im-fenster');
  var dialog = document.createElement('dialog');
  dialog.className = 'demo-dialog';
  dialog.setAttribute('aria-labelledby', 'demo-titel');
  dialog.innerHTML = '<form method="dialog"><p><strong id="demo-titel">Nur ein Beispiel</strong>Hier wird nichts gesendet und niemand angerufen. Der Betrieb ist erfunden, die Website hat Sinner Webdesign gebaut.</p><button>Verstanden</button></form>';
  document.body.appendChild(dialog);
  function zeigen(e) { if (!dialog.showModal) return; e.preventDefault(); e.stopImmediatePropagation(); dialog.showModal(); }
  // Zurueck zu der Seite, von der man kam. Erlaubt sind nur die eigene Startseite, Leistungen und Beispiele im selben Ordner, sonst gilt der feste Link
  var z = document.querySelector('[data-zurueck]');
  if (z) try {
    var fest = z.href.replace(/index\.html$/, ''), erlaubt = /^(index|beispiele|leistungen|ueber-mich)?(\.html)?$/;
    var gut = function (a) { return typeof a === 'string' && a.indexOf(fest) === 0 && erlaubt.test(a.slice(fest.length).split(/[?#]/)[0]); };
    var her = document.referrer; if (gut(her)) sessionStorage.setItem('zurueck', her.split(/[?#]/)[0].slice(fest.length));
    var ziel = sessionStorage.getItem('zurueck'); if (ziel !== null && erlaubt.test(ziel)) z.href = fest + (ziel || 'index.html');
  } catch (e) { /* ohne Speicher bleibt der feste Link */ }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-demo]')) zeigen(e); }, true);
  document.addEventListener('submit', function (e) { if (!dialog.contains(e.target)) zeigen(e); }, true);
})();
