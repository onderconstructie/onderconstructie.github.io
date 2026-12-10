// v17.97: één dossier, drie soorten nota (project, proces, verandering), en "Laat je dossier tegenspreken".
// - De soort volgt uit het plan (?soort=) of uit "Nota voor"; kop, delen, volgorde en vraag horen bij de soort; de vraag per soort blijft bewaard.
// - Proces en Verandering lezen wat hun tools klaarleggen (oc.share.<tool>) en de Systeemkaart; alleen voor het eigen project; tekst is ontsnapt.
// - In een veranderdossier staan Sponsorschap en betrokkenen per naam standaard uit de nota.
// - Tegenspraak: naleesvenster met de vraag per soort; namen die de tools kennen worden rollen; zonder vinkje blijven ze staan; de app stuurt niets door.
// - In de app: het dossier is een stap in Proces (9) en Verandering (10) en opent daar de juiste soort; een rond plan toont zijn dossier.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
const DELEN = {
  project:['Wat vragen we aan de stuurgroep?', 'In één oogopslag', 'Opdracht', 'Wat leveren we op', 'Mijlpalen', "Risico's", 'Besluiten', 'Werk', 'Wie beslist', 'Leerpunten', 'Terugblik van het team', 'SWOT', 'Grootste verschil', 'Snelle winsten', 'Wie vraagt extra aandacht', 'Realistische duur'],
  proces:['Wat vragen we aan de proceseigenaar?', 'In één oogopslag', 'Hoe het nu loopt', 'Waarom het hapert', 'Van nu naar beter', 'Wat we eerst aanpakken', 'Wie doet wat in het nieuwe proces', 'Werk', 'Leerpunten', 'Terugblik van het team'],
  verandering:['Wat vragen we aan de sponsor?', 'In één oogopslag', 'Wat voor verandering is dit', 'Wie het raakt', 'Ruimte voor iets nieuws', 'Welk gedrag moet veranderen', 'Hoe we het vertellen', 'Weerstand', 'Wie vraagt extra aandacht', 'Sponsorschap', 'Terugblik van het team'] };
