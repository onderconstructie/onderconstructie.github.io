/* oc-menu v1 (v17.45): één pictogram per term, overal hetzelfde, en de downloadknoppen onder je werk gebundeld.
   Eén bron voor alle tools: <script src="/app/oc-menu.js" defer></script> onderaan de pagina.

   Wat het doet
   1. In het menu achter de drie puntjes en op de losse downloadknoppen krijgt elke bekende term zijn vaste pictogram:
      PDF (leeg blad), Tekstdocument (blad met regels), CSV (tabel), Afbeelding (fotokader), Bewaar als bestand (diskette),
      Open bestand (open map), Kladblok (notitieboekje), Kopieer (twee blaadjes). De term herkennen we aan de tekst van de knop,
      zodat ook knoppen die een ander blok er later bijzet (Tekstdocument, Open in Kladblok) meedoen.
   2. De losse downloadknoppen onder je werk staan samen onder één kopje "Download of deel", als kleine knoppen met pictogram en woord.
      Het korte woord (Tekst, Kladblok, Kopieer) is alleen wat je ziet: de volledige naam blijft in de knop staan, voor schermlezers.
   De tool zelf verandert niet: geen knop verdwijnt, geen actie wijzigt. Staat dit bestand er niet, dan werkt alles zoals vroeger. */
