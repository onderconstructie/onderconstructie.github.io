// Uit de gebruikerstest van v17.75, opgelost in v17.78:
// 1. Het einde van het projectplan gaf alleen een melding: nu wijst ze naar het Projectdossier (knop "Open dossier"); andere plannen houden de gewone melding.
//    De knop "Klaar" opent niet het venster met alle stappen, en Ctrl+Z opent het dossier niet.
// 2. Het Projectdossier toonde alleen het budget uit de Projectopdracht: staat er een raming in het Projectbudget, dan staat die ernaast,
//    met het bedrag zoals het Projectbudget het zelf uitrekent. Zonder raming: geen extra regel.
// Gegevens: blokkerend-17-76.gegevens.json. Draait tegen een lokale kopie van de hele site.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const BASE = process.env.BASE || 'http://127.0.0.1:8970', FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'blokkerend-17-76.gegevens.json'), 'utf8'));
  const b = await chromium.launch(); let fout = 0; const ok = (v, t) => { console.log((v ? 'ok   ' : 'FOUT ') + t); if (!v) fout++; };
  const GSM = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
  // 1
  let c = await b.newContext(GSM); await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); } catch (e) {} }); let p = await c.newPage(); const F = []; p.on('pageerror', e => F.push(e.message));
  await p.goto(BASE + '/'); await p.waitForTimeout(1500);
  await p.locator('text=Begin >> visible=true').first().click(); await p.waitForTimeout(800);
  await p.locator('input:visible').first().fill('Digitaal premieloket'); await p.getByRole('button', { name: /^Verder/ }).first().click(); await p.waitForTimeout(2500);
  for (let i = 0; i < 6; i++) { await p.locator('.pb-next:visible').first().click(); await p.waitForTimeout(1700); }
  await p.locator('.pb-klaar:visible').first().click(); await p.waitForTimeout(900);
  const m = await p.evaluate(() => ({ t: document.getElementById('app-toast').innerText.replace(/\s+/g, ' '), toon: document.getElementById('app-toast').classList.contains('show'), dlg: document.getElementById('plan-dlg').open, knop: !document.getElementById('app-toast-btn').hidden, start: !document.documentElement.classList.contains('in-tool') }));
  ok(m.toon && /je bent rond\. Je werk staat samen in je Projectdossier\./.test(m.t) && /Open dossier/.test(m.t) && m.knop, 'einde van het projectplan: de melding wijst naar het Projectdossier, met de knop Open dossier');
  ok(m.start && !m.dlg, 'je staat op Start, het venster met alle stappen opent niet');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !document.documentElement.classList.contains('in-tool')), 'Ctrl+Z opent het dossier niet');
  await p.locator('#app-toast-btn').click(); await p.waitForTimeout(2500);
  ok(await p.evaluate(() => location.hash === '#dossier' && document.getElementById('tb-title').textContent === 'Projectdossier'), 'Open dossier opent het Projectdossier');
  await p.evaluate(() => { showHome(); appToast('Bewaard. Klaar.', () => {}); });
  ok(await p.evaluate(() => /Ongedaan/.test(document.getElementById('app-toast-btn').textContent) && document.querySelector('#app-toast-btn svg').style.display !== 'none'), 'een gewone melding met Ongedaan heeft weer haar eigen knop en pijltje');
  ok(!F.length, 'geen fouten in de app' + (F[0] ? ' (' + F[0] + ')' : '')); await c.close();
  // 2
  const OP = JSON.stringify({ opdrachten: [{ id: 'o1', name: 'Digitaal premieloket', waarom: 'Inwoners wachten te lang op hun premie.', opleveren: 'Een online loket', budget: '€ 85.000', einddatum: '2027-11-23', doelen: ['Beslissing binnen 10 werkdagen'] }], current: 'o1' });
  const dossier = async metBudget => { const cc = await b.newContext(GSM); await cc.addInitScript(([d, op, mb]) => { if (!sessionStorage.getItem('z')) { sessionStorage.setItem('z', '1'); localStorage.setItem('oc.project', d['oc.project']); localStorage.setItem('opdracht.v1', op); if (mb) localStorage.setItem('projectbudget.v1', d['projectbudget.v1']); } }, [FX.cockpit, OP, metBudget]); const q = await cc.newPage(); const E = []; q.on('pageerror', e => E.push(e.message));
    if (metBudget) { await q.goto(BASE + '/projectbudget/'); await q.waitForTimeout(1200); }
    await q.goto(BASE + '/dossier/'); await q.waitForTimeout(1500);
    const st = q.locator('button:visible', { hasText: /^\s*(Begin|Maak)/ }).first(); if (await st.count()) { await st.click(); await q.waitForTimeout(1200); }
    const t = (await q.evaluate(() => document.body.innerText)).replace(/\s+/g, ' '); await cc.close(); return { t, E }; };
  let d = await dossier(true);
  ok(/Budget: € 85\.000 · Raming in het Projectbudget: € 105\.600 \(totaal over 3 jaar\)/.test(d.t), 'Projectdossier: het budget uit de opdracht en de raming uit het Projectbudget staan naast elkaar');
  ok(!d.E.length, 'geen fouten in het dossier' + (d.E[0] ? ' (' + d.E[0] + ')' : ''));
  d = await dossier(false);
  ok(/Budget: € 85\.000/.test(d.t) && !/Raming in het Projectbudget/.test(d.t), 'Projectdossier zonder Projectbudget: alleen het budget uit de opdracht');
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0);
})();
