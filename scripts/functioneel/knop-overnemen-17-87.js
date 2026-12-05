// v17.87, uit de gebruikerstest van v17.75 (K14 en de rest van I11): de regel onder de knop "Overnemen uit andere tools" telt zoals het venster.
// - Eerst je eigen project: wat alleen in een ander project klaarligt, telt niet mee in "3 betrokkenen uit …".
// - Ligt er alleen iets in een ander project, dan zegt de knop dat ("1 betrokkene in een ander project").
// - Dezelfde oplevering onder een andere naam telt één keer; wat er al staat, telt niet.
// - Het getal op de knop is het aantal vakjes dat je in het venster voor je eigen project kan aanvinken.
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FOUT ') + m); if (!c) fout++; };
(async () => { const b = await chromium.launch(), PE = [], NB = 'Nieuwe bib';
  const lijst = (naam, project, items) => ({ name:naam, project, items }), share = (id, tool, lists) => ({ id, tool, updated:Date.now(), lists });
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['laptop', { width:1280, height:900 }]]) {
    const c = await b.newContext({ viewport:vp, isMobile:vp.width < 500, hasTouch:vp.width < 500, serviceWorkers:'block' }); await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => PE.push(String(e).slice(0, 140))); p.on('dialog', d => d.accept());
    const zet = o => p.evaluate(o => Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))), o);
    const knop = sel => p.evaluate(sel => { const b = [...document.querySelectorAll(sel)].find(x => x.getClientRects().length); return b ? (b.querySelector('small') || { textContent:'' }).textContent : null; }, sel);
    await p.goto(B + '/privacy/'); await zet({ 'oc.project':{ name:NB, since:1 }, 'oc-app.projects':[NB, 'Ander project'],
      'oc.share.stakeholders':share('stakeholders', 'Betrokkenenradar', [lijst(NB, NB, [{ type:'betrokkene', text:'Schepen van cultuur' }, { type:'betrokkene', text:'Bibliotheekteam' }]), lijst('Ander project', 'Ander project', [{ type:'betrokkene', text:'Vreemde directeur' }])]),
      'oc.share.mindmap':share('mindmap', 'Productboom', [lijst('Productboom · ' + NB, NB, [{ type:'taak', text:'Handleiding' }, { type:'taak', text:'Online formulier' }])]),
      'oc.share.tijdlijn':share('tijdlijn', 'Tijdlijn', [lijst(NB, NB, [{ type:'taak', text:'Mijlpaal: Product af: Handleiding', when:'2027-03-01' }])]) });
    await p.goto(B + '/raci/', { waitUntil:'networkidle' }); await p.waitForTimeout(1500);
    await p.evaluate(() => { const m = cur(); if (!m.tasks.length) m.tasks.push({ id:'t1', name:'Eigen taak', cells:{} }); save(); render(); }); await p.waitForTimeout(900);
    let r = await knop('.oc-import[data-oc-target="roles"]'), t = await knop('.oc-import[data-oc-target="tasks"]');
    ok(/^2 betrokkenen uit Betrokkenenradar$/.test(r || ''), w + ': rollen: alleen je eigen project telt (' + r + ')');
    ok(/^2 taken uit Productboom$/.test(t || ''), w + ': taken: dezelfde oplevering één keer, bij de bron zelf (' + t + ')');
    await p.locator('.oc-import[data-oc-target="roles"]:visible').first().click(); await p.waitForSelector('.ocs-back'); await p.waitForTimeout(300);
    const vrij = await p.evaluate(() => [...document.querySelectorAll('.ocs-back .ocs-src')].filter(s => !/Ander project/.test(s.textContent)).reduce((n, s) => n + s.querySelectorAll('input[type=checkbox]:not(:disabled)').length, 0));
    ok(vrij === 2, w + ': het venster biedt voor je eigen project evenveel aan als de knop zegt (' + vrij + ')'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.evaluate(() => { const m = cur(); m.roles.push({ id:'r1', name:'Schepen van cultuur' }, { id:'r2', name:'Bibliotheekteam' }); save(); render(); }); await p.waitForTimeout(900);
    r = await knop('.oc-import[data-oc-target="roles"]'); ok(/^1 betrokkene in een ander project$/.test(r || ''), w + ': staat alles van je project er al, dan zegt de knop dat de rest van een ander project is (' + r + ')');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ': de pagina wordt niet breder dan het scherm'); await c.close(); }
  ok(!PE.length, 'geen paginafouten' + (PE[0] ? ' (' + PE[0] + ')' : ''));
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0); })();
