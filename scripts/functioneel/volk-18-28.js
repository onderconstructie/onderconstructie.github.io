// Weerstand, Alle groepen vergelijken: "Je mensen in één beeld" (v18.28).
// Elke persoon een bol, per houding een rij, met het aantal en de groepen. De zin erboven telt wat jij aanduidde.
// Een groep zonder aantal is een open bol. Bij meer dan 240 mensen staat één bol voor meer personen, en dat staat erbij.
// De raad eronder volgt vaste regels. Een tik op een groep opent ze. De lijst per groep blijft eronder staan.
// Regressie: gegevens zonder houding of zonder aantal werken. Veiligheid: een naam met code wordt nooit uitgevoerd.
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970), S = process.env.SHOTS || '';
const fout = []; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
const zet = (p, groepen) => p.evaluate(gs => { state.groups = []; gs.forEach(([n, s, h]) => { const g = newGroup(n); g.size = String(s); g.houding = h; g.scans[0].a = { w10:1, w20:2, w40:1 }; state.groups.push(g); }); state.current = state.groups[0].id; state.view = 'all'; save(); render(); }, groepen);
const lees = p => p.evaluate(() => { const v = document.getElementById('volk'); if (!v) return null; return { zin:v.querySelector('.volk-zin').innerText.replace(/\s+/g, ' '), tip:(v.querySelector('.volk-tip') || {}).innerText || '', noot:v.querySelector('.volk-noot').innerText,
  rijen:[...v.querySelectorAll('.volk-rij')].map(r => ({ h:r.dataset.h, l:r.querySelector('.volk-l').textContent, n:r.querySelector('.volk-n').textContent, bollen:r.querySelectorAll('.volk-b i:not(.sp):not(.open)').length, open:r.querySelectorAll('.volk-b i.open').length, gs:[...r.querySelectorAll('.volk-g button')].map(b => b.textContent) })),
  lijst:document.querySelectorAll('#view .cmp').length, breed:document.documentElement.scrollWidth > innerWidth + 1 }; });
(async () => { const b = await chromium.launch();
  for (const [naam, w, h, gsm] of [['gsm', 390, 844, true], ['ipad', 820, 1180, true], ['laptop', 1366, 900, false]]) {
    const c = await b.newContext({ viewport:{ width:w, height:h }, isMobile:gsm, hasTouch:gsm, serviceWorkers:'block' }); const p = await c.newPage(); const PE = []; p.on('pageerror', e => PE.push(String(e)));
    await p.addInitScript(() => { window.__xss = 0; }); await p.goto(B + '/weerstand/', { waitUntil:'networkidle' }); await p.waitForTimeout(300);
    await zet(p, [['Loket <img src=x onerror="window.__xss=1">', 14, 'twijfelt'], ['Teamleiders', 5, 'trekt'], ['Dossierbeheerders', 9, 'gaat'], ['Backoffice', 6, 'haakt'], ['Juristen', 3, 'verzet'], ['Onthaal', '', '']]); await p.waitForTimeout(400);
    let r = await lees(p);
    ok(!!r && r.zin === 'Van de 37 mensen trekken er 5 mee, gaan er 9 mee, twijfelen er 14, haken er 6 af en verzetten er 3 zich.', naam + ': de zin telt de mensen per houding (' + (r && r.zin) + ')');
    ok(r.rijen.map(x => x.h).join() === 'trekt,gaat,twijfelt,haakt,verzet,' && r.rijen.map(x => x.bollen).join() === '5,9,14,6,3,0' && r.rijen.map(x => x.n).join() === '5,9,14,6,3,?', naam + ': vijf rijen in vaste volgorde, elke persoon een bol, het aantal ernaast');
    ok(r.rijen[5].open === 1 && r.rijen[5].l === 'Nog niet aangeduid' && /open bol/.test(r.noot) && /Eén bol is één persoon/.test(r.noot) && /geen meting/.test(r.noot), naam + ': een groep zonder aantal en zonder houding is een open bol, met uitleg');
    ok(/Geef wie meetrekt een rol/.test(r.tip), naam + ': de raad: wie meetrekt een rol geven');
    ok(r.lijst === 6 && !r.breed, naam + ': de lijst per groep staat er nog onder, niets breder dan het scherm');
    ok(await p.evaluate(() => window.__xss === 0 && !document.querySelector('img[src="x"]')), naam + ': een naam met code wordt nooit uitgevoerd');
    if (S) { await p.waitForTimeout(1700); await p.evaluate(() => { const e = document.getElementById('volk'); scrollTo(0, e.getBoundingClientRect().top + scrollY - 20); }); await p.waitForTimeout(200); await p.screenshot({ path:S + '/volk-' + naam + '.png' }); }
    // een tik op een groep opent ze
    await p.locator('#volk .volk-g button', { hasText:'Juristen' }).click(); await p.waitForTimeout(300);
    ok(await p.evaluate(() => cur().name === 'Juristen' && state.view === 'res'), naam + ': een tik op een groep in het beeld opent die groep');
    // enkelvoud, niemand die trekt
    await zet(p, [['A', 1, 'gaat'], ['B', 1, 'twijfelt']]); await p.waitForTimeout(250); r = await lees(p);
    ok(r.zin === 'Van de 2 mensen gaat er 1 mee en twijfelt er 1.' && /niemand trekt/.test(r.tip) && r.rijen[0].n === '0' && r.rijen.length === 5, naam + ': enkelvoud klopt, lege rijen blijven staan, raad bij niemand die trekt (' + r.zin + ')');
    await zet(p, [['A', 4, 'haakt'], ['B', 2, 'verzet']]); await p.waitForTimeout(250); r = await lees(p);
    ok(/Niemand gaat al mee/.test(r.tip), naam + ': raad als niemand meegaat');
    // gegevens zonder houding (zoals vóór v18.27) en zonder aantal
    await zet(p, [['A', 8, ''], ['B', '', '']]); await p.waitForTimeout(250); r = await lees(p);
    ok(r.zin === 'Van de 8 mensen weet je nog niet hoe ze ertegenover staan.' && /Duid per groep aan/.test(r.tip) && r.rijen[5].bollen === 8 && r.rijen[5].open === 1 && r.lijst === 2, naam + ': zonder houding: een eerlijke zin en de vraag om ze aan te duiden');
    await zet(p, [['A', '', 'trekt'], ['B', '', 'twijfelt']]); await p.waitForTimeout(250); r = await lees(p);
    ok(/Vul bij je groepen het aantal personen in/.test(r.zin) && r.rijen[0].open === 1 && r.rijen[2].open === 1, naam + ': zonder aantallen: de vraag om ze in te vullen, de groepen als open bol');
    // veel mensen: één bol staat voor meer personen
    await zet(p, [['Stad', 1800, 'gaat'], ['Zorg', 700, 'twijfelt']]); await p.waitForTimeout(300); r = await lees(p);
    ok(/Van de 2500 mensen gaan er 1800 mee en twijfelen er 700\./.test(r.zin) && /Eén bol staat voor 20 mensen/.test(r.noot) && r.rijen[1].bollen === 90 && r.rijen[2].bollen === 35 && !r.breed, naam + ': 2500 mensen: één bol staat voor 20, en dat staat erbij (' + r.rijen[1].bollen + ', ' + r.rijen[2].bollen + ')');
    ok(!PE.length, naam + ': geen fouten in de pagina ' + PE.join(' | ')); await c.close(); }
  await b.close(); console.log(fout.length ? fout.length + ' FOUT' : 'alles ok'); process.exit(fout.length ? 1 : 0); })();
