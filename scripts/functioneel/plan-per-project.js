// v17.79: een plan hoort bij één project (gebruikerstest v17.75, I4 en I5).
// Stoppen of beginnen geldt alleen voor het project dat open staat; een leeg nieuw project toont geen lopende plannen;
// een vergadering of stand-up loopt los van het project; wat vroeger liep (één lijst voor het toestel) loopt verder in het open project
// en in elk project waar je al een plek had; een tweede plan in een project zegt bij welk project het hoort, met "Ander project".
const { chromium } = require('playwright');
(async () => {
  const BASE = process.env.BASE || 'http://127.0.0.1:8970', b = await chromium.launch(); let fout = 0;
  const ok = (v, t) => { console.log((v ? 'ok   ' : 'FOUT ') + t); if (!v) fout++; };
  const GSM = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
  const nieuw = async zaai => { const c = await b.newContext(GSM); await c.addInitScript(z => { if (!sessionStorage.getItem('z')) { sessionStorage.setItem('z', '1'); localStorage.setItem('oc-app.welkom-weg', '1'); for (const k in z) localStorage.setItem(k, z[k]); } }, zaai || {}); const p = await c.newPage(); p.F = []; p.on('pageerror', e => p.F.push(e.message)); await p.goto(BASE + '/'); await p.waitForTimeout(1500); return p; };
  const lopend = p => p.evaluate(() => startedPaths().join(','));
  const wissel = (p, n) => p.evaluate(n => { showHome(); zetProject(n); renderPaths(); if (typeof renderStart === 'function') renderStart(); }, n).then(() => p.waitForTimeout(500));
  const begin = (p, plan) => p.evaluate(pl => { ocVolgPlan(pl, stepsOf(pl)[0].t.id); }, plan).then(() => p.waitForTimeout(1500));
  const toast = p => p.evaluate(() => { const t = document.getElementById('app-toast'); return t.classList.contains('show') ? t.innerText.replace(/\s+/g, ' ') : ''; });
  // 1 twee projecten
  let p = await nieuw();
  await wissel(p, 'Herinrichting onthaal'); await begin(p, 'project');
  ok(!/Ander project/.test(await toast(p)), 'het eerste plan in een project geeft geen melding over het project');
  await p.evaluate(() => showHome()); await begin(p, 'proces'); await p.waitForTimeout(400);
  const t2 = await toast(p);
  ok(/Verbeter een proces: dit plan hoort bij Herinrichting onthaal\./.test(t2) && /Ander project/.test(t2), 'een tweede plan zegt bij welk project het hoort, met Ander project (' + t2.slice(0, 70) + ')');
  ok(await lopend(p) === 'project,proces', 'in Herinrichting onthaal lopen project en proces');
  await wissel(p, 'Vergunningen sneller');
  ok(await lopend(p) === '', 'een nieuw project heeft geen lopende plannen');
  ok(await p.evaluate(() => !document.querySelector('[data-plan-stop]') && !/stap \d+ van \d+/.test(document.getElementById('home').innerText)), 'Start van het nieuwe project toont geen plan van het andere project');
  await begin(p, 'proces'); await begin(p, 'verandering');
  await wissel(p, 'Herinrichting onthaal');
  await p.evaluate(() => { const k = document.createElement('button'); k.dataset.planStop = 'proces'; document.body.appendChild(k); k.click(); k.remove(); }); await p.waitForTimeout(500);
  ok(await lopend(p) === 'project', 'Stop met dit plan stopt het proces in Herinrichting onthaal');
  await wissel(p, 'Vergunningen sneller');
  ok(await lopend(p) === 'proces,verandering', 'in Vergunningen sneller lopen proces en verandering nog');
  await p.evaluate(() => document.getElementById('app-toast-btn').click()).catch(() => {});
  // 2 Ander project
  await wissel(p, 'Herinrichting onthaal'); await begin(p, 'verandering'); await p.waitForTimeout(400);
  ok(/Ander project/.test(await toast(p)), 'weer een tweede plan: de melding met Ander project');
  await p.locator('#app-toast-btn').click(); await p.waitForTimeout(900);
  const na = await p.evaluate(() => ({ lopend: startedPaths().join(','), start: !document.documentElement.classList.contains('in-tool'), menu: !!document.querySelector('#proj-start [aria-expanded="true"], #proj-start [role="menu"], #proj-start [role="listbox"]') }));
  ok(na.lopend === 'project' && na.start, 'Ander project: het plan loopt hier niet meer en je staat op Start');
  ok(na.menu, 'Ander project: de kiezer van het project staat open');
  // 3 vergadering loopt los van het project
  await p.keyboard.press('Escape'); await p.evaluate(() => { markStarted('vergadering'); }); await wissel(p, 'Vergunningen sneller');
  ok((await lopend(p)).split(',').includes('vergadering'), 'een vergadering loopt in elk project door');
  ok(!p.F.length, 'geen fouten in de app' + (p.F[0] ? ' (' + p.F[0] + ')' : ''));
  // 4 overgang
  p = await nieuw({ 'oc.project': JSON.stringify({ name: 'Alfa', since: 1 }), 'oc-app.paths-started': JSON.stringify(['project', 'proces']), 'oc-app.plan-pos': JSON.stringify({ Alfa: { project: { s: 'tijdlijn', t: 5 } }, Beta: { proces: { s: 'stroom', t: 6 } }, Gamma: {} }) });
  ok(await lopend(p) === 'project,proces', 'overgang: wat liep, loopt verder in het open project');
  await wissel(p, 'Beta'); ok(await lopend(p) === 'proces', 'overgang: in een ander project loopt alleen het plan waar je er al een plek had');
  await wissel(p, 'Gamma'); ok(await lopend(p) === '', 'overgang: een project zonder plek heeft geen lopend plan');
  await wissel(p, 'Alfa'); await p.evaluate(() => localStorage.setItem('oc-app.paths-started', JSON.stringify(['verandering']))); await p.reload(); await p.waitForTimeout(1500);
  ok(await lopend(p) === 'verandering', 'de oude sleutel van buitenaf gezet (oudere versie, teruggezette kopie): die geldt voor het open project');
  await wissel(p, 'Beta'); ok(await lopend(p) === 'proces', 'en het andere project blijft zoals het was');
  ok(!p.F.length, 'geen fouten bij de overgang' + (p.F[0] ? ' (' + p.F[0] + ')' : ''));
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0);
})();
