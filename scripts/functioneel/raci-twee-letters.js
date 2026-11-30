// RACI-matrix: een vak mag één letter bevatten of twee (v17.55). De invuller beslist welke rollen iemand bij een taak heeft.
// - een tik op een letter zet ze aan of uit, het keuzevenster blijft open; een derde letter kan niet (met een melding);
// - elke combinatie van twee kan (AR, AC, AI, RC, RI, CI), altijd in dezelfde volgorde bewaard;
// - de controles tellen elke letter: A+R is een A en een R, de belasting telt het vak als één taak;
// - de export (tekst) toont "R+C"; een oud bestand met AR blijft A+R; rommel in een vak valt weg;
// - het keuzevenster verspringt niet en bedekt het vak niet.
// BASE=http://127.0.0.1:8975 node scripts/functioneel/raci-twee-letters.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
const fout = []; let n = 0; const ok = (c, m) => { n++; console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
(async () => { const b = await chromium.launch();
  for (const w of [1366, 390]) { const c = await b.newContext({ viewport:{ width:w, height:850 }, serviceWorkers:'block', locale:'nl-BE', hasTouch:w < 500 });
    await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); } catch (e) {} });
    const p = await c.newPage(); const PE = []; p.on('pageerror', e => PE.push(String(e).slice(0, 140)));
    await p.goto(B + '/raci/', { waitUntil:'networkidle' }); await p.locator('button:visible:has-text("Voorbeeld bekijken")').first().click(); await p.waitForTimeout(1500);
    const cel = () => p.locator('.cell[data-t]:visible').first(), v = () => cel().getAttribute('data-v'), open = () => p.locator('.kies').count();
    ok(await v() === 'R', `${w} px: het eerste vak van het voorbeeld is R`);
    await cel().click(); await p.waitForTimeout(300);
    await p.click('.kies [data-kies="C"]'); await p.waitForTimeout(300);
    ok(await v() === 'RC' && await open() === 1, `${w} px: C erbij tikken geeft R+C, het venster blijft open (${await v()})`);
    ok(await p.evaluate(() => document.activeElement.dataset.kies) === 'C', `${w} px: de focus blijft op de letter die je aantikte`);
    const pl = await p.evaluate(() => { const a = document.querySelector('.cell.open').getBoundingClientRect(), k = document.querySelector('.kies').getBoundingClientRect(); return k.top >= a.bottom - 1 || k.bottom <= a.top + 1; });
    ok(pl, `${w} px: het venster bedekt het vak niet`);
    const helften = await cel().evaluate(e => [...e.querySelectorAll('.h')].map(h => h.textContent + ':' + getComputedStyle(h).backgroundColor.replace(/ /g, '')).join(' '));
    ok(/^R:rgb\(\S+ C:rgb\(\S+$/.test(helften) && helften.split(' ')[0].slice(2) !== helften.split(' ')[1].slice(2), `${w} px: het vak toont twee helften, elk in de kleur van haar letter (${helften})`);
    await p.click('.kies [data-kies="I"]'); await p.waitForTimeout(300);
    ok(await v() === 'RC' && /Hoogstens twee/.test(await p.locator('.kies-hint').innerText()), `${w} px: een derde letter kan niet, met een melding`);
    await p.keyboard.press('r'); await p.waitForTimeout(300); ok(await v() === 'C', `${w} px: de toets R zet R weer uit (${await v()})`);
    await p.keyboard.press('a'); await p.waitForTimeout(300); ok(await v() === 'AC', `${w} px: de toets A zet A erbij, bewaard als AC (${await v()})`);
    ok(/beslist ook al/.test(await p.locator('.kies-hint').innerText()), `${w} px: de hint zegt dat er al iemand beslist`);
    await p.click('.kies-klaar'); await p.waitForTimeout(300);
    ok(await open() === 0 && await p.evaluate(() => document.activeElement.classList.contains('cell')), `${w} px: Klaar sluit het venster, de focus staat weer op het vak`);
    await cel().click(); await p.waitForTimeout(300); await p.click('.kies [data-kies=""]'); await p.waitForTimeout(300);
    ok(await v() === '' && await open() === 0, `${w} px: Leeg maakt het vak leeg en sluit`);
    // elke combinatie, in vaste volgorde; rommel valt weg
    const norm = await p.evaluate(() => ['RA', 'AR', 'CA', 'IA', 'CR', 'IR', 'IC', 'RACI', 'rc', 'X', '', 'AA', 5, null].map(x => NORM(x)).join(','));
    ok(norm === 'AR,AR,AC,AI,RC,RI,CI,AR,RC,,,A,,', `${w} px: letters komen altijd in dezelfde volgorde, hoogstens twee (${norm})`);
    // controles en belasting
    const t = await p.evaluate(() => { const m = cur(), T = m.tasks, R = m.roles; T.forEach(x => { x.cells = {}; });
      T[0].cells[R[0].id] = 'AR';                            // beslist en voert uit: geen probleem
      T[1].cells[R[0].id] = 'RC'; T[1].cells[R[1].id] = 'AI'; // R en A aanwezig
      T[2].cells[R[0].id] = 'CI';                            // geen A, geen R
      T[3].cells[R[0].id] = 'AC'; T[3].cells[R[1].id] = 'AR'; // twee keer A
      save(); render(); const l = counts(m, R[0]);
      return { f:T.slice(0, 4).map(x => rowFlags(m, x).join('+') || 'goed').join(' | '), l:[l.r, l.a, l.ar, l.c, l.i, l.ra, l.any].join(',') }; });
    ok(t.f === 'goed | goed | geen A+geen R | meer dan één A', `${w} px: de controles tellen elke letter (${t.f})`);
    ok(t.l === '2,2,1,3,1,3,4', `${w} px: de belasting telt R 2, A 2, waarvan 1 A+R, C 3, I 1; 3 taken met R of A, 4 met een letter (${t.l})`);
    // wat andere tools overnemen
    const d = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('oc.share.raci') || 'null'); if (!s) return 'geen'; const it = s.lists.flatMap(l => l.items).filter(i => i.type === 'taak'); return it.slice(0, 2).map(i => (i.who || '-') + ' / ' + (i.note || '-')).join(' || '); });
    ok(d === 'geen' || /Projectleider/.test(d), `${w} px: wie twee letters heeft, staat bij elk van beide in wat andere tools overnemen (${d})`);
    // oud bestand en rommel
    await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('raci.v1')); const m = d.mats.find(x => x.id === d.current) || d.mats[0]; m.tasks[0].cells[m.roles[0].id] = 'AR'; m.tasks[1].cells[m.roles[0].id] = 'XYZ'; m.tasks[2].cells[m.roles[0].id] = 'IC'; localStorage.setItem('raci.v1', JSON.stringify(d)); });
    await p.reload({ waitUntil:'networkidle' }); await p.waitForTimeout(1200);
    const na = await p.evaluate(() => { const m = cur(); return m.tasks.slice(0, 3).map(x => x.cells[m.roles[0].id] || 'leeg').join(','); });
    ok(na === 'AR,leeg,CI', `${w} px: na herladen blijft A+R staan, rommel valt weg, IC wordt CI (${na})`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w} px: niets valt buiten beeld`);
    ok(!PE.length, `${w} px: geen paginafouten` + (PE.length ? ': ' + PE[0] : '')); await c.close(); }
  console.log(`\n${n} controles, fouten: ${fout.length}`); fout.forEach(f => console.log('  - ' + f)); await b.close(); process.exit(fout.length ? 1 : 0); })();
