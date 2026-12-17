// v18.17: Agenda en Check-out lichter (panel v18.14, punten 4 en 7).
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8970';
let goed = 0, fout = 0; const ok = (v, t) => { if (v) goed++; else { fout++; console.log('  FOUT ' + t); } };
const zie = (p, s) => p.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).length, s);
(async () => { const b = await chromium.launch();
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['ipad', { width:820, height:1180 }], ['laptop', { width:1366, height:768 }]]) {
    const c = await b.newContext({ viewport:vp, serviceWorkers:'block', locale:'nl-BE' }); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 140)));
    // ---- Agenda ----
    await p.goto(B + '/agenda/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
    await p.locator('#begin-btn').click(); await p.waitForTimeout(300);
    await p.fill('#add-t', 'Budget <b>2027</b>'); await p.keyboard.press('Enter'); await p.fill('#add-t', 'Stand van zaken'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    ok(await zie(p, '.punt') === 2 && await zie(p, '.punt .doel') === 0 && await zie(p, '.punt .p-velden') === 0, w + ': een nieuw punt toont alleen onderwerp en minuten');
    ok(await zie(p, '.punt .stap') === 2 && await zie(p, '.punt [data-meer]') === 2, w + ': minuten en de knop Meer staan er');
    ok(await zie(p, '#duur') === 0 && await zie(p, '#plaats') === 0 && await zie(p, '#datum') === 1 && await zie(p, '#begin') === 1, w + ': bovenaan alleen datum en begin');
    ok(!(await p.evaluate(() => /Zonder doel|Kies een geplande duur/.test(document.body.innerText))), w + ': geen "Zonder doel" en geen aansporing meer');
    ok(!(await p.evaluate(() => !!document.querySelector('.punt b'))), w + ': veiligheid: een onderwerp met opmaak blijft tekst');
    const knop = p.locator('.punt [data-meer]').first(); const maat = await knop.boundingBox();
    ok(maat && maat.height >= 44, w + ': de knop Meer is groot genoeg voor een vinger (' + (maat && Math.round(maat.height)) + ')');
    await knop.click(); await p.waitForTimeout(200);
    ok(await zie(p, '.punt .doel') === 1 && await zie(p, '.punt .p-velden') === 1 && (await knop.getAttribute('aria-expanded')) === 'true' && /Minder/.test(await knop.innerText()), w + ': Meer toont doel, wie en materiaal van dat ene punt');
    await knop.click(); await p.waitForTimeout(150); ok(await zie(p, '.punt .doel') === 0, w + ': Minder klapt het weer dicht');
    await knop.click(); await p.locator('.punt .doel [data-doel]').nth(2).click(); await p.waitForTimeout(400);
    ok(await zie(p, '.punt .doel') === 1 && await zie(p, '.punt [data-meer]') === 1 && await p.evaluate(() => !document.querySelector('.punt.meer [data-meer]')), w + ': een punt met een doel blijft open, zonder knop om het te verbergen');
    await p.locator('#meta-meer').click(); await p.waitForTimeout(200);
    ok(await zie(p, '#duur') === 1 && await zie(p, '#plaats') === 1, w + ': Duur en plaats opent beide velden');
    await p.selectOption('#duur', { index:2 }); await p.waitForTimeout(400);
    await p.reload({ waitUntil:'networkidle' }); await p.waitForTimeout(500);
    ok(await zie(p, '#duur') === 1 && await zie(p, '#meta-meer') === 0, w + ': na herladen blijft een ingevulde duur in beeld');
    ok(await zie(p, '.punt .doel') === 1, w + ': na herladen staat het punt met een doel open, het lege dicht');
    ok(await p.evaluate(() => document.querySelectorAll('.punt').length === 2 && cur().punten[0].doel !== ''), w + ': regressie: niets van je agenda ging verloren');
    ok(await zie(p, '#start-btn') === 1 && await zie(p, '#naar-notities') === 1, w + ': Start de vergadering en Naar Vergadernotities staan er');
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), w + ': Agenda: niets steekt uit');
    // ---- Check-out ----
    await p.goto(B + '/check-out/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
    try { await p.locator('.oc-begin:visible').first().click({ timeout:1500 }); } catch {}
    await p.waitForTimeout(300);
    ok(await zie(p, '.vraag') === 1 && await zie(p, '#q-idee') === 1 && await zie(p, '#w1') === 0, w + ': Check-out begint met één vraag');
    ok(/Eén vraag/.test(await p.locator('#uitleg').innerText()) && !(await p.evaluate(() => /Enter|sessie/.test(document.getElementById('p-vul').innerText))), w + ': de uitleg zegt één vraag, zonder toetsen of het woord sessie');
    await p.fill('#q-idee', 'We lanceren <i>later</i>'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => document.activeElement.id === 'q-naam'), w + ': na de vraag ga je naar je naam, niet naar een verborgen veld');
    await p.locator('#bewaar').click(); await p.waitForTimeout(400);
    ok(await p.evaluate(() => cur().antwoorden.length === 1 && cur().antwoorden[0].idee === 'We lanceren <i>later</i>'), w + ': één antwoord volstaat om te bewaren');
    await p.locator('#tab-ov').click().catch(() => {}); await p.waitForTimeout(300);
    ok(!(await p.evaluate(() => !!document.querySelector('#ov i, #mensen i'))), w + ': veiligheid: een antwoord met opmaak blijft tekst');
    await p.locator('#tab-vul').click().catch(() => {}); await p.waitForTimeout(200);
    const mk = p.locator('#meer-vragen'); const m2 = await mk.boundingBox(); ok(m2 && m2.height >= 44, w + ': de knop Nog drie vragen is groot genoeg');
    await mk.click(); await p.waitForTimeout(200);
    ok(await zie(p, '.vraag') === 4 && await zie(p, '.vraag .nr') === 4 && /Vier/.test(await p.locator('#uitleg').innerText()), w + ': Nog drie vragen toont alle vier, met nummers');
    await p.reload({ waitUntil:'networkidle' }); await p.waitForTimeout(500);
    ok(await zie(p, '.vraag') === 4, w + ': je keuze voor vier vragen blijft na herladen');
    await p.locator('#meer-vragen').click(); await p.waitForTimeout(200); ok(await zie(p, '.vraag') === 1, w + ': en je kan terug naar één vraag');
    await p.evaluate(() => { cur().concept.vraag = 'Wie belt de drukker?'; save(); render(); }); await p.waitForTimeout(200);
    ok(await zie(p, '.vraag') === 4, w + ': wat al bij een andere vraag staat, blijft in beeld');
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), w + ': Check-out: niets steekt uit');
    ok(!errs.length, w + ': geen scriptfouten (' + errs.join(' / ') + ')');
    await c.close(); }
  await b.close(); console.log('licht-18-17: ' + goed + '/' + (goed + fout) + ' goed'); process.exit(fout ? 1 : 0); })();
