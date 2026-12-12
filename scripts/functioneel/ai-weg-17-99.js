// v17.99: de weg naar "Laat je dossier tegenspreken" klopt voor een gebruiker.
// - Waarom en welkom zeggen waarom (verleren of nooit leren) en waar (je dossier); zoeken vindt het Dossier op tegenspraak, uitdagen, procesdossier, veranderdossier.
// - Op gsm en iPad springt een lichte link boven de nota naar de kaart; op laptop staat de kaart ernaast en is de link weg; zonder nota is er geen link te zien.
// - "Hoe werkt dit?" heeft een vijfde stap en noemt de drie lezers; de privacypagina zegt wat er gebeurt als je zelf kopieert.
// - In stap 1 staat "Waarom zo?" dicht, met het niveau Eigen keuze; open: inzicht, grens en één nagekeken bron (ook in BRONNEN.md).
// - De briefing zegt welke tools nog niets hebben (slim hergebruik), niet in het voorbeeld.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  const b = await chromium.launch();
  const nieuw = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await c.addInitScript(() => { try { if (!localStorage.getItem('oc-app.welkom-weg')) localStorage.setItem('oc-app.welkom-weg', 'true'); } catch {} }); const p = await c.newPage(); p._e = []; p.on('pageerror', e => p._e.push(String(e))); return [c, p]; };

  // 1. De app: zin en zoeken
  { const [c, p] = await nieuw(390, 844); await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1000);
    const zin = await p.evaluate(() => document.querySelector('#waarom-punten').innerText.replace(/\s+/g, ' '));
    ok(/Scherper nadenken\. In de tools zit geen AI: je denkt zelf\. Wil je daarna tegenspraak, dan leg je je dossier zelf voor aan een AI\./.test(zin), 'Waarom zet zelf denken voorop en zegt waar de AI komt: ' + zin.slice(0, 200));
    for (const q of ['tegenspraak', 'tegenspreken', 'uitdagen', 'procesdossier', 'veranderdossier']) {
      const r = await p.evaluate(async q => { document.querySelector('#search-open').click(); await new Promise(r => setTimeout(r, 250)); const i = document.querySelector('#search'); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 450));
        return [...document.querySelectorAll('a[href*="/dossier/"], [data-id="dossier"], [data-tool="dossier"]')].some(e => e.offsetParent) || /dos­sier|dossier/i.test([...document.querySelectorAll('.tool, [class*=tool]')].filter(e => e.offsetParent).map(e => e.innerText).join(' ')); }, q);
      ok(r, 'zoeken op "' + q + '" vindt het Dossier'); }
    ok(!p._e.length, 'app: geen scriptfouten ' + p._e.join(' | ')); await c.close(); }

  // 2. Het dossier op gsm, iPad en laptop
  for (const [naam, w, h, smal] of [['gsm', 390, 844, true], ['ipad', 820, 1180, true], ['laptop', 1366, 860, false]]) {
    const [c, p] = await nieuw(w, h); await p.goto(BASE + '/dossier/?soort=proces', { waitUntil: 'load' }); await p.waitForTimeout(900);
    ok(await p.evaluate(() => !document.querySelector('#teg-spring').offsetParent), naam + ': zonder nota is er geen springlink te zien');
    await p.click('#example'); await p.waitForTimeout(2000);
    const s = await p.evaluate(() => { const a = document.querySelector('#teg-spring'), r = a.getBoundingClientRect(); return { zicht: !!a.offsetParent, h: r.height, t: a.innerText.trim(), boven: r.top < document.querySelector('#nota').getBoundingClientRect().top, breed: document.documentElement.scrollWidth > innerWidth }; });
    ok(s.zicht === smal, naam + ': de springlink staat er ' + (smal ? 'wel' : 'niet') + ' (kaart ' + (smal ? 'onder' : 'naast') + ' de nota)');
    ok(!s.breed, naam + ': niets breder dan het scherm');
    if (smal) { ok(s.t === 'Laat je dossier tegenspreken' && s.h >= 44 && s.boven, naam + ': de link heet zoals de kaart, is 44px hoog en staat boven de nota');
      await p.click('#teg-spring'); await p.waitForTimeout(900);
      ok(await p.evaluate(() => { const r = document.querySelector('#teg-open').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && document.activeElement.id === 'teg-open'; }), naam + ': een tik brengt de knop in beeld, met de focus erop'); }
    else await p.evaluate(() => document.querySelector('#teg').scrollIntoView({ block: 'center' }));
    await p.click('#teg-open'); await p.waitForTimeout(350);
    let w1 = await p.evaluate(() => { const d = document.querySelector('#teg-w'); return { open: d.open, kop: d.querySelector('summary').innerText.replace(/\s+/g, ' ').trim(), aan: d.querySelectorAll('.teg-w-draad i.aan').length, h: d.querySelector('summary').getBoundingClientRect().height }; });
    ok(!w1.open && w1.kop === 'Waarom zo? Eigen keuze' && w1.aan === 1 && w1.h >= 44, naam + ': Waarom zo? staat dicht, met één knoop en Eigen keuze: ' + JSON.stringify(w1));
    await p.click('#teg-w summary'); await p.waitForTimeout(250);
    const w2 = await p.evaluate(() => { const d = document.querySelector('#teg-w'), a = d.querySelector('a'); return { open: d.open, t: d.querySelector('.teg-w-in').innerText.replace(/\s+/g, ' '), href: a.href, rel: a.rel, target: a.target, breed: document.querySelector('#teg-in').scrollWidth > document.querySelector('#teg-in').clientWidth + 1 }; });
    ok(w2.open && /Daarvoor staat hier geen onderzoek/.test(w2.t) && /Wat dit niet doet:/.test(w2.t) && /Schwenk, 1990/.test(w2.t), naam + ': open: inzicht, grens en bron');
    ok(w2.href === 'https://doi.org/10.1016/0749-5978(90)90051-A' && /noopener/.test(w2.rel) && w2.target === '_blank' && !w2.breed, naam + ': de bron is een veilige link, niets te breed');
    await p.click('#teg-go'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !tegTekst.includes('Dit vulde ik nog niet in')), naam + ': in het voorbeeld zegt de briefing niet dat er iets ontbreekt');
    const hoe = await p.evaluate(() => document.querySelector('#hoe-werkt-dit').textContent.replace(/\s+/g, ' '));
    ok(hoe.indexOf('Laat je tegenspreken') > 0 && hoe.indexOf('Laat je tegenspreken') < hoe.indexOf('Deel de nota') && /stuurgroep, proceseigenaar of sponsor/.test(hoe) && /je kopieert zelf/.test(hoe), naam + ': Hoe werkt dit? heeft de stap Laat je tegenspreken, voor Deel de nota, en noemt de drie lezers');
    ok(!p._e.length, naam + ': geen scriptfouten ' + p._e.join(' | ')); await c.close(); }

  // 3. Slim hergebruik: een eigen dossier met alleen een Projectopdracht: de briefing noemt wat nog leeg is
  { const [c, p] = await nieuw(390, 844); await p.goto(BASE + '/dossier/?soort=project', { waitUntil: 'load' }); await p.waitForTimeout(800);
    await p.click('#example'); await p.waitForTimeout(2000);
    await p.evaluate(() => { delete cur().voorbeeld; localStorage.removeItem('risico.v1'); localStorage.removeItem('risicomatrix.v1'); Object.keys(localStorage).filter(k => /risico/i.test(k)).forEach(k => localStorage.removeItem(k)); save(); render(); }); await p.waitForTimeout(500);
    const mis = await p.evaluate(() => M.ontbreekt.map(t => t.naam));
    await p.evaluate(() => document.querySelector('#teg-open').click()); await p.waitForTimeout(300); await p.click('#teg-go'); await p.waitForTimeout(300);
    const t = await p.evaluate(() => tegTekst);
    ok(mis.length > 0 && /Dit vulde ik nog niet in, dat weet ik al: [^\n]+\. Zeg alleen wat daarvan het zwaarst weegt\./.test(t) && t.includes(mis[0]), 'de briefing noemt wat nog niet ingevuld is: ' + mis.join(', ') + ' / ' + (t.match(/Dit vulde[^\n]*/) || [''])[0]);
    ok(!p._e.length, 'hergebruik: geen scriptfouten ' + p._e.join(' | ')); await c.close(); }

  // 4. Privacy en bronnenlijst
  { const [c, p] = await nieuw(390, 844); await p.goto(BASE + '/privacy/', { waitUntil: 'load' }); await p.waitForTimeout(600);
    ok(/leest geen AI mee, tenzij je zelf je dossier kopieert naar een AI-tool\. Dan gelden de regels van die tool\./.test(await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))), 'privacy zegt wat er gebeurt als je zelf kopieert');
    const br = fs.readFileSync(path.join(__dirname, '..', '..', 'BRONNEN.md'), 'utf8');
    ok(/Schwenk, 1990/.test(br) && br.includes('https://doi.org/10.1016/0749-5978(90)90051-A'), 'de bron staat in BRONNEN.md'); await c.close(); }

  await b.close(); console.log(`ai-weg-17-99: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
