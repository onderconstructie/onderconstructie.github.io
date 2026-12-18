// v18.25: in "Alle tools" per fase staat elke tool één keer per fase. De Productboom (de Ideeënkaart met een sjabloon) stond er dubbel,
// en telde zo mee als een tool te veel: de tellers spraken elkaar tegen (panel v18.14).
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8970';
let goed = 0, fout = 0; const ok = (v, t) => { if (v) goed++; else { fout++; console.log('  FOUT ' + t); } };
(async () => { const b = await chromium.launch();
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['ipad', { width:820, height:1180 }], ['laptop', { width:1366, height:768 }]]) {
    const c = await b.newContext({ viewport:vp, serviceWorkers:'block', locale:'nl-BE' }); await c.addInitScript(() => localStorage.setItem('oc-app.welkom-weg', '1'));
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 140)));
    await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(700);
    const F = await p.evaluate(() => PHASES.map(ph => { const x = phaseTools(ph.id), T = [...x.main, ...x.more]; return { f:ph.id, n:T.length, uniek:new Set(T.map(t => t.id)).size, mm:T.filter(t => t.id === 'mindmap').map(t => t.title) }; }));
    F.forEach(x => ok(x.n === x.uniek, w + ' fase ' + x.f + ': elke tool staat er één keer (' + x.n + ' rijen, ' + x.uniek + ' tools)'));
    const plan = F.find(x => x.f === 'plan'); ok(plan.mm.length === 1 && plan.mm[0] === 'Productboom', w + ': in Plannen staat de Ideeënkaart één keer, als de stap Productboom (' + plan.mm.join(' + ') + ')');
    await p.evaluate(() => { openAlle(); atModus = 'fase'; renderAlle(); }); await p.waitForTimeout(700);
    const dom = await p.evaluate(() => { const zie = e => e.getClientRects().length > 0, kop = (document.getElementById('at-n') || {}).textContent || ''; const R = [...document.querySelectorAll('#at-fase [data-id]')].filter(zie); const mm = R.filter(e => e.dataset.id === 'mindmap').map(e => e.innerText.replace(/\s+/g, ' ').slice(0, 30)); return { kop, mm, totaal:TOOLS.length }; });
    ok(new RegExp('^' + dom.totaal + ' tools').test(dom.kop), w + ': de kop telt alle tools (' + dom.kop + ')');
    ok(dom.mm.length <= 1, w + ': op het scherm staat de Ideeënkaart hoogstens één keer in de open fase (' + dom.mm.join(' | ') + ')');
    // de tellers kloppen met wat er staat, en de ene rij zegt beide namen
    await p.evaluate(() => { const k = [...document.querySelectorAll('#at-fase button, #at-fase [role="button"], #at-fase [data-fase], #at-fase [data-ph]')].find(e => /Plannen/.test(e.textContent) && e.getClientRects().length); if (k) k.click(); }); await p.waitForTimeout(600);
    const tel = await p.evaluate(() => { const zie = e => e.getClientRects().length > 0, F = document.getElementById('at-fase'), t = F.innerText.replace(/\s+/g, ' '); const R = [...F.querySelectorAll('[data-id]')].filter(zie); return { kop:+((t.match(/Plannen (\d+) tools/) || [])[1] || 0), rijen:R.length, uniek:new Set(R.map(e => e.dataset.id)).size, pb:R.filter(e => e.dataset.id === 'mindmap').map(e => e.innerText.replace(/\s+/g, ' ')).join(' | '), plan:phaseTools('plan').main.length + phaseTools('plan').more.length }; });
    ok(tel.kop === tel.plan, w + ': de teller van Plannen (' + tel.kop + ') klopt met het aantal tools in die fase (' + tel.plan + ')');
    ok(!tel.rijen || tel.rijen === tel.uniek, w + ': geen tool staat twee keer in de open fase (' + tel.rijen + ' rijen, ' + tel.uniek + ' tools)');
    ok(!tel.pb || (/Productboom/.test(tel.pb) && /Ideeënkaart/.test(tel.pb)), w + ': de rij Productboom zegt ook dat het de Ideeënkaart is (' + tel.pb.slice(0, 70) + ')');
    await p.evaluate(() => { atModus = 'deel'; renderAlle(); }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => TOOLS.some(t => t.id === 'mindmap' && t.title === 'Ideeënkaart') && !TOOLS.some(t => t.title === 'Productboom')), w + ': regressie: de tool zelf heet Ideeënkaart; Productboom is geen aparte tool');
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), w + ': niets steekt uit');
    ok(!errs.length, w + ': geen scriptfouten (' + errs.join(' / ') + ')');
    await c.close(); }
  await b.close(); console.log('fase-uniek-18-25: ' + goed + '/' + (goed + fout) + ' goed'); process.exit(fout ? 1 : 0); })();
