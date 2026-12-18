// Diagnose als lichte vorm van de Gap-analyse (v18.26): ?vorm=diagnose, zo geopend vanuit "Begeleid een verandering".
// Vier vragen op één kaart. Een draad met vier knopen toont hoe stevig de diagnose staat (een gevoel, een vaststelling, onderbouwd, getoetst):
// een eigen afspraak die alleen telt wat ingevuld is. Vanaf een vaststelling staat de diagnose als tekst klaar om te kopiëren.
// De antwoorden komen in de gewone analyse: de vraag, de huidige situatie van het eerste thema, twee bronnen van bewijs (Cijfers, Betrokkenen), het eerste waarom.
// Meer uitwerken opent de gewone Gap-analyse met alles erin, en daar staat een weg terug. De balk op een breed scherm zegt Diagnose.
// Regressie: zonder die vorm is de Gap-analyse onveranderd, ook in het projectplan; Borgen blijft op een breed scherm Meetplan heten.
// Veiligheid: tekst in de antwoorden wordt nooit als code uitgevoerd, ook niet in de tekst om te kopiëren.
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970), S = process.env.SHOTS || '';
const fout = []; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
const KWAAD = 'Wachttijd <img src=x onerror="window.__xss=1"> te lang';
(async () => { const b = await chromium.launch();
  for (const [naam, w, h, gsm] of [['gsm', 390, 844, true], ['ipad', 820, 1180, true], ['laptop', 1366, 900, false]]) {
    const c = await b.newContext({ viewport:{ width:w, height:h }, isMobile:gsm, hasTouch:gsm, serviceWorkers:'block' }); const p = await c.newPage(); const PE = []; p.on('pageerror', e => PE.push(String(e)));
    await p.addInitScript(() => { window.__xss = 0; });
    await p.goto(B + '/gap/?vorm=diagnose', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
    const stand = () => p.evaluate(() => ({ aan:document.querySelectorAll('#dg-draad i.aan').length, top:[...document.querySelectorAll('#dg-draad i')].findIndex(e => e.classList.contains('top')), woord:document.getElementById('dg-woord').textContent, hint:document.getElementById('dg-hint').textContent, kaart:!document.getElementById('dg-kaart').hidden, tekst:document.getElementById('dg-tekst').innerText }));
    let r = await p.evaluate(() => ({ kop:document.querySelector('h1.title').textContent, zicht:!document.getElementById('diag').hidden, velden:['dg-probleem', 'dg-zien', 'dg-bron', 'dg-wie', 'dg-waarom'].map(i => { const e = document.getElementById(i); return e.getClientRects().length && e.getBoundingClientRect().height >= 44; }),
      rest:['aside', 'gaps', 'add-gap', 'question', 'sigbar', 'empty', 'oc-tb'].filter(i => { const e = document.getElementById(i); return e && e.getClientRects().length; }), how:!!document.getElementById('how').getClientRects().length, terug:!document.getElementById('diag-terug').hidden }));
    ok(r.kop === 'Diagnose' && r.zicht && r.velden.every(Boolean), naam + ': de kop zegt Diagnose en de vier vragen (met de bron) staan er, elk veld minstens 44 px hoog');
    ok(!r.rest.length && r.how && !r.terug, naam + ': de rest van de Gap-analyse is weg, Hoe werkt dit? blijft (' + r.rest.join(',') + ')');
    r = await stand(); ok(r.aan === 0 && r.woord === 'Nog leeg' && !r.kaart, naam + ': leeg: geen knoop aan, "Nog leeg", nog geen tekst om te kopiëren');
    await p.fill('#dg-probleem', KWAAD); await p.waitForTimeout(150); r = await stand();
    ok(r.aan === 1 && r.top === 0 && r.woord === 'Een gevoel' && /nog geen bewijs/.test(r.hint) && !r.kaart, naam + ': alleen het probleem: één knoop, "Een gevoel"');
    await p.fill('#dg-wie', 'Het loket wel, de teamleiders niet'); await p.waitForTimeout(150); r = await stand();
    ok(r.aan === 1 && r.woord === 'Een gevoel', naam + ': wie het zo ziet zonder bewijs: het blijft een gevoel');
    await p.fill('#dg-zien', 'Een aanvraag duurt gemiddeld 21 werkdagen'); await p.waitForTimeout(150); r = await stand();
    ok(r.aan === 2 && r.woord === 'Een vaststelling' && r.kaart, naam + ': met een cijfer of voorbeeld: twee knopen, "Een vaststelling", de tekst verschijnt');
    await p.fill('#dg-bron', 'dossieropvolging 2026'); await p.waitForTimeout(150); r = await stand();
    ok(r.aan === 4 && r.top === 3 && r.woord === 'Getoetst' && /echt navroeg/.test(r.hint), naam + ': met bron en wie het zo ziet: vier knopen, "Getoetst", met het voorbehoud "als je het echt navroeg"');
    ok(/Probleem: Wachttijd <img/.test(r.tekst) && /Dat zien we aan: Een aanvraag duurt gemiddeld 21 werkdagen\. \(bron: dossieropvolging 2026\)/.test(r.tekst) && /Wie het zo ziet: Het loket wel, de teamleiders niet\./.test(r.tekst) && !/oorzaak/.test(r.tekst), naam + ': de tekst zet de antwoorden op een rij, zonder regel voor wat leeg bleef');
    await p.fill('#dg-wie', ''); await p.waitForTimeout(150); r = await stand(); ok(r.aan === 3 && r.woord === 'Onderbouwd', naam + ': zonder wie het zo ziet: drie knopen, "Onderbouwd"');
    await p.fill('#dg-wie', 'Het loket wel, de teamleiders niet'); await p.fill('#dg-waarom', 'Veel dossiers zijn onvolledig'); await p.waitForTimeout(200);
    const t = await p.evaluate(() => ocDiagnose.tekst());
    ok(/^Diagnose/.test(t) && /Vermoedelijke oorzaak: Veel dossiers zijn onvolledig\./.test(t) && /Stand: getoetst\.$/.test(t), naam + ': de tekst om te kopiëren eindigt met de stand');
    await p.locator('#dg-kopieer').scrollIntoViewIfNeeded(); await p.locator('#dg-kopieer').click(); await p.waitForTimeout(400);
    ok(/gekopieerd|lukt hier niet/i.test(await p.locator('#toast-text').innerText()), naam + ': Kopieer als tekst zegt wat er gebeurde');
    ok(await p.evaluate(() => window.__xss === 0 && !document.querySelector('img[src="x"]')), naam + ': tekst in een antwoord wordt nooit uitgevoerd');
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), naam + ': niets breder dan het scherm');
    if (S) { await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path:S + '/diagnose-licht-' + naam + '.png' }); }
    // de antwoorden staan in de gewone analyse
    r = await p.evaluate(() => { const a = cur(), g = a.gaps[0]; return { n:a.gaps.length, vraag:a.question, thema:g.theme, nu:g.asis.text, ev:g.evidence.map(e => e.type + ':' + e.note), waarom:g.whys[0] }; });
    ok(r.n === 1 && /Wachttijd/.test(r.vraag) && /Wachttijd/.test(r.thema) && /21 werkdagen/.test(r.nu) && r.ev.join('|') === 'data:dossieropvolging 2026|stakeholders:Het loket wel, de teamleiders niet' && /onvolledig/.test(r.waarom), naam + ': één thema met de huidige situatie, bewijs Cijfers en Betrokkenen, en het eerste waarom (' + r.ev.join(' | ') + ')');
    // blijft na herladen
    await p.reload({ waitUntil:'networkidle' }); await p.waitForTimeout(500); r = await stand();
    ok(r.aan === 4 && await p.inputValue('#dg-zien') === 'Een aanvraag duurt gemiddeld 21 werkdagen' && await p.inputValue('#dg-bron') === 'dossieropvolging 2026', naam + ': na herladen staan de antwoorden en de vier knopen er nog');
    ok(await p.evaluate(() => window.__xss === 0), naam + ': ook na herladen wordt niets uitgevoerd');
    // meer uitwerken, en terug
    await p.locator('#dg-meer').scrollIntoViewIfNeeded(); await Promise.all([p.waitForNavigation({ waitUntil:'networkidle' }), p.locator('#dg-meer').click()]); await p.waitForTimeout(600);
    r = await p.evaluate(() => ({ url:location.search, kop:document.querySelector('h1.title').textContent, diag:document.getElementById('diag').hidden, terug:!document.getElementById('diag-terug').hidden, vraag:document.getElementById('question').value, kaart:document.getElementById('gaps').innerText.replace(/\s+/g, ' '), xss:window.__xss }));
    ok(r.url === '' && r.kop === 'Gap-analyse' && r.diag, naam + ': Meer uitwerken opent de gewone Gap-analyse');
    ok(/Wachttijd/.test(r.vraag) && /Wachttijd/.test(r.kaart) && r.xss === 0, naam + ': met de vraag en het thema al ingevuld, en niets uitgevoerd');
    ok(r.terug, naam + ': daar staat de weg terug naar de vier vragen');
    await Promise.all([p.waitForNavigation({ waitUntil:'networkidle' }), p.locator('#diag-terug a').click()]); await p.waitForTimeout(500);
    ok(await p.evaluate(() => location.search === '?vorm=diagnose' && !document.getElementById('diag').hidden && document.getElementById('dg-woord').textContent === 'Getoetst'), naam + ': terug naar de vier vragen, alles staat er nog');
    ok(!PE.length, naam + ': geen fouten in de pagina ' + PE.join(' | ')); await c.close(); }
  // Regressie: de gewone Gap-analyse, zonder de vorm en zonder dat je ooit de Diagnose opende
  { const c = await b.newContext({ viewport:{ width:390, height:844 }, serviceWorkers:'block' }); const p = await c.newPage(); const PE = []; p.on('pageerror', e => PE.push(String(e)));
    await p.goto(B + '/gap/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({ kop:document.querySelector('h1.title').textContent, diag:document.getElementById('diag').hidden, terug:document.getElementById('diag-terug').hidden, leeg:!!document.getElementById('empty').getClientRects().length, types:document.getElementById('how-types').children.length, cls:document.body.classList.contains('diag-aan') }));
    ok(r.kop === 'Gap-analyse' && r.diag && r.terug && r.leeg && r.types === 5 && !r.cls && !PE.length, 'de gewone Gap-analyse is onveranderd: geen vier vragen, geen weg terug, het beginscherm en de vijf soorten bewijs staan er');
    await p.locator('#example').click(); await p.waitForTimeout(900);
    ok(await p.evaluate(() => cur().gaps.length >= 1 && !cur().gaps.some(g => g.dg)), 'het voorbeeld van de Gap-analyse is onveranderd: geen thema van de Diagnose');
    await c.close(); }
  // Het voorbeeld in de lichte vorm
  { const c = await b.newContext({ viewport:{ width:390, height:844 }, serviceWorkers:'block' }); const p = await c.newPage();
    await p.goto(B + '/gap/?vorm=diagnose', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
    ok(await p.locator('#dg-vb').isVisible(), 'leeg: Voorbeeld bekijken staat bij de vier vragen');
    await p.locator('#dg-vb').click(); await p.waitForTimeout(900);
    const r = await p.evaluate(() => ({ p:document.getElementById('dg-probleem').value, z:document.getElementById('dg-zien').value, b:document.getElementById('dg-bron').value, w:document.getElementById('dg-woord').textContent, vb:!!document.getElementById('vb-bar').getClientRects().length, knop:document.getElementById('dg-vb').hidden }));
    ok(/premieaanvraag/.test(r.p) && /21 werkdagen/.test(r.z) && /Dossieropvolging/.test(r.b) && r.w === 'Onderbouwd' && r.vb && r.knop, 'het voorbeeld vult de vragen: onderbouwd, want niemand zei nog wie het zo ziet (' + r.w + ')');
    await c.close(); }
  // In de app: de stap opent de lichte vorm, de balk zegt Diagnose; het projectplan opent de gewone tool; Borgen blijft Meetplan
  { const c = await b.newContext({ viewport:{ width:1366, height:900 }, serviceWorkers:'block' }); const p = await c.newPage(); const PE = []; p.on('pageerror', e => PE.push(String(e)));
    await p.addInitScript(() => localStorage.setItem('oc-app.welkom-weg', '1')); await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
    const st = await p.evaluate(() => ({ v:trajectStappen('verandering')[0].t, p:trajectStappen('project').find(s => s.t.id === 'gap').t, pr:trajectStappen('proces').find(s => s.t.id === 'gap').t }));
    ok(st.v.zoek === '?vorm=diagnose' && st.v.title === 'Diagnose' && !st.p.zoek && !st.pr.zoek && st.p.title === 'Gap-analyse', 'alleen in het veranderplan opent de stap de lichte vorm');
    await p.getByText('Begeleid een verandering').first().click(); await p.waitForTimeout(600);
    if (!(await p.locator('#pn-form').isVisible().catch(() => false))) { const k = p.locator('button:visible').filter({ hasText:/^\s*Begin/ }).first(); if (await k.count()) { await k.click(); await p.waitForTimeout(600); } }
    await p.fill('#pn-name', 'Nieuwe werkwijze'); await p.click('#pn-ok'); await p.waitForTimeout(5000);
    const fr = p.frames().find(f => f !== p.mainFrame() && /\/gap\//.test(f.url()));
    ok(!!fr && /vorm=diagnose/.test(fr.url()), 'de stap Diagnose opent de Gap-analyse in de lichte vorm (' + (fr && fr.url()) + ')');
    const balk = await p.evaluate(() => { const z = e => e && getComputedStyle(e).display !== 'none' ? e.textContent.trim() : ''; return { tool:z(document.querySelector('#pathbar .pb-toolnaam')), stap:z(document.querySelector('#pathbar .pb-stapnaam')), sub:(document.querySelector('#pathbar .pb-sub') || {}).innerText || '' }; });
    ok((balk.tool || balk.stap) === 'Diagnose' && !/Gap-analyse/.test(balk.tool + balk.sub), 'op een breed scherm zegt de balk Diagnose, nergens Gap-analyse (' + (balk.tool || balk.stap) + ')');
    ok(fr && await fr.evaluate(() => !document.getElementById('diag').hidden && !(document.documentElement.scrollWidth > innerWidth + 1)), 'in de app staan de vier vragen er, niet breder dan het vak');
    if (S) await p.screenshot({ path:S + '/diagnose-licht-app-laptop.png' });
    const borg = await p.evaluate(() => { const s = trajectStappen('verandering').find(x => x.t.id === 'meetplan'); return { t:s.t.title, eigen:!!s.t.eigenKop }; });
    ok(borg.t === 'Borgen' && !borg.eigen, 'Borgen houdt op een breed scherm de naam van de tool in de balk, zoals voordien');
    ok(!PE.length, 'in de app: geen fouten ' + PE.join(' | ')); await c.close(); }
  await b.close(); console.log(fout.length ? fout.length + ' FOUT' : 'alles ok'); process.exit(fout.length ? 1 : 0); })();
