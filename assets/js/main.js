// Verbessert nur. Inhalte, Navigation und Formular funktionieren auch ohne JavaScript.
(function () {
  'use strict';
  var $ = function (s, w) { return (w || document).querySelector(s); }, $$ = function (s, w) { return Array.prototype.slice.call((w || document).querySelectorAll(s)); };
  var ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Menue am Handy
  var menue = $('.menue');
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menue.open) { menue.open = false; $('summary', menue).focus(); } });
  document.addEventListener('click', function (e) { if (menue.open && !menue.contains(e.target)) menue.open = false; });

  // Der Anfrageknopf im Kopf erscheint erst, wenn der grosse Knopf aus dem Bild ist
  var haupt = $('[data-haupt]'), kopf = $('.kopf');
  if (haupt && 'IntersectionObserver' in window)   // nur am Handy, siehe style.css
    new IntersectionObserver(function (e) { kopf.classList.toggle('kopf--ohne', e[0].isIntersecting); }, { rootMargin: '-70px 0px 0px 0px' }).observe(haupt);

  // Feine Linie unter dem Kopf, sobald gescrollt wurde
  var linie = function () { kopf.classList.toggle('kopf--rollt', window.scrollY > 8); };
  window.addEventListener('scroll', linie, { passive: true }); linie();

  // Startseite: Schnittkante zwischen Plan und Website. Ziehen, tippen, Pfeiltasten oder die Woerter der Masskette
  var zug = $('[data-zug]');
  if (zug) {
    var flaeche = $('.fenster__bild', zug), regler = $('.regler', zug), schmal = window.matchMedia('(max-width: 47.99em)'), x = 65, lauf = 0, beruehrt = false, griff = null;
    var start = function () { return schmal.matches ? 38 : 65; };        // die Kante geht genau durch den First des Hauses
    var setze = function (v) {
      x = Math.min(100, Math.max(0, v)); var b = flaeche.clientWidth, k = x / 100 * b;
      var links = schmal.matches ? 124 : 152, rechts = schmal.matches ? 100 : 112;
      zug.classList.toggle('am-rand', k < links - 1 || k > b - rechts + 1);        // die Woerter bleiben lesbar stehen, der Strich dazwischen nur, solange er zur Kante passt
      zug.style.setProperty('--x', x + '%'); regler.value = Math.round(x);
      regler.setAttribute('aria-valuetext', Math.round(x) + ' Prozent Plan, ' + (100 - Math.round(x)) + ' Prozent Website');
    };
    var halt = function () { cancelAnimationFrame(lauf); };
    var fahre = function (bis, dauer) {
      halt(); if (ruhig) { setze(bis); return; }
      var von = x, t0 = null, schritt = function (t) { if (t0 === null) t0 = t; var k = Math.min(1, (t - t0) / dauer); setze(von + (bis - von) * (1 - Math.pow(1 - k, 3))); if (k < 1) lauf = requestAnimationFrame(schritt); };
      lauf = requestAnimationFrame(schritt);
    };
    var zeiger = function (e) { var r = flaeche.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; };
    regler.addEventListener('input', function () { halt(); beruehrt = true; setze(+regler.value); });
    flaeche.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      halt(); beruehrt = true; griff = { x: e.clientX, y: e.clientY, zieht: e.pointerType === 'mouse' };
      flaeche.setPointerCapture(e.pointerId); if (griff.zieht) { e.preventDefault(); setze(zeiger(e)); }
    });
    flaeche.addEventListener('pointermove', function (e) {
      if (!griff) return;
      if (!griff.zieht) griff.zieht = Math.abs(e.clientX - griff.x) > 8 && Math.abs(e.clientX - griff.x) > Math.abs(e.clientY - griff.y);      // senkrechtes Wischen scrollt nur die Seite
      if (griff.zieht) setze(zeiger(e));
    });
    flaeche.addEventListener('pointerup', function (e) { if (griff && !griff.zieht && Math.abs(e.clientX - griff.x) < 8 && Math.abs(e.clientY - griff.y) < 8) fahre(zeiger(e), 500); griff = null; });
    flaeche.addEventListener('pointercancel', function () { griff = null; });
    $$('[data-ziel]', zug).forEach(function (k) { k.addEventListener('click', function () { beruehrt = true; fahre(Math.round(x) === +k.dataset.ziel ? start() : +k.dataset.ziel, 700); }); });
    var drehen = function () { if (!beruehrt) { halt(); setze(start()); } };
    if (schmal.addEventListener) schmal.addEventListener('change', drehen); else schmal.addListener(drehen);
    setze(start());
    if (!ruhig && 'IntersectionObserver' in window) {        // einmal vom ganzen Plan zur Schnittkante
      var blick = new IntersectionObserver(function (es) { if (!es.some(function (e) { return e.isIntersecting; })) return; blick.disconnect(); if (!beruehrt) { setze(100); fahre(start(), 1900); } }, { threshold: .15 });
      blick.observe(flaeche);
    }
  }

  // Leistungen: Die Nummer im Plan leuchtet, waehrend man den Punkt liest
  var punkte = $$('.teile__liste li');
  if (punkte.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { $('.nr[href="#' + e.target.id + '"]').classList.toggle('ist-dran', e.isIntersecting); }); }, { rootMargin: '-42% 0px -50% 0px' });
    punkte.forEach(function (p) { io.observe(p); });
  }

  // Beispiele: Website im Fenster bedienen. Laedt erst nach dem Klick, nur auf grossen Bildschirmen
  var gross = window.matchMedia('(min-width: 64em)'), offen = null;
  $$('[data-probe]').forEach(function (p) {
    var knopf = $('.live', p), link = $('.probe__bild', p), schalter = $('.schalter', p), groessen = $$('button', schalter), buehne = null;
    knopf.hidden = false; knopf.setAttribute('aria-expanded', 'false');
    function groesse(n) { p.classList.toggle('probe--handy', n === 'handy'); groessen.forEach(function (g) { g.setAttribute('aria-pressed', g.dataset.b === n); }); }
    function zu() { if (!buehne) return; buehne.remove(); buehne = null; link.hidden = false; schalter.hidden = true; knopf.textContent = 'Hier ausprobieren'; knopf.setAttribute('aria-expanded', 'false'); groesse('computer'); offen = null; }
    function auf() {
      if (offen) offen();                       // immer nur eine Vorschau gleichzeitig
      buehne = document.createElement('div'); buehne.className = 'probe__buehne';
      var f = document.createElement('iframe'); f.title = 'Beispielwebsite ' + $('.probe__leiste p', p).textContent + ' zum Bedienen'; f.src = link.href; buehne.appendChild(f);
      link.hidden = true; link.after(buehne); schalter.hidden = false; knopf.textContent = 'Vorschau schließen'; knopf.setAttribute('aria-expanded', 'true'); offen = zu;
    }
    knopf.addEventListener('click', function () { if (buehne) zu(); else auf(); });
    groessen.forEach(function (g) { g.addEventListener('click', function () { groesse(g.dataset.b); }); });
    var wechsel = function () { if (!gross.matches) zu(); };      // Fenster verkleinert oder Tablet gedreht: zurueck zum Bild
    if (gross.addEventListener) gross.addEventListener('change', wechsel); else gross.addListener(wechsel);
  });

  // Kontakt: Der Betrieb steht im Plan, und je Anliegen wird etwas anderes gezeichnet
  var name = $('#betrieb'), schild = $('[data-betrieb]');
  if (name && schild) {
    var zeichnen = function () { schild.textContent = name.value.trim() || 'Ihr Betrieb'; var w = $$('[name=anliegen]'), n = w.findIndex(function (r) { return r.checked; }); if (n < 0) return; $('[data-anliegen]').textContent = w[n].value; $('[data-skizze]').setAttribute('data-skizze', n); };
    $('[data-formular]').addEventListener('input', zeichnen); window.addEventListener('pageshow', function () { setTimeout(zeichnen, 0); }); document.addEventListener('DOMContentLoaded', function () { setTimeout(zeichnen, 0); });
  }

  // Ratgeber: Schritte abhaken, wird nirgends gespeichert
  var liste = $('[data-schritte]');
  if (liste) {
    var haken = $$('.haken input', liste), stand = $('.stand', liste); stand.hidden = false;
    var zaehlen = function () { stand.textContent = haken.filter(function (h) { return h.checked; }).length + ' von ' + haken.length + ' Schritten erledigt'; };
    haken.forEach(function (h) { h.addEventListener('change', zaehlen); }); zaehlen();
  }
})();
