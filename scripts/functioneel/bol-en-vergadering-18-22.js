// v18.22: (1) de bolletjes van een plan betekenen overal hetzelfde: open = niet begonnen, vol = begonnen, vol met rand = hier ben je.
//         (2) de vergaderkaart gaat meteen verder, zonder tussenvenster; "Nieuwe vergadering" staat op de kaart.
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8970';
let goed = 0, fout = 0; const ok = (v, t) => { if (v) goed++; else { fout++; console.log('  FOUT ' + t); } };
const frame = (p, id) => p.frames().find(x => x !== p.mainFrame() && new RegExp('/' + id + '/').test(x.url()));
(async () => { const b = await chromium.launch();
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['ipad', { width:820, height:1180 }], ['laptop', { width:1366, height:768 }]]) {
    const c = await b.newContext({ viewport:vp, serviceWorkers:'block', locale:'nl-BE' }); await c.addInitScript(() => localStorage.setItem('oc-app.welkom-weg', '1'));
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 140)));
    await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(700);
    // ---- 1. bolletjes: stap 1 begonnen, stap 2 overgeslagen, stap 3 je plek ----
    await p.evaluate(() => { zetProject('Loket <b>x</b>'); renderProject(); });
    await p.evaluate(() => ocVolgPlan('project', 'opdracht')); await p.waitForTimeout(2200);
    let f = frame(p, 'opdracht'); try { const bg = f.locator('.oc-begin:visible').first(); if (await bg.count()) await bg.click({ timeout:2500 }); const v = f.locator('#f-waarom'); await v.click({ timeout:4000 }); await v.fill('Aanvraag online'); await v.press('Tab'); } catch (e) { console.log('  (opdracht: ' + String(e).slice(0, 70) + ')'); }
    await p.waitForTimeout(700);
    await p.evaluate(() => ocVolgPlan('project', 'tijdlijn')); await p.waitForTimeout(2200);
    await p.evaluate(() => showHome()); await p.waitForTimeout(800);
    const stand = await p.evaluate(() => { const S = stepsOf('project'); S.forEach(s => s.done = klaarSinds('project', s, stapKlaar(s, lsKeys()))); return { done:S.map(s => s.done ? 1 : 0).join(''), nu:S.indexOf(plekIn('project', S)) }; });
    ok(stand.done.startsWith('10') && stand.nu === 2, w + ': uitgangspunt: stap 1 begonnen, stap 2 leeg, je plek is stap 3 (' + JSON.stringify(stand) + ')');
    const zie = s => p.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).map(e => e.className.trim()), s);
    const held = await zie('#stiles .stile.sh .sh-draad i');
    if (held.length) ok(held[0] === 'af' && held[1] === '' && held[2] === 'nu', w + ' Start: vol, open, hier (' + held.slice(0, 3).join('|') + ')');
    const rk = await zie('#rk .rk-draad li');
    if (rk.length) ok(rk[0] === 'af' && rk[1] === '' && rk[2] === 'nu', w + ' Start, rechtervak: vol, open, hier (' + rk.slice(0, 3).join('|') + ')');
    ok(held.length || rk.length, w + ': Start toont de draad van je plan');
    await p.evaluate(() => [...document.querySelectorAll('.tab')].find(x => /Projecten/.test(x.textContent)).click()); await p.waitForTimeout(2600);   // de vonk over de draad is dan uitgespeeld
    const pb = await p.evaluate(() => { const B = [...document.querySelectorAll('.path-bar')].find(e => e.getClientRects().length); if (!B) return null; return [...B.children].slice(0, 4).map(x => { const a = getComputedStyle(x, '::after'), l = getComputedStyle(x, '::before'); return { k:x.className.replace(/\s*stil\s*/, ' ').trim(), vol:!/255, 255, 255/.test(a.backgroundColor), groot:parseFloat(a.width) > 8, lijn:/gradient/.test(l.backgroundImage) }; }); });
    if (pb) { ok(pb[0].vol && !pb[0].groot && pb[0].lijn, w + ' Projecten: begonnen stap is vol, met groene draad (' + JSON.stringify(pb[0]) + ')');
      ok(!pb[1].vol && !pb[1].lijn, w + ' Projecten: overgeslagen stap is open, met grijze draad (' + JSON.stringify(pb[1]) + ')');
      ok(pb[2].vol && pb[2].groot && /here/.test(pb[2].k), w + ' Projecten: je plek is vol en groter (' + JSON.stringify(pb[2]) + ')');
      ok(!pb[3].vol, w + ' Projecten: wat nog komt is open'); }
    const tz = await zie('#tz .tz-st li');
    if (tz.length) ok(tz[0] === 'af' && tz[1] === '' && tz[2] === 'nu', w + ' Projecten, rechtervak: begonnen, open, hier (' + tz.slice(0, 3).join('|') + ')');
    ok(pb || tz.length, w + ': Projecten toont de draad van je plan');
    ok(!(await p.evaluate(() => !!document.querySelector('.oc-pk-naam b, #stiles b > b'))), w + ': veiligheid: een projectnaam met opmaak blijft tekst');
    // ---- 2. vergadering: meteen verder, Nieuwe vergadering op de kaart ----
    await p.evaluate(() => { markStarted('vergadering'); ocVolgPlan('vergadering', 'agenda'); }); await p.waitForTimeout(2200);
    f = frame(p, 'agenda'); try { await f.locator('#begin-btn').click({ timeout:2500 }); await f.fill('#add-t', 'Budget'); await f.locator('#add-t').press('Enter'); } catch (e) {}
    await p.waitForTimeout(600); await p.evaluate(() => ocVolgPlan('vergadering', 'check-in')); await p.waitForTimeout(1800);
    await p.evaluate(() => { showHome(); [...document.querySelectorAll('.tab')].find(x => /Start/.test(x.textContent)).click(); renderStart(); }); await p.waitForTimeout(800);
    const wijs = async () => { const t = p.locator('#stiles .stile[data-start="vergadering"]:visible').first(); if (await p.locator('#rk:visible').count() && await t.count()) { await t.hover(); await p.waitForTimeout(400); } }; await wijs();   // breed scherm: wijs de vergadering aan, dan toont het rechtervak haar stappen
    ok(!(await p.evaluate(() => !!document.getElementById('vg-verder'))), w + ': het venster "Verder, of een nieuwe vergadering?" bestaat niet meer');
    const nk = p.locator('[data-plan-opnieuw]:visible').first(); const m = await nk.boundingBox().catch(() => null);
    ok(m && m.height >= 44 && m.x >= 0 && m.x + m.width <= vp.width, w + ': Nieuwe vergadering staat op Start, groot genoeg voor een vinger');
    if (w === 'gsm') { const o = await p.evaluate(() => { const r = e => e.getBoundingClientRect(), a = r(document.querySelector('#stiles .sh-nieuw')), g = r(document.querySelector('#stiles .sh .sh-knop')), k = document.querySelector('#stiles .sh-alle'), kr = k ? r(k) : null, kaart = r(document.querySelector('#stiles .stile.sh')); return { vrij:a.top >= g.bottom - 1, naast:!kr || a.right <= kr.left + 1, binnen:a.bottom <= kaart.bottom + 1 }; });
      ok(o.vrij && o.naast && o.binnen, w + ': de knop ligt onder Ga verder, naast Kort plan, binnen de kaart (' + JSON.stringify(o) + ')'); }
    const ga = (await p.locator('#rk .rk-go:visible').count()) ? p.locator('#rk .rk-go:visible').first() : p.locator('#stiles .stile.sh[data-start="vergadering"]').first();
    await ga.click(); await p.waitForTimeout(1800);
    const na = await p.evaluate(() => ({ dlg:!document.getElementById('vg-dlg').hidden, open:typeof current !== 'undefined' ? current : null }));
    ok(!na.dlg && na.open === 'check-in', w + ': Ga verder opent meteen je stap, zonder venster (' + JSON.stringify(na) + ')');
    await p.evaluate(() => { showHome(); renderStart(); }); await p.waitForTimeout(700);
    await wijs();
    await p.locator('[data-plan-opnieuw]:visible').first().click(); await p.waitForTimeout(500);
    const kies = await p.evaluate(() => ({ dlg:!document.getElementById('vg-dlg').hidden, kies:!document.getElementById('vg-kies').hidden, t:document.getElementById('vg-dlg').innerText.replace(/\s+/g, ' ').slice(0, 120) }));
    ok(kies.dlg && kies.kies, w + ': Nieuwe vergadering vraagt welke soort, en begint niet ongevraagd (' + kies.t + ')');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => startedPaths().includes('vergadering') && planPos('vergadering') === 'check-in'), w + ': regressie: annuleren laat je lopende vergadering staan');
    // en wie wel een nieuwe wil: na de keuze sta je meteen in de Agenda, met een leeg blad
    await wijs(); await p.locator('[data-plan-opnieuw]:visible').first().click(); await p.waitForTimeout(400); await p.locator('#vg-dlg .vg-keuze[data-vg="gewoon"]').click(); await p.waitForTimeout(2400);
    ok(await p.evaluate(() => current === 'agenda' && pathCtx === 'vergadering'), w + ': Nieuwe vergadering opent na de keuze meteen de Agenda');
    await p.evaluate(() => { showHome(); [...document.querySelectorAll('.tab')].find(x => /Start/.test(x.textContent)).click(); }); await p.waitForTimeout(500);
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), w + ': niets steekt uit');
    ok(!errs.length, w + ': geen scriptfouten (' + errs.join(' / ') + ')');
    await c.close(); }
  await b.close(); console.log('bol-en-vergadering-18-22: ' + goed + '/' + (goed + fout) + ' goed'); process.exit(fout ? 1 : 0); })();
