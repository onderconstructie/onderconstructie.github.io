// De drie blokkerende fouten uit de onafhankelijke gebruikerstest van v17.75 (opgelost in v17.76), elk als vaste test:
// 1. Cockpit toonde een gevuld Takenbord (overgenomen kaarten) en een gevuld Projectbudget als "Nog niets".
// 2. "Agenda overnemen" in Vergadernotities deed niets binnen de app: het kader kreeg focus bij de eerste tik en de knop werd herschreven.
// 3. Leerpuntenlog: na het typen van de projectnaam ging de eerste tik op "Werkte goed" verloren en kwam de les bij "Volgende keer anders".
// Gegevens: blokkerend-17-76.gegevens.json (verzonnen project, uit de test). Draait tegen een lokale kopie van de hele site.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const BASE = process.env.BASE || 'http://127.0.0.1:8970', FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'blokkerend-17-76.gegevens.json'), 'utf8'));
  const b = await chromium.launch(); let fout = 0; const ok = (v, t) => { console.log((v ? 'ok   ' : 'FOUT ') + t); if (!v) fout++; };
  const GSM = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, LAP = { viewport: { width: 1366, height: 900 } };
  const met = async (opt, data) => { const c = await b.newContext(opt); await c.addInitScript(d => { if (!sessionStorage.getItem('gezaaid')) { sessionStorage.setItem('gezaaid', '1'); for (const k in d) localStorage.setItem(k, d[k]); localStorage.setItem('oc-app.welkom-weg', '1'); } }, data || {}); return c; };
  // 1
  let c = await met(GSM, FX.cockpit), p = await c.newPage(); const F = []; p.on('pageerror', e => F.push(e.message));
  await p.goto(BASE + '/cockpit/'); await p.waitForTimeout(1200);
  const blok = async naam => p.evaluate(n => { const e = [...document.querySelectorAll('.wg')].map(w => (w.parentElement.closest('[class]').textContent || '').replace(/\s+/g, ' ').trim()).find(t => t.startsWith(n)); return e || ''; }, naam);
  let tb = await blok('Takenbord'); ok(/12 open/.test(tb) && !/Nog niets/.test(tb), 'Cockpit: het Takenbord met overgenomen kaarten toont 12 open');
  ok(/Nog niets/.test(await blok('Projectbudget')), 'Cockpit: voor het Projectbudget ligt nog niets klaar tot de tool geopend is');
  await p.goto(BASE + '/projectbudget/'); await p.waitForTimeout(1200); await p.goto(BASE + '/cockpit/'); await p.waitForTimeout(1200);
  const pb = await blok('Projectbudget'); ok(/€ 105\.600 totaal over 3 jaar/.test(pb) && /Ontwikkeling van het loket€ 60\.000/.test(pb), 'Cockpit: het Projectbudget toont het totaal en de kosten zoals de tool ze uitrekent');
  ok(await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('oc.share.projectbudget')); return d.lists.every(l => l.items.every(i => i.type === 'totaal' || i.type === 'kost')); }), 'het Projectbudget legt alleen totaal en kosten klaar: niets wat een andere tool overneemt');
  await p.goto(BASE + '/kanban/'); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => { try { return ocShare.count(['actie', 'taak', 'doel', 'mijlpaal', 'betrokkene', 'risico', 'onderdeel'], 'kanban') === 0; } catch (e) { return false; } }), 'geen enkele kost wordt aangeboden als iets om over te nemen');
  ok(!F.length, 'geen fouten in de pagina' + (F[0] ? ' (' + F[0] + ')' : '')); await c.close();
  // 2
  for (const [naam, opt] of [['gsm', GSM], ['laptop', LAP]]) { c = await met(opt, FX.vergadering); p = await c.newPage();
    await p.goto(BASE + '/'); await p.waitForTimeout(1200); await p.evaluate(() => openTool('notities')); await p.waitForTimeout(2500);
    const fr = p.frames().find(f => /\/notities\//.test(f.url()) && f !== p.mainFrame()); const k = fr.locator('#ag-imp'); await k.scrollIntoViewIfNeeded();
    if (opt.hasTouch) await k.tap(); else await k.click(); await p.waitForTimeout(1000);
    ok(await fr.evaluate(() => document.body.innerText.includes('Neem over')), 'Vergadernotities in de app, ' + naam + ': de eerste tik op Agenda overnemen opent de keuzelijst'); await c.close(); }
  // 3
  for (const [naam, opt] of [['gsm', GSM], ['laptop', LAP]]) { c = await met(opt); p = await c.newPage(); await p.goto(BASE + '/leerpunten/'); await p.waitForTimeout(1200);
    const start = p.locator('button:visible', { hasText: /Begin met een leerpunt/ }).first(); if (await start.count()) { await start.click(); await p.waitForTimeout(500); }
    const n = p.locator('#project'); await n.click(); await n.pressSequentially('Digitaal premieloket');
    const g = p.locator('#add-soort [data-soort="goed"]'); if (opt.hasTouch) await g.tap(); else await g.click(); await p.waitForTimeout(400);
    ok(await g.getAttribute('aria-checked') === 'true', 'Leerpuntenlog, ' + naam + ': de eerste tik op Werkte goed telt, ook vlak na het typen van de projectnaam');
    await p.locator('#add-text').fill('Vroeg testen met echte inwoners'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => /"soort":"goed"/.test(localStorage.getItem('leerpunten.v1') || '')), 'Leerpuntenlog, ' + naam + ': de les is bewaard als Werkte goed'); await c.close(); }
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0);
})();
