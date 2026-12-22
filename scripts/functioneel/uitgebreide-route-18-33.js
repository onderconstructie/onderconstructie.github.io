// v18.33: wat de uitgebreide projectroute (15 stappen) beter doet.
// 1 kosten zonder bedrag zijn geen raming van nul euro, en de stap telt pas met een bedrag; 2 de Sprintplanning biedt geen mijlpalen of het hele project aan,
// andere tools zetten die onder het echte werk; 3 één melding per overname, met Ongedaan; 4 resultaten onder elkaar in het dossier;
// 5 RACI telt pas met een letter; 6 een resultaat waarvan de delen al een kost zijn, wordt niet nog eens aangeboden.
// BASE=http://127.0.0.1:8970 SHOTS=/tmp/shots node scripts/functioneel/uitgebreide-route-18-33.js
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8970', SHOTS = process.env.SHOTS || '';
let fout = 0; const ok = (v, t) => { console.log((v ? 'ok   ' : 'FOUT ') + t); if (!v) fout++; };
const P = 'Digitaal onthaal';
const deel = (id, tool, items, extra) => ['oc.share.' + id, { id, tool, updated:Date.now(), lists:[{ name:P, project:P, items }], ...extra }];
const kost = (id, name, bedrag) => ({ id, name, soort:'eenmalig', aard:'ander', bedrag });
const budget = B => ['projectbudget.v1', { lists:[{ id:'l1', name:P, items:B.map((b, i) => kost('k' + i, ['Toestel', 'Koppeling', 'Opleiding'][i], b)), jaren:3, marge:10, vo:false, vast:[] }], current:'l1' }];
const OPDRACHT = deel('opdracht', 'Projectopdracht', [{ type:'betrokkene', text:'Els Maes', note:'Opdrachtgever' }, { type:'mijlpaal', text:'Project klaar', when:'2027-06-30' }, { type:'doel', text:'Korter wachten' },
  { type:'onderdeel', text:'Een aanmeldzuil' }, { type:'onderdeel', text:'Een afsprakenmodule' }, { type:'taak', text:'Mijlpaal: Toestel gekozen', when:'2027-02-15' }]);
