/* oc-teller v1 (v18.29): telt hoe vaak de app en elke tool geopend worden. Eén bron voor de app en alle tools, ook die uit de andere repo's.

   Hoe het werkt
   - Dit bestand praat zelf nooit met de buitenwereld: dat mag niet van de beveiligingsregels (CSP) van de pagina's, en dat blijft zo.
   - Het zet heel even een onzichtbaar kadertje klaar met /app/teller.html. Alleen die pagina mag naar GoatCounter, en zij ziet niets van je werk:
     het kadertje is afgesloten (sandbox) en kan niet bij de pagina of bij de opslag van je browser.
   - Het kadertje krijgt twee dingen: het pad van de tool (bv. /swot/) en, bij het openen van de site, de website waar je vandaan komt.
     Nooit het adres zelf: wat achter ? of # staat (gedeelde inhoud, een project), gaat niet mee.
   - In de app telt de app zelf, in openTool. Een tool in een kader telt niet: de app laadt soms de volgende stap vooraf, en die heeft niemand geopend.
   Niet geteld: een browser die vraagt om niet gevolgd te worden, tests (webdriver), een kopie op een ander adres, en /budget. */
(function () {
  if (window.ocTel) return;
  var UUR8 = 8 * 3600 * 1000, gezien = {}, eerste = true, uit = true;
  try {
    uit = location.hostname !== 'onderconstructie.app' || window.top !== window || navigator.webdriver === true ||
      navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  } catch (e) {}
  // alleen de naam van de website, nooit de pagina of de zoekvraag
  function herkomst() {
    try { var u = new URL(document.referrer); return u.host && u.hostname !== location.hostname ? u.protocol + '//' + u.host : ''; } catch (e) { return ''; }
  }
  function stuur(pad) {
    var van = eerste ? herkomst() : ''; eerste = false;
    var f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts'); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; f.title = ''; f.style.display = 'none';
    f.src = '/app/teller.html#' + encodeURIComponent(pad) + '&' + encodeURIComponent(van);
    document.body.appendChild(f);
    setTimeout(function () { f.remove(); }, 15000);
  }
  window.ocTel = function (pad) {
    try {
      if (uit || !navigator.onLine || !/^\/([a-z0-9-]{1,40}\/){0,2}$/.test(pad) || pad.indexOf('/budget/') === 0) return;
      var nu = Date.now(); if (gezien[pad] && nu - gezien[pad] < UUR8) return;   // GoatCounter telt een bezoek ook maar één keer per acht uur
      gezien[pad] = nu;
      if (document.visibilityState === 'visible') { stuur(pad); return; }
      document.addEventListener('visibilitychange', function zodra() {   // een tabblad op de achtergrond telt pas als je het bekijkt
        if (document.visibilityState !== 'visible') return;
        document.removeEventListener('visibilitychange', zodra); stuur(pad);
      });
    } catch (e) {}   // tellen mag nooit een tool storen
  };
  window.ocTel(location.pathname.replace(/index\.html$/, ''));
})();
