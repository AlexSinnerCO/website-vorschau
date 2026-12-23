// Gefuehrte Anfrage. Ohne JavaScript stehen alle Fragen untereinander.
// Die zweite Frage richtet sich nach dem Anliegen. Angaben, die nicht mehr dazu passen, werden geloescht.
(function () {
  var form = document.getElementById('anfrage'); if (!form) return;
  document.documentElement.classList.add('js');
  var PASST = {"bad": ["bad"], "heizung": ["heizraum"], "tropft": ["bad", "kueche", "wohnen", "anschluss", "heizraum", "haus", "draussen"], "kalt": ["bad", "wohnen", "heizraum", "haus"], "wartung": ["anschluss", "heizraum", "haus"]};
  var alle = [].slice.call(form.querySelectorAll('.schritt')), jetzt = alle[0];
  var weiter = form.querySelector('[data-weiter]'), zurueck = form.querySelector('[data-zurueckschritt]'), stand = form.querySelector('.fortschritt'), bisher = form.querySelector('.bisher');
  var fotos = document.getElementById('fotos'), fotoliste = form.querySelector('.fotos'), haus = document.querySelector('.zeigen__haus');
  function $(id) { return document.getElementById(id); }
  function wahl(n) { return form.querySelector('input[name=' + n + ']:checked'); }
  function wert(n) { var r = wahl(n); return r ? r.value : ''; }
  function wort(n) { var r = wahl(n); return r ? r.nextElementSibling.textContent : ''; }
  // data-fuer nennt die Anliegen, zu denen ein Schritt oder Feld gehoert
  function gilt(e) { var f = e.getAttribute('data-fuer'), a = wert('anliegen'); return !f || (a ? (' ' + f + ' ').indexOf(' ' + a + ' ') >= 0 : !e.hasAttribute('data-nur')); }
  function weg() { return alle.filter(gilt); }

  function abgleichen() {
    var a = wert('anliegen'), ok = PASST[a];
    form.querySelectorAll('input[name=raum]').forEach(function (r) { var an = !ok || ok.indexOf(r.value) >= 0; r.parentNode.hidden = !an; if (!an) r.checked = false; });
    form.querySelectorAll('.schritt').forEach(function (s) { if (!gilt(s)) s.querySelectorAll('input[type=radio]').forEach(function (r) { r.checked = false; }); });
    form.querySelectorAll('.schritt [data-fuer]').forEach(function (e) { e.hidden = !gilt(e); });
    if (a === 'bewerbung' && fotoliste.children.length) { fotos.value = ''; zeigeFotos(); }
    haus.className = 'zeigen__haus' + (a ? ' zeigt-' + a : '') + (wert('raum') ? ' raum-ist-' + wert('raum') : '');
  }
  function zeige(schritt, fokus) {
    var w = weg(), i = w.indexOf(schritt); if (i < 0) { i = 0; schritt = w[0]; }
    jetzt = schritt;
    alle.forEach(function (s) { s.classList.toggle('ist-dran', s === schritt); });
    stand.textContent = 'Schritt ' + (i + 1) + ' von ' + w.length; zurueck.hidden = i === 0; weiter.textContent = i === w.length - 1 ? 'Anfrage abschließen' : 'Weiter';
    bisher.textContent = '';
    [['anliegen', 'Anliegen'], ['raum', 'Raum'], ['vorhaben', 'Vorhaben']].forEach(function (z) {
      var s = wahl(z[0]) && wahl(z[0]).closest('.schritt'); if (!s || s === schritt || w.indexOf(s) > i) return;
      var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<span></span> <u>ändern</u>'; b.firstChild.textContent = wort(z[0]); b.setAttribute('aria-label', z[1] + ': ' + wort(z[0]) + ', ändern');
      b.addEventListener('click', function () { zeige(s, true); }); bisher.appendChild(b);
    });
    if (fokus) { schritt.querySelector('legend').focus(); schritt.scrollIntoView({ block: 'nearest' }); }
  }
  function fehler(feld, text) {
    var f = feld.closest('.feld'), e = f.querySelector('.fehler');
    if (!text) { feld.removeAttribute('aria-invalid'); feld.removeAttribute('aria-describedby'); if (e) e.remove(); return false; }
    if (!e) { e = document.createElement('em'); e.className = 'fehler'; e.id = feld.id + '-fehler'; e.style.fontStyle = 'normal'; f.appendChild(e); }
    e.textContent = text; feld.setAttribute('aria-invalid', 'true'); feld.setAttribute('aria-describedby', e.id); return true;
  }
  function telefon(w) { return (w.match(/\d/g) || []).length >= 6 && /^[+0-9 ()\/.\-]+$/.test(w); }
  function mail(w) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(w); }
  function pruefe() {
    var n = $('name'), k = $('kontakt'), w = k.value.trim();
    var a = fehler(n, n.value.trim() ? '' : 'Bitte schreiben Sie Ihren Namen dazu.');
    var b = fehler(k, telefon(w) || mail(w) ? '' : w ? 'Das sieht weder nach Telefonnummer noch nach E-Mail aus.' : 'Bitte geben Sie eine Telefonnummer oder E-Mail an.');
    if (a) n.focus(); else if (b) k.focus();
    return !a && !b;
  }
  function zeigeFotos() {
    fotoliste.querySelectorAll('img').forEach(function (i) { URL.revokeObjectURL(i.src); }); fotoliste.textContent = '';
    [].slice.call(fotos.files, 0, 6).forEach(function (f, i) { if (!/^image\//.test(f.type)) return; var li = document.createElement('li'), b = document.createElement('img'); b.src = URL.createObjectURL(f); b.alt = 'Foto ' + (i + 1); li.appendChild(b); fotoliste.appendChild(li); });
  }
  // Dieser Horcher laeuft vor der allgemeinen Demo-Sperre
  window.addEventListener('submit', function (e) {
    if (e.target !== form) return;
    e.preventDefault(); e.stopImmediatePropagation(); abgleichen();
    var w = weg(), i = w.indexOf(jetzt);
    if (i < w.length - 1) { zeige(w[i + 1], true); return; }
    if (!pruefe()) return;
    var fertig = document.querySelector('.fertig'), dl = fertig.querySelector('dl'), n = fotoliste.children.length, a = wert('anliegen'); dl.textContent = '';
    // Nur Angaben auffuehren, die zum Anliegen gehoeren und gemacht wurden
    [['Anliegen', wort('anliegen') || 'noch offen'], ['Vorhaben', wort('vorhaben')], ['Wo', wort('raum')], ['Fotos', a !== 'bewerbung' && n ? n + ' ausgewählt' : ''], [a === 'bewerbung' ? 'Über mich' : 'Nachricht', $('text').value.trim()], ['Name', $('name').value.trim()], ['Erreichbar', $('kontakt').value.trim() + ($('zeit').value.trim() ? ', ' + $('zeit').value.trim() : '')]].forEach(function (z) {
      if (!z[1]) return; var t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = z[0]; d.textContent = z[1]; dl.append(t, d);
    });
    form.hidden = true; fertig.hidden = false; fertig.focus();
  }, true);
  document.querySelector('[data-korrigieren]').addEventListener('click', function () { document.querySelector('.fertig').hidden = true; form.hidden = false; zeige(alle[0], true); });
  form.addEventListener('input', function (e) { var f = e.target, w = f.value.trim(); if (f.getAttribute('aria-invalid') && (f.id === 'name' ? w : telefon(w) || mail(w))) fehler(f, ''); });
  form.addEventListener('change', abgleichen);
  zurueck.addEventListener('click', function () { var w = weg(); zeige(w[Math.max(0, w.indexOf(jetzt) - 1)], true); });
  fotos.addEventListener('change', zeigeFotos);
  // Vorauswahl aus der Adresse: nur bekannte Werte, Raum nur passend zum Anliegen
  var p = new URLSearchParams(location.search);
  function setze(n, v) { form.querySelectorAll('input[name=' + n + ']').forEach(function (r) { if (r.value === v) r.checked = true; }); }
  if (p.get('anliegen')) setze('anliegen', p.get('anliegen'));
  if (p.get('raum') && (PASST[wert('anliegen')] || []).indexOf(p.get('raum')) >= 0) setze('raum', p.get('raum'));
  abgleichen();
  var start = weg(), i = 0; while (i < 2 && start[i].querySelector('input[type=radio]:checked')) i++;
  zeige(start[i], false);
  window.addEventListener('pageshow', function (e) { if (e.persisted) { abgleichen(); zeige(jetzt, false); } });
})();