const KOP = { project:['Projectdossier', 'Nota voor de stuurgroep'], proces:['Procesdossier', 'Nota voor de proceseigenaar'], verandering:['Veranderdossier', 'Nota voor de sponsor'] };
(async () => {
  const b = await chromium.launch();
  const nieuw = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); await c.grantPermissions(['clipboard-read', 'clipboard-write']);
    await c.addInitScript(() => { try { if (!localStorage.getItem('oc-app.welkom-weg')) localStorage.setItem('oc-app.welkom-weg', 'true'); } catch {} }); const p = await c.newPage(); p._e = []; p.on('pageerror', e => p._e.push(String(e))); return [c, p]; };
  const lees = p => p.evaluate(() => ({ h1: document.querySelector('h1.title').textContent.replace(/­/g, ''), soort: document.querySelector('#soort').value, kop: (document.querySelector('.nk-soort') || {}).textContent,
    delen: [...document.querySelectorAll('#nota .blok')].map(x => (x.querySelector('.blok-t, .vraag-t') || {}).textContent), uit: [...document.querySelectorAll('#nota .blok.uit')].map(x => (x.querySelector('.blok-t, .vraag-t') || {}).textContent),
    vraag: (document.querySelector('#vraag') || {}).value, breed: document.documentElement.scrollWidth > innerWidth, mis: document.querySelector('#ontbreekt').innerText }));
  // 1. Het voorbeeld in de drie soorten, op gsm en laptop
  for (const [naam, w, h] of [['gsm', 390, 844], ['laptop', 1366, 860]]) for (const so of ['project', 'proces', 'verandering']) {
    const L = so + ' ' + naam, [c, p] = await nieuw(w, h);
    await p.goto(BASE + '/dossier/?soort=' + so, { waitUntil: 'load' }); await p.waitForTimeout(900);
    let r = await lees(p); ok(r.h1 === KOP[so][0] && r.soort === so, L + ': leeg opent de soort uit het plan: ' + r.h1 + ' / ' + r.soort);
    ok((await p.evaluate(() => document.querySelector('#vb-start span').innerText)).includes(so === 'project' ? 'Projectopdracht' : so === 'proces' ? 'Processtroom' : 'Impactanalyse'), L + ': de starttekst wijst naar een tool van deze soort');
    await p.click('#example'); await p.waitForTimeout(2200); r = await lees(p);
    ok(r.kop === KOP[so][1], L + ': kop van de nota: ' + r.kop);
    ok(JSON.stringify(r.delen) === JSON.stringify(DELEN[so]), L + ': de delen in de volgorde van de soort: ' + JSON.stringify(r.delen));
    ok(/Alle tools hebben iets/.test(r.mis), L + ': in het voorbeeld ontbreekt niets');
    ok(!r.breed, L + ': niets breder dan het scherm');
    if (so === 'verandering') ok(r.uit.includes('Sponsorschap') && r.uit.includes('Wie vraagt extra aandacht'), L + ': Sponsorschap en betrokkenen staan standaard uit de nota: ' + r.uit);
    const t = await p.evaluate(() => alsTekst());
    const kopjes = DELEN[so].filter(x => !r.uit.includes(x)), pos = kopjes.map(x => t.indexOf('\n' + x + '\n'));
    ok(pos.every((x, i) => x > 0 && (!i || x > pos[i - 1])), L + ': de tekst volgt dezelfde delen en volgorde: ' + JSON.stringify(pos));
    if (so === 'proces') ok(/Een premieaanvraag behandelen: 6 stappen/.test(t) && /Nagegaan, dit is een oorzaak:\n- het formulier zegt niet welke bijlagen nodig zijn/.test(t) && /Waar het om draait: Snelle beslissing/.test(t), L + ': de tekst bevat stroom, visgraat en systeemkaart');
    if (so === 'verandering') ok(/^Digitaal premieloket voor renovatie\nNota voor de sponsor, .*\nEen premie vraag je voortaan online aan, van aanvraag tot beslissing\.\nSponsor: Els Peeters, afdelingshoofd Wonen\n/.test(t) && /Overgang, inspanning groot/.test(t) && /- Dossierbeheerders: dominant: kunnen/.test(t) && !/Steun: stevig/.test(t), L + ': de tekst bevat de kop, het profiel, de weerstand, en geen sponsoroordeel zolang het uit staat');
    ok(!p._e.length, L + ': geen scriptfouten ' + p._e.join(' | '));
    await c.close();
  }
  // 2. Van soort wisselen: de vraag hoort bij de soort
  { const [c, p] = await nieuw(1366, 860);
    await p.goto(BASE + '/dossier/', { waitUntil: 'load' }); await p.waitForTimeout(900);
    await p.click('#begin-btn').catch(() => {}); await p.waitForTimeout(300);
    await p.fill('#vraag', 'Vraag aan de stuurgroep'); await p.waitForTimeout(300);
    await p.selectOption('#soort', 'proces'); await p.waitForTimeout(500); let r = await lees(p);
    ok(r.h1 === 'Procesdossier' && r.vraag === '' && r.delen[0] === 'Wat vragen we aan de proceseigenaar?', 'wisselen: een procesnota met een eigen, lege vraag');
    await p.fill('#vraag', 'Vraag aan de proceseigenaar'); await p.waitForTimeout(300);
    await p.selectOption('#soort', 'project'); await p.waitForTimeout(500); r = await lees(p); ok(r.vraag === 'Vraag aan de stuurgroep', 'wisselen: terug naar project brengt de vraag van de stuurgroep terug');
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(900); r = await lees(p); ok(r.soort === 'project' && r.vraag === 'Vraag aan de stuurgroep', 'na herladen: dezelfde soort en vraag');
    await p.selectOption('#soort', 'proces'); await p.waitForTimeout(500); r = await lees(p); ok(r.vraag === 'Vraag aan de proceseigenaar', 'de vraag van de proceseigenaar bleef bewaard');
    await p.goto(BASE + '/dossier/?soort=verandering', { waitUntil: 'load' }); await p.waitForTimeout(900); r = await lees(p); ok(r.soort === 'verandering' && r.vraag === '', 'uit het veranderplan geopend: de veranderingsnota');
    ok(!p._e.length, 'wisselen: geen scriptfouten ' + p._e.join(' | ')); await c.close(); }
  // 3. Echte gegevens: alleen het eigen project, ontsnapt, tekeningen als afbeelding
  { const [c, p] = await nieuw(1366, 860);
    await p.goto(BASE + '/dossier/', { waitUntil: 'load' }); await p.waitForTimeout(500);
    await p.evaluate(() => {
      const X = '<img src=x onerror="window.__xss=1">';
      localStorage.setItem('oc.project', JSON.stringify({ name:'Proefproces', since:Date.now() }));
      localStorage.setItem('oc.share.weerstand', JSON.stringify({ id:'weerstand', lists:[{ name:'Doelgroepen', project:'Proefproces', items:[{ type:'betrokkene', text:'Team A ' + X, note:'dominant: willen' }] }, { name:'Doelgroepen', project:'Ander project', items:[{ type:'betrokkene', text:'Team van elders' }] }] }));
      localStorage.setItem('oc.share.stroom', JSON.stringify({ id:'stroom', lists:[{ name:'Mijn stroom', project:'Proefproces', items:[{ type:'taak', text:'Stap een' }, { type:'betrokkene', text:'Loket' }] }] }));
      localStorage.setItem('oc.beeld.stroom', JSON.stringify({ tool:'stroom', lists:[{ name:'Mijn stroom', svg:'<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>window.__xss=2</script><rect width="10" height="10"/></svg>' }] }));
      localStorage.setItem('oc.share.visgraat', JSON.stringify({ id:'visgraat', lists:[{ name:'V', project:'Proefproces', items:[{ type:'taak', text:'Nagaan of dit klopt: oorzaak ' + X, note:'waarschijnlijke oorzaak' }] }] }));
      localStorage.setItem('oc.beeld.visgraat', JSON.stringify({ tool:'visgraat', lists:[{ name:'V', svg:'<div>geen svg</div>' }] }));
    });
    await p.goto(BASE + '/dossier/?soort=verandering', { waitUntil: 'load' }); await p.waitForTimeout(1200);
    let r = await p.evaluate(() => ({ weer: (document.querySelector('#b-weerstand') || {}).innerText || '', xss: window.__xss || 0, mis: document.querySelector('#ontbreekt').innerText }));
    ok(/Team A <img src=x/.test(r.weer) && /dominant: willen/.test(r.weer) && !/Team van elders/.test(r.weer), 'echte gegevens: Weerstand toont het eigen project, ontsnapt, niet dat van een ander project');
    ok(/Impactanalyse/.test(r.mis) && !/Processtroom/.test(r.mis), 'echte gegevens: Nog niet ingevuld noemt alleen tools van deze soort');
    await p.selectOption('#soort', 'proces'); await p.waitForTimeout(800);
    r = await p.evaluate(() => ({ nu: (document.querySelector('#b-nu') || {}).innerText || '', img: [...document.querySelectorAll('#b-nu img.nota-beeld')].map(i => i.src.slice(0, 30)), vgImg: document.querySelectorAll('#b-oorzaak img').length, oorz: (document.querySelector('#b-oorzaak') || {}).innerText || '', xss: window.__xss || 0 }));
    ok(r.img.length === 1 && r.img[0].startsWith('data:image/svg+xml'), 'echte gegevens: de tekening van de Processtroom staat er als afbeelding: ' + JSON.stringify(r.img));
    ok(r.vgImg === 0, 'een tekening die geen svg is, blijft weg');
    ok(/oorzaak <img src=x/.test(r.oorz), 'echte gegevens: Visgraat ontsnapt');
    await p.waitForTimeout(500); ok(!(await p.evaluate(() => window.__xss || 0)), 'geen enkel script uit de gegevens liep');
    ok(!p._e.length, 'echte gegevens: geen scriptfouten ' + p._e.join(' | ')); await c.close(); }
  // 4. Tegenspraak
  for (const [naam, w, h] of [['gsm', 390, 844], ['laptop', 1366, 860]]) for (const so of ['project', 'verandering']) {
    const L = 'tegenspraak ' + so + ' ' + naam, [c, p] = await nieuw(w, h);
    await p.goto(BASE + '/dossier/?soort=' + so, { waitUntil: 'load' }); await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelector('#teg-open').click()); await p.waitForTimeout(300);   // de kaart staat nog verborgen achter het startscherm
    ok(!(await p.evaluate(() => document.querySelector('#teg-dlg').open)) && /nog leeg/.test(await p.evaluate(() => document.querySelector('#toast').textContent)), L + ': met een lege nota opent er niets, de app zegt waarom');
    await p.click('#example'); await p.waitForTimeout(2200); await p.evaluate(() => document.querySelector('#teg').scrollIntoView({ block: 'center' }));
    const kaart = await p.evaluate(() => { const k = document.querySelector('#teg'), m = document.querySelector('#ontbreekt'), d = document.querySelector('#exp-t, #deel-t').closest('section'); return { na: !!(m.compareDocumentPosition(k) & 4), voor: !!(k.compareDocumentPosition(d) & 4), knop: document.querySelector('#teg-open').getBoundingClientRect().height >= 44 }; });
    ok(kaart.na && kaart.voor && kaart.knop, L + ': de kaart staat tussen Nog niet ingevuld en Delen: ' + JSON.stringify(kaart));
    await p.click('#teg-open'); await p.waitForTimeout(400); await p.click('#teg-go'); await p.waitForTimeout(300);   // v17.97: stap 1 is de context, Verder toont de tekst
    let r = await p.evaluate(() => ({ open: document.querySelector('#teg-dlg').open, chips: [...document.querySelectorAll('.teg-chips li')].map(l => l.innerText.replace(/\s+/g, ' ').trim()), tekst: tegTekst, voet: document.querySelector('#teg-go').getBoundingClientRect().bottom <= innerHeight + 1, breed: document.querySelector('#teg-dlg').scrollWidth > document.querySelector('#teg-dlg').clientWidth + 1 }));
    ok(r.open && r.voet && !r.breed, L + ': het naleesvenster staat open, Kopieer in beeld');
    ok(r.tekst.startsWith('Wie je bent') && r.tekst.includes(so === 'project' ? 'waar doel, planning en budget elkaar tegenspreken' : 'welke weerstand ik niet zie'), L + ': de vraag hoort bij de soort');
    ok(!/Els Peeters|Tom Claes|\bSara\b/.test(r.tekst) && r.chips.some(x => /Els Peeters/.test(x)), L + ': gekende namen zijn rollen geworden: ' + JSON.stringify(r.chips));
    ok(!/collega 2/.test(r.tekst) || /collega 1/.test(r.tekst), L + ': de nummers beginnen bij 1');
    ok(/Dienst ICT|Diensthoofd/.test(r.tekst), L + ': een dienst of functie blijft staan');
    await p.click('#teg-go'); await p.waitForTimeout(400);
    const kl = await p.evaluate(async () => ({ klaar: !document.querySelector('#teg-ok').hidden, bord: await navigator.clipboard.readText() }));
    ok(kl.klaar && kl.bord === r.tekst, L + ': Kopieer zet precies die tekst op het klembord en zegt Gekopieerd');
    await p.click('#teg-links'); await p.waitForTimeout(200); ok(!(await p.evaluate(() => document.querySelector('#teg-dlg').open)), L + ': Klaar sluit het venster');
    await p.uncheck('#teg-namen'); await p.click('#teg-open'); await p.waitForTimeout(300); await p.click('#teg-go'); await p.waitForTimeout(300);
    r = await p.evaluate(() => ({ tekst: tegTekst, chips: document.querySelectorAll('.teg-chips li').length }));
    ok(/Els Peeters/.test(r.tekst) && !r.chips, L + ': zonder vinkje blijven de namen staan');
    await p.keyboard.press('Escape'); await p.waitForTimeout(200); ok(!(await p.evaluate(() => document.querySelector('#teg-dlg').open)), L + ': Esc sluit het venster');
    ok(!p._e.length, L + ': geen scriptfouten ' + p._e.join(' | ')); await c.close();
  }
  // 5. In de app: de stap in de plannen en de kaart rond
  { const [c, p] = await nieuw(1366, 860);
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(900);
    const st = await p.evaluate(() => ['proces', 'verandering', 'project'].map(id => { const S = trajectStappen(id); const i = S.findIndex(s => s.t.id === 'dossier'); return [id, i >= 0, S[i] && S[i].t.title, S[i] && S[i].t.zoek, S[i + 1] && S[i + 1].t.id]; }));
    ok(JSON.stringify(st) === JSON.stringify([['proces', true, 'Procesdossier', '?soort=proces', 'retro'], ['verandering', true, 'Veranderdossier', '?soort=verandering', 'retro'], ['project', true, 'Projectdossier', '?soort=project', 'retro']]), 'app: het dossier is een stap in de drie plannen, vlak voor de Retro: ' + JSON.stringify(st));
    await p.evaluate(() => { projOpslaan('Rond proces'); const S = stepsOf('proces'); ocVolgPlan('proces', S[0].t.id); }); await p.waitForTimeout(1200);
    await p.evaluate(() => { showHome(); planRondZet('proces'); renderPaths(); if (typeof renderStart === 'function') renderStart(); }); await p.waitForTimeout(600);
    const k = await p.evaluate(() => { const t = document.querySelector('#stiles .stile[data-start="proces"]'); return t ? { id: t.dataset.id, zoek: t.dataset.zoek, tekst: t.innerText.replace(/\s+/g, ' ') } : null; });
    ok(k && k.id === 'dossier' && k.zoek === '?soort=proces' && /Procesdossier/.test(k.tekst) && /rond/.test(k.tekst), 'app: een rond procesplan toont het Procesdossier: ' + JSON.stringify(k));
    await p.click('#stiles .stile[data-start="proces"]'); await p.waitForTimeout(2500);
    const fr = p.frames().find(f => /\/dossier\//.test(f.url()));
    ok(fr && /soort=proces/.test(fr.url()) && (await fr.evaluate(() => document.querySelector('h1.title').textContent.replace(/­/g, ''))) === 'Procesdossier', 'app: een tik opent het Procesdossier');
    ok(!p._e.length, 'app: geen scriptfouten ' + p._e.join(' | ')); await c.close(); }
  await b.close(); console.log(`dossier-per-soort-17-97: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
