// v18.07: op iPad en laptop zegt de knop Volgende zelf wanneer je verder kunt.
// Leeg: lichtgroen "Volgende: Tijdlijn". Bevat de stap iets: vol groen, met vinkje, "Klaar? Volgende: Tijdlijn" (ook voor schermlezers). Niets beweegt.
// "Vorige" staat er als woord naast het pijltje. Op gsm: ook vol groen, even breed als voordien, zonder extra woord of vinkje; terug blijft een pijltje en de balk "Klaar? Volgende" staat onderaan.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await c.addInitScript(() => { try { if (!localStorage.getItem('oc-app.welkom-weg')) localStorage.setItem('oc-app.welkom-weg', '1'); } catch {} });
  const p = await c.newPage(); const e = []; p.on('pageerror', x => e.push(String(x)));
  await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const k = [...document.querySelectorAll('button')].find(x => /^\s*Projecten\s*$/.test(x.textContent)); k.click(); store.set('route', { project: 'kort' }); store.set('paths-open', ['project']); renderPaths(); }); await p.waitForTimeout(500);
  await p.evaluate(() => { const s = [...document.querySelectorAll('.path[data-path="project"] .step-btn')].filter(x => x.getClientRects().length); s[1].click(); }); await p.waitForTimeout(2500);
  const st = () => p.evaluate(() => { const k = document.querySelector('#pathbar .pb-next'), v = document.querySelector('#pathbar .pb-prev'), r = k.getBoundingClientRect(), d = document.querySelector('#pb-duim');
    return { vol: k.classList.contains('vol'), t: k.innerText.replace(/\s+/g, ' ').replace(' :', ':').trim(), aria: k.getAttribute('aria-label'), bg: getComputedStyle(k).backgroundColor, kleur: getComputedStyle(k).color, vink: !!k.querySelector('.pb-ok') && k.querySelector('.pb-ok').getClientRects().length > 0,
      h: r.height, w: Math.round(r.width), binnen: r.right <= innerWidth && r.left >= 0, vorige: v.innerText.trim(), vh: v.getBoundingClientRect().height, beweegt: [k, ...k.querySelectorAll('*')].map(x => getComputedStyle(x).animationName).join(),
      duim: !d.hidden && d.getClientRects().length > 0, breed: document.documentElement.scrollWidth > innerWidth }; });
  const SCHERMEN = [['laptop', 1366, 768, true], ['ipad', 820, 1180, true], ['gsm', 390, 844, false], ['kleine gsm', 360, 640, false]];
  const leegW = {};
  for (const [naam, w, h, wijd] of SCHERMEN) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(800); const s = await st(); leegW[naam] = s.w;
    ok(!s.vol && s.t === 'Volgende: Tijdlijn' && s.aria === 'Volgende stap: Tijdlijn' && !s.vink && s.bg === 'rgb(209, 250, 229)' && !s.duim, naam + ': lege stap: de gewone lichtgroene knop Volgende, zonder Klaar?: ' + JSON.stringify([s.t, s.bg]));
    ok(s.vorige === (wijd ? 'Vorige' : '') && s.vh >= 44 && s.h >= 44 && s.binnen && !s.breed, naam + ': terug is ' + (wijd ? 'het woord Vorige naast het pijltje' : 'alleen het pijltje') + ', alles 44px en in beeld'); }
  const f = p.frames().find(x => x !== p.mainFrame() && /mindmap/.test(x.url()));
  await f.evaluate(() => { const m = cur(); m.nodes[1].text = 'Infobrochure'; delete m.nodes[1].hint; save(); render(); }); await p.waitForTimeout(2500);
  for (const [naam, w, h, wijd] of SCHERMEN) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(800); const s = await st();
    ok(s.vol && s.aria === 'Klaar? Volgende stap: Tijdlijn', naam + ': de stap bevat iets: de knop weet het, ook voor schermlezers');
    if (wijd) ok(s.t === 'Klaar? Volgende: Tijdlijn' && s.vink && s.bg === 'rgb(4, 120, 87)' && s.kleur === 'rgb(255, 255, 255)' && !s.duim && s.binnen && !s.breed, naam + ': vol groen met vinkje en Klaar?, in beeld: ' + JSON.stringify([s.t, s.bg]));
    else ok(s.t === 'Volgende: Tijdlijn' && !s.vink && s.bg === 'rgb(4, 120, 87)' && s.duim && s.binnen && !s.breed && Math.abs(s.w - leegW[naam]) < 2, naam + ': op gsm wordt de knop vol groen en blijft ze even breed (' + s.w + ' px); de balk onderaan zegt Klaar?');
    ok(/^none(,none)*$/.test(s.beweegt), naam + ': niets beweegt in de knop'); }
  ok(!e.length, 'geen scriptfouten ' + e.join(' | '));
  await b.close(); console.log(`klaar-knop-18-07: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
