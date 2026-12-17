// v18.16: het verslag krijgt de naam en de datum van de agenda, en een afgeronde vergadering wijst naar het verslag.
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8970';
let goed = 0, fout = 0; const ok = (v, t) => { if (v) goed++; else { fout++; console.log('  FOUT ' + t); } };
const frame = (p, id) => p.frames().find(x => x !== p.mainFrame() && new RegExp('/' + id + '/').test(x.url()));
(async () => { const b = await chromium.launch();
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['ipad', { width:820, height:1180 }], ['laptop', { width:1366, height:768 }]]) {
    const c = await b.newContext({ viewport:vp, serviceWorkers:'block', locale:'nl-BE' }); await c.addInitScript(() => localStorage.setItem('oc-app.welkom-weg', '1'));
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 140)));
    await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(800);
    // Stap 1: een agenda met een eigen naam
    await p.evaluate(() => { markStarted('vergadering'); ocVolgPlan('vergadering', 'agenda'); }); await p.waitForTimeout(2500);
    let f = frame(p, 'agenda'); ok(!!f, w + ': de Agenda opent');
    try { const bg = f.locator('.oc-begin:visible').first(); if (await bg.count()) await bg.click({ timeout:3000 }); } catch {}
    await p.waitForTimeout(500);
    const naam = await f.evaluate(() => { const a = state.lists.find(x => x.id === state.current) || state.lists[0]; a.name = 'Lancering <b>premieloket</b>'; a.datum = '2027-01-12'; a.punten = [{ id:'p1', t:'Stand van zaken', wie:'', min:10, doel:'', mat:'' }, { id:'p2', t:'Budget', wie:'', min:10, doel:'', mat:'' }].map(x => Object.assign({}, a.punten[0] || {}, x)); save(); render(); return lijstNaam(a); }).catch(e => 'ERR ' + e);
    ok(/Lancering/.test(naam), w + ': de agenda heet zoals ingevuld (' + naam + ')');
    await p.waitForTimeout(900);
    // Stap 3: de notities, en daar de knop Agenda overnemen
    await p.evaluate(() => ocVolgPlan('vergadering', 'notities')); await p.waitForTimeout(2500);
    f = frame(p, 'notities'); ok(!!f, w + ': de Vergadernotities openen');
    try { const bg = f.locator('#begin-btn:visible').first(); if (await bg.count()) await bg.click({ timeout:3000 }); } catch {}
    await p.waitForTimeout(500);
    const voor = await f.evaluate(() => ({ t:cur().titel, d:cur().datum, std:isStandaard(cur().titel) }));
    ok(voor.std, w + ': een nieuw overleg heet eerst gewoon Overleg');
    await f.evaluate(() => { agendaOvernemen(false); }); await p.waitForTimeout(900);
    // de kiezer: alles staat aangevinkt, bevestig
    await f.waitForSelector('.ocs-back'); await p.waitForTimeout(300); for (const a of await f.locator('.ocs-all').all()) await a.click(); await f.locator('.ocs-back .ocs-ok').click();
    await p.waitForTimeout(900);
    const na = await f.evaluate(() => ({ t:cur().titel, d:cur().datum, n:cur().agenda.length, html:document.body.innerHTML.includes('<b>premieloket</b>') }));
    ok(/Lancering/.test(na.t), w + ': het overleg krijgt de naam van de agenda (' + na.t + ')');
    ok(na.d === '2027-01-12', w + ': en de datum van de agenda (' + na.d + ')');
    ok(na.n === 2, w + ': de twee punten zijn de kopjes (' + na.n + ')');
    ok(!na.html, w + ': veiligheid: een naam met opmaak komt als tekst in beeld');
    // Een overleg met een eigen naam en inhoud houdt naam en datum
    const eigen = await f.evaluate(async () => { const m = maakOverleg(null, 'Mijn eigen titel'); m.regels[0].t = 'al iets genoteerd'; save(true); render(); return { t:m.titel, d:m.datum }; });
    await f.evaluate(() => { agendaOvernemen(false); }); await p.waitForTimeout(900);
    await f.waitForSelector('.ocs-back'); await p.waitForTimeout(300); for (const a of await f.locator('.ocs-all').all()) await a.click(); await f.locator('.ocs-back .ocs-ok').click(); await p.waitForTimeout(800);
    const eigenNa = await f.evaluate(() => ({ t:cur().titel, d:cur().datum }));
    ok(eigenNa.t === 'Mijn eigen titel' && eigenNa.d === eigen.d, w + ': regressie: een eigen titel en een overleg met notities houden naam en datum (' + eigenNa.t + ' ' + eigenNa.d + ')');
    await f.evaluate(() => { const m = state.items.find(x => /Lancering/.test(x.titel)); state.current = m.id; m.regels[0].t = 'b: we lanceren op 1 maart'; state.modus = 'notities'; save(true); render(); });
    // Rond: Start wijst naar het verslag
    await p.evaluate(() => { showHome(); planRondZet('vergadering'); renderStart(); renderPaths(); }); await p.waitForTimeout(700);
    const start = await p.evaluate(() => { const h = [...document.querySelectorAll('#stiles .stile')].find(x => x.dataset.start === 'vergadering'); return h ? { t:h.innerText.replace(/\s+/g, ' ') + ' ' + ((document.getElementById('rk') || {}).innerText || '').replace(/\s+/g, ' '), sh:h.classList.contains('sh'), id:h.dataset.id, ctx:h.dataset.ctx || '', zoek:h.dataset.zoek || '' } : null; });
    ok(start && start.sh ? /Verstuur het verslag/.test(start.t) && /Open verslag/.test(start.t) && start.id === 'notities' : !!start, w + ': een afgeronde vergadering wijst op Start naar het verslag (' + JSON.stringify(start).slice(0, 160) + ')');
    if (start && start.sh) {
      await p.locator('#stiles .stile.sh[data-start="vergadering"]').click(); await p.waitForTimeout(500);
      const dlg = await p.evaluate(() => ({ open:!document.getElementById('vg-dlg').hidden && !document.getElementById('vg-verder').hidden, t:document.getElementById('vg-verder').innerText.replace(/\s+/g, ' ') }));
      ok(dlg.open && /Verstuur het verslag/.test(dlg.t) && /Nieuwe vergadering/i.test(dlg.t) && !/Stap \d van/.test(dlg.t), w + ': het venster biedt het verslag of een nieuwe vergadering, zonder stapnummer (' + dlg.t.slice(0, 150) + ')');
      await p.locator('#vg-verder [data-vv="verder"]').click(); await p.waitForTimeout(2500);
      f = frame(p, 'notities'); const v = f ? await f.evaluate(() => ({ m:state.modus, t:cur().titel, q:location.search })) : null;
      ok(v && v.m === 'verslag' && /Lancering/.test(v.t) && v.q === '', w + ': de keuze opent het verslag van dat overleg (' + JSON.stringify(v) + ')');
      const over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1); ok(!over, w + ': niets steekt uit');
    }
    // Is het verslag verstuurd, dan vraagt Start er niet meer om
    if (f) { await f.evaluate(() => { cur().gedeeld = Date.now(); save(true); }); await p.evaluate(() => { showHome(); renderStart(); }); await p.waitForTimeout(600);
      const na2 = await p.evaluate(() => { const h = [...document.querySelectorAll('#stiles .stile')].find(x => x.dataset.start === 'vergadering'); return (h ? h.innerText : '') + ' ' + ((document.getElementById('rk') || {}).innerText || ''); });
      ok(!/Verstuur het verslag|Open verslag/.test(na2), w + ': na het versturen vraagt Start niet meer om het verslag (' + na2.replace(/\s+/g, ' ').slice(0, 90) + ')'); }
    // Zonder inhoud opent ?toon=verslag gewoon de notities
    const p2 = await c.newPage(); await p2.goto(B + '/notities/?toon=verslag', { waitUntil:'networkidle' }); await p2.waitForTimeout(600);
    await p2.close();
    ok(!errs.length, w + ': geen scriptfouten (' + errs.join(' / ') + ')');
    await c.close(); }
  await b.close(); console.log('verslag-18-16: ' + goed + '/' + (goed + fout) + ' goed'); process.exit(fout ? 1 : 0); })();
