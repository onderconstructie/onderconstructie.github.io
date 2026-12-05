// v17.91: het aantal stappen dat de knoppen Kort en Uitgebreid noemen, is precies het aantal dat de lijst daarna toont.
// Gemeld door Bartel: "6 stappen" bij Kort, en na de tik 7 (je stond in een stap buiten de kern, die ging mee, maar telde niet mee op de knop).
// Voor elk plan met twee routes, in zes toestanden: pas begonnen; in een stap buiten de kern; met een overgeslagen stap; met een stap erbij;
// in de tool (venster Je stappenplan) en op Start. Telkens: lees de knop, tik, tel de lijst, en vergelijk met de grote kaart en de planbalk.
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { console.log('FOUT ' + m); fout++; } };
(async () => { const b = await chromium.launch(), PE = [];
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['laptop', { width:1366, height:800 }]]) for (const plan of ['project', 'proces', 'verandering', 'vergadering']) for (const toestand of ['begin', 'buiten-kern', 'overgeslagen', 'erbij', 'brug-ja']) {
    if (toestand === 'brug-ja' && plan !== 'project' && plan !== 'proces') continue;
    const c = await b.newContext({ viewport:vp, isMobile:vp.width < 500, hasTouch:vp.width < 500, serviceWorkers:'block' }); await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => PE.push(e.message)); p.on('dialog', d => d.accept()); await p.goto(B + '/'); await p.waitForTimeout(1200); const wat = [w, plan, toestand].join(' / ');
    const klaar = await p.evaluate(({ plan, toestand }) => { zetProject('Digitaal premieloket'); renderProject(); const alle = trajectStappen(plan), kern = kernVan(plan) || [];
      const buiten = alle.find(s => !kern.includes(s.t.id) && !s.t.brug);
      if (toestand === 'brug-ja') { if (typeof BRUGGEN === 'undefined' || !BRUGGEN[plan]) return 'geen brug'; brugZet(plan, 'ja'); }
      if (toestand === 'buiten-kern') { if (!buiten) return 'geen stap buiten de kern'; store.set('route', { [plan]:'vol' }); }
      if (toestand === 'overgeslagen') { const s = stepsOf(plan)[1]; stapZet('stap-over', plan, stapSleutel(s), true); }
      if (toestand === 'erbij') { if (!buiten) return 'geen stap buiten de kern'; stapZet('stap-erbij', plan, stapSleutel(buiten), true); }
      renderPaths(); const S = stepsOf(plan), start = toestand === 'buiten-kern' ? S.find(s => stapSleutel(s) === stapSleutel(buiten)) : S[0]; markStarted(plan); ocVolgPlan(plan, start.t.id); return 'ok'; }, { plan, toestand });
    if (klaar !== 'ok') { await c.close(); continue; }
    await p.waitForTimeout(1800);
    const lees = waar => p.evaluate(waar => { const r = document.querySelector(waar); if (!r) return null; const g = k => { const e = r.querySelector('[data-route="' + k + '"] span'); return e ? parseInt(e.textContent, 10) : null; }; return { kort:g('kort'), vol:g('vol'), lijst:r.querySelectorAll('ol.steps > li').length, aan:(r.querySelector('[data-route][aria-pressed="true"]') || { dataset:{} }).dataset.route }; }, waar);
    // in de tool: venster Je stappenplan
    await p.locator('.pb-where:visible').first().click(); await p.waitForTimeout(600);
    let v = await lees('#plan-dlg'); ok(v && v[v.aan === 'kort' ? 'kort' : 'vol'] === v.lijst, wat + ': in de tool noemt de actieve knop (' + (v && v.aan) + ') het aantal van de lijst (' + JSON.stringify(v) + ')');
    for (const naar of (v.aan === 'kort' ? ['vol', 'kort'] : ['kort', 'vol'])) { const voor = await lees('#plan-dlg'); await p.locator('#plan-dlg [data-route="' + naar + '"]').click(); await p.waitForTimeout(600); const na = await lees('#plan-dlg'), echt = await p.evaluate(plan => stepsOf(plan).length, plan);
      ok(voor[naar] === na.lijst && na.lijst === echt && na[naar] === echt, wat + ': in de tool zei ' + naar + ' ' + voor[naar] + ' stappen, de lijst toont er daarna ' + na.lijst + ' (plan: ' + echt + ')');
      const balk = await p.evaluate(() => (document.querySelector('.pb-where') || { getAttribute:() => '' }).getAttribute('aria-label') || ''); ok(new RegExp('van ' + echt + '\\b').test(balk), wat + ': de planbalk telt ook ' + echt + ' (' + balk.slice(-45) + ')'); }
    await p.keyboard.press('Escape'); await p.evaluate(() => showHome()); await p.waitForTimeout(700);
    // op Start
    const knop = vp.width < 900 ? '#sh-alle' : '#rk .rk-alle'; if (!(await p.locator('.route-keuze:visible').count()) && await p.locator(knop).isVisible().catch(() => false)) { await p.locator(knop).click(); await p.waitForTimeout(600); }
    if (await p.locator('.route-keuze:visible').count()) { const waar = (await p.locator('#paths .route-keuze:visible').count()) ? '#paths .path[data-path="' + plan + '"]' : '#plan-dlg';
      for (const naar of ['kort', 'vol', 'kort']) { const voor = await lees(waar); if (!voor || voor.aan === naar) continue; await p.locator(waar + ' [data-route="' + naar + '"]').click(); await p.waitForTimeout(600); const na = await lees(waar), echt = await p.evaluate(plan => stepsOf(plan).length, plan);
        ok(voor[naar] === na.lijst && na.lijst === echt, wat + ': op Start zei ' + naar + ' ' + voor[naar] + ' stappen, de lijst toont er daarna ' + (na && na.lijst) + ' (plan: ' + echt + ')');
        const kaart = await p.evaluate(() => (document.querySelector('#stiles .stile.sh') || { textContent:'' }).textContent + ' || ' + ((document.getElementById('rk') || {}).textContent || '')); ok(new RegExp('van ' + echt + '\\b').test(kaart), wat + ': de grote kaart of de route telt ook ' + echt); } }
    await c.close(); }
  ok(!PE.length, 'geen paginafouten' + (PE[0] ? ' (' + PE[0] + ')' : ''));
  await b.close(); console.log(n + ' controles, fouten: ' + fout); process.exit(fout ? 1 : 0); })();
