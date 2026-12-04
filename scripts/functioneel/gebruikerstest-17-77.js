// Belangrijke bevindingen uit de onafhankelijke gebruikerstest van v17.75, opgelost in v17.77, elk als vaste test:
// 1. Plan: op "Opdracht: aftekenen" (stap 5 van 7, zelfde tool als stap 1) herladen of via Start verdergaan bracht je naar stap 1.
// 2. Beslisscore: bij exact gelijke totalen stond de verliezer van de afspraak op plaats 1 in de rangorde.
// 3. Gap-analyse: een lege bronregel telde als bewijs.
// 4. Woordwolk: formulier en formulieren (ook manier, profiel) werden niet samengeteld; regel/regelen blijft apart.
// 5. Communicatieplan: voorgestelde momenten liepen via mail of website, ook als je alleen een ander kanaal koos.
// 6. Projectbudget op gsm: een lang woord in de tabel met aankoopprocedures maakte de pagina breder dan het scherm.
// Draait tegen een lokale kopie van de hele site (app en alle tools onder één adres).
const { chromium } = require('playwright');
(async () => {
  const BASE = process.env.BASE || 'http://127.0.0.1:8970', b = await chromium.launch(); let fout = 0;
  const ok = (v, t) => { console.log((v ? 'ok   ' : 'FOUT ') + t); if (!v) fout++; };
  const GSM = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
  const nieuw = async () => { const c = await b.newContext(GSM); await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); } catch (e) {} }); return c; };
  // 1
  let c = await nieuw(), p = await c.newPage(); const F = []; p.on('pageerror', e => F.push(e.message));
  const lab = () => p.evaluate(() => { const w = document.querySelector('.pb-where'); return w ? w.getAttribute('aria-label') : ''; });
  await p.goto(BASE + '/'); await p.waitForTimeout(1500);
  await p.locator('text=Begin >> visible=true').first().click(); await p.waitForTimeout(800);
  await p.locator('input:visible').first().fill('Digitaal premieloket'); await p.getByRole('button', { name: /^Verder/ }).first().click(); await p.waitForTimeout(2500);
  for (let i = 0; i < 4; i++) { await p.locator('.pb-next:visible').first().click(); await p.waitForTimeout(1800); }
  ok(/stap 5 van 7/.test(await lab()), 'plan: na vier keer Volgende sta je op stap 5 van 7');
  await p.reload(); await p.waitForTimeout(2500);
  ok(/stap 5 van 7/.test(await lab()), 'plan: na herladen sta je nog op stap 5 van 7 (' + (await lab()).slice(-40) + ')');
  await p.goto(BASE + '/'); await p.waitForTimeout(1500);
  ok(/stap 5 van 7/.test(await p.evaluate(() => document.body.innerText)), 'Start: de grote kaart zegt stap 5 van 7');
  await p.locator('text=Ga verder >> visible=true').first().click(); await p.waitForTimeout(2500);
  ok(/stap 5 van 7/.test(await lab()), 'Ga verder brengt je naar stap 5 van 7');
  ok(!F.length, 'geen fouten in de app' + (F[0] ? ' (' + F[0] + ')' : '')); await c.close();
  // 2
  c = await nieuw(); p = await c.newPage(); await p.goto(BASE + '/beslisscore/'); await p.waitForTimeout(1000);
  const r = await p.evaluate(() => { const S = (a, b2, c2) => ({ p: { s: a }, s: { s: b2 }, t: { s: c2 } });
    const k = { kenmerken: [{ id: 'a', naam: 'Prijs' }, { id: 'b', naam: 'Gebruiksgemak' }, { id: 'c', naam: 'Onderhoud' }], beslist: 'b', opties: [{ id: 'p', naam: 'Pakket' }, { id: 's', naam: 'Samen' }, { id: 't', naam: 'Zelf' }], raters: [{ id: 'r1', naam: 'Bram' }], scores: { r1: { a: S(5, 4, 2), b: S(3, 4, 2), c: S(3, 3, 2) } }, orde: {} };
    const R = results(k); const zonder = results(Object.assign({}, k, { scores: { r1: { a: S(5, 4, 2), b: S(4, 4, 2), c: S(2, 3, 2) } } }));
    return { rang: R.rank.map(o => o.id).join(''), exact: R.exact, kbw: R.kbw && R.kbw.id, tot: [R.tot.p, R.tot.s], zonder: zonder.rank.map(o => o.id).join('') }; });
  ok(r.exact && r.tot[0] === 11 && r.tot[1] === 11 && r.kbw === 's', 'Beslisscore: gelijke stand 11 tegen 11, de afspraak wijst Samen aan');
  ok(r.rang === 'spt', 'Beslisscore: Samen staat op plaats 1 in de rangorde (' + r.rang + ')');
  ok(r.zonder === 'pst', 'Beslisscore: ook gelijk op het afgesproken kenmerk: de volgorde van invoeren blijft (' + r.zonder + ')'); await c.close();
  // 3
  c = await nieuw(); p = await c.newPage(); await p.goto(BASE + '/gap/'); await p.waitForTimeout(1000);
  const g = await p.evaluate(() => { const leeg = { evidence: [{ id: 'x', type: 'data', note: '', strength: 'redelijk' }] }, spatie = { evidence: [{ id: 'x', type: 'data', note: '   ', strength: 'redelijk' }] }, vol = { evidence: [{ id: 'x', type: 'data', note: 'Cijfers van de dienst, 2026', strength: 'redelijk' }, { id: 'y', type: 'ervaring', note: '', strength: 'zwak' }] };
    return [bew(leeg).length, bew(spatie).length, bew(vol).length]; });
  ok(g[0] === 0 && g[1] === 0 && g[2] === 1, 'Gap-analyse: een lege bronregel telt niet als bewijs, een ingevulde wel (' + g.join(',') + ')');
  const o = await p.evaluate(() => { const g = newGap('Wachttijd'); g.asis.text = 'Lange wachttijd'; g.asis.value = '15'; g.tobe.value = '5';
    g.evidence = [{ id: 'x', type: 'data', note: '', strength: 'redelijk' }]; const leeg = gapSignals(g).some(x => x.id === 'aanname');
    g.evidence[0].note = 'Telling van het loket, november 2026'; const vol = gapSignals(g).some(x => x.id === 'aanname'); return { leeg, vol }; }).catch(e => ({ fout: e.message }));
  ok(o && o.leeg === true && o.vol === false, 'Gap-analyse: met een lege bronregel blijft het signaal "Nog niet bewezen", met een ingevulde bron verdwijnt het' + (o && o.fout ? ' (' + o.fout + ')' : ''));
  await c.close();
  // 4
  c = await nieuw(); p = await c.newPage(); await p.goto(BASE + '/zakmes/woordwolk/'); await p.waitForTimeout(1000);
  const w = await p.evaluate(() => ({ f: vormen('formulier').includes('formulieren'), m: vormen('manier').includes('manieren'), pr: vormen('profiel').includes('profielen'), regel: vormen('regel').includes('regelen'), kader: vormen('kader').includes('kaderen'), project: vormen('project').includes('projecten'), vier: NOOIT_SAMEN.has('vier|vieren') }));
  ok(w.f && w.m && w.pr && w.project, 'Woordwolk: formulier/formulieren, manier/manieren, profiel/profielen en project/projecten tellen samen');
  ok(!w.regel && !w.kader && w.vier, 'Woordwolk: regel/regelen, kader/kaderen en vier/vieren blijven apart'); await c.close();
  // 5
  c = await nieuw(); p = await c.newPage(); await p.goto(BASE + '/communicatie/'); await p.waitForTimeout(1000);
  const k = await p.evaluate(() => { const G = (name, ch) => ({ name, channels: ch }); return [
    kanaalVoor([G('Burgers', ['affiche'])], 'mail'), kanaalVoor([G('Burgers', [])], 'mail'), kanaalVoor([G('Team A', ['mail', 'chat']), G('Team B', ['mail'])], 'mail'),
    kanaalVoor([G('Team A', ['chat', 'infosessie']), G('Team B', ['infosessie'])], 'mail'), kanaalVoor([G('Burgers', ['teamoverleg', 'affiche'])], 'mail'), kanaalVoor([G('Team A', ['chat']), G('Team B', ['rondgang'])], 'teamoverleg')]; });
  ok(k[0] === 'affiche', 'Communicatieplan: alleen Affiche gekozen: het voorstel loopt via Affiche, niet via mail');
  ok(k[1] === 'mail' && k[2] === 'mail', 'Communicatieplan: niets gekozen of iedereen koos mail: mail');
  ok(k[3] === 'infosessie', 'Communicatieplan: anders het kanaal dat de meeste groepen kozen');
  ok(k[4] === 'affiche', 'Communicatieplan: externen krijgen geen intern kanaal (' + k[4] + ')');
  ok(k[5] === 'chat', 'Communicatieplan: bij gelijke stand het eerst gekozen kanaal'); await c.close();
  // 6
  c = await nieuw(); await c.addInitScript(() => { if (!localStorage.getItem('projectbudget.v1')) localStorage.setItem('zaai', '1'); }); p = await c.newPage(); await p.goto(BASE + '/projectbudget/'); await p.waitForTimeout(1000);
  const br = await p.evaluate(() => { const d = document.createElement('ul'); d.className = 'bg-vo'; d.innerHTML = '<li><div class="vn"><span>' + 'Onderhoudscontractvoordedigitalepremieaanvraagmodule'.repeat(2) + '</span><b>€ 12.000</b></div></li>'; (document.querySelector('main') || document.body).appendChild(d); return { breed: document.documentElement.scrollWidth, scherm: innerWidth }; });
  ok(br.breed <= br.scherm, 'Projectbudget op gsm: een lang woord bij de aankoopprocedures maakt de pagina niet breder (' + br.breed + ' op ' + br.scherm + ')'); await c.close();
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0);
})();
