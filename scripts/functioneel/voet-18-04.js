// v18.04: de voet is een rustig raster. Gsm: twee kolommen, links uitgelijnd. Breder: vier kolommen. Nooit één link alleen op een rij als Installeer er staat.
// Installeer is een gewone voetlink (pictogram, geen losse knop met beeld); onderaan staan alleen de status en de versie.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  const b = await chromium.launch();
  for (const [naam, w, h, kol] of [['gsm', 390, 844, 2], ['kleine gsm', 360, 640, 2], ['ipad', 820, 1180, 4], ['laptop', 1366, 768, 4]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await c.addInitScript(() => { try { if (!localStorage.getItem('oc-app.welkom-weg')) localStorage.setItem('oc-app.welkom-weg', 'true'); } catch {} });
    const p = await c.newPage(); const e = []; p.on('pageerror', x => e.push(String(x)));
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
    const meet = () => p.evaluate(() => { const L = [...document.querySelectorAll('footer .ft-links .ft-link')].filter(x => x.getClientRects().length), r = L.map(x => x.getBoundingClientRect());
      const rijen = {}; r.forEach(x => { const k = Math.round(x.top); rijen[k] = (rijen[k] || 0) + 1; });
      return { n: L.length, links: [...new Set(r.map(x => Math.round(x.left)))].length, rijen: Object.values(rijen), laag: Math.min(...r.map(x => x.height)), breed: document.documentElement.scrollWidth > innerWidth,
        inst: (() => { const a = document.querySelector('#ft-app'); return { nav: !!a.closest('.ft-links'), svg: !!a.querySelector('svg'), img: !!a.querySelector('img'), stijl: a.className }; })(),
        meta: document.querySelector('.ft-meta').innerText.replace(/\s+/g, ' ').trim(), metaKnop: !!document.querySelector('.ft-meta button:not(#ver-open)') }; });
    let s = await meet();
    ok(s.inst.nav && s.inst.svg && !s.inst.img && /ft-link/.test(s.inst.stijl), naam + ': Installeer is een gewone voetlink met pictogram: ' + JSON.stringify(s.inst));
    ok(!s.metaKnop && /^(Alleen online|Werkt offline|[A-Z][^·]*) ?v\d+\.\d+$/.test(s.meta), naam + ': onderaan staan alleen de status en de versie: ' + s.meta);
    await p.evaluate(() => { document.querySelector('#ft-app').hidden = false; document.querySelector('#at-open').hidden = false; }); await p.waitForTimeout(200); s = await meet();
    ok(s.n === 8 && s.links === kol && s.rijen.every(x => x === kol), naam + ': acht links in ' + kol + ' kolommen, geen link alleen op een rij: ' + JSON.stringify(s.rijen) + ' / ' + s.links);
    ok(s.laag >= 44 && !s.breed, naam + ': elke link minstens 44px hoog, niets breder dan het scherm');
    ok(!e.length, naam + ': geen scriptfouten ' + e.join(' | ')); await c.close(); }
  await b.close(); console.log(`voet-18-04: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
