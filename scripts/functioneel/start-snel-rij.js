// Start op een breed scherm (v17.69): "Onlangs gebruikt" naast "Je favorieten", boven de twee zones.
// - één rij: links Onlangs (de laatst gebruikte tool eerst, met een groen randje), rechts de favorieten; titels los erboven, zelfde tegels op dezelfde hoogte;
// - de grote kaart "Laatst gebruikt" staat er op een breed scherm niet meer (wat je doet staat in de grote kaart van "Wat wil je doen?");
// - het kruisje haalt Onlangs van Start, je werk blijft; "Ongedaan" zet het terug; het komt vanzelf terug als je een andere tool gebruikt;
// - alleen favorieten: ze staan links; Bewerk werkt zoals altijd; het vak met de stappen blijft gelijk met de grote kaart;
// - gsm: de gewone kaarten, niets veranderd. Veiligheid: geen inline handlers, niets buiten oc-app.* in het geheugen.
// BASE=http://127.0.0.1:8975 node scripts/functioneel/start-snel-rij.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:8970';
(async () => { const b = await chromium.launch(); const fout = []; let n = 0; const ok = (v, t) => { n++; console.log((v ? '  ok   ' : '  FOUT ') + t); if (!v) fout.push(t); };
  const meet = p => p.evaluate(() => { const z = s => { const e = document.querySelector(s); return e && e.getClientRects().length ? e.getBoundingClientRect() : null; }; const sn = z('#snel'), fv = z('#favs'), h = z('#stiles .stile.sh'), rk = z('#rk'), st = z('#start'), t1 = z('#snel .fav-tile'), t2 = z('#favs .fav-tile'), k1 = z('#snel .sn-kop h2'), k2 = z('#favs .section-label'), x = z('#snel .sn-x');
    return { snel:!!sn, favs:!!fv, mywork:!!z('#mywork'), kaart:!!z('#resume .resume'), snL:sn ? Math.round(sn.left) : null, fvL:fv ? Math.round(fv.left) : null, stL:st ? Math.round(st.left) : null, rkL:rk ? Math.round(rk.left) : null, rij:sn && fv ? Math.abs(Math.round(sn.top - fv.top)) : null,
      tegels:[...document.querySelectorAll('#snel .fav-tile')].map(e => e.dataset.id || 'laatst'), laatst:(document.querySelector('#snel .sn-laatst .fav-nm') || {}).textContent || '', H:[t1 && Math.round(t1.height), t2 && Math.round(t2.height)], T:[t1 && Math.round(t1.top), t2 && Math.round(t2.top)], K:[k1 && Math.round(k1.top), k2 && Math.round(k2.top)], kop:k1 && k2 ? getComputedStyle(document.querySelector('#snel .sn-kop h2')).fontSize + getComputedStyle(document.querySelector('#snel .sn-kop h2')).color === getComputedStyle(document.querySelector('#favs .section-label')).fontSize + getComputedStyle(document.querySelector('#favs .section-label')).color : null,
      x:x ? Math.round(x.width) : 0, lijn:h && rk ? Math.abs(Math.round(rk.top - h.top)) : -1, breed:document.documentElement.scrollWidth <= innerWidth + 1, vol:!sn || sn.width < innerWidth * 0.6, inline:document.querySelectorAll('#snel [onclick], #snel [onerror], #snel script').length, vreemd:Object.keys(localStorage).filter(k => !k.startsWith('oc-app.')).join() }; });
  for (const [w, vp] of [['laptop', { width:1366, height:768 }], ['iPad liggend', { width:1180, height:820 }]]) { const c = await b.newContext({ viewport:vp, serviceWorkers:'block', locale:'nl-BE' }); const p = await c.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
    await p.addInitScript(() => localStorage.setItem('oc-app.welkom-weg', '1')); await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
    const L = await p.evaluate(() => TOOLS.filter(t => hasData(t, lsKeys()) === null).map(t => t.id)); const gebruik = (ids, dt) => p.evaluate(([ids, dt]) => { const u = store.get('usage', {}); ids.forEach((id, i) => { u[id] = { t:Date.now() + dt + i * 1000, n:1 }; }); store.set('usage', u); renderRecent(); }, [ids, dt]);
    let m = await meet(p); ok(!m.snel && !m.favs && m.lijn <= 1, w + ': lege Start: geen rij, de twee zones staan gelijk');
    await p.evaluate(() => { toggleFav('agenda'); toggleFav('tijdlijn'); }); await p.waitForTimeout(400); m = await meet(p);
    ok(!m.snel && m.favs && m.fvL === m.stL && m.lijn <= 1, w + ': alleen favorieten: ze staan links, boven de doelen (' + [m.fvL, m.stL] + ')');
    await gebruik(L.slice(0, 4), -6000); await p.waitForTimeout(500); m = await meet(p);
    ok(m.snel && m.favs && !m.mywork && !m.kaart && m.snL === m.stL && m.fvL === m.rkL && m.rij <= 1, w + ': Onlangs links en de favorieten rechts op één rij, in de kolommen van de zones; geen grote kaart "Laatst gebruikt" meer (' + [m.snL, m.stL, m.fvL, m.rkL] + ')');
    ok(m.tegels.length === 4 && m.tegels[0] === 'laatst' && m.laatst && new Set(m.tegels).size === 4, w + ': de laatst gebruikte tool staat eerst, geen tool twee keer (' + m.tegels + ')');
    // v17.90: Onlangs is een rij kleine pillen (hooguit 40 px), de favorieten blijven grote tegels; beide beginnen op dezelfde hoogte, de titels zien er hetzelfde uit
    ok(m.H[0] <= 40 && m.H[1] >= 90 && m.T[0] === m.T[1] && Math.abs(m.K[0] - m.K[1]) <= 8 && m.kop === true, w + ': Onlangs als kleine pillen, de favorieten als tegels, op dezelfde hoogte, de twee titels zien er hetzelfde uit (' + JSON.stringify([m.H, m.T, m.K]) + ')');
    ok(m.x >= 30 && m.lijn <= 1 && m.breed && m.vol && m.inline === 0 && m.vreemd === '', w + ': een kruisje bij Onlangs, het vak met de stappen blijft gelijk met de grote kaart, niets over de volle breedte, geen inline handlers');
    // een tegel opent de tool
    await p.click('#snel .fav-tile[data-id]'); await p.waitForTimeout(800); ok(await p.evaluate(() => location.hash.length > 1), w + ': een tegel opent de tool'); await p.goBack(); await p.waitForTimeout(600);
    // het kruisje, ongedaan, en terugkomen
    const sleutels = await p.evaluate(() => Object.keys(localStorage).filter(k => k !== 'oc-app.mw-weg').sort().join()); await p.click('#snel .sn-x'); await p.waitForTimeout(400); m = await meet(p);
    ok(!m.snel && m.favs && m.fvL === m.stL && m.lijn <= 1 && sleutels === await p.evaluate(() => Object.keys(localStorage).filter(k => k !== 'oc-app.mw-weg').sort().join()), w + ': het kruisje haalt Onlangs weg, de favorieten schuiven naar links, je werk blijft staan');
    await p.evaluate(() => { const k = [...document.querySelectorAll('button')].find(x => /Ongedaan/.test(x.textContent) && x.getClientRects().length); if (k) k.click(); }); await p.waitForTimeout(400); m = await meet(p); ok(m.snel && m.tegels.length === 4, w + ': "Ongedaan" zet Onlangs terug');
    await p.click('#snel .sn-x'); await p.waitForTimeout(300); await p.reload({ waitUntil:'networkidle' }); await p.waitForTimeout(500); m = await meet(p); ok(!m.snel && !m.mywork, w + ': na herladen blijft het weg');
    await gebruik([L[1]], 9000); await p.waitForTimeout(500); m = await meet(p); ok(m.snel && m.tegels.length === 4, w + ': een andere laatst gebruikte tool: Onlangs komt terug (' + m.laatst + ')');
    // Bewerk bij de favorieten
    await p.click('#favs-edit'); await p.waitForTimeout(300); ok(await p.evaluate(() => document.querySelectorAll('#favs [data-fav-x]').length === 2 && !document.querySelector('#favs-alle').hidden), w + ': Bewerk toont de kruisjes per favoriet, zoals altijd'); await p.click('#favs-edit'); await p.waitForTimeout(200);
    // zoeken: de rij is weg
    await p.fill('#search', 'agenda'); await p.waitForTimeout(500); ok(!(await meet(p)).snel, w + ': tijdens het zoeken staat de rij er niet'); await p.fill('#search', ''); await p.waitForTimeout(300);
    // smaller scherm: de gewone kaarten
    await p.setViewportSize({ width:390, height:844 }); await p.waitForTimeout(600); m = await meet(p); ok(!m.snel && m.mywork && m.kaart, w + ' → gsm: de gewone kaart "Laatst gebruikt" staat er weer, de rij is weg');
    ok(!js.length, w + ': geen scriptfouten ' + js.join(' | ').slice(0, 200)); await c.close(); }
  console.log(`\n${n} controles, fouten: ${fout.length}`); fout.forEach(f => console.log('  - ' + f)); await b.close(); process.exit(fout.length ? 1 : 0); })();
