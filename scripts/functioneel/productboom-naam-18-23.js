// v18.23: staat in de Ideeënkaart je productboom open, dan heet de tegel in Onlangs zoals de stap van je plan: Productboom (panel v18.14).
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8970';
let goed = 0, fout = 0; const ok = (v, t) => { if (v) goed++; else { fout++; console.log('  FOUT ' + t); } };
(async () => { const b = await chromium.launch();
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['ipad', { width:1180, height:820 }], ['laptop', { width:1366, height:768 }]]) {
    const c = await b.newContext({ viewport:vp, serviceWorkers:'block', locale:'nl-BE' }); await c.addInitScript(() => localStorage.setItem('oc-app.welkom-weg', '1'));
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 140)));
    await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(700);
    await p.evaluate(() => { zetProject('Loket <i>x</i>'); renderProject(); markStarted('project'); const st = stepsOf('project').find(x => x.t.title === 'Productboom'); pathCtx = 'project'; viaPad = true; openTool(st.t.id, false, null, st.t.zoek || '', false); }); await p.waitForTimeout(2600);
    const f = p.frames().find(x => x !== p.mainFrame() && /mindmap/.test(x.url())); try { const bg = f.locator('.oc-begin:visible').first(); if (await bg.count()) await bg.click({ timeout:2500 }); } catch (e) {}
    await p.waitForTimeout(700);
    ok(await p.evaluate(() => heeftSjabloon('productboom', false, true)), w + ': uitgangspunt: de productboom staat open in de Ideeënkaart');
    ok(await p.evaluate(() => alsWerk(byId.mindmap).title === 'Productboom' && alsWerk(byId.mindmap).id === 'mindmap' && byId.mindmap.title === 'Ideeënkaart' && alsWerk(byId.raci) === byId.raci), w + ': alleen de naam op Start verandert; de tool zelf blijft Ideeënkaart en andere tools blijven ongemoeid');
    // een tweede tool in Onlangs, en een stap verder in het plan: dan is de Ideeënkaart niet meer de grote kaart
    await p.evaluate(() => { localStorage.setItem('raci.v1', '{"proef":1}'); logUse('raci'); ocVolgPlan('project', 'tijdlijn'); }); await p.waitForTimeout(1800);
    await p.evaluate(() => { showHome(); renderRecent(); }); await p.waitForTimeout(700);
    const ka = p.locator('#sh-alle:visible').first(); if (await ka.count()) { await ka.click(); await p.waitForTimeout(500); }
    const T = await p.evaluate(() => [...document.querySelectorAll('#snel [data-id="mindmap"], #cont .rc-ic[data-id="mindmap"], #resume [data-id="mindmap"]')].filter(e => e.getClientRects().length).map(e => ((e.innerText || '') + ' ' + (e.getAttribute('aria-label') || '') + ' ' + (e.title || '')).replace(/\s+/g, ' ').trim()));
    if (T.length) { ok(T.every(x => /Productboom/.test(x) && !/^Ideeënkaart/.test(x)), w + ': in Onlangs heet je werk Productboom (' + T.join(' | ') + ')');
      await p.locator('#snel [data-id="mindmap"]:visible, #cont .rc-ic[data-id="mindmap"]:visible').first().click(); await p.waitForTimeout(2200);
      ok(await p.evaluate(() => current === 'mindmap' && heeftSjabloon('productboom', false, true)), w + ': de tegel opent de Ideeënkaart met je productboom');
      await p.evaluate(() => showHome()); await p.waitForTimeout(500); }
    else console.log('  (' + w + ': Onlangs staat hier niet in beeld terwijl het plan loopt)');
    // regressie: staat er een gewone kaart open, dan heet de tegel weer Ideeënkaart
    await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mindmap.v1')); const m = { id:'gewoon1', name:'Ideeën feest', nodes:[{ id:'n0', text:'Feest' }, { id:'n1', text:'Taart', parent:'n0' }] }; d.maps.push(m); d.current = m.id; localStorage.setItem('mindmap.v1', JSON.stringify(d)); renderRecent(); if (typeof snelRij === 'function') snelRij(); }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !heeftSjabloon('productboom', false, true) && alsWerk(byId.mindmap).title === 'Ideeënkaart'), w + ': regressie: met een gewone kaart open heet de tegel weer Ideeënkaart');
    ok(!(await p.evaluate(() => !!document.querySelector('#home i:not([class])'))) , w + ': veiligheid: een projectnaam met opmaak blijft tekst');
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), w + ': niets steekt uit');
    ok(!errs.length, w + ': geen scriptfouten (' + errs.join(' / ') + ')');
    await c.close(); }
  await b.close(); console.log('productboom-naam-18-23: ' + goed + '/' + (goed + fout) + ' goed'); process.exit(fout ? 1 : 0); })();
