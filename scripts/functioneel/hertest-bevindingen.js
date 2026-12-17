// Bevindingen van de onafhankelijke hertest (v17.72), elk als vaste test.
// 1 toetsenbord in de zones: focus kiest niets; Enter kiest en zet de focus in het vak rechts; zo bereik je elke tool
// 2 aanwijzen na naar beneden scrollen: de pagina verspringt niet
// 3 een melding zonder iets om ongedaan te maken toont geen "Ongedaan"
// 4 een melding van de vorige stap verdwijnt als je de volgende tool opent
// 5 iPad staand: Laatst gebruikt, Je favorieten en "Wat wil je doen?" in één kolom
// 6 Projecten telt in het tabblad evenveel tools als in Alle tools
// 7 geen extra ruimte in de kop "30 tools · 3 groepen"
// 10 een oud adres naar het Zakmes: de gekozen filter staat in beeld
// en: de kop van Veranderen en Vergaderen is op een breed scherm geen knop die niets doet
// BASE=http://127.0.0.1:8975 node scripts/functioneel/hertest-bevindingen.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:8970';
(async () => { const b = await chromium.launch(); const fout = []; let n = 0; const ok = (v, t, x) => { n++; console.log((v ? '  ok   ' : '  FOUT ') + t + (v ? '' : ' -> ' + JSON.stringify(x))); if (!v) fout.push(t); };
  const nieuw = async (w, h, extra = {}) => { const c = await b.newContext(Object.assign({ viewport:{ width:w, height:h }, serviceWorkers:'block' }, extra)); const p = await c.newPage(); p.js = []; p.on('pageerror', e => p.js.push(e.message)); await p.addInitScript(() => localStorage.setItem('oc-app.welkom-weg', '1')); return p; };
  // 1 toetsenbord
  { const p = await nieuw(1366, 768); await p.goto(B + '/', { waitUntil:'networkidle' }); await p.evaluate(() => setTab('vergaderen')); await p.waitForTimeout(400);
    const eerst = await p.evaluate(() => document.querySelector('.tz-r.aan').dataset.tz); await p.focus('.tz-r[data-tz="g:voorbereiden"]'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.querySelector('.tz-r.aan').dataset.tz) === eerst, 'toetsenbord: met Tab door de lijst verandert het vak rechts niet', eerst);
    await p.focus('.tz-r[data-tz="g:faciliteren"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    let st = await p.evaluate(() => ({ aan:document.querySelector('.tz-r.aan').dataset.tz, f:document.activeElement.closest('.tz-p') ? document.activeElement.dataset.id : null }));
    ok(st.aan === 'g:faciliteren' && st.f, 'toetsenbord: Enter kiest Faciliteer en zet de focus op de eerste tool rechts', st);
    await p.keyboard.press('Tab'); st = await p.evaluate(() => ({ aan:document.querySelector('.tz-r.aan').dataset.tz, f:document.activeElement.dataset.id }));
    ok(st.aan === 'g:faciliteren' && st.f, 'toetsenbord: Tab gaat naar de volgende tool van Faciliteer', st);
    await p.keyboard.press('Enter'); await p.waitForTimeout(800); ok(await p.evaluate(x => location.hash === '#' + x, st.f), 'toetsenbord: Enter opent die tool', st.f);
    await p.goBack(); await p.waitForTimeout(600); await p.focus('.tz-r[data-tz="p:vergadering"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.activeElement.classList.contains('tz-go')), 'toetsenbord: Enter op een plan zet de focus op Begin');
    ok(await p.evaluate(() => { const k = document.querySelector('#tabgroup .tg-top'); return !k || (k.tabIndex === -1 && k.getAttribute('aria-hidden') === 'true'); }), 'de kop van Vergaderen is op een breed scherm geen knop die niets doet');
    await p.setViewportSize({ width:390, height:844 }); await p.waitForTimeout(400); ok(await p.evaluate(() => document.querySelector('#tabgroup .tg-top').tabIndex === 0), 'op de gsm klapt de kop wel alles open of dicht en is ze weer een knop');
    ok(!p.js.length, 'geen scriptfouten (1)', p.js); await p.context().close(); }
  // 2 verspringen
  for (const [w, h, kort] of [[1920, 1080, 'g:opzetten'], [1366, 768, 'g:analyse']]) { const p = await nieuw(w, h); await p.goto(B + '/', { waitUntil:'networkidle' }); await p.evaluate(() => setTab('projecten')); await p.waitForTimeout(400);
    await p.hover('.tz-r[data-tz="g:opvolgen"]'); await p.waitForTimeout(400); await p.mouse.wheel(0, 3000); await p.waitForTimeout(400); const y0 = await p.evaluate(() => scrollY);
    const r = await p.evaluate(k => { const e = document.querySelector(`.tz-r[data-tz="${k}"]`).getBoundingClientRect(); return { x:e.left + 40, y:e.top + e.height / 2 }; }, kort); await p.mouse.move(r.x, r.y, { steps:4 }); await p.waitForTimeout(500);
    const y1 = await p.evaluate(() => scrollY), onder = await p.evaluate(() => { const e = document.querySelector('.tz-r.aan'); return e && e.dataset.tz; });
    ok(Math.abs(y1 - y0) <= 2 && onder === kort && r.y > 0, `${w}: na naar beneden scrollen een kort onderwerp aanwijzen: de pagina verspringt niet`, { y0, y1, onder });
    await p.mouse.move(5, 5); await p.waitForTimeout(300); ok(await p.evaluate(() => !document.getElementById('tz').style.minHeight), `${w}: muis weg uit de zones: het vak mag weer krimpen`); await p.context().close(); }
  // 3 en 4 meldingen
  { const p = await nieuw(1366, 768); await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(300);
    await p.evaluate(() => appToast('Iets gebeurd.')); await p.waitForTimeout(200); ok(!(await p.isVisible('#app-toast-btn')), 'een melding zonder ongedaan maken toont geen knop "Ongedaan"');
    await p.evaluate(() => appToast('Weg.', () => {})); await p.waitForTimeout(200); ok(await p.isVisible('#app-toast-btn'), 'een melding met ongedaan maken toont de knop wel');
    await p.evaluate(() => appToast('Project: Alfa')); await p.waitForTimeout(200); await p.evaluate(() => openTool('agenda')); await p.waitForTimeout(400);
    ok(!(await p.evaluate(() => document.getElementById('app-toast').classList.contains('show'))), 'een melding zonder ongedaan maken verdwijnt als je een andere tool opent');
    await p.goBack(); await p.waitForTimeout(500); await p.evaluate(() => appToast('Weggehaald.', () => {})); await p.evaluate(() => openTool('agenda')); await p.waitForTimeout(400);
    ok(await p.evaluate(() => document.getElementById('app-toast').classList.contains('show')), 'een melding met Ongedaan blijft staan');
    ok(!p.js.length, 'geen scriptfouten (3, 4)', p.js); await p.context().close(); }
  // 5 iPad staand
  { const p = await nieuw(820, 1180, { hasTouch:true }); await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(300);
    await p.evaluate(() => { const L = TOOLS.filter(t => hasData(t, lsKeys()) === null).map(t => t.id); const u = store.get('usage', {}); L.slice(0, 5).forEach((id, i) => { u[id] = { t:Date.now() - 9000 + i * 1000, n:1 }; }); store.set('usage', u); toggleFav('agenda'); toggleFav('swot'); renderRecent(); }); await p.waitForTimeout(500);
    const k = await p.evaluate(() => ['#mywork', '#favs', '#start'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }).concat([[Math.round(document.querySelector('#favs .section-label').getBoundingClientRect().left), Math.round(document.querySelector('#favs .fav-tile').getBoundingClientRect().left)]]));
    ok(k[0].join() === k[2].join() && k[1].join() === k[2].join() && Math.abs(k[3][0] - k[2][0]) <= 4 && Math.abs(k[3][1] - k[2][0]) <= 4, 'iPad staand: Laatst gebruikt, Je favorieten en "Wat wil je doen?" in één kolom, titel en tegels links', k); await p.context().close(); }
  // 6 en 7 tellingen en kop
  { const p = await nieuw(1366, 768); await p.goto(B + '/', { waitUntil:'networkidle' }); await p.evaluate(() => setTab('projecten')); await p.waitForTimeout(300);
    const tab = +(await p.textContent('#proj-count')); await p.evaluate(() => openAlle()); await p.waitForTimeout(400); const pil = +(await p.evaluate(() => document.querySelector('#at-pillen .at-pil[data-cat="projecten"] .at-pil-n').textContent));
    ok(tab === pil, 'Projecten telt evenveel tools in het tabblad als in Alle tools', { tab, pil }); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    const m = await p.evaluate(() => { const meta = document.querySelector('#proj-top .th-meta'); return { tekst:meta.innerText.replace(/\s+/g, ' ').trim(), breed:Math.round(meta.querySelector('.pm-txt').getBoundingClientRect().width) }; });
    const ref = await p.evaluate(() => { setTab('vergaderen'); const e = document.querySelector('#tabgroup .th-meta'); const r = document.createRange(); r.selectNodeContents(e); const w = r.getBoundingClientRect().width; return Math.round(w / e.textContent.length * 10) / 10; });
    ok(/^\d+ TOOLS · 3 GROEPEN$/i.test(m.tekst) && m.breed / m.tekst.length <= ref + 0.8, 'de kop van Projecten heeft geen extra ruimte rond "tools ·"', { m, ref }); await p.context().close(); }
  // 10 oud adres op de gsm
  for (const pad of ['/app/?groep=zakmes', '/?start=reset']) { const p = await nieuw(390, 844, { isMobile:true, hasTouch:true }); await p.goto(B + pad, { waitUntil:'networkidle' }); await p.waitForTimeout(900);
    const r = await p.evaluate(() => { const a = document.querySelector('#at-pillen .at-pil[data-cat="pauze"]'); const q = a && a.getBoundingClientRect(); return a ? { druk:a.getAttribute('aria-pressed'), l:Math.round(q.left), r:Math.round(q.right), w:innerWidth } : null; });
    ok(r && r.druk === 'true' && r.l >= 0 && r.r <= r.w, 'gsm, ' + pad + ': de gekozen filter Even pauze staat in beeld (v18.14, vroeger Zakmes)', r); await p.context().close(); }
  console.log(`\n${n} controles, fouten: ${fout.length}`); await b.close(); process.exit(fout.length ? 1 : 0); })();
