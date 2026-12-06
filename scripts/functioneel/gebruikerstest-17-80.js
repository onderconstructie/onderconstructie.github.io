// Uit de gebruikerstest van v17.75, opgelost in v17.80:
// 1. Na "Klaar" op de laatste stap zei Start nog "stap 7 van 7, Ga verder": nu "rond" met Bekijk, ook na herladen; ga je een stap terug, dan loopt het plan weer.
// 2. Na "Ander project" (melding bij een tweede plan) begint het plan vanzelf in het project dat je kiest; hernoemen of "Geen project" start niets.
// 3. Het tekstdocument (ODT) van Ideeënkaart, Stroom, Visgraatdiagram en Schildpaddiagram bevat de hele inhoud als tekst, met de figuur erbij.
// Draait tegen een lokale kopie van de hele site.
const { chromium } = require('playwright'); const zlib = require('zlib'), fs = require('fs'), os = require('os'), path = require('path');
// content.xml uit een ODT (zip) halen, zonder extra pakket
function inhoud(buf) { let i = buf.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1')); const n = buf.readUInt16LE(i + 10); let o = buf.readUInt32LE(i + 16);
  for (let k = 0; k < n; k++) { const m = buf.readUInt16LE(o + 10), cs = buf.readUInt32LE(o + 20), nl = buf.readUInt16LE(o + 28), el = buf.readUInt16LE(o + 30), cl = buf.readUInt16LE(o + 32), lo = buf.readUInt32LE(o + 42), naam = buf.slice(o + 46, o + 46 + nl).toString();
    if (naam === 'content.xml') { const dn = buf.readUInt16LE(lo + 26), de = buf.readUInt16LE(lo + 28), d = buf.slice(lo + 30 + dn + de, lo + 30 + dn + de + cs); return (m === 8 ? zlib.inflateRawSync(d) : d).toString('utf8'); } o += 46 + nl + el + cl; } return ''; }
