// v17.97: Laat je dossier tegenspreken als briefing, in twee stappen.
// - Stap 1 "Wat de AI niet weet": wat vastligt, wat er rond speelt, je eigen twijfel. Alles mag leeg; bewaard per dossier en per soort, nooit in de nota.
// - Stap 2 "Lees na": wie de AI is (lezer van de soort), voor wie de nota is, wat je vraagt, wat niet in de nota staat, wat je terug wilt, wat ze nakijkt voor ze antwoordt, dan de nota. Na Kopieer: het sterkste model dat je mag gebruiken.
// - Je twijfel gaat apart mee, pas na het antwoord ("Kopieer je twijfel"); zonder twijfel is er geen tweede knop.
// - Gekende namen worden ook in de vakjes rollen; tekst is ontsnapt; een kopie van het dossier houdt de context, niet de twijfel.
// - Op gsm, iPad en laptop: knoppen in beeld, niets breder dan het scherm, vakjes met 16px tekst (geen zoom op iPhone).
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
const VB = {
  project:{ vast:'Het nieuwe reglement gaat in op 1 september.', rol:'kritisch lid van de stuurgroep', focus:'waar doel, planning en budget elkaar tegenspreken', twijfel:'vier weken uitloop', rond:'je project' },
  proces:{ vast:'Het reglement van de premie verandert dit jaar niet.', rol:'de proceseigenaar', focus:'of ik de echte oorzaak aanpak of een gevolg ervan', twijfel:'bijlagen na te kijken', rond:'je procesverbetering' },
  verandering:{ vast:'Het loket moet open in september.', rol:'de sponsor van deze verandering', focus:'welke weerstand ik niet zie', twijfel:'baliemedewerkers te laat', rond:'je verandering' } };

