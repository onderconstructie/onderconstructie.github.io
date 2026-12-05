// v17.90
// 1. Breed scherm: "Je favorieten" klap je dicht en weer open (titel of pijltje, ook met Enter); de keuze blijft na herladen; dicht schuift
//    "Wat wil je doen?" omhoog. "Onlangs gebruikt" is een rij kleine pillen (hooguit 40 px hoog, icoon hooguit 24 px), op één regel naast de naam.
// 2. "Privacy en disclaimer" onderaan een tool opent als venster, niet als nieuw scherm: in de app het venster van de app (boven de tool),
//    los geopend hetzelfde venster in de tool zelf. Het kruisje blijft bovenaan en sluit; Ctrl-klik opent nog altijd een nieuw tabblad.
// 3. "Waarom deze app?" draagt de nieuwe tekst.
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FOUT ') + m); if (!c) fout++; };
(async () => { const b = await chromium.launch(), PE = [];
  const nieuw = async vp => { const c = await b.newContext({ viewport:vp, isMobile:vp.width < 500, hasTouch:vp.width < 500, serviceWorkers:'block' });
    await c.addInitScript(() => { try { if (sessionStorage.getItem('z')) return; sessionStorage.setItem('z', '1'); localStorage.setItem('oc-app.welkom-weg', '1'); localStorage.setItem('oc.welkom', '1'); localStorage.setItem('oc-app.favs', JSON.stringify(['risico', 'kanban', 'notities', 'tijdlijn', 'raci'])); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => PE.push(e.message)); return { c, p }; };
  for (const br of [1366, 1024]) { const { c, p } = await nieuw({ width:br, height:800 }); await p.goto(B + '/'); await p.waitForTimeout(1200);
    for (const id of ['adem', 'hier', 'kompas', 'paradox']) { await p.evaluate(id => openTool(id), id); await p.waitForTimeout(700); await p.evaluate(() => showHome()); await p.waitForTimeout(250); }
    await p.reload(); await p.waitForTimeout(1400);
    const st = () => p.evaluate(() => { const f = document.getElementById('favs'); return { dicht:f.classList.contains('dicht'), exp:document.getElementById('favs-luik').getAttribute('aria-expanded'), grid:!!document.getElementById('fav-grid').getClientRects().length, som:!!document.getElementById('favs-som').getClientRects().length, pijl:!!f.querySelector('.luik-k').getClientRects().length, vraag:Math.round(document.getElementById('start-h').getBoundingClientRect().top), breed:document.documentElement.scrollWidth <= innerWidth + 1 }; });
    const a = await st(); ok(!a.dicht && a.grid && a.pijl && a.exp === 'true', br + ' px: de favorieten staan open, met een pijltje om ze dicht te klappen');
    await p.locator('#favs-luik').click(); await p.waitForTimeout(400); const d = await st();
    ok(d.dicht && !d.grid && d.som && d.exp === 'false' && d.vraag < a.vraag - 60 && d.breed, br + ' px: een tik op de titel klapt ze dicht, "Wat wil je doen?" schuift ' + (a.vraag - d.vraag) + ' px omhoog');
    await p.reload(); await p.waitForTimeout(1300); ok((await st()).dicht, br + ' px: na herladen blijven ze dicht');
    await p.locator('#favs .luik-k').click(); await p.waitForTimeout(300); ok(!(await st()).dicht, br + ' px: het pijltje klapt ze weer open');
    await p.locator('#favs-luik').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(300); ok((await st()).dicht, br + ' px: ook met Enter'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    ok(await p.locator('#favs .fav-tile').first().isVisible() && await p.evaluate(() => document.querySelector('#favs .fav-tile').getBoundingClientRect().height >= 90), br + ' px: de favorieten zelf blijven grote tegels');
    const sn = await p.evaluate(() => [...document.querySelectorAll('#snel .sn-tegels .fav-tile')].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(), i = e.querySelector('.icon').getBoundingClientRect(), n = e.querySelector('.fav-nm').getBoundingClientRect(); return { h:Math.round(r.height), ic:Math.round(i.width), naast:n.left >= i.right - 1 && Math.abs((n.top + n.height / 2) - (i.top + i.height / 2)) < 6, t:r.top }; }));
    ok(sn.length >= 2 && sn.every(x => x.h <= 40 && x.ic <= 24 && x.naast) && new Set(sn.map(x => Math.round(x.t))).size <= (br >= 1300 ? 1 : 2), br + ' px: Onlangs gebruikt is een rij kleine pillen (' + sn.length + ' stuks, ' + (sn[0] ? sn[0].h + ' px hoog, icoon ' + sn[0].ic + ' px' : '') + ')');
    await p.locator('#snel .sn-tegels .fav-tile').nth(1).click(); await p.waitForTimeout(900); ok(await p.evaluate(() => document.documentElement.classList.contains('in-tool') || !!current), br + ' px: een pil opent de tool'); await c.close(); }
  // 2. Privacy als venster
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['laptop', { width:1366, height:800 }]]) {
    const { c, p } = await nieuw(vp); await p.goto(B + '/'); await p.waitForTimeout(1200); await p.evaluate(() => openTool('swot')); await p.waitForTimeout(2200);
    const fr = p.frames().find(f => /\/swot\//.test(f.url())); const paginas = c.pages().length;
    await fr.locator('a[href$="/privacy/"]').first().scrollIntoViewIfNeeded(); await fr.locator('a[href$="/privacy/"]').first().click(); await p.waitForTimeout(1500);
    const s = await p.evaluate(() => ({ open:document.getElementById('priv').open, tekst:document.getElementById('priv-tekst').innerText.length, tool:current }));
    ok(s.open && s.tekst > 500 && s.tool === 'swot' && c.pages().length === paginas, w + ': in de app opent de link het venster boven de tool, geen nieuw scherm (' + s.tekst + ' tekens)');
    await p.locator('#priv-x').click(); await p.waitForTimeout(300); ok(await p.evaluate(() => !document.getElementById('priv').open && current === 'swot'), w + ': sluiten brengt je terug in de tool');
    const q = await c.newPage(); q.on('pageerror', e => PE.push(e.message)); await q.goto(B + '/swot/', { waitUntil:'networkidle' }); await q.waitForTimeout(800); const n2 = c.pages().length;
    await q.locator('a[href$="/privacy/"]').first().scrollIntoViewIfNeeded(); await q.locator('a[href$="/privacy/"]').first().click(); await q.waitForTimeout(1500);
    const m = await q.evaluate(() => { const d = document.querySelector('dialog.ocpv'); if (!d) return null; d.scrollTop = 700; const x = d.querySelector('.ocpv-x').getBoundingClientRect(), r = d.getBoundingClientRect(); return { open:d.open, tekst:d.querySelector('.ocpv-t').innerText.length, kruis:Math.round(x.top - r.top), pad:location.pathname, breed:document.documentElement.scrollWidth <= innerWidth + 1, binnen:r.right <= innerWidth && r.left >= 0 }; });
    ok(m && m.open && m.tekst > 500 && m.pad === '/swot/' && c.pages().length === n2 && m.kruis <= 12 && m.breed && m.binnen, w + ': los geopend opent hetzelfde venster in de tool, het kruisje blijft bovenaan (' + (m ? m.tekst + ' tekens' : 'geen venster') + ')');
    await q.locator('.ocpv-x').click(); await q.waitForTimeout(300); ok(await q.evaluate(() => !document.querySelector('dialog.ocpv').open), w + ': het kruisje sluit het venster');
    if (w === 'laptop') { const [nw] = await Promise.all([c.waitForEvent('page', { timeout:5000 }).catch(() => null), q.locator('a[href$="/privacy/"]').first().click({ modifiers:['Control'] })]); ok(!!nw, 'laptop: Ctrl-klik opent nog altijd de pagina in een nieuw tabblad'); }
    await c.close(); }
  { const { c, p } = await nieuw({ width:390, height:844 }); await p.goto(B + '/'); await p.waitForTimeout(1200);
    const t = await p.evaluate(() => document.getElementById('waarom').textContent.replace(/\s+/g, ' '));
    ok(/Voor iedereen die soms verdrinkt in de chaos van het werk/.test(t) && /Bij elke stap begeleidt een tool je bij jouw werk\. Met uitleg en een voorbeeld\./.test(t) && !/houvast zoekt/.test(t), '"Waarom deze app?" draagt de nieuwe tekst'); await c.close(); }
  ok(!PE.length, 'geen paginafouten' + (PE[0] ? ' (' + PE[0] + ')' : ''));
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0); })();
