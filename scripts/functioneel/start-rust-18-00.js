// v18.00: op Start staat onder de doelen één lichte regel "Hoofd vol? Kom even tot rust". Geen vijfde doel: het blijven er vier.
// Een tik opent Alle tools met Zakmes gekozen (daar staat Even pauze). Op gsm, iPad en laptop in beeld, 44px hoog, niets breder dan het scherm.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  const b = await chromium.launch();
  for (const [naam, w, h] of [['gsm', 390, 844], ['ipad', 820, 1180], ['laptop', 1366, 768]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await c.addInitScript(() => { try { if (!localStorage.getItem('oc-app.welkom-weg')) localStorage.setItem('oc-app.welkom-weg', 'true'); } catch {} });
    const p = await c.newPage(); const e = []; p.on('pageerror', x => e.push(String(x)));
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
    const s = await p.evaluate(() => { const r = document.querySelector('#sh-rust'), k = document.querySelector('#sh-rust-k'), rr = r.getBoundingClientRect(), st = document.querySelector('#stiles').getBoundingClientRect();
      return { t: r.innerText.replace(/\s+/g, ' ').trim(), inBeeld: rr.top >= 0 && rr.bottom <= innerHeight, onder: rr.top >= st.bottom - 1, kh: k.getBoundingClientRect().height, ic: !!r.querySelector('svg'),
        doelen: document.querySelectorAll('#stiles .stile').length, breed: document.documentElement.scrollWidth > innerWidth }; });
    ok(s.t === 'Hoofd vol? Kom even tot rust' && s.ic, naam + ': de regel staat er, met haar pictogram: ' + s.t);
    ok(s.inBeeld && s.onder && s.kh >= 44 && !s.breed, naam + ': onder de doelen, in beeld, 44px hoog, niets te breed: ' + JSON.stringify(s));
    ok(s.doelen === 4, naam + ': het blijven vier doelen (' + s.doelen + ')');
    await p.click('#sh-rust-k'); await p.waitForTimeout(800);
    ok(await p.evaluate(() => atSel.deel === 'zakmes' && /Adem/.test(document.body.innerText) && /Hier & Nu/.test(document.body.innerText)), naam + ': een tik opent Alle tools met Zakmes gekozen, met Adem en Hier & Nu');
    ok(!e.length, naam + ': geen scriptfouten ' + e.join(' | ')); await c.close(); }
  await b.close(); console.log(`start-rust-18-00: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
