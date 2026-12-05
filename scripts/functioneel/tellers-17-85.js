// v17.85, uit de gebruikerstest van v17.75 (I2 en I14): tellers die elkaar niet tegenspreken.
// Uitgebreide route met een overgeslagen stap: de grote kaart op Start, de planbalk in de tool, de knop "Uitgebreid" en de genummerde lijst
// noemen hetzelfde aantal stappen en dezelfde plek. De fase staat in de planbalk als woord, niet als eigen teller.
// "Je gegevens" zegt "tools" (niet "apps") en dat het over al je projecten gaat.
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FOUT ') + m); if (!c) fout++; };
(async () => { const b = await chromium.launch(), PE = [];
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['laptop', { width:1366, height:800 }]]) {
    const c = await b.newContext({ viewport:vp, isMobile:vp.width < 500, hasTouch:vp.width < 500, serviceWorkers:'block' }); await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => PE.push(e.message)); await p.goto(B + '/'); await p.waitForTimeout(1400);
    await p.evaluate(() => { zetProject('Digitaal premieloket'); renderProject(); store.set('route', { project:'vol' }); const S = stepsOf('project'); stapZet('stap-over', 'project', stapSleutel(S[3]), true); renderPaths(); ocVolgPlan('project', stepsOf('project')[3].t.id); }); await p.waitForTimeout(2200);
    const N = await p.evaluate(() => stepsOf('project').length), alle = await p.evaluate(() => trajectStappen('project').length);
    const balk = await p.evaluate(() => (document.querySelector('.pb-where') || { getAttribute:() => '' }).getAttribute('aria-label') || document.querySelector('.pb-where').innerText);
    ok(N === alle - 1 && new RegExp('stap 4 van ' + N + '\\b').test(balk) && !/van 4\b/.test(balk.replace('stap 4 van', '')), w + ': de planbalk zegt stap 4 van ' + N + ', met de fase als woord (' + balk.slice(0, 70) + ')');
    await p.locator('.pb-where:visible').first().click(); await p.waitForTimeout(700);
    const dlg = await p.evaluate(() => ({ knop:document.querySelector('#plan-dlg [data-route="vol"] span').innerText, nrs:[...document.querySelectorAll('#plan-dlg ol.steps > li')].length }));
    ok(dlg.knop === N + ' stappen' && dlg.nrs === N, w + ': de knop Uitgebreid en de lijst tellen ook ' + N + ' (' + dlg.knop + ', ' + dlg.nrs + ' in de lijst)');
    await p.keyboard.press('Escape'); await p.evaluate(() => showHome()); await p.waitForTimeout(700);
    const start = await p.evaluate(() => document.querySelector('#stiles .stile.sh').textContent.replace(/\s+/g, ' ') + ' || ' + ((document.querySelector('#rk') || {}).textContent || '').replace(/\s+/g, ' '));
    ok(new RegExp('stap 4 van ' + N + '\\b', 'i').test(start), w + ': Start zegt hetzelfde: stap 4 van ' + N);
    await p.evaluate(() => { const k = document.querySelector('[data-open-data], #data-open, [data-sheet="data"]'); if (k) k.click(); else if (typeof syncData === 'function') syncData(); }); await p.waitForTimeout(500);
    const dl = await p.evaluate(() => (document.getElementById('data-list') || {}).textContent || '');
    ok(!/\bapps?\b/.test(dl), w + ': Je gegevens zegt "tools", niet "apps" (' + dl.slice(0, 70) + ')'); await c.close(); }
  ok(!PE.length, 'geen paginafouten' + (PE[0] ? ' (' + PE[0] + ')' : ''));
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0); })();
