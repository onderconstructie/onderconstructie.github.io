// v17.85, uit de gebruikerstest van v17.75 (I7): een nieuwe naam in de bron loopt mee in de RACI-matrix en het Takenbord, ook als dezelfde
// oplevering via een tussenstap (de Tijdlijn, als "Mijlpaal: Product af: …") klaarlag. De kiezer neemt de versie van de bron zelf.
// Daarna biedt "Overnemen" de nieuwe naam niet aan als een tweede taak.
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FOUT ') + m); if (!c) fout++; };
(async () => { const b = await chromium.launch(), NB = 'Nieuwe bib', PE = [];
  const share = (id, tool, lijst, items) => ({ id, tool, updated:Date.now(), lists:[{ name:lijst, project:NB, items }] });
  const bron = (naam) => ({ 'oc.share.mindmap':share('mindmap', 'Productboom', 'Productboom · ' + NB, [{ type:'taak', text:naam }, { type:'taak', text:'Online formulier' }]),
    'oc.share.tijdlijn':share('tijdlijn', 'Tijdlijn', NB, [{ type:'taak', text:'Mijlpaal: Product af: Handleiding voor loketmedewerkers', when:'2027-03-01' }]) });
  for (const [tool, url, key, sel] of [['RACI-matrix', '/raci/', 'raci.v1', '.oc-import[data-oc-target="tasks"]'], ['Takenbord', '/kanban/', 'sprintflow_kanban_v5', '[data-oc-types]:visible']]) {
    const c = await b.newContext({ viewport:{ width:390, height:844 }, isMobile:true, hasTouch:true, serviceWorkers:'block' }); await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); } catch (e) {} }); const p = await c.newPage(); p.on('pageerror', e => PE.push(tool + ': ' + String(e).slice(0, 140))); p.on('dialog', d => d.accept());
    const zet = o => p.evaluate(o => Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))), o), namen = async () => ((await p.evaluate(k => localStorage.getItem(k), key)) || '').match(/(Mijlpaal: Product af: )?Handleiding[^"]*/g) || [];
    await p.goto(B + '/privacy/'); await zet({ 'oc.project':{ name:NB, since:1 }, 'oc-app.projects':[NB], ...bron('Handleiding voor loketmedewerkers') });
    await p.goto(B + url, { waitUntil:'networkidle' }); await p.waitForTimeout(2000);
    await p.locator(sel).first().click(); await p.waitForSelector('.ocs-back'); await p.waitForTimeout(300); for (const a of await p.locator('.ocs-all').all()) await a.click(); await p.locator('.ocs-back .ocs-ok').click(); await p.waitForTimeout(1200);
    let n = [...new Set(await namen())]; ok(n.length === 1 && n[0] === 'Handleiding voor loketmedewerkers', tool + ': "alles" neemt de oplevering één keer, in de versie van de bron (' + n.join(' | ') + ')');
    await zet(bron('Handleiding voor het loket')); await p.goto(B + url, { waitUntil:'networkidle' }); await p.waitForTimeout(2500);
    n = [...new Set(await namen())]; const m = await p.evaluate(() => { const e = document.getElementById('ocs-melding'); return e ? e.textContent : ''; });
    ok(n.length === 1 && n[0] === 'Handleiding voor het loket' && /Meegelopen uit Productboom/.test(m), tool + ': de nieuwe naam loopt mee, met een melding (' + n.join(' | ') + ')');
    // de Tijdlijn draagt de oude naam nog (ze werd nog niet geopend): toch geen tweede taak
    const kn = p.locator(sel).first(); if (await kn.isVisible().catch(() => false)) { await kn.click(); await p.waitForSelector('.ocs-back'); await p.waitForTimeout(300); }
    const vrij = await p.locator('.ocs-item:not(.al):has-text("Handleiding")').count();
    ok(vrij === 0, tool + ': "Overnemen" biedt de oplevering niet opnieuw aan, ook niet onder de oude naam van een tussenstap (' + vrij + ')'); await c.close(); }
  ok(!PE.length, 'geen paginafouten' + (PE[0] ? ' (' + PE[0] + ')' : ''));
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0); })();
