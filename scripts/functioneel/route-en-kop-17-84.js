// v17.84
// 1. Kort of Uitgebreid is terug te vinden en terug te zetten: de knop naast "Ga verder" zegt welke route loopt ("Kort plan" of "Uitgebreid plan"),
//    opent het plan met de schakelaar bovenaan, en één tik zet je van Uitgebreid weer op Kort (en omgekeerd). Je werk en je plek blijven.
//    Een plan zonder korte route (stand-up) houdt "Alle stappen" of "Je plan".
// 2. De kop staat in lijn met de inhoud: het logo begint waar de kaarten beginnen, het zoekveld eindigt waar ze eindigen (breed scherm, elke breedte).
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FOUT ') + m); if (!c) fout++; };
(async () => { const b = await chromium.launch(), PE = [];
  const nieuw = async vp => { const c = await b.newContext({ viewport:vp, isMobile:vp.width < 500, hasTouch:vp.width < 500, serviceWorkers:'block' }); await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); } catch (e) {} }); const p = await c.newPage(); p.on('pageerror', e => PE.push(e.message)); await p.goto(B + '/'); await p.waitForTimeout(1400); return p; };
  for (const [w, vp, knop] of [['gsm', { width:390, height:844 }, '#sh-alle'], ['laptop', { width:1366, height:800 }, '#rk .rk-alle']]) {
    const p = await nieuw(vp);
    await p.evaluate(() => { zetProject('Digitaal premieloket'); renderProject(); store.set('route', { project:'vol' }); ocVolgPlan('project', 'opdracht'); }); await p.waitForTimeout(2000);
    await p.evaluate(() => showHome()); await p.waitForTimeout(600);
    let n = await p.evaluate(() => stepsOf('project').length), t = (await p.locator(knop).innerText()).trim();
    ok(/^Uitgebreid plan$/.test(t) && n > 7, w + ': de knop zegt "Uitgebreid plan" (' + t + ', ' + n + ' stappen)');
    await p.locator(knop).click(); await p.waitForTimeout(700);
    ok(await p.locator('.route-keuze:visible [data-route="kort"]').count() === 1 && /Je werk blijft staan als je wisselt/.test(await p.locator('.route-noot:visible').first().innerText()), w + ': één tik opent het plan met de schakelaar en de geruststelling');
    await p.locator('.route-keuze:visible [data-route="kort"]').first().click(); await p.waitForTimeout(800);
    const n2 = await p.evaluate(() => stepsOf('project').length); t = (await p.locator(knop).innerText()).trim();
    ok(n2 < n && /^Kort plan$/.test(t) && await p.evaluate(() => routeVan('project')) === 'kort', w + ': terug naar Kort: ' + n2 + ' stappen, de knop zegt "' + t + '"');
    ok(await p.evaluate(() => startedPaths().includes('project') && !!localStorage.getItem('oc.project')), w + ': het plan loopt nog en het project staat er nog');
    await p.reload(); await p.waitForTimeout(1300); ok(/^Kort plan$/.test((await p.locator(knop).innerText()).trim()), w + ': na herladen nog altijd Kort');
    if (!(await p.locator('.route-keuze:visible').count())) { await p.locator(knop).click(); await p.waitForTimeout(600); } await p.locator('.route-keuze:visible [data-route="vol"]').first().click(); await p.waitForTimeout(800);
    ok(/^Uitgebreid plan$/.test((await p.locator(knop).innerText()).trim()), w + ': en weer naar Uitgebreid');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ': de pagina wordt niet breder dan het scherm');
    await p.context().close(); }
  { const p = await nieuw({ width:390, height:844 }); await p.evaluate(() => { const s = stepsOf('standup')[0]; ocVolgPlan('standup', s.t.id); }); await p.waitForTimeout(2000); await p.evaluate(() => showHome()); await p.waitForTimeout(600);
    const k = p.locator('#sh-alle'); ok(!(await k.count()) || /Alle stappen/.test(await k.innerText()), 'een plan zonder korte route (stand-up) houdt "Alle stappen"'); await p.context().close(); }
  for (const br of [900, 1024, 1180, 1366, 1600, 1920]) { const p = await nieuw({ width:br, height:800 });
    const m = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); const h = r('.header-inner'), z = r('#hsearch'), a = r('#stiles'), k = document.querySelector('#rk'), e = k && k.offsetParent ? k.getBoundingClientRect() : a; return { l:Math.round(h.left - a.left), r:Math.round(z.right - e.right), breed:document.documentElement.scrollWidth <= innerWidth + 1 }; });
    ok(Math.abs(m.l) <= 1 && Math.abs(m.r) <= 1 && m.breed, br + ' px: logo en zoekveld op de lijn van de inhoud (links ' + m.l + ', rechts ' + m.r + ' px)'); await p.context().close(); }
  ok(!PE.length, 'geen paginafouten' + (PE[0] ? ' (' + PE[0] + ')' : ''));
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0); })();
