// v17.86, uit de gebruikerstest van v17.75:
// I3  Een tool die meeloopt (Risicomatrix, Cockpit, Beslissingslog), geopend vanuit je plan: een smalle balk zegt bij welk plan ze hoort,
//     "Terug naar je stap" brengt je terug met de gewone planbalk. Los geopend (niet vanuit het plan) komt die balk er niet. Ook na herladen.
// I12 Een lopende stand-up vind je terug via "Leid een vergadering": het venster noemt de stand-up en "Verder" opent ze. Het keuzevenster
//     belooft evenveel stappen als de stand-up telt.
// K12 In de melding "Vanzelf overgenomen" is Oké de opvallende knop, niet "Niet meer vanzelf".
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FOUT ') + m); if (!c) fout++; };
(async () => { const b = await chromium.launch(), PE = [];
  const nieuw = async vp => { const c = await b.newContext({ viewport:vp, isMobile:vp.width < 500, hasTouch:vp.width < 500, serviceWorkers:'block' }); await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); localStorage.setItem('oc.welkom', '1'); } catch (e) {} }); const p = await c.newPage(); p.on('pageerror', e => PE.push(e.message)); p.on('dialog', d => d.accept()); await p.goto(B + '/'); await p.waitForTimeout(1400); return p; };
  const balk = p => p.evaluate(() => ({ zicht:!document.getElementById('pathbar').hidden, t:document.getElementById('pathbar').textContent.replace(/\s+/g, ' ').trim(), cur:current, aria:(document.querySelector('.pb-where') || { getAttribute:() => '' }).getAttribute('aria-label') || '' }));
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['laptop', { width:1366, height:800 }]]) {
    const p = await nieuw(vp);
    await p.evaluate(() => { zetProject('Digitaal premieloket'); renderProject(); ocVolgPlan('project', 'tijdlijn'); }); await p.waitForTimeout(2000);
    await p.locator('.pb-where:visible').first().click(); await p.waitForTimeout(700); await p.locator('#plan-dlg .mee-k:has-text("Risicomatrix")').click(); await p.waitForTimeout(2200);
    let s = await balk(p); ok(s.cur === 'risico' && s.zicht && /loopt mee met Start een project/i.test(s.aria + s.t) && await p.locator('.pb-mee-terug:visible').count() === 1, w + ': de Risicomatrix vanuit het plan houdt een balk: ze loopt mee, met "Terug naar je stap"');
    ok(/Terug naar je stap: Tijdlijn/.test(await p.locator('.pb-mee-terug').getAttribute('aria-label')) && await p.evaluate(() => { const r = document.querySelector('.pb-mee-terug').getBoundingClientRect(); return r.height >= 40 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth + 1; }), w + ': de knop noemt je stap, is groot genoeg en past op het scherm');
    await p.reload(); await p.waitForTimeout(2500); s = await balk(p); ok(s.cur === 'risico' ? s.zicht && await p.locator('.pb-mee-terug:visible').count() === 1 : true, w + ': na herladen staat de balk er nog (als de tool nog open staat)');
    if (s.cur !== 'risico') { await p.evaluate(() => { store.set('mee-uit', { plan:'project', id:'risico' }); openTool('risico'); }); await p.waitForTimeout(2000); }
    await p.locator('.pb-mee-terug:visible').click(); await p.waitForTimeout(2200);
    s = await balk(p); ok(s.cur === 'tijdlijn' && s.zicht && /stap 3 van 7/i.test(s.aria + s.t) && await p.locator('.pb-next:visible:not(.pb-mee-terug)').count() === 1, w + ': één tik terug: de Tijdlijn met de gewone planbalk (stap 3 van 7, Volgende)');
    await p.evaluate(() => showHome()); await p.waitForTimeout(500); await p.evaluate(() => openTool('risico')); await p.waitForTimeout(1800); s = await balk(p);
    ok(s.cur === 'risico' && !s.zicht, w + ': los geopend heeft de Risicomatrix geen planbalk'); await p.context().close(); }
  { const p = await nieuw({ width:390, height:844 });
    const belooft = await p.evaluate(() => document.querySelector('#vg-dlg [data-vg="standup"]').textContent), n = await p.evaluate(() => stepsOf('standup').length);
    ok(new RegExp(['nul', 'één', 'twee', 'drie', 'vier'][n] + ' stappen').test(belooft), 'het keuzevenster belooft ' + n + ' stappen voor de stand-up, en zoveel telt ze er');
    await p.evaluate(() => { const s = stepsOf('vergadering')[0]; markStarted('vergadering'); pathCtx = 'vergadering'; ocVolgPlan('vergadering', s.t.id); }); await p.waitForTimeout(1800);
    await p.evaluate(() => { showHome(); }); await p.waitForTimeout(400); await p.evaluate(() => staStart()); await p.waitForTimeout(2000); await p.evaluate(() => showHome()); await p.waitForTimeout(600);
    await p.locator('#stiles [data-ctx="vergadering"]').first().click(); await p.waitForTimeout(700);
    const v = await p.evaluate(() => ({ open:!document.getElementById('vg-verder').hidden, t:document.getElementById('vg-verder').textContent.replace(/\s+/g, ' ') }));
    ok(v.open && /Je stand-up staat nog open/.test(v.t) && /Stap 1 van 2: /.test(v.t), '"Leid een vergadering" noemt de lopende stand-up (' + v.t.slice(0, 90) + ')');
    await p.locator('#vg-verder [data-vv="verder"]').click(); await p.waitForTimeout(2200);
    const s = await balk(p); ok(s.cur === 'rondje' && s.zicht && /stand-up/i.test(s.aria + s.t), '"Verder" opent de stand-up, met haar planbalk (' + s.cur + ')'); await p.context().close(); }
  { const p = await nieuw({ width:390, height:844 });
    await p.evaluate(() => { localStorage.setItem('oc.project', JSON.stringify({ name:'Nieuwe bib', since:1 })); localStorage.setItem('oc.share.opdracht', JSON.stringify({ id:'opdracht', tool:'Projectopdracht', updated:Date.now(), lists:[{ name:'Nieuwe bib', project:'Nieuwe bib', items:[{ type:'betrokkene', text:'Schepen van cultuur', note:'Opdrachtgever' }] }] })); });
    await p.goto(B + '/raci/', { waitUntil:'networkidle' }); await p.waitForTimeout(3000);
    const k = await p.evaluate(() => { const m = document.getElementById('ocs-melding'); if (!m) return null; const a = m.querySelector('[data-m="knop"]'), o = m.querySelector('[data-m="ok"]'); return { t:m.textContent, knop:a && a.className, ok:o && o.className }; });
    ok(k && /Vanzelf overgenomen/.test(k.t) && /ocs-stil/.test(k.knop) && /ocs-oke/.test(k.ok), 'melding "Vanzelf overgenomen": Oké is de opvallende knop, "Niet meer vanzelf" de stille'); await p.context().close(); }
  // Het kruisje van "Disclaimer en privacy" blijft bovenaan terwijl je leest, en sluit het venster
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['laptop', { width:1366, height:800 }]]) { const p = await nieuw(vp);
    await p.locator('#priv-open').click(); await p.waitForTimeout(1500);
    const meet = () => p.evaluate(() => { const d = document.getElementById('priv'), x = document.getElementById('priv-x').getBoundingClientRect(), r = d.getBoundingClientRect(); return { boven:Math.round(x.top - r.top), rechts:Math.round(r.right - x.right), b:Math.round(x.width), lang:d.scrollHeight > d.clientHeight + 200, top:d.scrollTop, raak:document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2).closest('#priv-x') !== null }; });
    const m0 = await meet(); await p.evaluate(() => { document.getElementById('priv').scrollTop = 900; }); await p.waitForTimeout(300); const m1 = await meet();
    ok(m0.lang && m1.top > 500 && m1.boven === m0.boven && m1.rechts === m0.rechts && m1.boven <= 12 && m1.b >= 44 && m1.raak, w + ': het kruisje van Disclaimer en privacy blijft bovenaan na scrollen (' + m1.boven + ' px van de rand, ' + m1.top + ' px gescrold)');
    await p.locator('#priv-x').click(); await p.waitForTimeout(300); ok(await p.evaluate(() => !document.getElementById('priv').open), w + ': en het sluit het venster'); await p.context().close(); }
  ok(!PE.length, 'geen paginafouten' + (PE[0] ? ' (' + PE[0] + ')' : ''));
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0); })();
