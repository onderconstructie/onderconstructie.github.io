// Doorstroom tussen de stappen (v17.41, ocShare v4.4): de Productboom geeft door wat uit de opdracht kwam, twee nieuwe vaste paden
// (opdrachtgever naar de RACI, besluiten uit de notities naar de Beslissingslog), en het aanbod: één melding als er iets klaarstaat.
// BASE=http://127.0.0.1:8975 node scripts/functioneel/doorstroom.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
const fout = []; let n = 0; const ok = (c, m) => { n++; console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
const NB = 'Nieuwe bib';

(async () => { const b = await chromium.launch(); const PE = [];
  const nieuw = async () => { const c = await b.newContext({ viewport:{ width:1280, height:900 }, serviceWorkers:'block', locale:'nl-BE', timezoneId:'Europe/Brussels' });
    await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); } catch (e) {} }); return c; };
  const pagina = async c => { const p = await c.newPage(); p.on('pageerror', e => PE.push(p.url().replace(B, '') + ': ' + String(e).slice(0, 160))); p.on('dialog', d => d.accept()); return p; };
  const open = async (p, u, ms) => { await p.goto(B + u, { waitUntil:'networkidle' }); await p.waitForTimeout(ms || 3600); };
  const zet = (p, o) => p.evaluate(o => { Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))); }, o);
  const tekst = (p, k) => p.evaluate(k => localStorage.getItem(k) || '', k);
  const melding = p => p.evaluate(() => { const m = document.getElementById('ocs-melding'); return m ? m.textContent.replace(/\s+/g, ' ').trim() : ''; });
  const share = (id, tool, items) => ({ id, tool, updated:Date.now(), lists:[{ name:NB, project:NB, items }] });
  const basis = { 'oc.project':{ name:NB, since:1 }, 'oc-app.projects':[NB] };

  // 1. Productboom: wat uit de opdracht kwam, gaat verder als taak en als mijlpaal; de opdracht neemt het niet terug als onderdeel
  let c = await nieuw(), p = await pagina(c); await open(p, '/privacy/', 300);
  await zet(p, { ...basis, 'oc.share.opdracht':share('opdracht', 'Projectopdracht', [{ type:'onderdeel', text:'Een nieuw onthaal' }, { type:'onderdeel', text:'Een digitaal formulier' }, { type:'betrokkene', text:'Schepen van cultuur', note:'Opdrachtgever' }]) });
  await open(p, '/mindmap/?sjabloon=productboom');
  const mm = JSON.parse(await tekst(p, 'oc.share.mindmap') || '{"lists":[]}'), it = (mm.lists[0] || { items:[] }).items;
  ok(it.some(i => i.type === 'taak' && i.text === 'Een nieuw onthaal') && it.some(i => i.type === 'mijlpaal' && i.text === 'Product af: Een digitaal formulier'), 'Productboom: de delen uit de opdracht gaan verder als taak en als mijlpaal');
  ok(!(await melding(p)), 'Productboom: meldt zelf geen aanbod (ze kan alles overnemen)');
  await open(p, '/opdracht/', 1500);
  const od = await p.evaluate(() => [onderdelen({ name:'Nieuwe bib', opleveren:'Een nieuw onthaal\nEen digitaal formulier' }).length, onderdelen({ name:'Nieuwe bib', opleveren:'' }).length]);
  ok(od[0] === 0 && od[1] === 2, 'Projectopdracht: haar eigen regels komen niet terug als onderdeel (met: ' + od[0] + ', zonder: ' + od[1] + ')');
  await c.close();

  // 1b. De opdracht was nog niet bewaard toen de productboom openging: het onaangeroerde sjabloon wordt alsnog gevuld; een boom met eigen werk niet
  c = await nieuw(); p = await pagina(c); await open(p, '/privacy/', 300); await zet(p, basis);
  await open(p, '/mindmap/?sjabloon=productboom', 1500);
  ok(/Eerste deelresultaat/.test(await tekst(p, 'mindmap.v1')), 'Productboom zonder opdracht: het gewone sjabloon');
  await zet(p, { 'oc.share.opdracht':share('opdracht', 'Projectopdracht', [{ type:'onderdeel', text:'Een nieuw onthaal' }]) });
  await open(p, '/mindmap/', 2600); let t1 = await tekst(p, 'mindmap.v1');
  ok(/"text":"Een nieuw onthaal"/.test(t1) && !/Eerste deelresultaat/.test(t1) && t1.split('"sjabloon":"productboom"').length === 2, 'Productboom: het onaangeroerde sjabloon is alsnog gevuld uit de opdracht (één boom)');
  await p.evaluate(() => { const m = cur(); m.nodes.push(idea('Eigen tak', 1)); save(); });
  await zet(p, { 'oc.share.opdracht':share('opdracht', 'Projectopdracht', [{ type:'onderdeel', text:'Een nieuw onthaal' }, { type:'onderdeel', text:'Een leeshoek' }]) });
  await open(p, '/mindmap/', 2600); t1 = await tekst(p, 'mindmap.v1');
  ok(/Eigen tak/.test(t1) && !/Een leeshoek/.test(t1), 'Productboom met eigen werk: blijft zoals hij is');
  await c.close();

  // 2. RACI: de opdrachtgever komt vanzelf als rol; de taken uit de Productboom staan daarna klaar als aanbod
  c = await nieuw(); p = await pagina(c); await open(p, '/privacy/', 300);
  await zet(p, { ...basis, 'oc.share.opdracht':share('opdracht', 'Projectopdracht', [{ type:'betrokkene', text:'Schepen van cultuur', note:'Opdrachtgever' }]), 'oc.share.mindmap':share('mindmap', 'Productboom', [{ type:'taak', text:'Een nieuw onthaal' }, { type:'taak', text:'Een digitaal formulier' }]) });
  await open(p, '/raci/', 2200);
  ok(/"name":"Schepen van cultuur"/.test(await tekst(p, 'raci.v1')) && /^Vanzelf overgenomen uit Projectopdracht/.test(await melding(p)), 'RACI: de opdrachtgever is vanzelf een rol (' + (await melding(p)).slice(0, 50) + ')');
  await p.waitForTimeout(12500); let m = await melding(p);
  ok(/^Uit Productboom kun je 2 taken overnemen\./.test(m), 'RACI: daarna het aanbod van de taken (' + m.slice(0, 60) + ')');
  await p.click('#ocs-melding [data-m="knop"]'); await p.waitForSelector('.ocs-back', { timeout:5000 });
  ok(await p.locator('.ocs-item:has-text("Een nieuw onthaal")').count() > 0, 'RACI: Bekijk opent de kiezer met die taken');
  await p.click('.ocs-back .ocs-cancel'); await open(p, '/raci/', 14500);
  ok(!/kun je/.test(await melding(p)), 'RACI: hetzelfde aanbod komt geen tweede keer');
  await c.close();

  // 3. Beslissingslog: een besluit uit de Vergadernotities komt vanzelf in de log
  c = await nieuw(); p = await pagina(c); await open(p, '/privacy/', 300);
  await zet(p, { ...basis, 'oc.share.notities':share('notities', 'Vergadernotities', [{ type:'besluit', text:'We openen op zaterdag', note:'Bestuur', ref:'b1' }]) });
  await open(p, '/beslissingen/', 2400);
  ok((await tekst(p, 'beslissingen.v1')).includes('We openen op zaterdag') && /^Vanzelf overgenomen uit Vergadernotities/.test(await melding(p)), 'Beslissingslog: het besluit staat vanzelf in de log');
  await open(p, '/beslissingen/', 2400);
  ok((await tekst(p, 'beslissingen.v1')).split('We openen op zaterdag').length === 2, 'Beslissingslog: opnieuw openen geeft geen dubbel');
  await zet(p, { 'oc.share.notities':share('notities', 'Vergadernotities', [{ type:'besluit', text:'We openen op zondag', note:'Bestuur', ref:'b1' }]) });
  await open(p, '/beslissingen/', 2400); { const t = await tekst(p, 'beslissingen.v1'), m = await melding(p);
    ok(t.includes('We openen op zaterdag') && !t.includes('We openen op zondag') && /zoals je het vastlegde/.test(m), 'Beslissingslog: verandert het besluit in de notities, dan geen tweede besluit maar het signaal (' + m.slice(0, 70) + ')'); }
  await c.close();

  // 4. Aanbod: werkte je al in de tool voor dit project, dan blijft wat er ligt stil; wat later bijkomt, wordt één keer gemeld. Ander project: nooit.
  c = await nieuw(); p = await pagina(c); await open(p, '/privacy/', 300);
  await zet(p, { ...basis, 'oc-app.werk-pp':{ _t:{ sponsor:1 }, sponsor:[NB] }, 'oc.share.stakeholders':{ id:'stakeholders', tool:'Betrokkenenradar', updated:1, lists:[{ name:NB, project:NB, items:[{ type:'betrokkene', text:'Buurtcomité' }] }, { name:'Zwembad', project:'Zwembad', items:[{ type:'betrokkene', text:'Zwemclub' }] }] } });
  await open(p, '/sponsor/');
  ok(!(await melding(p)), 'Sponsorcheck (je werkte er al): wat er al klaarlag, blijft stil');
  await zet(p, { 'oc.share.stakeholders':{ id:'stakeholders', tool:'Betrokkenenradar', updated:2, lists:[{ name:NB, project:NB, items:[{ type:'betrokkene', text:'Buurtcomité' }, { type:'betrokkene', text:'Personeel van de bib' }] }, { name:'Zwembad', project:'Zwembad', items:[{ type:'betrokkene', text:'Zwemclub' }, { type:'betrokkene', text:'Redders' }] }] } });
  await open(p, '/sponsor/'); m = await melding(p);
  ok(/^Uit Betrokkenenradar kun je 1 nieuwe betrokkene overnemen\./.test(m), 'Sponsorcheck: wat later bijkomt in dit project, wordt gemeld; een ander project niet (' + m.slice(0, 60) + ')');
  await zet(p, { 'oc.vanzelf':'0', 'oc.share.stakeholders':{ id:'stakeholders', tool:'Betrokkenenradar', updated:3, lists:[{ name:NB, project:NB, items:[{ type:'betrokkene', text:'Buurtcomité' }, { type:'betrokkene', text:'Personeel van de bib' }, { type:'betrokkene', text:'Scholen' }] }] } });
  await open(p, '/sponsor/');
  ok(!(await melding(p)), 'uitgezet in alle tools: ook geen aanbod');
  await c.close();

  // 5. v17.43: de clou van je verhaal is het voorstel voor de kernboodschap (zelfde project); eigen tekst blijft; pas bewaard als je zelf iets doet
  c = await nieuw(); p = await pagina(c); await open(p, '/privacy/', 300);
  await zet(p, { ...basis, 'oc.share.verhaal':{ id:'verhaal', tool:'Verhaalkaart', updated:2, lists:[{ name:NB, project:NB, items:[{ type:'boodschap', text:'Lenen kan voortaan ook op zondag.', note:'de clou' }] }, { name:'Zwembad', project:'Zwembad', items:[{ type:'boodschap', text:'Zwemmen tot tien uur.', note:'de clou' }] }] } });
  await open(p, '/communicatie/', 1500);
  let kern = await p.evaluate(() => ({ core:state.core, auto:autoCore, bewaard:(localStorage.getItem('communicatie.v1') || '').includes('zondag') }));
  ok(kern.core === 'Lenen kan voortaan ook op zondag.' && kern.auto === 'Verhaalkaart' && !kern.bewaard, 'Communicatieplan: de clou uit de Verhaalkaart van dit project is het voorstel voor de kernboodschap (nog niet bewaard)');
  await p.evaluate(() => { ontsuggereer(); state.core = 'Mijn eigen boodschap'; save(); });
  await open(p, '/communicatie/', 1500);
  ok(await p.evaluate(() => state.core === 'Mijn eigen boodschap' && !autoCore), 'Communicatieplan: je eigen kernboodschap blijft staan');
  await c.close();

  // 6. v17.43: waar je naartoe wil in de Gap-analyse, is een doel; het Meetplan meldt dat het klaarstaat
  c = await nieuw(); p = await pagina(c); await open(p, '/privacy/', 300); await zet(p, basis);
  await open(p, '/gap/', 1200);
  const gd = await p.evaluate(() => { const a = state.analyses.find(x => !x.voorbeeld) || state.analyses[0]; a.voorbeeld = false; a.name = 'Nieuwe bib';
    a.gaps = [Object.assign({}, a.gaps[0] || {}, { id:'g1', theme:'Wachttijd', asis:'Drie weken wachten', tobe:'Een beslissing binnen tien werkdagen', actions:[], evidence:[], whys:[], van:undefined })]; ocPublish();
    return (JSON.parse(localStorage.getItem('oc.share.gap')).lists[0].items || []).filter(i => i.type === 'doel').map(i => i.text + '|' + i.ref); });
  ok(gd.length === 1 && gd[0] === 'Een beslissing binnen tien werkdagen|doel-g1', 'Gap-analyse: waar je naartoe wil, gaat mee als doel (' + gd.join(', ') + ')');
  await open(p, '/meetplan/'); m = await melding(p);
  ok(/^Uit Gap-analyse kun je 1 doel overnemen\./.test(m), 'Meetplan: meldt het doel uit de Gap-analyse (' + m.slice(0, 60) + ')');
  await c.close();

  // 7. v17.43: het Projectbudget neemt wat je oplevert over als kostenposten zonder bedrag; nooit vanzelf
  c = await nieuw(); p = await pagina(c); await open(p, '/privacy/', 300);
  await zet(p, { ...basis, 'oc.share.opdracht':share('opdracht', 'Projectopdracht', [{ type:'onderdeel', text:'Een nieuw onthaal' }, { type:'onderdeel', text:'Een digitaal formulier' }]) });
  await open(p, '/projectbudget/', 1500);
  ok(!(await tekst(p, 'projectbudget.v1')).includes('Een nieuw onthaal') && await p.locator('#oc-imp-start').isVisible(), 'Projectbudget: niets vanzelf, wel de knop Overnemen in het lege begin');
  await p.click('#oc-imp-start'); await p.waitForSelector('.ocs-back', { timeout:5000 });
  await p.evaluate(() => { document.querySelectorAll('.ocs-src .ocs-item input').forEach(i => { if (!i.disabled) i.checked = true; }); document.querySelector('.ocs-back').dispatchEvent(new Event('change')); });
  await p.click('.ocs-back .ocs-ok'); await p.waitForTimeout(700);
  const pb = JSON.parse(await tekst(p, 'projectbudget.v1') || '{}'), posten = ((pb.lists || [])[0] || { items:[] }).items;
  ok(posten.length === 2 && posten.every(i => i.bedrag === 0) && posten[0].name === 'Een nieuw onthaal', 'Projectbudget: twee kostenposten zonder bedrag (' + posten.map(i => i.name + ' ' + i.bedrag).join(', ') + ')');
  ok(await p.evaluate(() => /Een nieuw onthaal/.test(document.querySelector('main').innerText) && /Een digitaal formulier/.test(document.querySelector('main').innerText)), 'Projectbudget: de posten staan op het scherm');
  await c.close();

  ok(!PE.length, 'geen paginafouten' + (PE.length ? ': ' + PE.slice(0, 3).join(' | ') : ''));
  console.log(`\n${n} controles, fouten: ${fout.length}`); await b.close(); process.exit(fout.length ? 1 : 0);
})();