(async () => {
  const BASE = process.env.BASE || 'http://127.0.0.1:8970', b = await chromium.launch(); let fout = 0; const ok = (v, t) => { console.log((v ? 'ok   ' : 'FOUT ') + t); if (!v) fout++; };
  const GSM = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
  const nieuw = async opt => { const c = await b.newContext(opt || GSM); await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); } catch (e) {} }); const p = await c.newPage(); p.F = []; p.on('pageerror', e => p.F.push(e.message)); return p; };
  const held = p => p.evaluate(() => document.querySelector('#stiles .stile.sh').innerText.replace(/\s+/g, ' '));
  // 1
  let p = await nieuw(); await p.goto(BASE + '/'); await p.waitForTimeout(1500);
  await p.locator('text=Begin >> visible=true').first().click(); await p.waitForTimeout(800);
  await p.locator('input:visible').first().fill('Digitaal premieloket'); await p.getByRole('button', { name: /^Verder/ }).first().click(); await p.waitForTimeout(2500);
  for (let i = 0; i < 6; i++) { await p.locator('.pb-next:visible').first().click(); await p.waitForTimeout(1700); }
  await p.evaluate(() => showHome()); await p.waitForTimeout(500);
  ok(/stap 7 van 7/.test(await held(p)) && /Ga verder/.test(await held(p)), 'op de laatste stap, voor Klaar: Start zegt stap 7 van 7, Ga verder');
  await p.locator('#stiles .stile.sh').click(); await p.waitForTimeout(2200);
  await p.locator('.pb-klaar:visible').first().click(); await p.waitForTimeout(900);
  let h = await held(p); ok(/Je project · rond/.test(h) && /Projectdossier/.test(h) && /Je werk van alle stappen samen/.test(h) && /Open dossier/.test(h) && !/Ga verder/.test(h) && !/stap 7 van 7/.test(h) && !/Retro/.test(h), 'na Klaar: Start zegt "Je project · rond" en toont het Projectdossier met Open dossier (' + h.slice(0, 40) + ')');
  // v17.81: de kaart opent het dossier, zonder planbalk; daarna staat de kaart er nog
  await p.waitForTimeout(6500); await p.locator('#stiles .stile.sh').click(); await p.waitForTimeout(2200);
  ok(await p.evaluate(() => document.documentElement.classList.contains('in-tool') && current === 'dossier' && !document.querySelector('.pb-where')), 'de kaart opent het Projectdossier, zonder planbalk');
  await p.evaluate(() => showHome()); await p.waitForTimeout(500); ok(/Je project · rond/.test(await held(p)) && await p.locator('#sh-alle').count() === 1, 'terug op Start: nog altijd rond, met Alle stappen ernaast');
  await p.reload(); await p.waitForTimeout(1500); ok(/Je project · rond/.test(await held(p)), 'na herladen blijft het plan rond');
  await p.evaluate(() => { const s = stepsOf('project'); ocVolgPlan('project', s[s.length - 2].t.id); }); await p.waitForTimeout(2000); await p.evaluate(() => showHome()); await p.waitForTimeout(500);
  h = await held(p); ok(/stap 6 van 7/.test(h) && /Ga verder/.test(h), 'een stap terug: het plan loopt weer (' + h.slice(0, 40) + ')');
  ok(!p.F.length, 'geen fouten in de app' + (p.F[0] ? ' (' + p.F[0] + ')' : ''));
  // v17.81, breed scherm: kaart en route rechts zeggen allebei rond, niet "stap 7 van 7, Ga verder"
  p = await nieuw({ viewport: { width: 1366, height: 800 } }); await p.goto(BASE + '/'); await p.waitForTimeout(1500);
  await p.evaluate(() => { zetProject('Digitaal premieloket'); renderProject(); const s = stepsOf('project'); ocVolgPlan('project', s[s.length - 1].t.id); }); await p.waitForTimeout(2500);
  await p.locator('.pb-klaar:visible').first().click(); await p.waitForTimeout(1200);
  h = await held(p); const rk = await p.evaluate(() => document.querySelector('#rk-h').parentElement.innerText.replace(/\s+/g, ' '));
  ok(/Je project · rond/.test(h) && /Projectdossier/.test(h) && /Je bent rond\./.test(rk) && /Open dossier/.test(rk) && !/stap 7 van 7/.test(rk) && !/Ga verder/.test(rk) && /(Kort|Uitgebreid) plan/.test(rk), 'breed scherm: kaart en route zeggen rond, met Open dossier en Je plan ernaast (' + rk.slice(0, 60) + ')');
  await p.waitForTimeout(6500); await p.locator('[data-rk-go]').click(); await p.waitForTimeout(2200); ok(await p.evaluate(() => current === 'dossier' && document.documentElement.classList.contains('in-tool')), 'breed scherm: de knop rechts opent het Projectdossier');
  ok(!p.F.length, 'geen fouten in de app' + (p.F[0] ? ' (' + p.F[0] + ')' : ''));
  // 2
  p = await nieuw(); await p.goto(BASE + '/'); await p.waitForTimeout(1500);
  await p.evaluate(() => { zetProject('Vergunningen sneller'); zetProject('Herinrichting onthaal'); renderProject(); ocVolgPlan('project', 'opdracht'); }); await p.waitForTimeout(1800);
  await p.evaluate(() => { showHome(); ocVolgPlan('proces', stepsOf('proces')[0].t.id); }); await p.waitForTimeout(2200);
  await p.locator('#app-toast-btn').click(); await p.waitForTimeout(900);
  await p.locator('#pjs .pj-open').filter({ hasText: 'Vergunningen sneller' }).first().click(); /* v17.93: "Ander project" opent Je projecten in plaats van het lijstje met namen */ await p.waitForTimeout(2500);
  let s = await p.evaluate(() => ({ nu: projNu(), lopend: startedPaths().join(','), tool: document.documentElement.classList.contains('in-tool') ? current : '', balk: (document.querySelector('.pb-where') || { getAttribute: () => '' }).getAttribute('aria-label') }));
  ok(s.nu === 'Vergunningen sneller' && s.lopend === 'proces' && s.tool === 'stroom' && /stap 1 van 6/.test(s.balk), 'Ander project: het plan begint vanzelf in het gekozen project, op stap 1');
  await p.evaluate(() => { showHome(); zetProject('Herinrichting onthaal'); renderPaths(); renderStart(); }); await p.waitForTimeout(500);
  ok(await p.evaluate(() => startedPaths().join(',')) === 'project', 'in het eerste project loopt alleen nog het projectplan');
  await p.evaluate(() => { ocVolgPlan('verandering', stepsOf('verandering')[0].t.id); }); await p.waitForTimeout(2200); await p.locator('#app-toast-btn').click(); await p.waitForTimeout(900);
  await p.keyboard.press('Escape'); await p.evaluate(() => projOpslaan('Herinrichting van het onthaal', true)); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => !document.documentElement.classList.contains('in-tool') && startedPaths().join(',') === 'project'), 'hernoemen na Ander project start geen plan');
  ok(!p.F.length, 'geen fouten in de app' + (p.F[0] ? ' (' + p.F[0] + ')' : ''));
  // 3
  const c = await b.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true });
  for (const t of ['mindmap', 'stroom', 'visgraat', 'schildpad']) { const q = await c.newPage(); const F = []; q.on('pageerror', e => F.push(e.message)); await q.goto(BASE + '/' + t + '/'); await q.waitForTimeout(900);
    const vb = q.locator('button:visible, a:visible').filter({ hasText: /voorbeeld/i }).first(); if (await vb.count()) { await vb.click(); await q.waitForTimeout(900); }
    const verwacht = await q.evaluate(() => { const d = cur(), T = []; (d.nodes || []).forEach(n => n.text && T.push(n.text)); (d.lanes || []).forEach(n => n.name && T.push(n.name)); (d.causes || []).forEach(n => n.text && T.push(n.text)); if (d.vak) Object.values(d.vak).forEach(a => a.forEach(i => { T.push(i.text); if (i.ref) T.push(i.ref); if (i.note) T.push(i.note); })); return T.map(x => String(x).trim()).filter(Boolean); });
    const hoogte = await q.evaluate(() => { const n = (buildExport.length ? buildExport(true) : buildExport()).node; document.body.appendChild(n); const e = n.querySelector('[data-oc-tekst]'); const r = e ? e.getBoundingClientRect().height : -1; n.remove(); return r; });
    const [dl] = await Promise.all([q.waitForEvent('download', { timeout: 90000 }), q.evaluate(() => { ocExport.odt(buildExport.length ? () => buildExport(true) : buildExport, 'proef'); })]);
    const f = path.join(os.tmpdir(), 'oc-proef-' + t + '.odt'); await dl.saveAs(f); const buf = fs.readFileSync(f), xml = inhoud(buf).replace(/<[^>]+>/g, '\n').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
    const mis = verwacht.filter(v => !xml.includes(v));
    ok(verwacht.length >= 9 && !mis.length, t + ': het tekstdocument bevat alle ' + verwacht.length + ' teksten' + (mis.length ? ' (ontbreekt: ' + mis.slice(0, 2).join(' / ') + ')' : ''));
    ok(buf.includes(Buffer.from('Pictures/figuur.png')) && hoogte === 0, t + ': de figuur staat erbij en het tekstblok neemt geen plaats in de pdf of de afbeelding');
    ok(!F.length, t + ': geen fouten' + (F[0] ? ' (' + F[0] + ')' : '')); fs.unlinkSync(f); await q.close(); }
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0);
})();
