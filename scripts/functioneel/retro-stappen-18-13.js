// v18.13: de retro in vier stappen op één draad: Terugkijken, Verzamelen, Kiezen, Afspreken. Kijk je terug op het hele project, dan heet de laatste stap Meenemen.
// Het begin is één keuze: een fase of sprint, of het hele project. Elke stap toont alleen wat erbij hoort; op groot scherm staat alles zoals vroeger.
// Terugkijken toont feiten van hetzelfde project uit Tijdlijn en Takenbord en uit eerdere retro's. De tool oordeelt niet en toont niets van een ander project.
// Regressie: kaartjes, stemmen, acties en leerpunten werken zoals vroeger. Veiligheid: tekst uit andere tools of uit een kaartje wordt nooit opmaak.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
const P = 'Digitaal premieloket', BOOS = '<img src=x onerror="window.__xss=1">Lancering';
const zaai = (o) => {
  localStorage.setItem('oc.project', JSON.stringify({ name: o.P }));
  if (o.feiten) {
    localStorage.setItem('oc.share.tijdlijn', JSON.stringify({ id: 'tijdlijn', tool: 'Tijdlijn', updated: 1, lists: [
      { name: o.P, project: o.P, items: [{ type: 'mijlpaal', text: o.BOOS, when: '2026-06-15', note: 'verschoven' }, { type: 'mijlpaal', text: 'Opdracht afgetekend', when: '2026-01-15', note: 'gehaald' }, { type: 'mijlpaal', text: 'Formulier klaar', when: '2026-03-20', note: 'gehaald' }, { type: 'mijlpaal', text: 'Test met inwoners', when: '2026-05-08', note: 'verschoven' }, { type: 'mijlpaal', text: 'Handleiding klaar', when: '2026-05-22', note: 'gehaald' }] },
      { name: 'Ander project', project: 'Ander project', items: [{ type: 'mijlpaal', text: 'Mijlpaal van een ander project', when: '2026-02-01', note: 'gehaald' }] }] }));
    localStorage.setItem('oc.share.kanban', JSON.stringify({ id: 'kanban', tool: 'Takenbord', updated: 1, lists: [{ name: o.P, project: o.P, items: [{ type: 'actie', text: 'A' }, { type: 'actie', text: 'B' }, { type: 'actie', text: 'C' }] }, { name: 'Ander project', project: 'Ander project', items: [{ type: 'actie', text: 'X' }] }],
      klaar: Array.from({ length: 18 }, (_, i) => ({ l: o.P, p: o.P, y: 'actie', t: 'Taak ' + i })).concat([{ l: 'Ander project', p: 'Ander project', y: 'actie', t: 'Z' }]) }));
  }
  if (o.eerder) localStorage.setItem('retro.v1', JSON.stringify({ current: 'r3', sortVotes: false, col: 0, minutes: 5, retros: [
    { id: 'r1', name: 'Retro 1', project: o.P, date: '2026-02-01', format: 'hrp', cards: [{ id: 'c1', col: 0, text: 'x', votes: 0 }], carried: [], actions: [{ id: 'a1', text: 'Testers vroeger uitnodigen', done: true }, { id: 'a2', text: 'Afstemmen met ICT', done: false, moved: 'r2' }] },
    { id: 'r2', name: 'Retro 2', project: o.P, date: '2026-04-01', format: 'hrp', cards: [], carried: [{ id: 'k2', from: 'a2', text: 'Afstemmen met ICT', done: true }], actions: [{ id: 'a3', text: 'Verlof in de planning', done: false }] },
    { id: 'rx', name: 'Ander', project: 'Ander project', date: '2026-04-02', format: 'hrp', cards: [], carried: [], actions: [{ id: 'ax', text: 'Telt niet mee', done: false }] },
    { id: 'r3', name: 'Slot', project: o.P, soort: 'project', date: '2026-06-20', format: 'hrp', cards: [], carried: [], actions: [] }] }));
};
(async () => {
  const b = await chromium.launch(); const e = [];
  const open = async (vp, o = {}) => { const c = await b.newContext({ viewport: vp, serviceWorkers: 'block' }); await c.addInitScript(zaai, { P, BOOS, ...o }); const p = await c.newPage(); p.on('pageerror', x => e.push(String(x))); await p.goto(BASE + '/retro/', { waitUntil: 'load' }); await p.waitForTimeout(1300); return p; };
  const zie = (p, s) => p.evaluate(s => { const x = document.querySelector(s); return !!x && x.getClientRects().length > 0; }, s);
  const stap = p => p.evaluate(() => ({ s: document.querySelector('.main').dataset.stap, namen: [...document.querySelectorAll('#rs button')].map(x => x.textContent.replace(/^\d/, '')), nu: (document.querySelector('#rs [aria-current="step"]') || {}).textContent || '', kop: document.getElementById('rs-kop').hidden ? '' : document.getElementById('rs-kop').textContent, breed: document.documentElement.scrollWidth <= document.documentElement.clientWidth, knop: [...document.querySelectorAll('#rs button')].every(x => x.getBoundingClientRect().height >= 44) }));
  const kaart = async (p, col, t) => { const tab = p.locator(`#col-tabs [data-col="${col}"]`); if (await tab.isVisible()) await tab.click(); const i = p.locator(`.col[data-col="${col}"] .add-input`); await i.fill(t); await i.press('Enter'); await p.waitForTimeout(120); };
  const toonKol = async (p, col) => { const tab = p.locator(`#col-tabs [data-col="${col}"]`); if (await tab.isVisible()) await tab.click(); };

  for (const [naam, vp] of [['gsm', { width: 390, height: 844 }], ['iPad', { width: 820, height: 1180 }], ['laptop', { width: 1366, height: 768 }]]) {
    // ---- een fase, zonder feiten ----
    let p = await open(vp), s = await stap(p);
    ok(s.s === 'start' && await zie(p, '.rs-keuze') && !(await zie(p, '#rs')) && !(await zie(p, '#board')) && !(await zie(p, '#actions')), `${naam}: het begin is één keuze, zonder bord en zonder draad`);
    ok(await p.evaluate(() => document.querySelector('input[name="rs-soort"]:checked').value === 'fase' && [...document.querySelectorAll('.rs-kz b')].map(x => x.textContent).join('|') === 'Een fase of sprint|Het hele project'), `${naam}: twee antwoorden, een fase of sprint staat aangeduid`);
    await p.locator('#empty-board .oc-begin').click(); await p.waitForTimeout(300); s = await stap(p);
    ok(s.s === '1' && s.namen.join('|') === 'Terugkijken|Verzamelen|Kiezen|Afspreken' && /Verzamelen/.test(s.nu) && s.kop === 'Hoe werkten we?', `${naam}: zonder feiten begin je bij Verzamelen (${s.namen.join(', ')})`);
    ok(s.knop && s.breed, `${naam}: de knopen zijn minstens 44 hoog en niets valt buiten het scherm`);
    ok(await zie(p, '#board .add-input') && !(await zie(p, '#actions')) && !(await zie(p, '#carried')) && await zie(p, '#clock'), `${naam}: Verzamelen toont het bord en de timer, geen acties`);
    ok(await p.evaluate(() => [...document.querySelectorAll('#hk-rij button')].map(x => x.textContent).join('|') === 'Mensen|Samenwerking|Werkwijze|Hulpmiddelen|Kwaliteit' && document.getElementById('hoek-vraag').hidden), `${naam}: vijf invalshoeken, nog geen vraag`);
    await p.locator('[data-hoek="1"]').click();
    ok(await p.evaluate(() => !document.getElementById('hoek-vraag').hidden && /Wie wachtte op wie/.test(document.getElementById('hoek-vraag').textContent) && document.querySelector('[data-hoek="1"]').getAttribute('aria-pressed') === 'true'), `${naam}: een tik toont één vraag`);
    await p.locator('[data-hoek="1"]').click(); ok(await p.evaluate(() => document.getElementById('hoek-vraag').hidden), `${naam}: nog een tik haalt de vraag weg`);
    await kaart(p, 0, 'Testers vroeg uitnodigen werkte goed.'); await kaart(p, 1, 'ICT hoorde te laat wat we nodig hadden.'); await kaart(p, 1, '<b onclick="window.__xss=2">Te veel overleg</b>'); await kaart(p, 2, 'Elke week kort afstemmen.');
    await toonKol(p, 1);
    ok(await p.evaluate(() => document.querySelectorAll('.col[data-col="1"] .note').length === 2 && [...document.querySelectorAll('.col[data-col="1"] .votes, .col[data-col="1"] .make-action')].every(x => !x.getClientRects().length)), `${naam}: bij Verzamelen staan de kaartjes er, zonder stemmen of Actie`);
    await p.locator('#rs-volgende').click(); await p.waitForTimeout(250); s = await stap(p); await toonKol(p, 1);
    ok(s.s === '2' && s.kop === 'Wat telt het meest?' && await zie(p, '.col[data-col="1"] [data-vote="1"]') && !(await zie(p, '.col[data-col="1"] .add-input')) && s.breed, `${naam}: Kiezen toont de stemknoppen, geen invulveld`);
    const plus = p.locator('.col[data-col="1"] .note [data-vote="1"]'); await plus.nth(1).click(); await plus.nth(1).click(); await plus.nth(1).click(); await plus.nth(0).click();
    await p.locator('#rs-volgende').click(); await p.waitForTimeout(250); s = await stap(p);
    const top = await p.evaluate(() => ({ t: [...document.querySelectorAll('#top li > span:first-child')].map(x => x.textContent), st: [...document.querySelectorAll('#top .st')].map(x => x.textContent), html: document.querySelectorAll('#top b[onclick]').length, mee: !document.getElementById('mee').hidden, knop: [...document.querySelectorAll('#top li:first-child [data-top]')].map(x => x.textContent), h: Math.min(...[...document.querySelectorAll('#top [data-top]')].map(x => x.getBoundingClientRect().height)) }));
    ok(s.s === '3' && s.kop === 'Wat doen we anders?' && top.t[0].includes('Te veel overleg') && top.st[0] === '3 stemmen' && top.st[1] === '1 stem' && top.t.length === 4, `${naam}: Afspreken toont de kaartjes met de meeste stemmen eerst (${top.st.join(', ')})`);
    ok(top.html === 0 && top.t[0].includes('<b onclick') && !(await p.evaluate(() => window.__xss)), `${naam}: opmaak in een kaartje blijft tekst`);
    ok(!top.mee && top.knop.join('|') === 'Maak een actie' && top.h >= 40 && s.breed, `${naam}: bij een fase is er alleen Maak een actie`);
    await p.locator('#top li:first-child [data-top="actie"]').click(); await p.waitForTimeout(250); await p.locator('#top li:first-child [data-top="actie"]').click(); await p.waitForTimeout(250);
    ok(await p.evaluate(() => document.querySelectorAll('#action-list .action').length === 1 && document.querySelector('#top li:first-child [data-top="actie"]').textContent === 'Staat bij de acties'), `${naam}: een kaartje wordt één keer een actie`);
    if (vp.width >= 900) ok(await p.evaluate(() => { const a = document.getElementById('top').getBoundingClientRect(), c = document.getElementById('actions').getBoundingClientRect(); window.__m = [a.left, a.top, a.right, c.left, c.top]; return a.right <= c.left && a.width < innerWidth * 0.55 && Math.abs(a.top - c.top) < 4; }), `${naam}: wat telde staat links, de acties rechts, niets over de volle breedte (${await p.evaluate(() => (window.__m || []).map(Math.round).join())})`);
    // terug naar stap 1: niets te tonen, wel één regel uitleg
    await p.locator('#rs [data-rs="0"]').click(); await p.waitForTimeout(250); s = await stap(p);
    ok(s.s === '0' && s.kop === 'Wat gebeurde er?' && /mijlpalen en taken/.test(await p.locator('#feiten').innerText()) && !(await zie(p, '#board')) && !(await zie(p, '#clock')), `${naam}: Terugkijken zonder feiten zegt in één regel wat hier komt`);
    // groot scherm: alles zoals vroeger
    await p.locator('#rs [data-rs="1"]').click(); await p.locator('#present-btn').click(); await p.waitForTimeout(400);
    ok(await zie(p, '#board') && await zie(p, '#actions') && !(await zie(p, '#rs')) && !(await zie(p, '#hoeken')), `${naam}: op groot scherm staan bord en acties samen, zonder draad`);
    await p.evaluate(() => document.getElementById('exit-present').click()); await p.waitForTimeout(300);
    // herladen: je komt terug waar je werk staat
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1200); s = await stap(p);
    ok(s.s === '3' && await p.evaluate(() => document.querySelectorAll('#action-list .action').length === 1), `${naam}: na herladen sta je bij Afspreken, met je actie`);
    // wisselen in het menu
    await p.locator('#menu-btn').click(); const ml = await p.locator('#menu-soort').innerText(); await p.locator('#menu-soort').click(); await p.waitForTimeout(300); s = await stap(p);
    ok(/hele project/.test(ml) && s.namen[3] === 'Meenemen' && s.kop === 'Wat nemen we mee?' && await zie(p, '#mee'), `${naam}: in het menu maak je er een terugblik op het hele project van`);
    await p.context().close();

    // ---- het hele project, met feiten ----
    p = await open(vp, { feiten: true });
    await p.locator('.rs-kz').nth(1).click(); await p.locator('#empty-board .oc-begin').click(); await p.waitForTimeout(300); s = await stap(p);
    const f = await p.evaluate(() => ({ mp: [...document.querySelectorAll('.ft-lijn li')].map(x => x.firstChild.textContent), kl: [...document.querySelectorAll('.ft-lijn li')].map(x => x.className), sm: [...document.querySelectorAll('.ft-lijn small')].map(x => x.textContent), kop: [...document.querySelectorAll('#feiten h2')].map(x => x.textContent), teg: [...document.querySelectorAll('.ft-tegels div')].map(x => x.textContent), img: document.querySelectorAll('#feiten img').length, alles: document.getElementById('feiten').innerText }));
    ok(s.s === '0' && s.namen[3] === 'Meenemen' && f.kop[0] === 'Je tijdlijn3 gehaald, 2 verschoven' && f.mp.length === 5 && f.mp[0] === 'Opdracht afgetekend', `${naam}: het hele project begint bij Terugkijken, met je tijdlijn op datum (${f.mp.length})`);
    ok(f.kl.join() === 'gehaald,gehaald,verschoven,gehaald,verschoven' && f.sm[0] === 'januari 2026' && f.sm[2] === 'verschoven, mei 2026', `${naam}: elke mijlpaal toont of ze gehaald is of verschoof`);
    ok(f.teg.join('|') === '18taken klaar|3taken open', `${naam}: je takenbord telt 18 klaar en 3 open`);
    ok(!/ander project/i.test(f.alles) && f.img === 0 && f.mp[4].includes('<img') && !(await p.evaluate(() => window.__xss)) && s.breed, `${naam}: niets van een ander project, en tekst uit een andere tool blijft tekst`);
    await p.locator('#rs-volgende').click(); await kaart(p, 1, 'ICT hoorde te laat wat we nodig hadden.'); await kaart(p, 0, 'Testers vroeg uitnodigen werkte goed.');
    await p.locator('#rs [data-rs="3"]').click(); await p.waitForTimeout(250);
    ok(await p.evaluate(() => [...document.querySelectorAll('#top li:first-child [data-top]')].map(x => x.textContent).join('|') === 'Neem mee|Maak een actie' && /Kies bij een kaartje/.test(document.getElementById('mee').innerText) && document.querySelector('#top h2').textContent === 'Je kaartjes'), `${naam}: bij het hele project kies je Neem mee of Maak een actie`);
    await p.locator('#top li:first-child [data-top="mee"]').click(); await p.waitForTimeout(250);
    ok(await p.evaluate(() => document.querySelector('#top li:first-child [data-top="mee"]').getAttribute('aria-pressed') === 'true' && document.querySelectorAll('.mee-lijst li').length === 1 && !!document.querySelector('#mee a[href="../leerpunten/"]')), `${naam}: wat je meeneemt staat in een eigen lijst, met de weg naar je Leerpuntenlog`);
    await p.locator('.mee-les').click(); await p.keyboard.press('Control+A'); await p.keyboard.type('Betrek ICT vanaf de opdracht.'); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
    const pub = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('oc.share.retro') || '{}'), it = ((d.lists || [])[0] || {}).items || []; return it.filter(x => x.type === 'leerpunt').map(x => x.text); });
    ok(pub.length === 1 && pub[0] === 'Betrek ICT vanaf de opdracht.', `${naam}: alleen wat je meeneemt gaat naar het Leerpuntenlog, in jouw woorden (${pub.join(' | ')})`);
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1200); s = await stap(p);
    ok(s.s === '3' && (await p.locator('.mee-les').innerText()).trim() === 'Betrek ICT vanaf de opdracht.' && /Het hele project/.test(await p.locator('#retro-meta').innerText()), `${naam}: na herladen staat je keuze er nog`);
    await p.locator('#mee [data-mee-weg]').click(); await p.waitForTimeout(600);
    ok(await p.evaluate(() => document.querySelectorAll('.mee-lijst li').length === 0 && JSON.parse(localStorage.getItem('oc.share.retro')).lists[0].items.filter(x => x.type === 'leerpunt').length === 2), `${naam}: neem je niets mee, dan gaan alle kaartjes mee zoals vroeger`);
    ok(s.breed, `${naam}: Meenemen past op het scherm`);
    await p.context().close();
  }
  // ---- eerdere retro's van hetzelfde project ----
  { const p = await open({ width: 390, height: 844 }, { eerder: true });
    ok(await p.evaluate(() => document.querySelector('input[name="rs-soort"]:checked').value === 'project'), "eerdere retro's: een lege retro over het hele project houdt die keuze op het beginscherm");
    await p.locator('#empty-board .oc-begin').click(); await p.waitForTimeout(300); const s = await stap(p), t = await p.locator('#feiten').innerText();
    ok(s.s === '0' && /Uit je 2 eerdere retro's/.test(t) && /2 van 3\s*acties gedaan/.test(t) && /1\s*actie bleef liggen/.test(t), `eerdere retro's: een actie die later werd afgevinkt telt als gedaan (${t.replace(/\s+/g, ' ')})`);
    ok(!/Telt niet mee/.test(t), "eerdere retro's: een retro van een ander project telt niet mee"); await p.context().close(); }
  // ---- een retro zonder project toont geen feiten ----
  { const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await c.addInitScript(zaai, { P, BOOS, feiten: true }); await c.addInitScript(() => localStorage.removeItem('oc.project'));
    const p = await c.newPage(); p.on('pageerror', x => e.push(String(x))); await p.goto(BASE + '/retro/', { waitUntil: 'load' }); await p.waitForTimeout(1200); await p.locator('#empty-board .oc-begin').click(); await p.waitForTimeout(300);
    const s = await stap(p); await p.locator('#rs [data-rs="0"]').click(); await p.waitForTimeout(200);
    ok(s.s === '1' && !(await zie(p, '.ft-tegels')) && !(await zie(p, '.ft-lijn')), 'zonder project op de retro raadt de tool niets: geen feiten'); await c.close(); }
  // ---- een fase met feiten: cijfers, geen lijst ----
  { const p = await open({ width: 390, height: 844 }, { feiten: true }); await p.locator('#empty-board .oc-begin').click(); await p.waitForTimeout(300); const s = await stap(p);
    ok(s.s === '0' && await p.evaluate(() => document.querySelector('#feiten h2').textContent === 'Uit je tijdlijn en takenbord' && [...document.querySelectorAll('.ft-tegels b')].map(x => x.textContent).join() === '3,2,18,3' && !document.querySelector('.ft-lijn')), 'een fase met feiten: vier cijfers uit tijdlijn en takenbord');
    // het voorbeeld
    await p.context().close(); const q = await open({ width: 390, height: 844 }); await q.locator('#vb-show').click(); await q.waitForTimeout(600); const v = await stap(q);
    ok(v.s === '1' && await q.evaluate(() => document.querySelectorAll('#board .note').length > 0), 'het voorbeeld opent bij Verzamelen, met kaartjes'); await q.context().close(); }
  ok(!e.length, 'geen fouten in de tool' + (e[0] ? ' (' + e[0] + ')' : ''));
  await b.close(); console.log(`retro-stappen-18-13: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
