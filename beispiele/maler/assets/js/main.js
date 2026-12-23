/* Malerbetrieb Kötter: Menü, Vorher-nachher-Regler, Anfragezettel. Farbwahl und Vorschau laufen ohne JavaScript über CSS. */
(function () {
  'use strict';
  /* Menü auf dem Handy */
  var knopf = document.querySelector('.menue-knopf'), nav = document.getElementById('hauptmenue');
  function menue(offen) { nav.classList.toggle('offen', offen); knopf.setAttribute('aria-expanded', offen); knopf.setAttribute('aria-label', offen ? 'Menü schließen' : 'Menü öffnen'); }
  if (knopf && nav) {
    knopf.addEventListener('click', function () { menue(!nav.classList.contains('offen')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) menue(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('offen')) { menue(false); knopf.focus(); } });
  }
  /* Vorher-nachher-Regler */
  document.querySelectorAll('.vn').forEach(function (box) {
    var regler = box.querySelector('.vn__regler'); if (!regler) return;
    var setzen = function () { box.style.setProperty('--pos', regler.value + '%'); };
    regler.addEventListener('input', setzen); window.addEventListener('pageshow', setzen); setzen();
  });
  /* Anfrage und Bewerbung */
  var form = document.querySelector('[data-zettel]'); if (!form) return;
  var zettel = document.querySelector('.zettel'), p = new URLSearchParams(location.search);
  function sichtbar(e) { return e.offsetParent !== null; }
  if (form.classList.contains('auftrag')) {
    form.querySelectorAll('[name=was]').forEach(function (r) { if (r.value === p.get('was')) r.checked = true; });
    form.querySelectorAll('[data-ton]').forEach(function (r) { if (r.getAttribute('data-ton') === p.get('farbe')) { r.checked = true; form.querySelector('[value=raeume]').checked = true; } });
  }
  function fehler(feld, text) {
    var f = feld.closest('.feld'), e = f.querySelector('.fehler');
    if (!text) { feld.removeAttribute('aria-invalid'); feld.removeAttribute('aria-describedby'); if (e) e.remove(); return false; }
    if (!e) { e = document.createElement('em'); e.className = 'fehler'; e.id = feld.id + '-fehler'; f.appendChild(e); }
    e.textContent = text; feld.setAttribute('aria-invalid', 'true'); feld.setAttribute('aria-describedby', e.id); return true;
  }
  function kontaktOk(w) { return ((w.match(/\d/g) || []).length >= 6 && /^[+0-9 ()\/.\-]+$/.test(w)) || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(w); }
  form.noValidate = true;
  form.addEventListener('input', function (e) { var f = e.target, w = f.value.trim(); if (f.getAttribute('aria-invalid') && (f.id === 'k-name' ? w : kontaktOk(w))) fehler(f, ''); });
  // Dieser Horcher laeuft vor der allgemeinen Demo-Sperre
  window.addEventListener('submit', function (e) {
    if (e.target !== form) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var n = form.querySelector('#k-name'), k = form.querySelector('#k-kontakt'), w = k.value.trim();
    var a = fehler(n, n.value.trim() ? '' : 'Bitte schreiben Sie Ihren Namen dazu.'), b = fehler(k, kontaktOk(w) ? '' : w ? 'Das sieht weder nach Telefonnummer noch nach E-Mail aus.' : 'Bitte geben Sie eine Telefonnummer oder E-Mail an.');
    if (a || b) { (a ? n : k).focus(); return; }
    var z = [], fotos = form.querySelector('#k-fotos');
    // Nur auffuehren, was gerade zu sehen und ausgefuellt ist
    form.querySelectorAll('fieldset').forEach(function (f) { var r = f.querySelector('input:checked'); if (r && sichtbar(f)) z.push([{ was: 'Neu werden soll', umfang: 'Umfang', wand: 'Fassade', farbe: 'Farbe', zeit: 'Beginn', stelle: 'Stelle' }[r.name], r.parentNode.textContent.trim()]); });
    if (fotos && fotos.files.length) z.push(['Fotos', fotos.files.length + ' ausgewählt']);
    form.querySelectorAll('[data-name]').forEach(function (f) { if (f.value.trim()) z.push([f.getAttribute('data-name'), f.value.trim()]); });
    zettel.innerHTML = '<h2>So käme es im Betrieb an</h2><dl></dl><p><strong>Beispielprojekt: Es wurde nichts gesendet und nichts gespeichert.</strong></p><button type="button" class="knopf knopf--blau">Angaben ändern</button>';
    z.forEach(function (x) { var t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = x[0]; d.textContent = x[1]; zettel.querySelector('dl').append(t, d); });
    zettel.querySelector('button').addEventListener('click', function () { zettel.hidden = true; form.hidden = false; form.querySelector('input:not([tabindex])').focus(); });
    form.hidden = true; zettel.hidden = false; zettel.focus(); zettel.scrollIntoView({ block: 'center' });
  }, true);
})();
