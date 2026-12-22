// v18.32: Start en Projecten tonen hoeveel mijlpalen en taken te laat zijn (alleen van dit project, niet wat klaar is), en het Takenbord wijst pas
// naar de Retro als alle taken klaar zijn of de einddatum voorbij is. BASE=http://127.0.0.1:8970 node scripts/functioneel/te-laat-en-retro-18-32.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970); const S = process.env.SHOTS || '';
const fout = []; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); }; const PE = [];
const dag = n => { const d = new Date(Date.now() + n * 864e5); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const zet = (p, o) => p.evaluate(o => Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))), o);
const kaart = (t, d, s) => ({ id:'k' + t, title:'Taak ' + t, status:s, dueDate:d, sprintId:'s', participants:[], subtasks:[], description:'', epicId:null, ownerId:null, estimate:null, priority:null });
const bord = (n, L) => ({ id:'p' + n, name:n, sprints:[{ id:'s', name:'Sprint 1', startDate:'', endDate:'', days:10, goal:'', status:'active', availability:{} }], cards:L, team:[], epics:[], teamAvailability:{} });
const lijn = (n, L) => ({ id:'l' + n, name:n, items:L.map(([t, d, s], i) => ({ id:'m' + n + i, text:t, date:d, status:s, who:'', note:'', created:1 })) });
const NB = 'Digitaal onthaal';
const data = (klaar, eind) => ({ 'oc-app.welkom-weg':'1', 'oc.project':{ name:NB, since:1 }, 'oc-app.projects':[NB, 'Zwembad'],
  'opdracht.v1':{ opdrachten:[{ id:'o', name:NB, waarom:'x', einddatum:eind, doelen:[''], binnen:[''], buiten:[''], akkoord:[''], mijlpalen:[], risicos:[''], teken:{} }], current:'o' },
  'tijdlijn.v1':{ lists:[lijn(NB, [['Zuil af', dag(-20), 'gepland'], ['Ontwerp', dag(-30), 'gehaald'], ['Vandaag', dag(0), 'gepland'], ['Klaar', dag(90), 'gepland']]), lijn('Zwembad', [['Bad', dag(-9), 'gepland']])], current:'l' + NB },
  'sprintflow_kanban_v5':{ projects:[bord(NB, [kaart(1, dag(-5), klaar ? 'klaar' : 'todo'), kaart(2, dag(-2), klaar ? 'klaar' : 'bezig'), kaart(3, dag(-9), 'klaar'), kaart(4, null, klaar ? 'klaar' : 'todo')]), bord('Zwembad', [kaart(5, dag(-5), 'todo')])], activeProjectId:'p' + NB, activeSprintId:'s' } });
(async () => { const b = await chromium.launch();
  const pagina = async (w, h, mob) => { const c = await b.newContext({ viewport:{ width:w, height:h }, isMobile:mob, hasTouch:mob, deviceScaleFactor:S ? 2 : 1, serviceWorkers:'block', locale:'nl-BE', timezoneId:'Europe/Brussels' }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => PE.push(String(e).slice(0, 160))); return p; };
  const begin = async (p, d) => { await p.goto(B + '/privacy/'); await p.evaluate(() => localStorage.clear()); await zet(p, d); await p.goto(B + '/'); await p.waitForTimeout(900); await p.evaluate(() => { markStarted('project'); pathCtx = 'project'; store.set('path-ctx', 'project'); renderRecent(); renderPaths(); renderStart(); }); await p.waitForTimeout(500); };
  const laat = p => p.locator('.laat-k:visible').allInnerTexts().then(L => L.map(x => x.trim()).join(' | '));
  const foto = async (p, n) => { if (S) await p.screenshot({ path:S + '/laat-' + n + '.png' }); };
  await Promise.all([[390, 844, true, 'gsm'], [320, 700, true, 'smal'], [820, 1180, true, 'ipad'], [1280, 800, false, 'laptop']].map(async ([w, h, mob, nm]) => { const p = await pagina(w, h, mob);
    await begin(p, data(false, dag(90)));
    ok(await laat(p) === '1 mijlpaal te laat | 2 taken te laat', nm + ' Start: alleen dit project, niet wat klaar is of vandaag moet (' + await laat(p) + ')'); await foto(p, nm + '-start');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && (await p.locator('.laat-k:visible').first().boundingBox()).height >= 44, nm + ': past op het scherm, groot genoeg om te tikken');
    await p.locator('.tab[data-tab="projecten"]').click(); await p.waitForTimeout(700); ok(await laat(p) === '1 mijlpaal te laat | 2 taken te laat', nm + ' Projecten: hetzelfde (' + await laat(p) + ')'); await foto(p, nm + '-projecten');
    await p.locator('.laat-k:visible', { hasText:'taken' }).click(); await p.waitForTimeout(1500); ok(await p.evaluate(() => current) === 'kanban', nm + ': een tik opent het Takenbord'); }));
  const p = await pagina(390, 844, true);
  const opBord = async () => { await p.evaluate(() => { viaPad = true; pathCtx = 'project'; openTool('kanban', false, null, '', false); }); await p.waitForTimeout(2200); return p.evaluate(() => ({ balk:!document.getElementById('pb-duim').hidden, vol:document.querySelector('#pathbar .pb-next').classList.contains('vol'), kan:!!document.querySelector('#pathbar .pb-next') })); };
  await begin(p, data(false, dag(90))); let r = await opBord(); ok(!r.balk && !r.vol && r.kan, 'open taken: geen "Klaar? Volgende: Retro", de knop Volgende werkt nog'); await foto(p, 'bord-open');
  await begin(p, data(true, dag(90))); r = await opBord(); ok(r.balk && r.vol, 'alle taken klaar: wel naar de Retro'); await foto(p, 'bord-klaar');
  await begin(p, data(false, dag(-1))); r = await opBord(); ok(r.balk && r.vol, 'einddatum voorbij: wel naar de Retro, ook met open taken');
  const leeg = data(true, dag(90)); leeg['tijdlijn.v1'].lists[0].items = []; await begin(p, leeg); ok(!(await laat(p)), 'niets te laat: er staat niets');
  await zet(p, { 'oc.project':'kapot{', 'tijdlijn.v1':'kapot{', 'sprintflow_kanban_v5':'{"projects":5}' }); await p.goto(B + '/?x'); await p.waitForTimeout(900);
  ok(!PE.length, 'geen paginafouten, ook niet bij kapotte gegevens ' + PE.join(' | ')); console.log(fout.length ? fout.length + ' FOUT' : 'alles ok'); await b.close(); process.exit(fout.length ? 1 : 0); })().catch(e => { console.error('CRASH', e.message.slice(0, 600)); process.exit(2); });
