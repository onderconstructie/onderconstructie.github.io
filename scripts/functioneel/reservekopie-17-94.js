// v17.94: het venster Reservekopie, en de film die van de voet naar "Waarom deze app?" verhuist.
// Het venster Reservekopie. De uitleg over privacy staat er niet meer (één plek: Disclaimer en privacy); de instelling "Verberg namen" blijft.
// "Iets van dit toestel wissen" is een knop in dezelfde stijl als "Reservekopie terugzetten", en opent het wisvenster.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  const b = await chromium.launch();
  for (const [naam, w, h] of [['gsm', 390, 844], ['ipad', 820, 1180], ['laptop', 1366, 768]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', 'true'); } catch {} });
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(800);
    await p.click('#data-open'); await p.waitForTimeout(500);
    const r = await p.evaluate(() => { const s = document.querySelector('#data-sheet .sheet'), k = document.querySelector('#shared-exit'), t = document.querySelector('.dl-restore'), ks = getComputedStyle(k), ts = getComputedStyle(t);
      return { tekst: s.innerText, privacy: !!s.querySelector('details, a[href*="privacy"]'), knop: k.tagName === 'BUTTON' && k.classList.contains('dbtn') && !!k.querySelector('svg'), stijl: ks.backgroundColor === ts.backgroundColor && ks.borderRadius === ts.borderRadius && ks.fontSize === ts.fontSize && ks.textDecorationLine === 'none',
        breedte: Math.abs(k.getBoundingClientRect().width - t.getBoundingClientRect().width) < 2, hoog: k.getBoundingClientRect().height >= 44, verberg: !!document.querySelector('#priv-hide'), breed: document.documentElement.scrollWidth > innerWidth }; });
    ok(!/Privacy en gedeelde toestellen|IP-adres|geen server|Niets gaat naar een server|privacypagina/.test(r.tekst) && !r.privacy, naam + ': geen uitleg over privacy meer in het venster');
    ok(/Met een reservekopie bewaar je je werk in een bestand/.test(r.tekst), naam + ': de inleiding zegt wat een reservekopie doet');
    ok(r.knop && r.stijl && r.breedte && r.hoog, naam + ': wissen is een knop in de stijl van Reservekopie terugzetten: ' + JSON.stringify(r));
    ok(r.verberg, naam + ': de instelling Verberg namen blijft'); ok(!r.breed, naam + ': niets breder dan het scherm');
    await p.click('#priv-hide'); await p.waitForTimeout(300); ok(await p.evaluate(() => isPrivate()), naam + ': Verberg namen werkt nog'); await p.click('#priv-hide'); await p.waitForTimeout(200);
    await p.click('#shared-exit'); await p.waitForTimeout(500); ok(await p.isVisible('#exit-sheet'), naam + ': de knop opent het wisvenster');
    // de film: niet meer in de voet, wel in "Waarom deze app?"
    await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.evaluate(() => { document.querySelectorAll('.sheet-back').forEach(e => { e.hidden = true; }); });
    ok(await p.evaluate(() => !document.querySelector('.ft #film-open, .ft .ft-film:not(.ft-inst)')), naam + ': geen filmknop meer in de voet');
    await p.evaluate(() => document.querySelector('#waarom').showModal()); await p.waitForTimeout(300);
    const f = await p.evaluate(() => { const k = document.querySelector('#waarom #film-open'), b = k.getBoundingClientRect(), g = document.querySelector('#waarom-go').getBoundingClientRect(); return { zicht: b.height >= 44, boven: b.bottom <= g.top + 1, tekst: k.innerText.replace(/\s+/g, ' ').trim(), ico: !!k.querySelector('svg') }; });
    ok(f.zicht && f.boven && f.ico && /^Video\. Bekijk de essentie in 34 seconden\.$/.test(f.tekst), naam + ': de video staat in Waarom, onder de drie punten: ' + JSON.stringify(f));
    await p.click('#waarom #film-open'); await p.waitForTimeout(500); ok(await p.evaluate(() => document.querySelector('#film').open), naam + ': een tik opent de film');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok(await p.evaluate(() => !document.querySelector('#film').open && document.querySelector('#waarom').open), naam + ': na de film sta je weer in Waarom');
    ok(!errs.length, naam + ': geen scriptfouten ' + errs.join(' | '));
    await c.close();
  }
  await b.close(); console.log(`reservekopie-17-94: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
