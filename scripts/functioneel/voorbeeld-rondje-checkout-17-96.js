// v17.96: Rondje en Check-out hebben een voorbeeld, zoals de andere stappen van een plan.
// Leeg: de knop "Voorbeeld bekijken". Een tik: het voorbeeld (5 mensen, het digitaal loket) met de balk, het label in de kiezer en het overzicht.
// Het blijft na herladen. Bekijken is geen werk voor de app; "Maak er mijn eigen van" wel. Wis voorbeeld haalt het weg, met Ongedaan.
// Wie al iets invulde, verliest niets: het voorbeeld komt ernaast, en de knop staat alleen bij een leeg formulier.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
const T = [{ id: 'rondje', key: 'rondje.v1', veld: '#rd-vraag', eigen: /rondje is nu van jou/ }, { id: 'check-out', key: 'check-out.v1', veld: '#q-idee', eigen: /check-out is nu van jou/ }];
(async () => {
  const b = await chromium.launch();
  for (const t of T) for (const [naam, w, h] of [['gsm', 390, 844], ['laptop', 1366, 768]]) {
    const L = t.id + ' ' + naam;
    const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + '/' + t.id + '/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
    const st = () => p.evaluate(k => { const d = JSON.parse(localStorage.getItem(k) || 'null'), z = s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; };
      return { knop: z('#vb-show'), balk: z('#vb-bar'), label: !!document.querySelector('#ocKiezer .oc-pk-vb'), sessies: d ? d.sessies.length : 0, vb: d ? d.sessies.filter(s => s.voorbeeld).length : 0, tel: (document.querySelector('#tel') || {}).textContent, ov: z('#p-ov'), toast: (document.querySelector('.toast, #toast') || {}).textContent || '', breed: document.documentElement.scrollWidth > innerWidth,
        werk: JSON.stringify((JSON.parse(localStorage.getItem('oc-app.werk-pp') || '{}'))[location.pathname.replace(/\//g, '')] || null) }; }, t.key);
    let s = await st(); const werk0 = s.werk;
    ok(s.knop && !s.balk && !s.label, L + ': leeg: de knop Voorbeeld bekijken, geen balk');
    await p.click('#vb-show'); await p.waitForTimeout(1500); s = await st();
    ok(s.balk && s.label && s.vb === 1 && s.sessies === 1 && s.tel === '5' && s.ov && /Voorbeeld geladen/.test(s.toast), L + ': het voorbeeld staat er, met balk, label en overzicht: ' + JSON.stringify(s));
    ok(!s.knop && !s.breed, L + ': in het voorbeeld staat de knop er niet, niets breder dan het scherm');
    ok(s.werk === werk0, L + ': een voorbeeld bekijken is geen werk voor de app (' + werk0 + ' / ' + s.werk + ')');
    ok(/digitaal loket/.test(await p.evaluate(() => document.querySelector('#p-ov').innerText + document.querySelector('#ocKiezer').innerText)), L + ': het voorbeeld speelt in de wereld van de andere voorbeelden');
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1200); s = await st(); ok(s.balk && s.label && s.vb === 1, L + ': na herladen staat het voorbeeld er nog');
    // wissen met Ongedaan
    await p.click('#vb-wis'); await p.waitForTimeout(600); s = await st(); ok(!s.balk && s.vb === 0 && s.sessies === 1 && s.knop && /Voorbeeld gewist/.test(s.toast), L + ': Wis voorbeeld haalt het weg en je staat weer leeg');
    const on = p.locator('.toast button, #toast button').filter({ hasText: /Ongedaan/ }).first(); ok(await on.count() > 0, L + ': de melding biedt Ongedaan'); await on.click(); await p.waitForTimeout(600); s = await st(); ok(s.balk && s.vb === 1, L + ': Ongedaan zet het voorbeeld terug');
    // eigen maken
    await p.click('#vb-eigen'); await p.waitForTimeout(1500); s = await st(); ok(!s.balk && !s.label && s.vb === 0 && s.sessies === 1 && t.eigen.test(s.toast), L + ': Maak er mijn eigen van haalt het label weg: ' + s.toast);
    ok(s.werk !== werk0, L + ': en dan telt het wel als werk (' + s.werk + ')');
    // wie al iets invulde: het voorbeeld komt ernaast, niets gaat verloren
    await p.evaluate(k => localStorage.removeItem(k), t.key); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1000);
    await p.fill(t.veld, 'Mijn eigen tekst'); await p.waitForTimeout(700); s = await st(); ok(!s.knop, L + ': wie iets invulde, ziet de knop niet meer');
    await p.evaluate(() => document.querySelector('#vb-show').click()); await p.waitForTimeout(900); s = await st(); ok(s.sessies === 2 && s.vb === 1 && /Mijn eigen tekst/.test(await p.evaluate(k => localStorage.getItem(k), t.key)), L + ': het voorbeeld komt naast je werk, niets gaat verloren');
    ok(!errs.length, L + ': geen scriptfouten ' + errs.join(' | '));
    await c.close();
  }
  // in de app, met een actief project: een voorbeeld bekijken zet de stap niet op gedaan; er je eigen van maken wel
  { const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', 'true'); } catch {} });
    const p = await c.newPage(); const app = async () => { await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(900); return p.evaluate(() => ['rondje', 'check-out'].map(id => hasDataP(byId[id])).join()); };
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(900); await p.evaluate(() => projOpslaan('Proefproject'));
    ok((await app()) === 'false,false', 'app: leeg is geen werk');
    for (const t of T) { await p.goto(BASE + '/' + t.id + '/', { waitUntil: 'load' }); await p.waitForTimeout(1000); await p.click('#vb-show'); await p.waitForTimeout(1300); }
    ok((await app()) === 'false,false', 'app: een voorbeeld bekijken zet de stap niet op gedaan');
    for (const t of T) { await p.goto(BASE + '/' + t.id + '/', { waitUntil: 'load' }); await p.waitForTimeout(1000); await p.click('#vb-eigen'); await p.waitForTimeout(1600); }
    ok((await app()) === 'true,true', 'app: er je eigen van maken telt wel als werk in dit project');
    await c.close(); }
  await b.close(); console.log(`voorbeeld-rondje-checkout-17-96: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
