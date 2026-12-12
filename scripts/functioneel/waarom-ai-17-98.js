// v17.98: "Waarom deze app?" en het welkom zeggen waar AI past: eerst denk je zelf, daarna mag een AI je werk tegenspreken.
// Niet als antwoord, wel om het scherper te maken. Zelfde zin op beide plaatsen; de oude zin is weg. Op een gewone gsm past Waarom zonder schuiven. Op gsm, iPad en laptop leesbaar, niets breder dan het scherm.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
const ZIN = 'Eerst jij, dan de AI. Wie het denkwerk aan AI overlaat, dreigt het te verleren of leert het nooit. Hier denk je eerst zelf. Daarna daagt een AI je dossier uit, zodat je scherper nadenkt.';
(async () => {
  const b = await chromium.launch();
  for (const [naam, w, h] of [['gsm', 390, 844], ['ipad', 820, 1180], ['laptop', 1366, 768]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); const p = await c.newPage();
    const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForSelector('#wiz[open]'); await p.waitForTimeout(600);
    const punten = sel => p.evaluate(s => [...document.querySelectorAll(s)].map(li => li.innerText.replace(/\s+/g, ' ').replace(/ Privacy$/, '').trim()), sel);
    const wz = await punten('.wz-punten li');
    ok(wz.length === 3 && wz[1] === ZIN, naam + ': het welkom zegt eerst jij, dan de AI: ' + wz[1]);
    ok(!(await p.evaluate(() => document.body.innerHTML.includes('Jij beslist, met je hoofd en je hart.'))), naam + ': de oude zin is weg');
    await p.click('#wz-skip'); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector('#waarom-open').click()); await p.waitForTimeout(500);
    const wr = await punten('#waarom-punten li');
    ok(wr.length === 3 && wr[1] === ZIN, naam + ': Waarom deze app? zegt hetzelfde: ' + wr[1]);
    if (naam === 'gsm') ok(await p.evaluate(() => { const d = document.querySelector('#waarom'); return d.scrollHeight <= d.clientHeight + 1 && d.scrollTop === 0; }), 'gsm: Waarom deze app? past zonder schuiven, het logo bovenaan blijft heel');
    ok(await p.evaluate(() => { const d = document.querySelector('#waarom'); return d.scrollWidth <= d.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth; }), naam + ': niets breder dan het scherm');
    ok(!errs.length, naam + ': geen scriptfouten ' + errs.join(' | ')); await c.close();
  }
  await b.close(); console.log(`waarom-ai-17-98: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
