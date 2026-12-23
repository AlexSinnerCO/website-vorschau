// Verbessert das Kontaktformular. Ohne JavaScript wird es normal abgeschickt, send.php antwortet dann mit einer eigenen Seite.
// Felder nur bei Bedarf zeigen: data-wenn="anliegen=Reparatur|Besichtigung" am umgebenden Element.
(function () {
  'use strict';
  var form = document.querySelector('[data-formular]');
  if (!form) return;
  var meldung = form.querySelector('[data-meldung]'), knopf = form.querySelector('[type=submit]'), knopftext = knopf.textContent;
  var schein = '', sendet = false, paket = null;       // paket: genau die Angaben, die gerade verschickt werden
  form.noValidate = true;
  var ERSATZ = form.getAttribute('data-ersatz') || '';
  var ANRUF = ERSATZ ? ' oder rufen Sie an: ' + ERSATZ : '';
  // Vor der Uebergabe steht fest, dass nichts verschickt wurde. Danach kann die Anfrage angekommen sein, auch wenn die Bestaetigung fehlt.
  var TEXT = {
    netz: 'Keine Verbindung. Ihre Anfrage wurde nicht gesendet, Ihre Angaben stehen noch hier. Bitte versuchen Sie es noch einmal' + ANRUF + '.',
    zeit: 'Der Server antwortet nicht. Ihre Anfrage wurde nicht gesendet, Ihre Angaben stehen noch hier. Bitte versuchen Sie es noch einmal' + ANRUF + '.',
    server: 'Der Server hat nicht wie erwartet geantwortet. Ihre Anfrage wurde nicht gesendet. Bitte versuchen Sie es später noch einmal' + ANRUF + '.',
    offen: 'Es kam keine Bestätigung zurück. Ihre Anfrage kann trotzdem schon angekommen sein. Senden Sie sie ruhig noch einmal. Kommt sie doppelt an, ist das nicht schlimm.' + (ERSATZ ? ' Oder rufen Sie an: ' + ERSATZ + '.' : ''),
    demo: 'Das ist noch ein Entwurf. Es wurde nichts gesendet.'
  };

  /* ---------- Felder nach Bedarf ---------- */
  function wert(name) { var g = form.querySelector('[name="' + name + '"]:checked') || form.querySelector('select[name="' + name + '"], input[name="' + name + '"]:not([type=radio])'); return g ? g.value : ''; }
  function anpassen() {
    form.querySelectorAll('[data-wenn]').forEach(function (b) {
      var r = b.getAttribute('data-wenn').split('='), an = r[1].split('|').indexOf(wert(r[0])) >= 0;
      b.hidden = !an;
      b.querySelectorAll('input, textarea, select').forEach(function (f) { f.disabled = !an; if (!an) fehler(f, ''); });   // Verstecktes wird nicht mitgeschickt
    });
  }

  /* ---------- Pruefen, gleiche Regeln wie in send.php ---------- */
  function mailOk(w) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(w) && w.indexOf(',') < 0; }
  function telOk(w) { return /^[+0-9 ()\/.\-]+$/.test(w) && w.replace(/\D/g, '').length >= 6; }
  function fehler(feld, text) {
    if (!feld) return;
    var h = feld.closest('.feld') || feld.parentNode, m = h.querySelector('.fehler');
    if (!text) { feld.removeAttribute('aria-invalid'); feld.removeAttribute('aria-describedby'); if (m) m.remove(); return; }
    if (!m) { m = document.createElement('em'); m.className = 'fehler'; m.id = (feld.id || feld.name) + '-fehler'; h.appendChild(m); }
    m.textContent = text; feld.setAttribute('aria-invalid', 'true'); feld.setAttribute('aria-describedby', m.id);
  }
  function feld(n) { var f = form.elements[n]; return f && f.tagName && !f.disabled ? f : null; }
  function laenge(x) { return Array.from(x.value.trim()).length; }       // zaehlt wie der Server, ein Emoji ist ein Zeichen
  function pruefen() {
    var f = {}, name = feld('name'), mail = feld('email'), tel = feld('telefon'), text = feld('nachricht'), art = wert('antwort');
    var m = mail ? mail.value.trim() : '', t = tel ? tel.value.trim() : '';
    if (name && !name.value.trim()) f.name = 'Bitte schreiben Sie Ihren Namen dazu.';
    if (art === 'email') { if (!mailOk(m)) f.email = m ? 'Diese E-Mail-Adresse sieht unvollständig aus.' : 'Für eine Antwort per E-Mail fehlt Ihre Adresse.'; }
    else if (art === 'telefon') { if (!telOk(t)) f.telefon = t ? 'Diese Telefonnummer sieht unvollständig aus.' : 'Für einen Anruf fehlt Ihre Telefonnummer.'; }
    else if (!m && !t) f.email = 'Bitte geben Sie eine E-Mail-Adresse oder Telefonnummer an.';
    else if (m && !mailOk(m)) f.email = 'Diese E-Mail-Adresse sieht unvollständig aus.';
    else if (t && !telOk(t)) f.telefon = 'Diese Telefonnummer sieht unvollständig aus.';
    if (text && text.required && text.value.trim().length < 5) f.nachricht = 'Bitte schreiben Sie kurz, worum es geht.';
    form.querySelectorAll('[data-max]').forEach(function (x) {        // nichts wird still gekuerzt
      var max = +x.getAttribute('data-max'), ist = laenge(x);
      if (!x.disabled && ist > max) f[x.name] = 'Das ist zu lang. Erlaubt sind ' + max.toLocaleString('de-DE') + ' Zeichen, es sind ' + ist.toLocaleString('de-DE') + '.';
    });
    return f;
  }
  function zeigen(f) {
    var erstes = null;
    form.querySelectorAll('.feld input, .feld textarea, .feld select').forEach(function (x) { if (x.disabled) return; fehler(x, f[x.name] || ''); if (f[x.name] && !erstes) erstes = x; });
    if (erstes) erstes.focus();
    return !!erstes;
  }
  function sagen(text, art) { meldung.textContent = text; meldung.setAttribute('data-art', art || ''); }

  /* ---------- Senden ---------- */
  function aufnehmen() { var p = []; new FormData(form).forEach(function (w, n) { p.push([n, w]); }); return p; }
  // Waehrend des Versands bleiben die Felder lesbar, aber fest. Sonst gingen spaete Aenderungen verloren
  function sperren(an) {
    form.querySelectorAll('.feld input, .feld textarea').forEach(function (x) { x.readOnly = an; });
    form.querySelectorAll('fieldset').forEach(function (x) { x.inert = an; });
    form.classList.toggle('sendet', an);
    if (an) { form.setAttribute('aria-busy', 'true'); knopf.setAttribute('aria-disabled', 'true'); } else { form.removeAttribute('aria-busy'); knopf.removeAttribute('aria-disabled'); }
  }
  function schicken(versuch) {
    var daten = new FormData(), abbruch = window.AbortController ? new AbortController() : null, uebergeben = !!schein;
    paket.forEach(function (x) { daten.append(x[0], x[1]); });
    if (schein) daten.append('schein', schein);
    var uhr = setTimeout(function () { if (abbruch) abbruch.abort(); }, 20000);
    return fetch(form.action, { method: 'POST', body: daten, headers: { Accept: 'application/json' }, signal: abbruch ? abbruch.signal : undefined })
      .then(function (r) { return r.json().catch(function (e) { throw e && e.name === 'AbortError' ? e : new Error('antwort'); }); })
      .then(function (a) {
        clearTimeout(uhr);
        if (a.code === 'bestaetigen') {
          schein = a.schein;
          if (!a.rueckfrage && versuch < 3) return schicken(versuch + 1);      // unsichtbarer zweiter Schritt, ein dritter nur bei abgelaufenem Schein
          sagen(a.meldung, 'frage'); knopf.textContent = 'Ja, Anfrage senden'; return;
        }
        if (a.ok) { fertig(a.meldung); return; }
        if (a.fehler && zeigen(a.fehler)) { sagen('', ''); return; }
        sagen(a.meldung, 'fehler');
      })
      .catch(function (e) { clearTimeout(uhr); sagen(uebergeben ? TEXT.offen : e && e.name === 'AbortError' ? TEXT.zeit : e && e.message === 'antwort' ? TEXT.server : TEXT.netz, 'fehler'); });
  }
  function quittung() {        // zeigt, was wirklich verschickt wurde
    var h = document.createElement('div'), l = document.createElement('dl'), T = { anliegen: 'Anliegen', adresse: 'Website', name: 'Name', betrieb: 'Betrieb', email: 'E-Mail', telefon: 'Telefon', zeit: 'Passt gut', nachricht: 'Nachricht' };
    h.className = 'quittung'; h.innerHTML = '<h2>Das haben Sie geschickt</h2>';
    paket.forEach(function (x) { if (!T[x[0]] || !String(x[1]).trim()) return; var a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = T[x[0]]; b.textContent = x[1]; l.appendChild(a); l.appendChild(b); });
    h.appendChild(l); meldung.after(h);
  }
  function fertig(text) {
    schein = '';
    if (JSON.stringify(aufnehmen()) !== JSON.stringify(paket)) { sagen(text + ' Was Sie danach noch geändert haben, war nicht dabei. Es steht weiter im Formular.', 'ok'); return; }
    quittung(); form.reset(); anpassen(); sagen(text, 'ok');
    form.classList.add('ist-gesendet'); meldung.setAttribute('tabindex', '-1'); meldung.focus();
    if (meldung.getBoundingClientRect().top < 90) meldung.scrollIntoView({ block: 'center' });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sendet) return;
    sagen('', '');
    if (zeigen(pruefen())) return;
    if (form.hasAttribute('data-entwurf')) { sagen(TEXT.demo, 'frage'); return; }     // setzt der Generator, solange die Website nicht freigegeben ist
    if (navigator.onLine === false) { sagen(TEXT.netz, 'fehler'); return; }
    sendet = true; paket = aufnehmen(); knopf.textContent = 'Wird gesendet …'; sperren(true);      // Knopf nicht disabled, sonst geht der Tastaturfokus verloren
    schicken(1).then(function () { sendet = false; sperren(false); if (knopf.textContent === 'Wird gesendet …') knopf.textContent = knopftext; });
  });
  form.addEventListener('input', function (e) {
    if (sendet) return;
    schein = ''; if (knopf.textContent === 'Ja, Anfrage senden') knopf.textContent = knopftext;       // geaenderte Angaben brauchen einen neuen Schein
    var offen = pruefen();
    form.querySelectorAll('[aria-invalid]').forEach(function (f) { if (!offen[f.name]) fehler(f, ''); });      // auch der Hinweis am Nachbarfeld verschwindet
  });
  // Zaehler erscheint erst, wenn es eng wird
  form.querySelectorAll('textarea[data-max]').forEach(function (x) {
    var max = +x.getAttribute('data-max'), z = document.createElement('span'); z.className = 'zaehler'; z.hidden = true; x.after(z);
    x.addEventListener('input', function () { var rest = max - laenge(x); z.hidden = rest > max / 10; z.textContent = rest < 0 ? (-rest).toLocaleString('de-DE') + ' Zeichen zu viel' : 'Noch ' + rest.toLocaleString('de-DE') + ' Zeichen'; });
  });
  form.addEventListener('change', anpassen);
  window.addEventListener('pageshow', anpassen);       // nach „Zurueck“ im Browser

  /* ---------- Vorauswahl aus der Adresse, zum Beispiel kontakt.html?anliegen=Reparatur. Nur vorhandene Werte ---------- */
  var art = window.performance && performance.getEntriesByType ? (performance.getEntriesByType('navigation')[0] || {}).type : '';
  var p = art === 'back_forward' ? null : new URLSearchParams(location.search).get('anliegen');      // nach „Zurueck“ gilt, was der Besucher gewaehlt hatte
  if (p) form.querySelectorAll('input[name=anliegen]').forEach(function (r) { if (r.value === p) r.checked = true; });
  if (p) form.querySelectorAll('select[name=anliegen] option').forEach(function (o) { if (o.value === p) o.selected = true; });
  anpassen();
})();