(async () => {
  const b = await chromium.launch();
  const nieuw = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); await c.grantPermissions(['clipboard-read', 'clipboard-write']);
    await c.addInitScript(() => { try { if (!localStorage.getItem('oc-app.welkom-weg')) localStorage.setItem('oc-app.welkom-weg', 'true'); } catch {} }); const p = await c.newPage(); p._e = []; p.on('pageerror', e => p._e.push(String(e))); return [c, p]; };
  const staat = p => p.evaluate(() => {
    const d = document.querySelector('#teg-dlg'), go = document.querySelector('#teg-go'), li = document.querySelector('#teg-links'), ok = document.querySelector('#teg-ok');
    const r = el => el.getBoundingClientRect();
    return { open: d.open, h: document.querySelector('#teg-h').textContent, stap: (document.querySelector('.teg-stap') || {}).textContent || '',
      go: go.textContent, goZicht: r(go).bottom <= innerHeight + 1 && r(go).height >= 44, links: li.hidden ? '' : li.textContent, ok: ok.hidden ? '' : ok.textContent,
      velden: [...document.querySelectorAll('#teg-in textarea')].map(t => ({ f: t.dataset.veld, v: t.value, fs: parseFloat(getComputedStyle(t).fontSize), lab: (document.querySelector(`label[for="${t.id}"]`) || {}).textContent })),
      breed: d.scrollWidth > d.clientWidth + 1 || document.querySelector('#teg-in').scrollWidth > document.querySelector('#teg-in').clientWidth + 1,
      later: (document.querySelector('.teg-later') || {}).innerText || '', tekst: tegTekst, twijfel: tegTwijfel };
  });
  const open = async p => { await p.evaluate(() => document.querySelector('#teg').scrollIntoView({ block: 'center' })); await p.click('#teg-open'); await p.waitForTimeout(350); };

  // 1. De volledige weg met het voorbeeld, in de drie soorten, op gsm, iPad en laptop
  for (const [naam, w, h, soorten] of [['gsm', 390, 844, ['project', 'proces', 'verandering']], ['ipad', 820, 1180, ['verandering']], ['laptop', 1366, 860, ['project']]]) for (const so of soorten) {
    const L = so + ' ' + naam, v = VB[so], [c, p] = await nieuw(w, h);
    await p.goto(BASE + '/dossier/?soort=' + so, { waitUntil: 'load' }); await p.waitForTimeout(800);
    await p.click('#example'); await p.waitForTimeout(2000); await open(p);
    let s = await staat(p);
    ok(s.open && s.h === 'Laat je dossier tegenspreken' && /Stap 1 van 2/.test(s.stap), L + ': de knop opent stap 1: ' + s.h + ' / ' + s.stap);
    ok(s.velden.length === 3 && s.velden[0].v.startsWith(v.vast) && s.velden[2].v.includes(v.twijfel), L + ': de drie vakjes tonen de context van het voorbeeld: ' + JSON.stringify(s.velden.map(x => x.v.slice(0, 30))));
    ok(s.velden[1].lab === 'Wat speelt er rond ' + v.rond + '?', L + ': de tweede vraag past bij de soort: ' + s.velden[1].lab);
    ok(s.velden.every(x => x.fs >= 16), L + ': de vakjes hebben minstens 16px tekst');
    ok(s.go === 'Verder' && !s.links && s.goZicht && !s.ok, L + ': stap 1 heeft één knop Verder, in beeld');
    ok(!s.breed, L + ': stap 1 is niet breder dan het venster');
    await p.click('#teg-go'); await p.waitForTimeout(300); s = await staat(p);
    ok(s.h === 'Lees na voor je kopieert' && /Stap 2 van 2/.test(s.stap) && s.go === 'Kopieer' && s.links === 'Terug' && s.goZicht, L + ': Verder toont stap 2 met Terug en Kopieer');
    ok(s.tekst.startsWith('Wie je bent\nLees mee als ') && s.tekst.includes(v.rol), L + ': de AI krijgt de rol van de lezer van deze soort');
    ok(s.tekst.includes('Dit ligt vast, stel het niet in vraag: ' + v.vast) && s.tekst.includes('Dit speelt er rond: '), L + ': wat vastligt en wat er speelt, staat in de briefing');
    ok(s.tekst.includes('Stel me dan eerst hoogstens drie vragen') && s.tekst.includes('hoogstens vijf bezwaren') && s.tekst.includes('- ' + v.focus), L + ': de briefing zegt wat je terug wilt, met de aandachtspunten van de soort');
    ok(s.tekst.includes('Ik leg deze nota binnenkort voor aan ' + { project:'de stuurgroep', proces:'de proceseigenaar', verandering:'de sponsor' }[so] + '. Help me ze sterker te maken voor dat gesprek.'), L + ': de briefing zegt waarom: voor wie de nota is');
    ok(s.tekst.includes('Kijk voor je antwoordt na of elk bezwaar echt in de nota staat. Zeg het als iets een aanname is.'), L + ': de AI kijkt na voor ze antwoordt');
    ok(/\n\nDe nota\n/.test(s.tekst) && s.tekst.indexOf('De nota\n') > s.tekst.indexOf('Wat ik terug wil'), L + ': de nota komt na de briefing');
    ok(!s.tekst.includes(v.twijfel) && s.later.includes(v.twijfel) && /Daarna apart/.test(s.later), L + ': je twijfel zit niet in de eerste tekst, wel apart eronder');
    ok(!/Wie je bent|Wat ik je vraag|vastligt|Dit ligt vast/.test(await p.evaluate(() => document.querySelector('#nota').innerText)), L + ': de context komt niet in de nota zelf');
    ok(!s.breed, L + ': stap 2 is niet breder dan het venster');
    await p.click('#teg-go'); await p.waitForTimeout(300); s = await staat(p);
    let bord = await p.evaluate(() => navigator.clipboard.readText());
    ok(bord === s.tekst && /Gekopieerd/.test(s.ok) && /Kopieer daarna je twijfel/.test(s.ok) && /sterkste model/.test(s.ok), L + ': Kopieer zet de briefing op het klembord en wijst naar je twijfel');
    ok(s.go === 'Kopieer je twijfel' && s.links === 'Klaar' && s.goZicht, L + ': daarna: Kopieer je twijfel, of Klaar');
    await p.click('#teg-go'); await p.waitForTimeout(300); s = await staat(p); bord = await p.evaluate(() => navigator.clipboard.readText());
    ok(bord === s.twijfel && bord.startsWith('Nu mijn eigen twijfel.') && bord.includes(v.twijfel) && /Klopt die, of zit het probleem elders\?/.test(bord), L + ': Kopieer je twijfel zet alleen je twijfel op het klembord');
    ok(/Jij beslist, niet de AI/.test(s.ok) && s.go === 'Klaar' && !s.links, L + ': tot slot: jij beslist, en één knop Klaar');
    await p.click('#teg-go'); await p.waitForTimeout(250);
    ok(await p.evaluate(() => !document.querySelector('#teg-dlg').open && document.activeElement === document.querySelector('#teg-open')), L + ': Klaar sluit, de focus staat terug op de knop');
    ok(!p._e.length, L + ': geen scriptfouten ' + p._e.join(' | ')); await c.close();
  }

  // 2. Zelf invullen: bewaard per soort, Terug, leeg laten, namen, ontsnappen, geen vraag, kopie
  { const L = 'invullen gsm', [c, p] = await nieuw(390, 844);
    await p.goto(BASE + '/dossier/?soort=verandering', { waitUntil: 'load' }); await p.waitForTimeout(800);
    await p.click('#example'); await p.waitForTimeout(2000); await open(p);
    await p.fill('#teg-vast', 'De startdatum ligt vast.');
    await p.fill('#teg-rond', 'Els Peeters vindt het tempo te hoog.');
    await p.fill('#teg-twijfel', 'Mijn twijfel <img src=x onerror="window.__x=1">');
    await p.click('#teg-go'); await p.waitForTimeout(300); let s = await staat(p);
    ok(s.tekst.includes('Dit speelt er rond: de sponsor vindt het tempo te hoog.') && !/Els Peeters/.test(s.tekst), L + ': een gekende naam in een vakje wordt ook een rol');
    ok(s.later.includes('<img src=x') && !(await p.evaluate(() => window.__x)), L + ': wat je typt, is ontsnapt');
    await p.click('#teg-links'); await p.waitForTimeout(300); s = await staat(p);
    ok(/Stap 1/.test(s.stap) && s.velden[0].v === 'De startdatum ligt vast.' && s.velden[1].v.startsWith('Els Peeters'), L + ': Terug toont stap 1 met wat je typte');
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !document.querySelector('#teg-dlg').open && document.activeElement === document.querySelector('#teg-open')), L + ': Esc sluit, de focus staat terug op de knop');
    ok(await p.evaluate(() => (localStorage.getItem('dossier.v1') || '').includes('De startdatum ligt vast.')), L + ': de context staat in de opslag van het dossier (dus ook in de reservekopie)');
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(900); await open(p); s = await staat(p);
    ok(s.velden[0].v === 'De startdatum ligt vast.', L + ': na herladen staat je context er nog');
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    await p.selectOption('#soort', 'proces'); await p.waitForTimeout(700); await open(p); s = await staat(p);
    ok(s.velden[0].v.startsWith('Het reglement van de premie') && s.velden[1].lab === 'Wat speelt er rond je procesverbetering?', L + ': een andere soort heeft zijn eigen context');
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    await p.selectOption('#soort', 'verandering'); await p.waitForTimeout(700); await open(p); s = await staat(p);
    ok(s.velden[0].v === 'De startdatum ligt vast.', L + ': terug naar verandering: je eigen context komt terug');
    // alles leeg: geen blok "Wat niet in de nota staat", geen tweede knop
    for (const f of ['vast', 'rond', 'twijfel']) await p.fill('#teg-' + f, '');
    await p.click('#teg-go'); await p.waitForTimeout(300); s = await staat(p);
    ok(!s.tekst.includes('Wat niet in de nota staat') && !s.later && !s.twijfel, L + ': leeg gelaten: geen contextblok en geen twijfel');
    await p.click('#teg-go'); await p.waitForTimeout(300); s = await staat(p);
    ok(/Jij beslist/.test(s.ok) && s.go === 'Klaar' && !s.links, L + ': zonder twijfel volgt meteen het slot, met één knop Klaar');
    await p.click('#teg-go'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !(cur().ctx || {}).verandering), L + ': lege vakjes laten niets achter in de opslag');
    // geen vraag in de nota
    await p.evaluate(() => { cur().vraag = ''; save(); render(); }); await p.waitForTimeout(300);
    await open(p); await p.click('#teg-go'); await p.waitForTimeout(300); s = await staat(p);
    ok(s.tekst.includes('De nota stelt nog geen vraag aan de sponsor. Zeg ook welke vraag erin hoort.'), L + ': zonder vraag vraagt de briefing er ook naar');
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    // een kopie van het dossier houdt wat vastligt en wat speelt, niet je twijfel
    await p.evaluate(() => { cur().ctx = { verandering:{ vast:'Vast A', rond:'Rond B', twijfel:'Twijfel C' } }; save(); dupliceer(); }); await p.waitForTimeout(300);
    const kc = await p.evaluate(() => cur().ctx);
    ok(kc && kc.verandering && kc.verandering.vast === 'Vast A' && kc.verandering.rond === 'Rond B' && !kc.verandering.twijfel, L + ': een kopie houdt de context zonder de twijfel: ' + JSON.stringify(kc));
    ok(!p._e.length, L + ': geen scriptfouten ' + p._e.join(' | ')); await c.close(); }

  // 3. Een bestand of opslag met rommel in de context breekt niets
  { const L = 'opslag', [c, p] = await nieuw(390, 844);
    await p.goto(BASE + '/dossier/', { waitUntil: 'load' });
    await p.evaluate(() => localStorage.setItem('dossier.v1', JSON.stringify({ current:'a', dossiers:[{ id:'a', name:'X', vraag:'Mag dit?', aan:{}, keuze:{}, ctx:{ project:{ vast:42, rond:'  ', twijfel:'x'.repeat(5000) }, onzin:{ vast:'y' }, proces:'z' } }] })));
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(900);
    const ctx = await p.evaluate(() => cur().ctx);
    ok(ctx && Object.keys(ctx).join() === 'project' && ctx.project.vast === '42' && !('rond' in ctx.project) && ctx.project.twijfel.length === 1000, L + ': alleen de drie vakjes van een echte soort blijven, als tekst en ingekort: ' + JSON.stringify(ctx).slice(0, 80));
    ok(!p._e.length, L + ': geen scriptfouten ' + p._e.join(' | ')); await c.close(); }

  await b.close(); console.log(`tegenspraak-context-17-97: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
