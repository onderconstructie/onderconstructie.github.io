// v18.15 (panel v18.14, punt 1 en 2): de app zegt op elk scherm hetzelfde over waar je in een plan bent.
// Je plek is de stap die je in dit plan het laatst opende. Start, het plan in Projecten, het vak rechts op breed scherm en het venster
// "Verder, of een nieuwe vergadering?" gebruiken alle dezelfde woorden: "stap 3 van 7", "rond" of "alle stappen begonnen".
// Een begonnen stap houdt zijn nummer: een vinkje naast het woord "begonnen" sprak zichzelf tegen. "Ga verder" opent de stap die de kaart noemt.
// Zoeken toont geen code meer uit een bewaarde tekening (de Ideeënkaart bewaart haar boom ook als beeld).
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  const b = await chromium.launch(); const e = [];
  const open = async vp => { const c = await b.newContext({ viewport: vp, serviceWorkers: 'block' }); await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); } catch {} }); const p = await c.newPage(); p.on('pageerror', x => e.push(String(x))); await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500); return p; };
  const frame = (p, id) => p.frames().find(x => x !== p.mainFrame() && new RegExp('/' + id + '/').test(x.url()));
  const stap = async (p, plan, id, vul) => { await p.evaluate(([pl, id]) => ocVolgPlan(pl, id), [plan, id]); await p.waitForTimeout(2200); const f = frame(p, id); if (!f || !vul) return;
    try { const bg = f.locator('.oc-begin:visible').first(); if (await bg.count()) await bg.click({ timeout: 3000 }); } catch {} await p.waitForTimeout(300); await vul(f); await p.waitForTimeout(900); };
  const zicht = (p, s) => p.evaluate(s => [...document.querySelectorAll(s)].filter(x => x.getClientRects().length).map(x => x.innerText.replace(/\s+/g, ' ').trim()), s);
  const tab = async (p, naam) => { await p.evaluate(n => [...document.querySelectorAll('.tab')].find(x => x.textContent.includes(n)).click(), naam); await p.waitForTimeout(700); };

  for (const [naam, vp] of [['gsm', { width: 390, height: 844 }], ['iPad', { width: 820, height: 1180 }], ['laptop', { width: 1366, height: 768 }]]) {
    const p = await open(vp); let breed = false;
    await p.evaluate(() => { zetProject('Digitaal premieloket'); renderProject(); });
    await stap(p, 'project', 'opdracht', async f => { await f.locator('#f-waarom').fill('Aanvragers wachten nu drie weken.'); await f.locator('#f-waarom').press('Tab'); });
    await stap(p, 'project', 'mindmap');
    await stap(p, 'project', 'tijdlijn', async f => { await f.locator('#add-text').fill('Formulier klaar'); await f.locator('#add-date').fill('2027-03-01'); await f.locator('#add-text').press('Enter'); });
    await p.evaluate(() => showHome()); await p.waitForTimeout(900);
    const basis = await p.evaluate(() => { const S = stepsOf('project'); S.forEach(s => s.done = klaarSinds('project', s, stapKlaar(s, lsKeys()))); return { done: S.filter(s => s.done).map(s => s.t.id).join(), pos: planPos('project'), volgende: (volgendeStap('project', S) || { t: {} }).t.id, stand: planStand('project', S).zin }; });
    ok(basis.done === 'opdracht,tijdlijn' && basis.pos === 'tijdlijn' && basis.volgende === 'raci' && basis.stand === 'stap 3 van 7', `${naam}: de proef staat goed: stap 1 en 3 ingevuld, je plek is stap 3, de eerste lege stap is 4 (${JSON.stringify(basis)})`);
    // Start
    const held = (await zicht(p, '.sh-kick')).join(' '), heldNaam = (await zicht(p, '.sh .st-body > b')).join(' '), rk = (await zicht(p, '#rk')).join(' '), thuis = (await zicht(p, '#home')).join(' ');
    breed = !!rk;
    ok(heldNaam === 'Tijdlijn', `${naam}, Start: de kaart noemt de stap waar je was (${heldNaam})`);
    ok(breed ? /Je bent aan stap 3 van 7\./.test(rk) : /stap 3 van 7/i.test(thuis), `${naam}, Start: stap 3 van 7 (${breed ? rk.slice(0, 60) : held})`);
    ok(!/stap [124567] van 7/i.test((await zicht(p, '#home')).join(' ')), `${naam}, Start: geen tweede cijfer op hetzelfde scherm`);
    // "Kort plan" op Start
    const alle = p.locator('#sh-alle:visible, [data-sh-alle]:visible').first(); if (await alle.count()) { await alle.click(); await p.waitForTimeout(600);
      const t = (await zicht(p, '.path[data-path="project"] .path-note, #paths-wrap .path-note')).join(' | '); ok(!t || /Stap 3 van 7/.test(t), `${naam}, het plan op Start zegt hetzelfde (${t})`); }
    // Projecten
    await tab(p, 'Projecten');
    const note = (await zicht(p, '.path[data-path="project"] .path-note')).join(' | '), tzr = (await zicht(p, '.tz-r[data-tz="p:project"]')).join(' | '), kick = (await zicht(p, '.tz-kick')).join(' | ');
    ok(/stap 3 van 7/i.test(note + tzr + kick) && !/stap 4 van 7/i.test(note + tzr + kick), `${naam}, Projecten: stap 3 van 7 (${[note, tzr, kick].filter(Boolean).join(' / ')})`);
    const lijst = await p.evaluate(() => [...document.querySelectorAll('.path[data-path="project"] .step')].filter(x => x.getClientRects().length).map(x => ({ t: x.querySelector('.step-name').textContent, st: (x.querySelector('.step-st') || {}).textContent || '', vink: !!x.querySelector('.step-dot svg'), nr: x.querySelector('.step-dot').textContent.trim() })));
    if (lijst.length) { ok(lijst[0].st === 'begonnen' && !lijst[0].vink && lijst[0].nr === '1' && lijst[2].st === 'begonnen' && !lijst[2].vink && lijst[2].nr === '3', `${naam}: een begonnen stap houdt zijn nummer, zonder vinkje`);
      ok(/volgende/.test(lijst[3].st) && !lijst[1].st, `${naam}: de eerste lege stap na je plek heet volgende (${lijst[3].t})`); }
    ok(!/gedaan/.test((await p.evaluate(() => document.getElementById('home').textContent))), `${naam}: nergens "gedaan" voor een stap die alleen begonnen is`);
    // Ga verder opent de stap die de kaart noemt
    await tab(p, 'Start');
    const rkGo = p.locator('#rk .rk-go:visible'), ga = (await rkGo.count()) ? rkGo.first() : p.locator('#stiles .stile.sh').first(); await ga.click(); await p.waitForTimeout(2200);
    const balk = (await zicht(p, '#pathbar')).join(' ');
    ok(await p.evaluate(() => current) === 'tijdlijn' && /stap 3 van 7/i.test(balk + await p.evaluate(() => (document.querySelector('#pathbar [data-pb-plan]') || { getAttribute: () => '' }).getAttribute('aria-label') || '')), `${naam}: Ga verder opent de Tijdlijn, en de balk zegt stap 3 van 7`);
    // herladen: zelfde stand
    await p.evaluate(() => showHome()); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => planStand('project', stepsOf('project')).zin) === 'stap 3 van 7' && (await zicht(p, '.sh .st-body > b')).join() === 'Tijdlijn', `${naam}: na herladen dezelfde stand`);
    // rond: overal "rond"
    await p.evaluate(() => { planRondZet('project'); renderStart(); renderPaths(); }); await p.waitForTimeout(500);
    const hr = (await zicht(p, '.sh-kick')).join(' ') + (await zicht(p, '#rk')).join(' ');
    await tab(p, 'Projecten'); const pr = (await zicht(p, '.path[data-path="project"] .path-note')).concat(await zicht(p, '.tz-r[data-tz="p:project"]'), await zicht(p, '.tz-kick'), await zicht(p, '.tz-go')).join(' | ');
    ok(/rond/i.test(hr) && /rond/i.test(pr) && !/stap \d van 7/i.test(pr) && !/Ga verder/.test(pr), `${naam}: een plan dat rond is, heet overal rond en zegt nergens meer Ga verder (${pr})`);
    await p.context().close();

    // een vergadering: de kaart en het venster noemen dezelfde stap
    const q = await open(vp);
    await stap(q, 'vergadering', 'agenda', async f => { await f.locator('#add-t').fill('Lanceerdatum kiezen'); await f.locator('#add-t').press('Enter'); });
    await q.evaluate(() => showHome()); await q.waitForTimeout(900);
    const vs = await q.evaluate(() => { const S = stepsOf('vergadering'); S.forEach(s => s.done = klaarSinds('vergadering', s, stapKlaar(s, lsKeys()))); return { done: S.filter(s => s.done).map(s => s.t.id).join(), stand: planStand('vergadering', S).zin, volgende: (volgendeStap('vergadering', S) || { t: {} }).t.id }; });
    const kaart = (await zicht(q, '.sh .st-body > b')).join();
    await q.locator('#stiles .stile.sh').first().click(); await q.waitForTimeout(600);
    const dlg = (await zicht(q, '#vg-vs')).join();
    ok(vs.done === 'agenda' && vs.stand === 'stap 1 van 4' && kaart === 'Agenda' && /^Stap 1 van 4: Agenda$/.test(dlg), `${naam}, vergadering: de kaart zegt ${kaart} en het venster zegt "${dlg}" (eerste lege stap: ${vs.volgende})`);
    await q.locator('#vg-dlg [data-vv="verder"]').click(); await q.waitForTimeout(2000);
    ok(await q.evaluate(() => current) === 'agenda', `${naam}, vergadering: Verder waar ik was opent die stap`);
    await q.context().close();
  }
  // zoeken: geen code uit een bewaarde tekening
  { const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await c.addInitScript(() => { localStorage.setItem('oc-app.welkom-weg', '1');
      localStorage.setItem('oc.beeld.mindmap', JSON.stringify({ naam: 'Productboom', svg: '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Boom Productboom: 7 ideeën" font-family="DM Sans"><rect width="10" height="10"/></svg>', png: 'data:image/png;base64,productboomAAAA' }));
      localStorage.setItem('mindmap.v1', JSON.stringify({ maps: [{ id: 'm1', name: 'Productboom premieloket', nodes: [{ id: 'a', text: 'Kosten < 5000 euro voor de productboom' }] }] })); });
    const p = await c.newPage(); p.on('pageerror', x => e.push(String(x))); await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const h = searchContent('productboom'); return { n: h.length, snip: h.flatMap(x => x.snippets).join(' || '), tools: h.map(x => x.t.id).join() }; });
    ok(r.n === 1 && r.tools === 'mindmap' && /Productboom<\/mark> premieloket/i.test(r.snip) && /Kosten &lt; 5000/.test(r.snip), `zoeken vindt wat je zelf typte, ook met een kleiner-dan-teken (${r.snip.slice(0, 120)})`);
    ok(!/role=|aria-label|font-family|&lt;rect|&lt;svg|base64/.test(r.snip), 'zoeken toont geen code uit een bewaarde tekening of afbeelding');
    await p.evaluate(() => { const q = document.getElementById('search'); q.value = 'productboom'; q.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(700);
    const scherm = await p.evaluate(() => document.body.innerText);
    ok(!/role="img"|aria-label=|font-family=/.test(scherm), 'ook op het scherm staat geen code in de zoekresultaten');
    await c.close(); }
  ok(!e.length, 'geen fouten in de app' + (e[0] ? ' (' + e[0] + ')' : ''));
  await b.close(); console.log(`plan-stand-18-15: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
