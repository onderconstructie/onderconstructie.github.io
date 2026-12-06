// v17.93: "Je projecten". De projectnaam op Start opent één scherm met al je projecten: naam, waar je staat, laatst gewerkt, dossier.
// Vaste regels: open project bovenaan; dezelfde stap als de grote kaart (ook voor een project dat niet open staat); rond staat ingeklapt onder Afgerond;
// twee plannen in één project: het plan van de grote kaart, met "en 1 ander plan"; zoeken vanaf acht projecten; privé: het scherm opent niet.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  const b = await chromium.launch();
  for (const [naam, w, h] of [['gsm', 390, 844], ['ipad', 820, 1180], ['laptop', 1366, 768]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });   // geen herlaadbeurt van de service worker midden in de test
    await c.addInitScript(() => { try { if (!localStorage.getItem('oc-app.welkom-weg')) localStorage.setItem('oc-app.welkom-weg', 'true'); } catch {} });
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(800);
    const bouw = async (pr, plan, k) => { await p.evaluate(([pr, plan, k]) => { projOpslaan(pr); const S = stepsOf(plan); for (let i = 0; i <= k; i++) ocVolgPlan(plan, S[i].t.id); showHome(); }, [pr, plan, k]); await p.waitForTimeout(600); };
    const thuis = async () => { await p.evaluate(() => { showHome(); }).catch(() => {}); await p.waitForTimeout(450); await p.evaluate(() => { renderPaths(); if (typeof renderStart === 'function') renderStart(); }); await p.waitForTimeout(250); };
    const lees = () => p.evaluate(() => ({ open: document.querySelector('#pjs').open, kop: document.querySelector('#pjs-n').textContent,
      rijen: [...document.querySelectorAll('#pjs-lijst .pj')].map(l => ({ n: l.querySelector('.pj-open').dataset.pj, zin: l.querySelector('.pj-s').textContent, nu: l.classList.contains('nu'), draad: !!l.querySelector('.pj-draad'), wanneer: (l.querySelector('.pj-d em') || {}).textContent || '' })),
      af: [...document.querySelectorAll('#pjs-af-lijst .pj')].map(l => l.querySelector('.pj-open').dataset.pj), afKnop: !document.querySelector('#pjs-af').hidden, afOpen: !document.querySelector('#pjs-af-lijst').hidden,
      zoek: !document.querySelector('#pjs-zoek').hidden, geen: !document.querySelector('#pjs-geen').hidden, menu: !!document.querySelector('#proj-start .oc-pk-menu:not([hidden])'),
      breed: document.documentElement.scrollWidth > innerWidth, voet: document.querySelector('#pjs-nieuw').getBoundingClientRect().bottom <= innerHeight + 1 }));
    const held = () => p.evaluate(() => { const e = document.querySelector('.sh-kick .sh-n'); return e ? e.textContent.replace(/^\s*·\s*/, '').trim() : ''; });
    const open = async () => { await p.evaluate(() => { const d = document.querySelector('#pjs'); if (d.open) d.close(); }); await thuis(); await p.click('#proj-open'); await p.waitForTimeout(350); };

    await bouw('Alfa', 'project', 2); await bouw('Beta', 'proces', 0); await bouw('Gamma', 'verandering', 1); await bouw('Alfa', 'project', 2);
    await open(); let r = await lees();
    ok(r.open, naam + ': de projectnaam op Start opent Je projecten'); ok(!r.menu, naam + ': het oude lijstje met namen opent niet meer');
    ok(r.kop === '3 projecten', naam + ': de kop telt de projecten: ' + r.kop);
    ok(r.rijen.length === 3 && r.rijen[0].n === 'Alfa' && r.rijen[0].nu && r.rijen.filter(x => x.nu).length === 1, naam + ': het open project staat bovenaan, en alleen dat is open');
    ok(r.rijen.every(x => /stap \d+ van \d+/.test(x.zin) && x.draad && x.wanneer === 'vandaag'), naam + ': elke regel toont plan, stap, draad en wanneer: ' + JSON.stringify(r.rijen));
    ok(!r.afKnop && !r.zoek && r.geen, naam + ': geen Afgerond en geen zoekveld bij drie lopende projecten, wel Werk zonder project');
    ok(!r.breed && r.voet, naam + ': niets breder dan het scherm, Nieuw project in beeld');
    ok(await p.evaluate(() => { const m = document.querySelector('#myproj'); return !m || m.hidden || getComputedStyle(m).display === 'none'; }), naam + ': het oude blok met projecten staat niet meer op Start');
    // dezelfde telling als de grote kaart, voor elk project
    for (const x of r.rijen) {
      await open(); await p.click(`#pjs .pj-open[data-pj="${x.n}"]`); await p.waitForTimeout(700);
      const st = await p.evaluate(() => ({ nu: projNu(), open: document.querySelector('#pjs').open })); const hk = await held();
      ok(st.nu === x.n && !st.open, naam + ': een tik op ' + x.n + ' opent dat project en sluit het scherm');
      ok(x.zin.endsWith(hk) && /stap \d+ van \d+/.test(hk), naam + ': ' + x.n + ' zegt hetzelfde als de grote kaart: "' + x.zin + '" / "' + hk + '"');
      await open(); const r2 = await lees(); ok(r2.rijen[0].n === x.n && r2.rijen[0].zin === x.zin, naam + ': ' + x.n + ' staat nu bovenaan met dezelfde zin'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      ok(!(await p.evaluate(() => document.querySelector('#pjs').open)), naam + ': Esc sluit het scherm');
    }
    // Dossier
    await open(); await p.click('#pjs [data-pj-dos="Beta"]'); await p.waitForTimeout(1500);
    const d = await p.evaluate(() => ({ nu: projNu(), tool: typeof current !== 'undefined' ? current : null })); ok(d.nu === 'Beta' && d.tool === 'dossier', naam + ': Dossier opent het dossier van dat project: ' + JSON.stringify(d));
    // twee plannen in één project
    await thuis(); await p.waitForTimeout(400); await p.evaluate(() => { const S = stepsOf('verandering'); ocVolgPlan('verandering', S[0].t.id); }).catch(() => {}); await p.waitForTimeout(900); await thuis();
    await open(); r = await lees(); const hk = await held();
    ok(/ · en 1 ander plan$/.test(r.rijen[0].zin), naam + ': twee plannen: "en 1 ander plan": ' + r.rijen[0].zin);
    ok(r.rijen[0].zin.replace(/ · en 1 ander plan$/, '').endsWith(hk), naam + ': en het plan is dat van de grote kaart: ' + r.rijen[0].zin + ' / ' + hk);
    await p.keyboard.press('Escape');
    // rond: het open project blijft bovenaan staan, met "rond"
    await thuis(); await p.evaluate(() => { projOpslaan('Gamma'); planRondZet('verandering'); }); await p.waitForTimeout(500);
    await open(); r = await lees();
    ok(r.kop === '2 lopen, 1 afgerond', naam + ': de kop: ' + r.kop); ok(r.rijen[0].n === 'Gamma' && r.rijen[0].nu && r.rijen[0].zin.endsWith('rond') && !r.afKnop, naam + ': het open project blijft bovenaan, ook als het rond is: ' + JSON.stringify(r.rijen[0]));
    ok((await held()) === 'rond', naam + ': rond in de lijst en op de grote kaart');
    // hernoemen
    await p.click('#pjs [data-pj-hern]'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => !document.querySelector('#pjs').open && !!document.querySelector('#proj-start input, #proj-start .oc-pk-veld')), naam + ': Hernoem opent het naamveld op Start');
    await p.keyboard.press('Control+A'); await p.keyboard.type('Gamma twee'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    const hn = await p.evaluate(() => ({ nu: projNu(), l: Object.keys(store.get('proj-laatst', {})) })); ok(/twee$/.test(hn.nu) && hn.l.includes(hn.nu) && !hn.l.includes('Gamma'), naam + ': na hernoemen reist "laatst gewerkt" mee: ' + JSON.stringify(hn));
    // nieuw project
    await open(); await p.click('#pjs-nieuw'); await p.waitForTimeout(400); await p.keyboard.type('Delta'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    await open(); r = await lees(); ok(r.rijen[0].n === 'Delta' && r.rijen[0].zin === 'Nog geen plan begonnen' && !r.rijen[0].draad, naam + ': een nieuw project zonder plan: ' + JSON.stringify(r.rijen[0]));
    // een ander project is open: wat rond is, staat ingeklapt onder Afgerond
    ok(r.kop === '3 lopen, 1 afgerond' && r.afKnop && !r.afOpen && r.af.join() === 'Gamma twee' && !r.rijen.some(x => x.n === 'Gamma twee'), naam + ': wat rond is, staat ingeklapt onder Afgerond: ' + r.kop + ' ' + r.af.join());
    await p.click('#pjs-af'); await p.waitForTimeout(200); r = await lees(); ok(r.afOpen && (await p.evaluate(() => document.querySelector('#pjs-af-lijst .pj-s').textContent)).endsWith('rond'), naam + ': Afgerond klapt open en zegt rond');
    await p.click('#pjs-af'); await p.waitForTimeout(150); r = await lees(); ok(!r.afOpen, naam + ': en weer dicht');
    // zonder project
    await p.click('#pjs-geen'); await p.waitForTimeout(400);
    const z = await p.evaluate(() => ({ nu: projNu(), knop: (document.querySelector('#proj-open') || {}).hidden === false, tekst: (document.querySelector('#proj-open') || {}).textContent })); ok(z.nu === '' && z.knop && /Je projecten/.test(z.tekst), naam + ': zonder project blijft de ingang "Je projecten" staan: ' + JSON.stringify(z));
    await open(); r = await lees(); ok(r.open && !r.rijen.some(x => x.nu) && !r.geen && r.rijen.length === 3 && r.af.length === 1, naam + ': zonder project: geen regel is open, Werk zonder project is weg'); await p.keyboard.press('Escape');
    // acht projecten: zoeken
    await p.evaluate(() => { ['P1', 'P2', 'P3', 'P4', 'Zoekmij'].forEach(x => projOpslaan(x)); showHome(); }); await p.waitForTimeout(500);
    await open(); r = await lees(); ok(r.zoek, naam + ': vanaf acht projecten staat er een zoekveld (' + (r.rijen.length + r.af.length) + ')');
    await p.fill('#pjs-q', 'zoekm'); await p.waitForTimeout(200);
    ok((await p.evaluate(() => [...document.querySelectorAll('#pjs .pj:not([hidden])')].map(l => l.querySelector('.pj-open').dataset.pj).join())) === 'Zoekmij', naam + ': zoeken toont alleen wat past');
    await p.fill('#pjs-q', 'bestaatniet'); await p.waitForTimeout(200); ok(await p.evaluate(() => !document.querySelector('#pjs-niets').hidden), naam + ': niets gevonden zegt dat ook'); await p.keyboard.press('Escape');
    // privé
    await p.evaluate(() => { store.set('private', true); renderProject(); showHome(); }); await p.waitForTimeout(300);
    await p.evaluate(() => { const k = document.querySelector('#proj-open'); if (k && !k.hidden) k.click(); }); await p.waitForTimeout(300);
    ok(!(await p.evaluate(() => document.querySelector('#pjs').open)), naam + ': in privémodus opent het scherm niet');
    ok(!errs.length, naam + ': geen scriptfouten ' + errs.join(' | '));
    await c.close();
  }
  await b.close(); console.log(`je-projecten-17-93: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
