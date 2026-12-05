// v17.83, uit de gebruikerstest van v17.75 (I8 en I11), gedeelde kiezer (app/oc-share.js):
// - Dezelfde oplevering één keer: "Mijlpaal: Product af: Handleiding" (uit de Tijdlijn) en "Handleiding" (uit de Productboom) zijn één taak.
//   Met "alles" bij elke bron krijgt het Takenbord geen dubbels; wat er al staat onder de andere naam, is uitgegrijsd.
//   Twee echt verschillende taken blijven twee taken; een mijlpaal en een taak met dezelfde tekst blijven apart (andere soort).
// - De melding spreekt de knop niet tegen: kwam er 1 bij en ligt er meer klaar, dan zegt ze "1 nieuwe taak" (of "1 nieuw doel").
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FOUT ') + m); if (!c) fout++; };
(async () => { const b = await chromium.launch(), NB = 'Nieuwe bib', PE = [];
  const share = (id, tool, items) => ({ id, tool, updated:Date.now(), lists:[{ name:NB, project:NB, items }] });
  const basis = { 'oc.project':{ name:NB, since:1 }, 'oc-app.projects':[NB] };
  const ctx = async vp => { const c = await b.newContext({ viewport:vp, isMobile:vp.width < 500, hasTouch:vp.width < 500, serviceWorkers:'block', locale:'nl-BE' }); await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); } catch (e) {} }); const p = await c.newPage(); p.on('pageerror', e => PE.push(String(e).slice(0, 160))); p.on('dialog', d => d.accept()); return p; };
  const open = async (p, u, ms) => { await p.goto(B + u, { waitUntil:'networkidle' }); await p.waitForTimeout(ms || 1500); };
  const zet = (p, o) => p.evaluate(o => { Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))); }, o);
  const melding = p => p.evaluate(() => { const m = document.getElementById('ocs-melding'); return m ? m.textContent.replace(/\s+/g, ' ').trim() : ''; });
  const bronnen = { 'oc.share.tijdlijn':share('tijdlijn', 'Tijdlijn', [{ type:'taak', text:'Mijlpaal: Product af: Handleiding voor loketmedewerkers', when:'2027-03-01' }, { type:'taak', text:'Mijlpaal: Proefversie klaar', when:'2027-02-01' }, { type:'mijlpaal', text:'Handleiding voor loketmedewerkers' }]),
    'oc.share.mindmap':share('mindmap', 'Productboom', [{ type:'taak', text:'Handleiding voor loketmedewerkers' }, { type:'taak', text:'Online aanvraagformulier' }]) };
  // 1. de kiezer zelf: elke oplevering één keer
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['laptop', { width:1280, height:900 }]]) {
    const p = await ctx(vp); await open(p, '/privacy/', 300); await zet(p, { ...basis, ...bronnen }); await open(p, '/raci/', 1200);
    let r = await p.evaluate(() => ocShare.sources(['taak', 'actie'], 'raci').flatMap(s => s.items.map(i => i.text)));
    ok(r.length === 3 && r.filter(t => /Handleiding/.test(t)).length === 1 && r.includes('Online aanvraagformulier') && r.some(t => /Proefversie klaar/.test(t)), w + ': drie taken, de handleiding één keer (' + r.join(' | ').slice(0, 110) + ')');
    r = await p.evaluate(() => ocShare.sources(['taak', 'mijlpaal'], 'raci').flatMap(s => s.items.map(i => i.type + ':' + i.text)));
    ok(r.filter(t => /Handleiding/.test(t)).length === 2 && r.some(t => t === 'mijlpaal:Handleiding voor loketmedewerkers'), w + ': een mijlpaal en een taak met dezelfde tekst blijven apart');
    // in het venster: "alles" bij elke bron
    const kies = p.evaluate(() => ocShare.pick({ types:['taak', 'actie'], self:'raci', title:'Taken overnemen', have:['Online aanvraagformulier'] }).then(v => v.map(i => i.text)));
    await p.waitForSelector('.ocs-back', { timeout:5000 }); await p.waitForTimeout(300);
    ok(await p.locator('.ocs-item.al:has-text("Online aanvraagformulier")').count() === 1 && await p.locator('.ocs-item:not(.al)').count() === 2, w + ': wat er al staat, is uitgegrijsd');
    for (const a of await p.locator('.ocs-all').all()) await a.click(); await p.waitForTimeout(200);
    ok(/Neem 2 over/.test(await p.locator('.ocs-back .ocs-ok').innerText()), w + ': alles aangevinkt is 2, niet 3 of 4 (' + await p.locator('.ocs-back .ocs-ok').innerText() + ')');
    await p.locator('.ocs-back .ocs-ok').click(); const g = await kies; ok(g.length === 2 && g.filter(t => /Handleiding/.test(t)).length === 1, w + ': overgenomen: de handleiding één keer');
    // staat de oplevering er al onder de korte naam, dan is de lange uitgegrijsd
    const k2 = p.evaluate(() => ocShare.pick({ types:['taak', 'actie'], self:'raci', title:'Taken overnemen', have:['Mijlpaal: Product af: Handleiding voor loketmedewerkers', 'Online aanvraagformulier'] }).then(v => v.length));
    await p.waitForSelector('.ocs-back', { timeout:5000 }); await p.waitForTimeout(300);
    ok(/alles staat er al/.test(await p.locator('.ocs-src:has-text("Productboom")').innerText()) && await p.locator('.ocs-item:not(.al)').count() === 1 && await p.locator('.ocs-item:not(.al):has-text("Proefversie")').count() === 1, w + ': dezelfde oplevering onder een andere naam "staat er al"; de andere taak niet');
    await p.keyboard.press('Escape'); await k2; await p.context().close();
  }
  // 2. het Takenbord zelf: Overnemen, alles, Neem over
  { const p = await ctx({ width:390, height:844 }); await open(p, '/privacy/', 300); await zet(p, { ...basis, ...bronnen }); await open(p, '/kanban/', 2000);
    const knop = p.locator('[data-oc-types]:visible').first();
    if (await knop.count()) { await knop.click(); await p.waitForSelector('.ocs-back', { timeout:5000 }); await p.waitForTimeout(300); for (const a of await p.locator('.ocs-all').all()) await a.click(); await p.locator('.ocs-back .ocs-ok').click(); await p.waitForTimeout(1200); }
    const t = await p.evaluate(() => localStorage.getItem('sprintflow_kanban_v5') || ''), n = (t.match(/Handleiding voor loketmedewerkers/g) || []).length;
    ok(n === 1 && /Online aanvraagformulier/.test(t) && /Proefversie klaar/.test(t), 'Takenbord (gsm): na "alles" staat de handleiding één keer op het bord (' + n + ')'); await p.context().close(); }
  // 3. de melding: "nieuw" als er meer klaarligt dan wat erbij kwam
  { const p = await ctx({ width:1280, height:900 }); await open(p, '/privacy/', 300);
    await zet(p, { ...basis, 'oc.share.mindmap':share('mindmap', 'Productboom', [{ type:'taak', text:'Een nieuw onthaal' }, { type:'taak', text:'Een digitaal formulier' }]) });
    await open(p, '/raci/', 3600); let m = await melding(p); ok(/^Uit Productboom kun je 2 taken overnemen\./.test(m), 'RACI: eerste keer telt de melding alles (' + m.slice(0, 50) + ')');
    await zet(p, { 'oc.share.mindmap':share('mindmap', 'Productboom', [{ type:'taak', text:'Een nieuw onthaal' }, { type:'taak', text:'Een digitaal formulier' }, { type:'taak', text:'Een leeshoek' }]) });
    await open(p, '/raci/', 3600); m = await melding(p); ok(/^Uit Productboom kun je 1 nieuwe taak overnemen\./.test(m), 'RACI: komt er 1 bij en ligt er meer klaar, dan "1 nieuwe taak" (' + m.slice(0, 55) + ')');
    await p.context().close(); }
  ok(!PE.length, 'geen paginafouten' + (PE[0] ? ' (' + PE[0] + ')' : ''));
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0); })();
