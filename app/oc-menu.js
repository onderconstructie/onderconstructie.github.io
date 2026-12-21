/* oc-menu v3 (v17.53): wat de tool verbergt, blijft verborgen (zie toolVerbergt). In v17.45 tot v17.52 dwong de opmaak van het blok
   "Download of deel" een verborgen rij of knop toch in beeld: het blok stond dan ook in een lege tool.
   oc-menu v2 (v17.46): één pictogram per term, overal hetzelfde, en de downloadknoppen onder je werk gebundeld.
   Eén bron voor alle tools: <script src="/app/oc-menu.js" defer></script> onderaan de pagina.

   Wat het doet
   1. In het menu achter de drie puntjes en op de losse downloadknoppen krijgt elke bekende term zijn vaste pictogram:
      PDF (leeg blad), Tekstdocument (blad met regels), CSV (tabel), Afbeelding (fotokader), Bewaar als bestand (diskette),
      Open bestand (open map), Kladblok (notitieboekje), Kopieer (twee blaadjes). De term herkennen we aan de tekst van de knop,
      zodat ook knoppen die een ander blok er later bijzet (Tekstdocument, Open in Kladblok) meedoen.
   2. De losse downloadknoppen onder je werk staan samen onder één kopje "Download of deel", als kleine knoppen met pictogram en woord.
      Het korte woord (Tekst, Kladblok, Kopieer) is alleen wat je ziet: de volledige naam blijft in de knop staan, voor schermlezers.
   3. In het menu (v17.46) staan de downloads samen onder het kopje "Download", de gewone als tegels (PDF, Tekst, Afbeelding, CSV, SVG),
      en daaronder "Deel of kopieer" (Open in Kladblok, Kopieer, Bewaar in Kennisbank ...). Alleen in een menu met minstens twee downloads.
      Tekstdocument en Open in Kladblok hangen in de tools vast aan de knop vóór hen (ze klikken op hun vorige buur): daarom verhuizen
      ze altijd samen met die knop, in dezelfde volgorde. De Kladblok-knop van de tool blijft onzichtbaar op haar plaats staan;
      onder "Deel of kopieer" staat een knop die haar aanklikt.
   De tool zelf verandert niet: geen knop verdwijnt, geen actie wijzigt. Staat dit bestand er niet, dan werkt alles zoals vroeger. */
