// v17.92: het eerste scherm van de welkomstgids zegt hetzelfde als "Waarom deze app?": dezelfde drie punten, woord voor woord.
// Op een gewone gsm (390 x 844) past alles zonder schuiven, ook de video. Niets maakt de pagina breder.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  const b = await chromium.launch();
  for (const [naam, w, h] of [['gsm', 390, 844], ['ipad', 820, 1180], ['laptop', 1366, 768]]) {
    const c = await b.newContext({ viewport: { width: w, height: h } }); const p = await c.newPage();
    const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForSelector('#wiz[open]'); await p.waitForTimeout(700);
    const r = await p.evaluate(() => {
      const t = e => e.textContent.replace(/\s+/g, ' ').trim();
      const wz = [...document.querySelectorAll('#wiz .wz-punten li')].map(l => t(l).replace(/ Privacy$/, ''));
      const wr = [...document.querySelectorAll('#waarom-punten li')].map(t);
      const s = document.querySelector('#wiz .wz-scherm:not([hidden]) .wz-in'), g = document.querySelector('#wz-start').getBoundingClientRect();
      return { wz, wr, p: t(document.querySelector('#wiz .wz-scherm .wz-p')), schuift: s.scrollHeight > s.clientHeight + 1, film: !!document.querySelector('#film, #film-open, #wz-film, .wr-film, .wz-film, video'), knop: g.bottom <= innerHeight, breed: document.documentElement.scrollWidth > innerWidth, priv: !!document.querySelector('#wiz .wz-punten a.wz-priv') };
    });
    ok(r.wz.length === 3 && r.wr.length === 3, naam + ': drie punten in beide vensters');
    r.wz.forEach((x, i) => ok(x === r.wr[i], naam + ': punt ' + (i + 1) + ' is hetzelfde als in Waarom: "' + x + '" / "' + r.wr[i] + '"'));
    ok(/verdrinkt in de chaos van het werk/.test(r.p), naam + ': de inleiding spreekt wie verdrinkt in de chaos aan');
    ok(!/AI-|toolbox/i.test(r.p + r.wz.join(' ')), naam + ': geen verboden woorden');
    ok(!r.schuift, naam + ': alles past zonder schuiven'); ok(!r.film, naam + ': er staat geen video meer (v18.09)'); ok(r.knop, naam + ': de knop staat in beeld');
    ok(!r.breed, naam + ': de pagina wordt niet breder'); ok(r.priv, naam + ': de link Privacy staat er nog');
    await p.click('#wz-start'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.querySelector('#wiz .wz-scherm[data-scherm="2"]').hidden), naam + ': Aan de slag gaat naar het tweede scherm');
    ok(!errs.length, naam + ': geen scriptfouten ' + errs.join(' | '));
    await c.close();
  }
  await b.close(); console.log(`welkom-waarom-17-92: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