const BOOM = deel('mindmap', 'Productboom', [{ type:'onderdeel', text:'Toestel' }, { type:'taak', text:'Toestel', note:'Een aanmeldzuil' }]);
const REAL = deel('project-realisme', 'Project Realisme', [{ type:'actie', text:P + ' opleveren', when:'2027-04-09' }]);
(async () => {
  const b = await chromium.launch();
  const pagina = async (data, w = 390, h = 844) => {
    const c = await b.newContext({ viewport:{ width:w, height:h }, isMobile:w < 800, hasTouch:w < 1100, serviceWorkers:'block', locale:'nl-BE', deviceScaleFactor:2 });
    const p = await c.newPage(); p.on('pageerror', e => ok(false, 'scriptfout: ' + e.message));
    await p.goto(BASE + '/404.html'); await p.evaluate(D => { localStorage.clear(); D.forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); localStorage.setItem('oc-app.welkom-weg', '1'); }, [['oc.project', { name:P, since:1 }], ['oc-app.projects', [P]], ...data]);
    return p; };
  const open = async (p, u, ms = 1800) => { await p.goto(BASE + u); await p.waitForTimeout(ms); };
  const foto = (p, n) => SHOTS ? p.screenshot({ path:SHOTS + '/r33-' + n + '.png' }) : null;
  const OPV = ['opdracht.v1', { opdrachten:[{ id:'o1', name:P, waarom:'Bezoekers wachten 25 minuten.', opleveren:'Een aanmeldzuil\nEen afsprakenmodule\n- Een opgeleid team', doelen:['Korter wachten'], einddatum:'2027-06-30' }], current:'o1' }];

  // 1 en 4: budget en resultaten in het dossier
  for (const [naam, B, wil, niet] of [['geen bedragen', [0, 0, 0], null, /Raming in het Projectbudget/], ['één bedrag ontbreekt', [12000, 8000, 0], /€\s?22\.000 \(totaal over 3 jaar, 1 kost nog zonder bedrag\)/, null], ['alles ingevuld', [12000, 8000, 1500], /Raming in het Projectbudget: €[^(]+\(totaal over 3 jaar\)/, /zonder bedrag/]]) {
    const p = await pagina([budget(B), OPV]); await open(p, '/projectbudget/');
    await p.evaluate(() => { try { ocPublish(); } catch {} }); await open(p, '/dossier/?soort=project');
    const t = await p.evaluate(() => document.body.innerText.replace(/\u00a0/g, ' '));
    ok((!wil || wil.test(t)) && (!niet || !niet.test(t)), `dossier, ${naam}: ${(t.match(/Raming in het Projectbudget[^\n]*/) || ['geen raming'])[0]}`);
    if (naam === 'geen bedragen') { ok(!/€ ?0(?![\d.,])/.test(t), 'dossier: nergens nul euro'); ok(await p.evaluate(() => [...document.querySelectorAll('ul.lijst li span')].filter(x => /^Een (aanmeldzuil|afsprakenmodule|opgeleid team)$/.test(x.textContent)).length === 3 ), 'dossier: drie resultaten, elk op een eigen regel'); await p.getByText('Wat we opleveren').first().scrollIntoViewIfNeeded(); await foto(p, 'dossier'); }
    await open(p, '/'); const k = await p.evaluate(() => { const t = byId.projectbudget; return hasDataP(t, lsKeys()); }); ok(!!k === B.some(x => x > 0), `stap Projectbudget, ${naam}: ${k ? 'gedaan' : 'nog niet gedaan'}`);
    await p.context().close(); }
  { // oude gegevens: een raming van nul euro die er al lag
    const p = await pagina([deel('projectbudget', 'Projectbudget', [{ type:'totaal', text:'Totaal over 3 jaar', note:'€ 0' }]), OPV]); await open(p, '/dossier/?soort=project');
    ok(!/Raming in het/.test(await p.evaluate(() => document.body.innerText)), 'dossier: een oude raming van nul euro komt niet meer in de nota'); await p.context().close(); }

  // 2: de kiezer
  const TAKEN = [OPDRACHT, REAL, deel('prioriteit', 'Prioriteren', [{ type:'taak', text:'Toestel kiezen' }])];
  for (const [u, sprint] of [['/sprint/', true], ['/kanban/', false], ['/raci/', false]]) {
    const p = await pagina(TAKEN); await open(p, u, 2200);
    const r = await p.evaluate(async s => { ocShare.pick({ types:['taak', 'actie'], self:s, have:[] }); await new Promise(z => setTimeout(z, 200)); const t = [...document.querySelectorAll('.ocs-src-head b')].map(x => x.textContent), i = document.querySelector('.ocs-body').innerText; return { t, i, n:ocShare.count(['taak', 'actie'], s) }; }, u.replace(/\//g, ''));
    if (sprint) { ok(!/Mijlpaal|opleveren/.test(r.i) && /Toestel kiezen/.test(r.i) && r.n === 1, 'Sprintplanning: alleen echte taken (' + r.t.join(', ') + '), ook in de telling'); await foto(p, 'sprint'); }
    else ok(r.t[0] === 'Prioriteren' && /Mijlpaal/.test(r.i) && /opleveren/.test(r.i), u + ': echte taken eerst, mijlpalen en einddatum eronder (' + r.t.join(', ') + ')');
    await p.context().close(); }

  // 3: één melding
  const zicht = p => p.evaluate(() => { const v = e => !!e && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0 && e.getClientRects().length > 0; const m = document.getElementById('ocs-melding'), t = document.getElementById('toast');
    return { m:v(m) ? m.innerText.replace(/\s+/g, ' ').trim() : '', toast:v(t) && t.classList.contains('show') ? t.innerText : '', breed:document.documentElement.scrollWidth > innerWidth }; });
  for (const [u, sl, w] of [['tijdlijn', 'Project klaar', 390], ['raci', 'Els Maes', 320], ['meetplan', 'Korter wachten', 1280]]) {
    const p = await pagina([OPDRACHT], w); await open(p, '/' + u + '/', 1800); let z = await zicht(p); await foto(p, u);
    ok(/^Vanzelf overgenomen uit Projectopdracht: (2 mijlpalen|1 betrokkene|1 doel)\./.test(z.m) && /Ongedaan/.test(z.m) && /Oké/.test(z.m) && !z.toast && !z.breed, `${u} (${w} px): één melding "${z.m}"`);
    await p.click('#ocs-melding [data-m="ongedaan"]'); await p.waitForTimeout(600); z = await zicht(p);
    ok(!(await p.evaluate(k => localStorage.getItem(k + '.v1') || '', u)).includes(sl) && !z.m, u + ': Ongedaan haalt de overname weg');
    await p.evaluate(() => toast('Nieuwe melding')); await p.waitForTimeout(400); ok(/Nieuwe melding/.test((await zicht(p)).toast), u + ': de tool kan daarna weer zelf iets melden'); await p.context().close(); }
  { const p = await pagina([OPDRACHT]); await open(p, '/tijdlijn/'); await p.evaluate(() => toast('Iets anders')); await p.waitForTimeout(600); const z = await zicht(p); ok(!z.m && /Iets anders/.test(z.toast), 'meldt de tool intussen iets anders, dan zie je dat en verdwijnt de overname');
    await open(p, '/tijdlijn/'); await p.context().close(); }
  { const p = await pagina([OPDRACHT]); await open(p, '/tijdlijn/'); await p.click('#ocs-melding [data-m="ok"]'); await p.waitForTimeout(500); const z = await zicht(p); ok(!z.m && !z.toast && (await p.evaluate(() => localStorage['tijdlijn.v1'])).includes('Project klaar'), 'Oké: alles weg, de mijlpaal blijft'); await p.context().close(); }

  // 5: RACI
  for (const [cells, wil] of [[{}, false], [{ r1:'A' }, true]]) { const p = await pagina([['raci.v1', { mats:[{ id:'m', name:P, roles:[{ id:'r1', name:'Els' }], tasks:[{ id:'t', name:'Toestel', cells }] }], current:'m' }]]); await open(p, '/raci/'); await open(p, '/');
    ok(await p.evaluate(() => hasDataP(byId.raci, lsKeys())) === wil, 'stap RACI-matrix ' + (wil ? 'met een letter: gedaan' : 'zonder letter: nog niet gedaan')); await p.context().close(); }
  { const p = await pagina([['raci.v1', '{kapot'], ['projectbudget.v1', { lists:[null] }]]); await open(p, '/'); ok(await p.evaluate(() => { nogLeeg('raci'); nogLeeg('projectbudget'); return true; }), 'kapotte gegevens: de app blijft werken'); await p.context().close(); }

  // 6: dubbel tellen
  { const p = await pagina([OPDRACHT, BOOM, budget([12000])]); await open(p, '/projectbudget/'); const r = await p.evaluate(() => ocHave(['onderdeel'])); ok(r.includes('Een aanmeldzuil') && !r.includes('Een afsprakenmodule'), 'Projectbudget: een resultaat waarvan een deel al een kost is, staat er al; een ander resultaat blijft te kiezen'); await p.context().close(); }
  await b.close(); console.log(fout ? fout + ' FOUT' : 'alles ok'); process.exit(fout ? 1 : 0);
})();
