// Weerstand: hoe staat een doelgroep er nu tegenover? (v18.27) Niet elke groep biedt weerstand.
// Vijf antwoorden als keuzerondjes in de kaart van de groep: tik kiest, nog eens tikken wist, pijltjes verplaatsen de focus.
// Het resultaat begint met één zin die bij het antwoord past; wie meegaat, krijgt de kop "Wat hen nog kan afremmen".
// De houding staat in Alle groepen vergelijken, in de tekst, in de CSV en in wat klaarligt voor het Dossier. Ze blijft na herladen.
// Regressie: oude gegevens zonder houding werken zoals voordien. Veiligheid: een onbekende of gesmokkelde waarde valt weg en wordt nooit uitgevoerd.
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970), S = process.env.SHOTS || '';
const fout = []; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
const A = { w10:0, w11:0, w12:0, w20:2, w21:2, w22:1, w30:0, w31:1, w32:0, w40:1, w41:0, w42:1, w50:0, w51:0, w52:1 };
(async () => { const b = await chromium.launch();
  for (const [naam, w, h, gsm] of [['gsm', 390, 844, true], ['ipad', 820, 1180, true], ['laptop', 1366, 900, false]]) {
    const c = await b.newContext({ viewport:{ width:w, height:h }, isMobile:gsm, hasTouch:gsm, serviceWorkers:'block' }); const p = await c.newPage(); const PE = []; p.on('pageerror', e => PE.push(String(e)));
    await p.addInitScript(() => { window.__xss = 0; });
    await p.goto(B + '/weerstand/', { waitUntil:'networkidle' }); await p.waitForTimeout(300);
    await p.evaluate(a => { ['Loket', 'Teamleiders'].forEach(n => { const g = newGroup(n); g.scans[0].a = Object.assign({}, a); state.groups.push(g); }); state.current = state.groups[0].id; state.view = 'res'; save(); render(); }, A);
    await p.waitForTimeout(300);
    const kn = await p.evaluate(() => [...document.querySelectorAll('#h-rij [role="radio"]')].map(e => ({ t:e.textContent.trim(), aan:e.getAttribute('aria-checked'), h:e.getBoundingClientRect().height, tab:e.tabIndex })));
    ok(kn.map(x => x.t).join('|') === 'Trekt mee|Gaat mee|Twijfelt|Haakt af|Verzet zich', naam + ': vijf antwoorden in vaste volgorde (' + kn.map(x => x.t).join(', ') + ')');
    ok(kn.every(x => x.aan === 'false') && kn.every(x => x.h >= 44) && kn.filter(x => x.tab === 0).length === 1, naam + ': niets gekozen bij een nieuwe groep, elke knop minstens 44 px hoog, één knop in de tabvolgorde');
    ok(!(await p.evaluate(() => document.querySelector('#view .banner.houd'))), naam + ': zonder keuze geen extra zin in het resultaat');
    ok(/Profiel van de weerstand/i.test(await p.locator('#view').innerText()), naam + ': zonder keuze blijft de kop Profiel van de weerstand');
    // kiezen
    await p.locator('#h-rij [data-h="twijfelt"]').click(); await p.waitForTimeout(250);
    let r = await p.evaluate(() => ({ aan:[...document.querySelectorAll('#h-rij [aria-checked="true"]')].map(e => e.dataset.h).join(), zin:(document.querySelector('#view .banner.houd') || {}).innerText || '', eerste:(document.querySelector('#view .banner') || {}).className || '', kop:document.querySelector('#view').innerText }));
    ok(r.aan === 'twijfelt' && /Deze groep twijfelt\./.test(r.zin) && /niet als tegenwerking/.test(r.zin), naam + ': Twijfelt gekozen, de zin staat in het resultaat');
    ok(/houd/.test(r.eerste) && /Profiel van de weerstand/i.test(r.kop), naam + ': de zin staat bovenaan, de kop blijft');
    await p.locator('#h-rij [data-h="trekt"]').click(); await p.waitForTimeout(250);
    r = await p.evaluate(() => ({ aan:[...document.querySelectorAll('#h-rij [aria-checked="true"]')].map(e => e.dataset.h).join(), zin:(document.querySelector('#view .banner.houd') || {}).innerText || '', kop:document.querySelector('#view').innerText }));
    ok(r.aan === 'trekt' && /Geef hen een rol/.test(r.zin), naam + ': Trekt mee: één keuze tegelijk, met de raad om hen een rol te geven');
    ok(/Wat hen nog kan afremmen/i.test(r.kop) && !/Profiel van de weerstand/i.test(r.kop), naam + ': wie meegaat, krijgt de kop Wat hen nog kan afremmen');
    // pijltjes verplaatsen de focus, de keuze blijft
    await p.locator('#h-rij [data-h="trekt"]').focus(); await p.keyboard.press('ArrowRight');
    ok(await p.evaluate(() => document.activeElement.dataset.h === 'gaat' && document.querySelector('#h-rij [aria-checked="true"]').dataset.h === 'trekt'), naam + ': pijltje rechts zet de focus op het volgende antwoord, de keuze blijft');
    // tekst, CSV, klaarleggen, vergelijking
    const uit = await p.evaluate(() => { const g = cur(); ocPublish(); return { tekst:asText(g), csv:asCSV(), deel:localStorage.getItem('oc.share.weerstand') || '' }; });
    ok(/Houding nu: trekt mee/.test(uit.tekst), naam + ': de tekst zegt de houding');
    ok(/Loket;;;houding;Trekt mee/.test(uit.csv.replace(/\r/g, '')), naam + ': de CSV heeft een rij met de houding');
    ok(/"note":"trekt mee · dominant: willen/.test(uit.deel), naam + ': wat klaarligt voor het Dossier begint met de houding (' + (uit.deel.match(/"note":"[^"]*"/) || [''])[0] + ')');
    await p.locator('#all-link').click(); await p.waitForTimeout(300);
    const cmp = await p.evaluate(() => [...document.querySelectorAll('#view .cmp')].map(e => e.innerText.replace(/\s+/g, ' ')));
    ok(cmp.length === 2 && cmp.filter(x => /Trekt mee ·/.test(x)).length === 1, naam + ': Alle groepen vergelijken toont de houding bij de groep die er een heeft');
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), naam + ': de vergelijking is niet breder dan het scherm');
    if (S) await p.screenshot({ path:S + '/houding-vergelijk-' + naam + '.png' });
    await p.locator('#view .cmp').first().click().catch(() => {}); await p.waitForTimeout(200);
    // blijft na herladen; nog eens tikken wist
    await p.reload({ waitUntil:'networkidle' }); await p.waitForTimeout(300);
    await p.evaluate(() => { state.current = state.groups[0].id; state.view = 'res'; save(); render(); }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => state.groups[0].houding === 'trekt' && document.querySelector('#h-rij [aria-checked="true"]').dataset.h === 'trekt'), naam + ': na herladen staat de keuze er nog');
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), naam + ': de kaart en het resultaat zijn niet breder dan het scherm');
    if (S) { await p.evaluate(() => { const e = document.getElementById('group-name'); scrollTo(0, e.getBoundingClientRect().top + scrollY - 16); }); await p.waitForTimeout(200); await p.screenshot({ path:S + '/houding-' + naam + '.png' }); }
    await p.locator('#h-rij [data-h="trekt"]').click(); await p.waitForTimeout(250);
    ok(await p.evaluate(() => state.groups[0].houding === '' && !document.querySelector('#h-rij [aria-checked="true"]') && !document.querySelector('#view .banner.houd')), naam + ': nog eens tikken wist de keuze');
    // regressie en veiligheid: oude gegevens zonder het veld, en een gesmokkelde waarde
    await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('weerstand.v1')); delete d.groups[0].houding; d.groups[1].houding = '<img src=x onerror="window.__xss=1">'; localStorage.setItem('weerstand.v1', JSON.stringify(d)); });
    await p.reload({ waitUntil:'networkidle' }); await p.waitForTimeout(400);
    r = await p.evaluate(() => { const uit = state.groups.map(g => { state.current = g.id; state.view = 'res'; render(); return { h:g.houding, zin:!!document.querySelector('#view .banner.houd'), balken:document.querySelectorAll('#view .bar-row').length, tekst:asText(g) }; }); return { uit, xss:window.__xss, img:!!document.querySelector('img[src="x"]') }; });
    ok(r.uit.every(x => x.h === '' && !x.zin && x.balken >= 5 && !/Houding nu/.test(x.tekst)), naam + ': gegevens zonder houding, of met een onbekende waarde, werken zoals voordien');
    ok(r.xss === 0 && !r.img, naam + ': een gesmokkelde waarde wordt nooit uitgevoerd');
    ok(!PE.length, naam + ': geen fouten in de pagina ' + PE.join(' | ')); await c.close(); }
  // het voorbeeld toont de twee soorten, en de uitleg noemt de vraag
  { const c = await b.newContext({ viewport:{ width:390, height:844 }, serviceWorkers:'block' }); const p = await c.newPage();
    await p.goto(B + '/weerstand/', { waitUntil:'networkidle' }); await p.waitForTimeout(300);
    await p.getByText('Voorbeeld bekijken').first().click(); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => state.groups.map(g => g.houding).join() === 'twijfelt,trekt'), 'het voorbeeld heeft een groep die twijfelt en een die meetrekt');
    ok(/Niet elke groep biedt weerstand/.test(await p.evaluate(() => document.querySelector('details.explain').textContent)), 'Hoe werkt dit? begint bij de houding');
    await c.close(); }
  await b.close(); console.log(fout.length ? fout.length + ' FOUT' : 'alles ok'); process.exit(fout.length ? 1 : 0); })();
