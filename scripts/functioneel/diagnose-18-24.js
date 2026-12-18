// Diagnose als eerste stap van "Begeleid een verandering" (v18.24): de Gap-analyse, met een eigen naam en vraag in het plan.
// Kort 7 stappen, uitgebreid 13. In de plannen voor project en proces blijft de stap Gap-analyse heten. De balk zegt stap 1 en Diagnose,
// de tool die opent is de Gap-analyse. "Waarom zo?" van de Gap-analyse: Deels onderbouwd, met één nagekeken bron die ook in BRONNEN.md staat.
// Gsm, iPad en laptop: niets breder dan het scherm. Veiligheid: de naam van de verandering wordt nooit als code uitgevoerd.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const B = process.env.BASE || 'http://127.0.0.1:8970', S = process.env.SHOTS || '';
(async () => { const b = await chromium.launch(); const fout = []; const ok = (v, t) => { console.log((v ? '  ok  ' : '  FOUT ') + t); if (!v) fout.push(t); };
  const DOI = 'https://doi.org/10.5465/annals.2016.0095';
  for (const [naam, w, h, gsm] of [['gsm', 390, 844, true], ['ipad', 820, 1180, true], ['laptop', 1366, 900, false]]) {
    const c = await b.newContext({ viewport:{ width:w, height:h }, isMobile:gsm, hasTouch:gsm, serviceWorkers:'block' }); const p = await c.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('oc-app.welkom-weg', '1'); window.__xss = 0; });
    await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
    const st = await p.evaluate(() => { const f = r => trajectStappen('verandering').filter(s => inRoute(s, 'verandering', r)).map(s => ({ id:s.t.id, t:s.t.title, q:(TRAJECTEN.find(x => x.id === 'verandering').q || {})[s.t.id] || s.t.sub }));
      return { kort:f('kort'), vol:f('vol'), klaar:klaarAls('verandering', trajectStappen('verandering')[0]), project:trajectStappen('project').find(s => s.t.id === 'gap').t.title, proces:trajectStappen('proces').find(s => s.t.id === 'gap').t.title, note:TRAJECTEN.find(x => x.id === 'verandering').note }; });
    ok(st.kort.length === 7 && st.vol.length === 13, naam + ': kort 7 stappen, uitgebreid 13 (' + st.kort.length + ', ' + st.vol.length + ')');
    ok(st.kort[0].id === 'gap' && st.vol[0].id === 'gap' && st.kort[0].t === 'Diagnose' && st.kort[0].q === 'Welk probleem lost dit op?', naam + ': de eerste stap is de Gap-analyse, heet Diagnose en vraagt welk probleem dit oplost');
    ok(st.kort[1].id === 'stakeholders', naam + ': daarna komt de Betrokkenenradar, zoals voordien');
    ok(/cijfer of een voorbeeld/.test(st.klaar), naam + ': klaar als je het probleem kunt tonen (' + st.klaar + ')');
    ok(st.project === 'Gap-analyse' && st.proces === 'Gap-analyse', naam + ': in project en proces heet de stap gewoon Gap-analyse');
    ok(/waarom het moet/.test(st.note), naam + ': de ondertitel van het plan begint bij het waarom');
    // beginnen zoals een gebruiker, met een naam die code probeert te smokkelen
    const tegel = p.getByText('Begeleid een verandering').first(); await tegel.click(); await p.waitForTimeout(600);
    if (!(await p.locator('#pn-form').isVisible().catch(() => false))) { const k = p.locator('button:visible').filter({ hasText:/^\s*Begin/ }).first(); if (await k.count()) { await k.click(); await p.waitForTimeout(600); } }
    ok(await p.locator('#pn-form').isVisible().catch(() => false), naam + ': het plan vraagt eerst de naam van de verandering');
    ok(/7 stappen/.test(await p.locator('#pn-rk').innerText()) && /13 stappen/.test(await p.locator('#pn-rv').innerText()), naam + ': de keuze toont 7 en 13 stappen');
    await p.fill('#pn-name', 'Nieuw <img src=x onerror="window.__xss=1"> werken'); await p.click('#pn-ok'); await p.waitForTimeout(3000);
    const balk = (await p.locator('#pathbar').innerText().catch(() => '')).replace(/\s+/g, ' ');
    ok(/Diagnose/.test(balk), naam + ': de balk van het plan zegt Diagnose (' + balk.slice(0, 80) + ')');
    const lab = await p.locator('#pathbar .pb-where').getAttribute('aria-label').catch(() => '') || '';
    ok(/stap 1 van 7/.test(lab + ' ' + balk), naam + ': stap 1 van 7');
    const fr = p.frames().find(f => f !== p.mainFrame() && /\/gap\//.test(f.url())); ok(!!fr, naam + ': de tool die opent is de Gap-analyse');
    ok(/Betrokkenenradar/.test(await p.locator('#pathbar .pb-next').getAttribute('aria-label').catch(() => '') || ''), naam + ': de volgende stap is de Betrokkenenradar');
    const breed = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), breedIn = fr ? await fr.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1) : false;
    ok(!breed && !breedIn, naam + ': niets breder dan het scherm');
    ok(await p.evaluate(() => window.__xss) === 0 && (!fr || await fr.evaluate(() => !window.__xss && !document.querySelector('img[src="x"]'))), naam + ': de naam wordt nooit als code uitgevoerd');
    if (S) await p.screenshot({ path:S + '/diagnose-' + naam + '.png' });
    // de lijst van stappen
    await p.locator('#pathbar .pb-where').click().catch(() => {}); await p.waitForTimeout(900);
    const lijst = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
    ok(/Diagnose Welk probleem lost dit op\?/.test(lijst) && /Borgen Blijft het ook zo\?/.test(lijst), naam + ': de lijst toont Diagnose bovenaan en Borgen onderaan');
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), naam + ': de lijst is niet breder dan het scherm');
    if (S) await p.screenshot({ path:S + '/diagnose-lijst-' + naam + '.png' });
    ok(!js.length, naam + ': geen scriptfouten ' + js.join(' | ')); await c.close(); }
  // Waarom zo? in de Gap-analyse, los geopend
  { const c = await b.newContext({ viewport:{ width:390, height:844 }, serviceWorkers:'block' }); const p = await c.newPage();
    await p.goto(B + '/gap/#hoe-werkt-dit', { waitUntil:'load' }); await p.waitForTimeout(900);
    const r = await p.evaluate(() => { const w = document.querySelector('details.explain .oc-w'); if (!w) return null; return { aan:w.querySelectorAll('.oc-w-draad i.aan').length, label:w.querySelector('.oc-w-stevig').textContent.trim(), tekst:w.textContent, links:[...w.querySelectorAll('a')].map(a => a.getAttribute('href')), breed:document.documentElement.scrollWidth > innerWidth + 1 }; });
    ok(r && r.aan === 2 && r.label === 'Deels onderbouwd', 'Waarom zo? van de Gap-analyse: twee knopen, Deels onderbouwd');
    ok(r && /diagnose vooraf/.test(r.tekst) && /Stouten e\.a\., 2018/.test(r.tekst) && r.links.includes(DOI) && !r.breed, 'het kaartje noemt de diagnose, de bron en de link naar de DOI');
    if (S) { await p.locator('details.explain .oc-w').scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(300); await p.screenshot({ path:S + '/diagnose-waarom.png' }); }
    await c.close(); }
  const br = fs.readFileSync(path.join(__dirname, '..', '..', 'BRONNEN.md'), 'utf8');
  ok(/Stouten, J\., Rousseau, D\. M\., & De Cremer, D\. \(2018\)/.test(br) && br.includes('| Gap-analyse | 2 |') && br.includes(DOI) && br.includes('DOI 10.5465/annals.2016.0095'), 'de bron staat in BRONNEN.md, in de tabel en bij de volledige verwijzingen');
  ok(!/Impactanalyse, Gap-analyse/.test(br), 'de Gap-analyse staat niet meer bij de tools zonder bron');
  const tj = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'tools.json'), 'utf8')).find(t => t.id === 'gap'), kop = fs.readFileSync(path.join(__dirname, '..', '..', 'gap', 'index.html'), 'utf8').match(/<meta name="oc:traject" content="([^"]+)"/)[1];
  ok(tj.traject.some(x => x.naam === 'verandering' && x.stap === 0) && /verandering:0/.test(kop), 'tools.json en de kop van de tool zeggen hetzelfde over de plaats in het plan');
  console.log(fout.length ? fout.length + ' FOUT' : 'alles ok'); await b.close(); process.exit(fout.length ? 1 : 0); })();