(function () {
  if (window.ocMenu) return; window.ocMenu = 1;
  var S = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-oc-ic>' + d + '</svg>'; };
  var BLAD = '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>';
  var IC = {
    pdf: S(BLAD),
    odt: S(BLAD + '<path d="M9 13h6M9 17h6"/>'),
    csv: S('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.5h18M3 14.75h18M9 4v16M15 4v16"/>'),
    png: S('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>'),
    bewaar: S('<path d="M5 3h11l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>'),
    open: S('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 16v-5M9.5 13.5 12 11l2.5 2.5"/>'),
    klad: S('<path d="M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M6 7H4M6 12H4M6 17H4"/><path d="M10 8h4M10 12h4"/>'),
    kopie: S('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'),
    down: S('<path d="M12 3v11M7.5 9.5 12 14l4.5-4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>')
  };
  // [herken de term, pictogram, kort woord op een losse knop (alleen bij de gewone naam)]
  var REGELS = [
    [/tekstdocument/i, 'odt', /^(download als )?tekstdocument$/i, 'Tekst'],
    [/kladblok/i, 'klad', /^open in kladblok$/i, 'Kladblok'],
    [/\bcsv\b/i, 'csv'],
    [/afbeelding/i, 'png'],
    [/\bpdf\b/i, 'pdf'],
    [/^bewaar (alles )?als bestand/i, 'bewaar'],
    [/^open bestand/i, 'open'],
    [/^kopieer/i, 'kopie', /^kopieer als tekst$/i, 'Kopieer']
  ];
  var MENU = 'header[data-oc-kop] .oc-kop-acties .menu button, header[data-oc-kop] .oc-kop-acties .ocm button, header[data-oc-kop] .oc-kop-acties [role="menu"] button';
  var LOS = 'main .exp-btn, main [data-exp], main .export-row button, main .exp-btns button, main .exp-row button';
  // de naam van een knop: haar tekst zonder de kleine uitleg eronder
  function naam(b) { var t = ''; (function loop(n) { for (var c = n.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3) t += c.nodeValue; else if (c.nodeType === 1 && !/^(SMALL|SVG)$/i.test(c.tagName) && !c.classList.contains('oc-kort')) loop(c); } })(b); return t.replace(/\s+/g, ' ').trim(); }
  function regel(t) { for (var i = 0; i < REGELS.length; i++) if (REGELS[i][0].test(t)) return REGELS[i]; return null; }
  function zetIcoon(b, sleutel) {
    var s = b.querySelector('svg'); if (s && s.hasAttribute('data-oc-ic') && b.getAttribute('data-oc-term') === sleutel) return;
    var h = document.createElement('span'); h.innerHTML = IC[sleutel]; var nieuw = h.firstChild;
    if (s) s.replaceWith(nieuw); else b.insertBefore(nieuw, b.firstChild);
    b.setAttribute('data-oc-term', sleutel);
  }
  // Het korte woord op een losse knop. De volledige naam blijft in de knop staan (voor schermlezers en voor wie de tekst zoekt),
  // alleen niet zichtbaar; het korte woord is wat je ziet. Zonder kort woord: alles zoals het was.
  function kort(b, woord) {
    var k = b.querySelector(':scope > .oc-kort'), l = b.querySelector(':scope > .oc-lang');
    if (!woord) { if (k) k.remove(); if (l) { while (l.firstChild) b.insertBefore(l.firstChild, l); l.remove(); } return; }
    if (!l) { l = document.createElement('span'); l.className = 'oc-lang'; [].slice.call(b.childNodes).forEach(function (c) { if (c.nodeType === 3 && c.nodeValue.trim()) l.appendChild(c); }); b.appendChild(l); }
    if (!k) { k = document.createElement('span'); k.className = 'oc-kort'; k.setAttribute('aria-hidden', 'true'); b.appendChild(k); }
    if (k.textContent !== woord) k.textContent = woord;
  }
  function stijl() {
    if (document.getElementById('oc-menu-stijl')) return; var st = document.createElement('style'); st.id = 'oc-menu-stijl';
    st.textContent =
      // in het menu: pictogrammen in het groen van de app, even groot; een knop die wist of verwijdert houdt haar eigen kleur
      'header[data-oc-kop] .oc-kop-acties :is(.menu, .ocm, [role="menu"]) button:not(.danger):not(.gevaar):not([data-act="wipe"]) > svg, header[data-oc-kop] .oc-kop-acties :is(.menu, .ocm, [role="menu"]) button svg[data-oc-ic] { color:#047857; }' +
      'header[data-oc-kop] .oc-kop-acties :is(.menu, .ocm, [role="menu"]) button svg[data-oc-ic] { width:20px; height:20px; flex:none; }' +
      // de losse downloadknoppen: één blok met een kopje, kleine knoppen naast elkaar
      '.oc-exp { display:flex !important; flex-wrap:wrap !important; align-items:stretch; gap:0.375rem !important; }' +
      '.oc-exp > .oc-exp-kop { flex:1 1 100%; display:flex; align-items:center; gap:0.4rem; margin:0 0 0.125rem; padding:0; font:700 0.75rem/1.2 "DM Sans", system-ui, sans-serif; letter-spacing:0.04em; text-transform:uppercase; color:#64748b; }' +
      '.oc-exp > .oc-exp-kop svg { display:inline-block !important; width:15px !important; height:15px !important; flex:none; }' +
      '.oc-exp > button, .oc-exp > a { flex:1 1 auto !important; width:auto !important; min-width:0 !important; max-width:none !important; min-height:44px; margin:0 !important; padding:0 0.625rem !important; display:inline-flex !important; align-items:center; justify-content:center; gap:0.4rem !important; white-space:nowrap; font-size:0.8125rem !important; }' +
      '.oc-exp > button svg, .oc-exp > a svg { display:inline-block !important; width:19px !important; height:19px !important; flex:none; color:#047857; }' +
      '.oc-exp > button:disabled svg { color:inherit; }' +
      '.oc-exp > button > .oc-lang { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }' +
      '.oc-exp > [hidden] { display:none !important; }' +
      '@media print { .oc-exp { display:none !important; } }';
    document.head.appendChild(st);
  }
  function werkBij() {
    stijl();
    [].forEach.call(document.querySelectorAll(MENU), function (b) { var r = regel(naam(b)); if (r) zetIcoon(b, r[1]); });
    var rijen = [];
    [].forEach.call(document.querySelectorAll(LOS), function (b) {
      if (b.closest('header, [role="menu"], .menu, .ocm, dialog')) return;
      var p = b.parentElement; if (p && rijen.indexOf(p) < 0) rijen.push(p);
    });
    rijen.forEach(function (p) {
      var knoppen = [].filter.call(p.children, function (c) { return /^(BUTTON|A)$/.test(c.tagName); });
      // alleen een rij die niets anders bevat dan knoppen (en ons kopje), met minstens twee knoppen
      var ander = [].some.call(p.children, function (c) { return !/^(BUTTON|A)$/.test(c.tagName) && !c.classList.contains('oc-exp-kop'); });
      if (knoppen.length < 2 || ander) return;
      p.classList.add('oc-exp');
      // elke knop in de rij, ook wat een ander blok erbij zette (Tekstdocument, Open in Kladblok)
      knoppen.forEach(function (b) { var t = naam(b), r = regel(t); if (!r) return; zetIcoon(b, r[1]); kort(b, r[2] && r[2].test(t) ? r[3] : ''); });
      if (!p.querySelector(':scope > .oc-exp-kop')) { var k = document.createElement('p'); k.className = 'oc-exp-kop'; k.innerHTML = IC.down + '<span>Download of deel</span>'; p.insertBefore(k, p.firstChild); }
    });
  }
  var tik = 0; function straks() { clearTimeout(tik); tik = setTimeout(werkBij, 60); }
  function start() { werkBij(); try { new MutationObserver(straks).observe(document.body, { childList:true, subtree:true }); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
