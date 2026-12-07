// v17.95: het bericht op Start dat vraagt om je werk te downloaden, verdwijnt zodra je gedownload hebt.
// Vroeger keek de knop te vroeg (de reservekopie wacht eerst op de tekeningen van Schets), en bleef het bericht staan.
// Ook een download via het venster Reservekopie haalt het bericht weg. "Later" stelt uit; een deelkopie telt niet.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  const b = await chromium.launch();
  for (const [naam, w, h] of [['gsm', 390, 844], ['laptop', 1366, 768]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', acceptDownloads: true });
    await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', 'true'); } catch {} });
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(800);
    // werk maken: een project en een eerste stap in een tool, met het voorbeeld
    await p.evaluate(() => { projOpslaan('Kopietest'); ocVolgPlan('project', 'opdracht'); }); await p.waitForTimeout(1500);
    const fr = p.frames().find(f => /\/opdracht\//.test(f.url())); if (fr) { await fr.evaluate(() => { const k = [...document.querySelectorAll('button')].find(x => /voorbeeld/i.test(x.textContent) && x.getClientRects().length); if (k) k.click(); }).catch(() => {}); await p.waitForTimeout(800); }
    await p.evaluate(() => showHome()).catch(() => {}); await p.waitForTimeout(600);
    const oud = async () => { await p.evaluate(() => { store.set('backup-at', 0); store.set('backup-snooze', 0); store.set('data-since', Date.now() - 9 * 864e5); syncBackupNudge(); }); await p.waitForTimeout(200); };
    const zicht = () => p.evaluate(() => !document.querySelector('#backup-nudge').hidden);
    ok(await p.evaluate(() => userEntries().length > 0), naam + ': er staat werk op het toestel');
    await oud(); ok(await zicht(), naam + ': na een week zonder reservekopie verschijnt het bericht');
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.click('#backup-now')]); await p.waitForTimeout(700);
    ok(/^onderconstructie-reservekopie-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()), naam + ': Nu downloaden geeft een reservekopie: ' + dl.suggestedFilename());
    ok(!(await zicht()), naam + ': na het downloaden is het bericht weg');
    ok(await p.evaluate(() => Date.now() - store.get('backup-at', 0) < 6e4), naam + ': de app weet dat er net een reservekopie gemaakt is');
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(900); ok(!(await zicht()), naam + ': ook na herladen blijft het bericht weg');
    // via het venster Reservekopie
    await oud(); ok(await zicht(), naam + ': het bericht staat er opnieuw (een week later)');
    await p.click('#data-open'); await p.waitForTimeout(500);
    const [dl2] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.click('#data-backup')]); await p.waitForTimeout(700);
    ok(!!dl2 && !(await zicht()), naam + ': ook een download via het venster Reservekopie haalt het bericht weg');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.evaluate(() => { document.querySelectorAll('.sheet-back').forEach(e => { e.hidden = true; }); });
    // Later stelt uit
    await oud(); await p.click('#backup-later'); await p.waitForTimeout(300);
    ok(!(await zicht()) && await p.evaluate(() => store.get('backup-snooze', 0) > Date.now()), naam + ': Later stelt het bericht uit');
    ok(!errs.length, naam + ': geen scriptfouten ' + errs.join(' | '));
    await c.close();
  }
  await b.close(); console.log(`kopie-bericht-17-95: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