(function () {
  // niet window.ocMenu: vijf tools hebben een element met id="ocMenu", en dat is in de browser ook window.ocMenu
  if (window.__ocMenuGeladen === true) return; window.__ocMenuGeladen = true;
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
    svg: S('<rect x="3" y="14" width="5" height="5" rx="1"/><rect x="16" y="5" width="5" height="5" rx="1"/><path d="M8 16.5c5 0 3-9 8-9"/>'),
    kopie: S('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'),
    down: S('<path d="M12 3v11M7.5 9.5 12 14l4.5-4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>')
  };
  // [herken de term, pictogram, kort woord op een losse knop (alleen bij de gewone naam)]
  var REGELS = [
    [/tekstdocument/i, 'odt', /^(download als )?tekstdocument$/i, 'Tekst'],
    [/kladblok/i, 'klad', /^open in kladblok$/i, 'Kladblok'],
    [/\bcsv\b/i, 'csv'],
    [/\bsvg\b/i, 'svg'],
    [/afbeelding/i, 'png'],
    [/\bpdf\b/i, 'pdf'],
    [/^bewaar (alles )?als bestand/i, 'bewaar'],
    [/^open bestand/i, 'open'],
    [/^kopieer/i, 'kopie', /^kopieer als tekst$/i, 'Kopieer']
  ];
  var MENU = 'header[data-oc-kop] .oc-kop-acties .menu button, header[data-oc-kop] .oc-kop-acties .ocm button, header[data-oc-kop] .oc-kop-acties [role="menu"] button';
  var LOS = 'main .exp-btn, main [data-exp], main .export-row button, main .exp-btns button, main .exp-row button, main .board-tools button';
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
  // ---- het menu: Download (tegels) en Deel of kopieer ----
  var TEGEL = [[/^download als pdf$/i, 'PDF', 1], [/^download als tekstdocument$/i, 'Tekst', 2], [/^download als afbeelding$/i, 'Afbeelding', 3], [/^download (als )?csv$/i, 'CSV', 4], [/^download als svg\b/i, 'SVG', 5]];
  var IS_DL = /^download|\bals (pdf|csv|svg|afbeelding)\b|\bcsv\b|\(\.ics\)|^bewaar als bpmn/i, GEEN_DL = /^open|toevoegen|^bewaar (alles )?als bestand/i;
  var IS_DEEL = /^kopieer|^bewaar in kennisbank|^deel als link|^verstuur/i, WEG = /wis|verwijder/i;
  function tegel(t) { for (var i = 0; i < TEGEL.length; i++) if (TEGEL[i][0].test(t)) return TEGEL[i]; return null; }
  function zichtbaar(b) { return !b.hidden && b.style.display !== 'none'; }
  // het korte woord in een menuknop: alles behalve het pictogram en de kleine uitleg gaat in .oc-lang
  function kortMenu(b, woord) {
    var al = b.querySelector(':scope > .oc-kort'); if (al) { if (al.textContent !== woord) al.textContent = woord; return; }
    var l = document.createElement('span'); l.className = 'oc-lang';
    [].slice.call(b.childNodes).forEach(function (c) { if (c.nodeType === 3 ? c.nodeValue.trim() : (c.nodeType === 1 && !/^(svg|small)$/i.test(c.tagName))) l.appendChild(c); });
    b.appendChild(l); var k = document.createElement('span'); k.className = 'oc-kort'; k.setAttribute('aria-hidden', 'true'); k.textContent = woord; b.appendChild(k);
  }
  function groepeer(m) {
    var alle = [].slice.call(m.querySelectorAll('button'));
    var nieuw = alle.filter(function (b) { return !b.hasAttribute('data-oc-groep'); });
    // wat een tool er later naast zette (Tekstdocument, Kladblok): staat al goed, alleen meenemen in de stijl
    nieuw = nieuw.filter(function (b) { var v = b.previousElementSibling;
      if ((b.dataset.ocOdt || b.dataset.ocKlad) && v && v.hasAttribute('data-oc-groep') && m.hasAttribute('data-oc-m')) { merk(b, v.getAttribute('data-oc-groep')); return false; } return true; });
    var dl = [], deel = [];
    nieuw.forEach(function (b) { if (b.dataset.ocOdt || b.dataset.ocKlad || b.dataset.ocProxy) return; var t = naam(b);
      if (b.classList.contains('danger') || WEG.test(t)) return;
      if (IS_DL.test(t) && !GEEN_DL.test(t)) dl.push(b); else if (IS_DEEL.test(t)) deel.push(b); });
    if (!m.hasAttribute('data-oc-m')) {
      if (dl.length < 2) return;
      var eerste = alle.filter(function (b) { return dl.indexOf(b) >= 0 || deel.indexOf(b) >= 0; })[0], ouder = eerste.parentNode;
      var kd = document.createElement('p'); kd.className = 'oc-m-kop'; kd.setAttribute('data-oc-m-kop', 'dl'); kd.textContent = 'Download';
      var g = document.createElement('div'); g.className = 'oc-m-dl'; g.setAttribute('role', 'none');
      var einde = document.createElement('span'); einde.hidden = true; einde.setAttribute('data-oc-m-einde', 'dl');
      var ks = document.createElement('p'); ks.className = 'oc-m-kop'; ks.setAttribute('data-oc-m-kop', 'deel'); ks.textContent = 'Deel of kopieer';
      var einde2 = document.createElement('span'); einde2.hidden = true; einde2.setAttribute('data-oc-m-einde', 'deel');
      [kd, g, einde, ks, einde2].forEach(function (x) { ouder.insertBefore(x, eerste); });
      m.setAttribute('data-oc-m', '1');
      // tegels in vaste volgorde
      dl.sort(function (a, b) { var x = tegel(naam(a)), y = tegel(naam(b)); return (x ? x[2] : 9) - (y ? y[2] : 9); });
    }
    // één losse tegel is geen rooster: dan gewoon regels
    var alsTegel = m.querySelector('.oc-m-dl > button') || dl.filter(function (b) { return !b.querySelector('small') && tegel(naam(b)); }).length > 1;
    var G = m.querySelector('.oc-m-dl'), E1 = m.querySelector('[data-oc-m-einde="dl"]'), E2 = m.querySelector('[data-oc-m-einde="deel"]'); if (!G || !E1 || !E2) return;
    function merk(b, g) { b.setAttribute('data-oc-groep', g); if (g === 'tegel' && b.dataset.ocOdt) kortMenu(b, 'Tekst'); else if (g === 'rij' && b.dataset.ocOdt) kortMenu(b, 'Tekstdocument'); var r = regel(naam(b)); if (r) zetIcoon(b, r[1]); }
    dl.forEach(function (b) {
      // de knop met wat aan haar vasthangt (Tekstdocument, Kladblok), in dezelfde volgorde
      var stel = [b], n = b.nextElementSibling; while (n && (n.dataset.ocOdt || n.dataset.ocKlad)) { stel.push(n); n = n.nextElementSibling; }
      var t = naam(b), tg = alsTegel && !b.querySelector('small') && tegel(t);
      stel.forEach(function (x) { if (tg) G.appendChild(x); else E1.parentNode.insertBefore(x, E1); merk(x, tg ? 'tegel' : 'rij'); });
      if (tg) kortMenu(b, tg[1]); else { var mm = /^download als ([a-zà-ÿ].*)$/i.exec(t); if (mm && !b.querySelector('small')) kortMenu(b, mm[1].charAt(0).toUpperCase() + mm[1].slice(1)); }
    });
    // Tekstdocument is in de tool een kopie van de knop vóór haar, met haar korte woord erbij: zet het juiste woord
    [].forEach.call(m.querySelectorAll('[data-oc-odt][data-oc-groep]'), function (b) { kortMenu(b, b.closest('.oc-m-dl') ? 'Tekst' : 'Tekstdocument'); });
    deel.forEach(function (b) { E2.parentNode.insertBefore(b, E2); b.setAttribute('data-oc-groep', 'deel'); });
    // Open in Kladblok: de knop van de tool blijft (onzichtbaar) naast Tekstdocument staan; deze knop klikt haar aan
    var echt = m.querySelector('[data-oc-klad]'), proxy = m.querySelector('[data-oc-proxy]'), ks2 = m.querySelector('[data-oc-m-kop="deel"]');
    if (echt && !proxy) { proxy = document.createElement('button'); proxy.type = 'button'; proxy.setAttribute('role', 'menuitem'); proxy.setAttribute('data-oc-proxy', '1'); proxy.setAttribute('data-oc-groep', 'deel');
      proxy.innerHTML = IC.klad + 'Open in Kladblok'; proxy.setAttribute('data-oc-term', 'klad'); proxy.title = 'Open de tekst als nieuwe notitie in Kladblok';
      proxy.addEventListener('click', function () { var e = m.querySelector('[data-oc-klad]'); if (e && !e.disabled) e.click(); });
      ks2.parentNode.insertBefore(proxy, ks2.nextSibling); }
    if (proxy && !echt) proxy.remove();
    if (proxy && echt) { if (proxy.disabled !== echt.disabled) proxy.disabled = echt.disabled; if (proxy.hidden !== echt.hidden) proxy.hidden = echt.hidden; }
    // de uitleg over wat je niet terug kunt openen staat niet meer bij de downloads
    [].forEach.call(m.querySelectorAll('p'), function (p) { if (!p.hidden && /niet terug openen/i.test(p.textContent)) p.hidden = true; });
    // een kopje zonder zichtbare knop eronder verdwijnt
    var kd2 = m.querySelector('[data-oc-m-kop="dl"]');
    var heeftDl = [].some.call(m.querySelectorAll('[data-oc-groep="tegel"], [data-oc-groep="rij"]'), function (b) { return !b.dataset.ocKlad && zichtbaar(b); });
    var heeftDeel = [].some.call(m.querySelectorAll('[data-oc-groep="deel"]'), zichtbaar);
    if (kd2.hidden === heeftDl) kd2.hidden = !heeftDl; if (G.hidden === heeftDl) G.hidden = !heeftDl; if (ks2.hidden === heeftDeel) ks2.hidden = !heeftDeel;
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
      '.oc-exp > button > .oc-lang, header[data-oc-kop] .oc-kop-acties button > .oc-lang { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }' +
      // het menu: kopjes, de downloads als tegels
      'header[data-oc-kop] .oc-kop-acties .oc-m-kop { margin:0.5rem 0.625rem 0.125rem !important; padding:0 !important; font:700 0.6875rem/1.2 "DM Sans", system-ui, sans-serif !important; letter-spacing:0.05em; text-transform:uppercase; color:#64748b !important; text-align:left; }' +
      'header[data-oc-kop] .oc-kop-acties [data-oc-m] { min-width:min(17rem, calc(100vw - 1.5rem)) !important; }' +
      'header[data-oc-kop] .oc-kop-acties .oc-m-dl { display:grid; grid-template-columns:1fr 1fr; gap:0.375rem; padding:0.25rem 0.375rem 0.375rem; }' +
      'header[data-oc-kop] .oc-kop-acties .oc-m-dl[hidden], header[data-oc-kop] .oc-kop-acties .oc-m-kop[hidden] { display:none !important; }' +
      'header[data-oc-kop] .oc-kop-acties .oc-m-dl > button { width:auto !important; min-width:0 !important; min-height:44px; margin:0 !important; padding:0 0.5rem !important; border:1px solid #e2e8f0 !important; border-radius:10px !important; font-size:0.875rem !important; gap:0.4rem !important; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }' +
      'header[data-oc-kop] .oc-kop-acties [data-oc-klad][data-oc-groep] { display:none !important; }' +
      '.oc-exp > [hidden], .oc-exp[data-oc-uit], .oc-exp > [data-oc-uit] { display:none !important; }' +
      'html[data-oc-geen-klad] [data-oc-klad], html[data-oc-geen-klad] [data-oc-proxy] { display:none !important; }' +
      // v18.19: één knop "Download of deel". De keuzes klappen eronder open; dicht staan er geen vijf knoppen onder je werk.
      '.oc-exp:not([data-oc-open]) > button, .oc-exp:not([data-oc-open]) > a { display:none !important; }' +
      '.oc-exp > .oc-exp-kop { text-transform:none; letter-spacing:0; margin:0; }' +
      '.oc-exp-open { display:inline-flex; align-items:center; justify-content:center; gap:0.5rem; width:100%; min-height:48px; padding:0 1rem; border:1px solid #cbd5e1; border-radius:12px; background:#fff; color:#047857; font:600 1rem/1.2 "DM Sans", system-ui, sans-serif; cursor:pointer; -webkit-tap-highlight-color:transparent; }' +
      '.oc-exp-open:hover { background:#f8fafc; border-color:#94a3b8; } .oc-exp-open:focus-visible { outline:2px solid #10b981; outline-offset:2px; }' +
      '.oc-exp-open svg { display:inline-block !important; width:18px !important; height:18px !important; flex:none; }' +
      '.oc-exp-open .oc-exp-pijl { margin-left:auto; color:#64748b; } .oc-exp[data-oc-open] .oc-exp-open .oc-exp-pijl { transform:rotate(180deg); }' +
      '@media (min-width:640px) { .oc-exp-open { width:auto; min-width:15rem; } }' +
      '@media print { .oc-exp { display:none !important; } }' +
      // De melding onderaan in elke tool ("Voorbeeld geladen", "Ongedaan"): licht en ruim, zoals de melding van de app (v17.56).
      // Eén plek voor alle tools: de tools zelf hadden elk een donkere, smalle versie.
      '.toast, .oc-toast { left:1rem !important; right:1rem !important; margin-inline:auto !important; width:fit-content !important; max-width:min(30rem, calc(100% - 2rem)) !important;' +
      ' transform:translateY(calc(100% + 8rem)) !important; align-items:center !important; gap:0.75rem !important; background:#fff !important; color:#334155 !important;' +
      ' border:1px solid #e2e8f0 !important; border-radius:16px !important; padding:0.625rem 0.625rem 0.625rem 0.875rem !important; font-size:0.9375rem !important; line-height:1.4 !important;' +
      ' box-shadow:0 12px 32px rgba(15,23,42,0.14), 0 2px 6px rgba(15,23,42,0.06) !important; box-sizing:border-box !important; }' +
      '.toast.show, .oc-toast.show { transform:translateY(0) !important; }' +
      '.toast::before, .oc-toast::before { content:""; flex:0 0 auto; width:2rem; height:2rem; border-radius:10px; background:#ecfdf5 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23059669%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M20 6 9 17l-5-5%27/%3E%3C/svg%3E") center / 18px 18px no-repeat; }' +
      '.toast > span, .oc-toast > span { flex:1 1 auto; min-width:0; overflow-wrap:anywhere; color:#1e293b !important; font-weight:500; }' +
      '.toast button, .oc-toast button { flex:0 0 auto; color:#047857 !important; background:#ecfdf5 !important; border:1px solid #a7f3d0 !important; border-radius:12px !important; min-height:44px !important; padding:0 0.875rem !important; font-weight:600 !important; font-size:0.875rem !important; white-space:nowrap; }' +
      '.toast button:hover, .oc-toast button:hover { background:#d1fae5 !important; }' +
      '.toast button kbd, .oc-toast button kbd, .toast button small, .oc-toast button small { color:#047857 !important; background:none !important; border:0 !important; opacity:0.75; font-weight:500; }' +
      '@media (max-width:420px) { .toast, .oc-toast { left:0.75rem !important; right:0.75rem !important; width:auto !important; max-width:none !important; } }' +
      // op een gsm is er geen toetsenbord: de hint (Ctrl+Z) in de knop neemt daar alleen plaats in
      '@media (max-width:520px) { .toast button > span, .toast button > small, .toast button > kbd, .oc-toast button > span, .oc-toast button > small, .oc-toast button > kbd { display:none !important; } }' +
      '@media print { .toast, .oc-toast { display:none !important; } }';
    document.head.appendChild(st);
  }
  // Verbergt de tool deze rij of een knop erin (attribuut, klasse of stijl)? We kijken zonder onze eigen opmaak, en zetten dan data-oc-uit:
  // onze regels met !important mogen nooit iets tonen wat de tool wegzet.
  function toolVerbergt(p) {
    var had = p.classList.contains('oc-exp'); if (had) p.classList.remove('oc-exp');
    var rij = p.hidden || getComputedStyle(p).display === 'none', k = [].map.call(p.children, function (c) { return c.classList.contains('oc-exp-kop') ? false : (c.hidden || getComputedStyle(c).display === 'none'); });
    if (had) p.classList.add('oc-exp');
    var zet = function (el, uit) { if (uit !== el.hasAttribute('data-oc-uit')) { if (uit) el.setAttribute('data-oc-uit', ''); else el.removeAttribute('data-oc-uit'); } };
    zet(p, rij); [].forEach.call(p.children, function (c, i) { zet(c, k[i]); });
    // staat er geen enkele knop meer, dan ook geen kopje
    var kop = p.querySelector(':scope > .oc-exp-kop'); if (kop) zet(kop, !k.some(function (u, i) { return !u && !p.children[i].classList.contains('oc-exp-kop'); }));
  }
  // v18.19: de knop "Download of deel" klapt de keuzes open en dicht
  document.addEventListener('click', function (e) {
    var k = e.target && e.target.closest ? e.target.closest('.oc-exp-open') : null, p = k && k.closest('.oc-exp'); if (!p) return;
    var open = !p.hasAttribute('data-oc-open'); if (open) p.setAttribute('data-oc-open', ''); else p.removeAttribute('data-oc-open');
    k.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { try { var r = p.getBoundingClientRect(); if (r.bottom > innerHeight) p.scrollIntoView({ block:'nearest' }); } catch (x) {} }
  });
  var rijKijker = null, gevolgd = [];
  function volgRij(p) { if (gevolgd.indexOf(p) >= 0 || !rijKijker) return; gevolgd.push(p); try { rijKijker.observe(p, { attributes:true, attributeFilter:['class', 'style', 'hidden'], subtree:true }); } catch (e) {} }
  function werkBij() {
    stijl();
    // v17.61: de pagina heet Disclaimer en privacy (disclaimer eerst); de link onderaan elke tool zegt hetzelfde
    [].forEach.call(document.querySelectorAll('.oc-voorw a[href^="/privacy"]'), function (l) { if (l.textContent !== 'Disclaimer en privacy') l.textContent = 'Disclaimer en privacy'; });
    [].forEach.call(document.querySelectorAll(MENU), function (b) { var r = regel(naam(b)); if (r) zetIcoon(b, r[1]); });
    [].forEach.call(document.querySelectorAll('header[data-oc-kop] .oc-kop-acties :is(.menu, .ocm, [role="menu"])'), function (m) { if (m.closest('[data-oc-m]') && !m.hasAttribute('data-oc-m')) return; try { groepeer(m); } catch (e) {} });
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
      toolVerbergt(p); p.classList.add('oc-exp'); volgRij(p);
      // elke knop in de rij, ook wat een ander blok erbij zette (Tekstdocument, Open in Kladblok)
      knoppen.forEach(function (b) { var t = naam(b), r = regel(t); if (!r) return; zetIcoon(b, r[1]); kort(b, r[2] && r[2].test(t) ? r[3] : ''); });
      if (!p.querySelector(':scope > .oc-exp-kop')) { var k = document.createElement('p'); k.className = 'oc-exp-kop'; k.innerHTML = '<button type="button" class="oc-exp-open" aria-expanded="false">' + IC.down + '<span>Download of deel</span><svg class="oc-exp-pijl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>'; p.insertBefore(k, p.firstChild); }
      toolVerbergt(p);
    });
    if (rijKijker) rijKijker.takeRecords();   // onze eigen wijzigingen tellen niet als nieuws
  }
  // v17.54: in deze tools is het werk vooral een tekening of een kaart. Als tekst in Kladblok blijft er te weinig bruikbaars van over
  // (één regel, of een legende zonder figuur). Daar bieden we "Open in Kladblok" niet aan. De PDF, de afbeelding en het tekstdocument blijven.
  if (/^\/(sponsor|energie|gedrag|mindmap|stroom)\//.test(location.pathname)) document.documentElement.setAttribute('data-oc-geen-klad', '');
  // Meteen bijwerken, nog voor het scherm tekent: anders verspringt de pagina even als een tool haar knoppenrij opnieuw opbouwt
  // (de kop "Download of deel" kwam er pas 60 ms later weer bij). Hoogstens één keer per beeld; de vertraagde ronde blijft als vangnet.
  var tik = 0, pas = false; function straks() { clearTimeout(tik); tik = setTimeout(werkBij, 60);
    if (!pas) { pas = true; try { werkBij(); } catch (e) {} try { requestAnimationFrame(function () { pas = false; }); } catch (e) { pas = false; } } }
  function start() { try { rijKijker = new MutationObserver(straks); } catch (e) {} werkBij(); try { new MutationObserver(straks).observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['hidden', 'disabled'] }); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
/* v17.73: het kaartje "Waarom zo?" in "Hoe werkt dit?" komt voor elke tool uit één lijst (/app/oc-waarom.js). */
(function () { try { if (window.__ocWaarom || !document.querySelector('details.explain')) { if (document.readyState !== 'loading') return; } var s = document.createElement('script'); s.src = '/app/oc-waarom.js'; s.defer = true; (document.head || document.documentElement).appendChild(s); } catch (e) {} })();

/* v17.90: "Privacy en disclaimer" onderaan elke tool opent als venster boven de tool, niet als nieuw scherm.
   In de app: het venster van de app zelf (window.parent.ocPrivOpen). Los geopend: hetzelfde venster, hier gebouwd.
   De tekst komt van de pagina /privacy/ zelf: één bron. Lukt het laden niet, dan opent de pagina zoals vroeger. */
(function () {
  if (window.__ocPriv === true) return; window.__ocPriv = true;
  if (/\/privacy\/?$/.test(location.pathname)) return;
  var dlg = null, geladen = false;
  var CSS = '.ocpv{margin:auto;inset:0;position:fixed;padding:0;border:0;border-radius:24px;width:min(94vw,42rem);max-height:92vh;max-height:92dvh;overflow:auto;overscroll-behavior:contain;background:#fff;color:#334155;box-shadow:0 24px 60px rgba(15,23,42,.25);font-family:"DM Sans",system-ui,sans-serif;text-align:left}'
    + '.ocpv::backdrop{background:rgba(15,23,42,.5);backdrop-filter:blur(3px)}'
    + '.ocpv-x{position:sticky;top:.5rem;float:right;margin:.5rem .5rem -3.25rem 0;z-index:2;width:44px;height:44px;display:grid;place-items:center;border:0;border-radius:50%;background:#fff;color:#64748b;cursor:pointer;box-shadow:0 0 0 1px #e2e8f0,0 2px 8px rgba(15,23,42,.08)}'
    + '.ocpv-x:hover{color:#1e293b;background:#f1f5f9}.ocpv-x:focus-visible{outline:2px solid #047857;outline-offset:2px}.ocpv-x svg{width:20px;height:20px}'
    + '.ocpv-in{padding:2rem 1.75rem 1.5rem}.ocpv-kick{margin:0 0 .375rem;font-size:.8125rem;font-weight:600;color:#047857}'
    + '.ocpv h2.ocpv-h{margin:0 0 1rem;font-family:"Bricolage Grotesque","DM Sans",system-ui,sans-serif;font-size:1.75rem;line-height:1.12;letter-spacing:-.03em;font-weight:700;color:#0f172a;outline:none}'
    + '.ocpv-t{font-size:1rem;line-height:1.55}.ocpv-t h2{margin:1.5rem 0 .5rem;font-size:1.1875rem;letter-spacing:-.015em;line-height:1.25;color:#0f172a;font-weight:700}.ocpv-t section:first-child h2{margin-top:.25rem}'
    + '.ocpv-t p{margin:0 0 .625rem}.ocpv-t .klein{font-size:.875rem;color:#64748b}.ocpv-t a{color:#047857;text-decoration:underline;text-underline-offset:2px}'
    + '.ocpv-t .belofte{list-style:none;display:grid;gap:.625rem;margin:.75rem 0 0;padding:.875rem 1rem;border:1px solid #a7f3d0;background:#ecfdf5;border-radius:16px}'
    + '.ocpv-t .belofte li{display:grid;grid-template-columns:28px minmax(0,1fr);column-gap:.75rem}.ocpv-t .belofte svg{width:28px;height:28px;grid-row:span 2}.ocpv-t .belofte b{color:#0f172a}.ocpv-t .belofte span{font-size:.9375rem;color:#475569}'
    + '.ocpv-t dl{margin:0}.ocpv-t dt{margin-top:.75rem;font-weight:600;color:#1e293b}.ocpv-t dt small{margin-left:.375rem;font-weight:500;font-size:.8125rem;color:#64748b}.ocpv-t dd{margin:.125rem 0 0}'
    + '.ocpv-t ol,.ocpv-t ul:not(.belofte){margin:.5rem 0 .75rem;padding-left:1.25rem;display:grid;gap:.5rem}';
  function bouw() {
    if (dlg) return dlg;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    dlg = document.createElement('dialog'); dlg.className = 'ocpv'; dlg.setAttribute('aria-labelledby', 'ocpv-h');
    dlg.innerHTML = '<button type="button" class="ocpv-x" aria-label="Sluit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><div class="ocpv-in"><p class="ocpv-kick">Goed om te weten</p><h2 class="ocpv-h" id="ocpv-h" tabindex="-1">Disclaimer en privacy</h2><div class="ocpv-t"><p>Even laden.</p></div></div>';
    document.body.appendChild(dlg);
    dlg.querySelector('.ocpv-x').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    return dlg;
  }
  function laad() {
    if (geladen) return Promise.resolve(true);
    return fetch('/privacy/', { credentials: 'same-origin' }).then(function (r) { if (!r.ok) return false; return r.text().then(function (txt) {
      var doc = new DOMParser().parseFromString(txt, 'text/html'), blad = doc.querySelector('main .blad'); if (!blad) return false;
      [].forEach.call(blad.querySelectorAll('script, style, iframe, object, embed, form, [onclick]'), function (e) { e.remove(); });
      [].forEach.call(blad.querySelectorAll('[id]'), function (e) { e.id = 'pv-' + e.id; });
      [].forEach.call(blad.querySelectorAll('[aria-labelledby]'), function (e) { e.setAttribute('aria-labelledby', 'pv-' + e.getAttribute('aria-labelledby')); });
      [].forEach.call(blad.querySelectorAll('a[href]'), function (a) { var h = a.getAttribute('href'); if (h.charAt(0) === '#') a.setAttribute('href', '#pv-' + h.slice(1)); else { a.target = '_blank'; a.rel = 'noopener'; } });
      var T = bouw().querySelector('.ocpv-t'); T.textContent = ''; [].slice.call(blad.children).forEach(function (c) { T.appendChild(document.importNode(c, true)); });
      geladen = true; return true; }); }).catch(function () { return false; });
  }
  function toon(terug) {
    if (!window.HTMLDialogElement || !document.createElement('dialog').showModal) return Promise.resolve(false);
    return laad().then(function (ok) { if (!ok) return false; var d = bouw(); if (!d.open) d.showModal(); d.scrollTop = 0; d.querySelector('.ocpv-h').focus();
      d.addEventListener('close', function () { try { if (terug && terug.isConnected) terug.focus({ preventScroll: true }); } catch (e) {} }, { once: true }); return true; });
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented) return;
    var h = a.getAttribute('href') || ''; if (!/(^|\/)privacy\/?$/.test(h.split('#')[0].split('?')[0])) return;
    if (dlg && dlg.contains(a)) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;   // wie zelf een nieuw tabblad vraagt, krijgt dat
    e.preventDefault();
    try { if (window.parent !== window && typeof window.parent.ocPrivOpen === 'function') { window.parent.ocPrivOpen(); return; } } catch (x) {}
    toon(a).then(function (ok) { if (!ok) window.open('/privacy/', '_blank', 'noopener'); });
  }, true);
})();
/* v18.29: een tool die los geopend wordt (niet in de app), telt mee in de bezoekcijfers (/app/oc-teller.js). In de app telt de app zelf. */
(function () { try { if (window.top !== window || window.ocTel) return; var s = document.createElement('script'); s.src = '/app/oc-teller.js'; s.defer = true; (document.head || document.documentElement).appendChild(s); } catch (e) {} })();
