// Projecten, Veranderen en Vergaderen in de stijl van Start (v17.68), vanaf 900 px.
// - links één lijst (de plannen, dan de onderwerpen), rechts één vak met de stappen of de tools van wat je aanwijst, met een paar woorden uitleg;
// - het vak begint gelijk met de eerste rij en eindigt nooit hoger dan de lijst; de linkerkant verandert niet als je iets anders kiest;
// - in het witte vak ligt het netwerk, en het valt anders bij elke keuze;
// - een tool of een stap opent gewoon; "Begin" start het plan (regressie: het plan telt als begonnen);
// - zoeken toont weer de gewone resultaten; op de gsm blijft alles zoals het was;
// - veiligheid: geen inline handlers, en een gesmokkelde keuze in de adres-hash voert niets uit.
// BASE=http://127.0.0.1:8975 node scripts/functioneel/tabs-twee-zones.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:8970';
(async () => { const b = await chromium.launch(); const fout = []; let n = 0; const ok = (v, t) => { n++; console.log((v ? '  ok   ' : '  FOUT ') + t); if (!v) fout.push(t); };
  const meet = p => p.evaluate(() => { const z = document.querySelector('#tz'), zie = e => !!(e && e.getClientRects().length); if (!zie(z)) return { tz:false, oud:[...document.querySelectorAll('#tabgroup > .group, #groups > .group, #plan-tab .path, #plan-keuze .path')].filter(zie).length };
    const L = z.querySelector('.tz-links').getBoundingClientRect(), P = z.querySelector('.tz-p').getBoundingClientRect(), r0 = z.querySelector('.tz-r').getBoundingClientRect(), aan = z.querySelector('.tz-r.aan');
    return { tz:true, oud:[...document.querySelectorAll('#tabgroup > .group, #groups > .group, #plan-tab .path, #plan-keuze .path')].filter(zie).length, rijen:z.querySelectorAll('.tz-r').length, plannen:z.querySelectorAll('.tz-r[data-tz^="p:"]').length, aan:aan && aan.dataset.tz, n_aan:z.querySelectorAll('.tz-r.aan').length,
      naast:P.left >= L.right, boven:Math.abs(P.top - r0.top), onder:Math.round(P.bottom - L.bottom), links:[Math.round(L.top), Math.round(L.height)].join(), titel:z.querySelector('#tz-h').textContent, aanT:aan && aan.querySelector('b').textContent,
      stappen:z.querySelectorAll('.tz-st li').length, tools:z.querySelectorAll('.tz-tl li').length, uitleg:[...z.querySelectorAll('.tz-st small, .tz-tl small')].filter(s => s.textContent.trim()).length, knop:((z.querySelector('.tz-go') || {}).innerText || '').trim(),
      net:z.querySelectorAll('.tz-net circle').length, netD:[...z.querySelectorAll('.tz-net circle')].slice(0, 6).map(c => c.getAttribute('cx') + ',' + c.getAttribute('cy')).join(' '), breed:document.documentElement.scrollWidth <= innerWidth + 1, vol:P.width < innerWidth * 0.7,
      kolommen:new Set([...z.querySelectorAll('.tz-tl li')].map(l => Math.round(l.getBoundingClientRect().left))).size, knip:[...z.querySelectorAll('.tz-tl small')].filter(e => e.scrollWidth > e.clientWidth + 1).length, inline:z.querySelectorAll('[onclick], [onerror], [onload], script').length }; });
  for (const [w, vp] of [['laptop', { width:1366, height:768 }], ['iPad liggend', { width:1180, height:820 }], ['kleine iPad liggend', { width:1024, height:768 }]]) {
    const c = await b.newContext({ viewport:vp, serviceWorkers:'block', locale:'nl-BE' }); const p = await c.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
    await p.addInitScript(() => localStorage.setItem('oc-app.welkom-weg', '1')); await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
    for (const [t, np, ng] of [['projecten', 2, 3], ['verandering', 2, 3], ['vergaderen', 2, 5]]) { const wl = w + ' ' + t;
      await p.click(`.tab[data-tab="${t}"]`); await p.waitForTimeout(500); let m = await meet(p);
      ok(m.tz && m.oud === 0 && m.plannen === np && m.rijen >= np + 2 && m.rijen === np + ng, wl + ': één lijst links met de plannen en de onderwerpen, de oude kaarten zijn weg (' + JSON.stringify([m.plannen, m.rijen, m.oud]) + ')');
      ok(m.naast && m.boven < 3 && m.onder >= -1 && m.breed && m.vol, wl + ': het vak staat rechts, begint gelijk met de eerste rij, eindigt niet hoger dan de lijst, niets over de volle breedte (' + JSON.stringify([m.boven, m.onder]) + ')');
      ok(m.n_aan === 1 && m.aan.startsWith('p:') && m.titel === m.aanT && m.stappen >= 2 && m.uitleg === m.stappen && m.knop === 'Begin' && m.net >= 5, wl + ': het eerste plan is gekozen, rechts zijn stappen met telkens een paar woorden uitleg, één knop "Begin" en het netwerk (' + JSON.stringify([m.aan, m.stappen, m.uitleg, m.knop, m.net]) + ')');
      const links = m.links, netD = m.netD; await p.click('.tz-r[data-tz^="g:"] >> nth=1'); await p.waitForTimeout(350); m = await meet(p);
      ok(m.n_aan === 1 && m.aan.startsWith('g:') && m.titel === m.aanT && m.tools >= 2 && m.uitleg === m.tools && m.stappen === 0 && m.links === links && m.netD !== netD && m.onder >= -1 && m.kolommen === 1 && (vp.width < 1100 || m.knip === 0), wl + ': een onderwerp aanwijzen toont zijn tools onder elkaar met uitleg (niet afgekapt op een laptop); links verspringt niets, het netwerk valt anders (' + JSON.stringify([m.aan, m.tools, m.links === links]) + ')');
      ok(m.inline === 0, wl + ': geen inline handlers of scripts in de zones'); }
    // een tool opent; terug staat de keuze er nog
    const id = await p.evaluate(() => document.querySelector('.tz-tl button[data-id]').dataset.id); await p.click('.tz-tl button[data-id]'); await p.waitForTimeout(900);
    ok(await p.evaluate(i => location.hash === '#' + i, id), w + ': een tool uit het vak opent (' + id + ')');
    await p.goBack(); await p.waitForTimeout(700); let m = await meet(p); ok(m.tz && m.aan && m.aan.startsWith('g:'), w + ': terug uit de tool staat het gekozen onderwerp er nog');
    // Begin start het plan
    await p.click('.tz-r[data-tz^="p:"]'); await p.waitForTimeout(300); const pad = (await meet(p)).aan.slice(2); await p.click('.tz-go'); await p.waitForTimeout(900);
    ok(await p.evaluate(x => JSON.parse(localStorage.getItem('oc-app.paths-started') || '[]').includes(x) && location.hash.length > 1, pad), w + ': "Begin" opent de eerste stap en het plan telt als begonnen (' + pad + ')');
    await p.goBack(); await p.waitForTimeout(700);
    // zoeken: de gewone resultaten, de zones weg
    await p.click('.tab[data-tab="vergaderen"]'); await p.waitForTimeout(300); await p.fill('#search', 'agenda'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => { const z = document.querySelector('#tz'); return !(z && z.getClientRects().length) && document.body.classList.contains('searching'); }), w + ': tijdens het zoeken zijn de zones weg');
    ok(!js.length, w + ': geen scriptfouten (' + js.join(' | ').slice(0, 200) + ')'); await c.close(); }
  // gsm: zoals het was
  { const c = await b.newContext({ viewport:{ width:390, height:844 }, serviceWorkers:'block', hasTouch:true, isMobile:true }); const p = await c.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
    await p.addInitScript(() => localStorage.setItem('oc-app.welkom-weg', '1')); await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
    for (const t of ['projecten', 'verandering', 'vergaderen']) { await p.click(`.tab[data-tab="${t}"]`); await p.waitForTimeout(400); const m = await meet(p); ok(!m.tz && m.oud >= 4, 'gsm ' + t + ': geen zones, de gewone kaarten staan er (' + m.oud + ')'); }
    ok(!js.length, 'gsm: geen scriptfouten'); await c.close(); }
  // veiligheid: een gesmokkelde hash voert niets uit en breekt de zones niet
  { const c = await b.newContext({ viewport:{ width:1366, height:768 }, serviceWorkers:'block' }); const p = await c.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('oc-app.welkom-weg', '1'); localStorage.setItem('oc-app.paths-started', JSON.stringify(['vergadering', '"><img src=x onerror=window.__x=1>'])); });
    await p.goto(B + '/#"><img src=x onerror=window.__x=1>', { waitUntil:'networkidle' }); await p.waitForTimeout(500); await p.click('.tab[data-tab="vergaderen"]'); await p.waitForTimeout(500); const m = await meet(p);
    ok(m.tz && m.inline === 0 && !(await p.evaluate(() => window.__x)) && !js.length, 'veiligheid: een gesmokkelde waarde in de hash en in het geheugen voert niets uit');
    ok(m.knop === 'Ga verder' || m.knop === 'Begin', 'regressie: een begonnen plan toont zijn knop (' + m.knop + ')'); await c.close(); }
  await b.close(); console.log(`\n${n - fout.length}/${n} geslaagd`); process.exit(fout.length ? 1 : 0); })();
