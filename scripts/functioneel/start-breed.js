// Start op een breed scherm (v17.60): laptop en iPad liggend, vanaf 900 px.
// - altijd twee zones: links kies je, rechts staan de stappen van wat je aanwijst, met één knop boven de stappen;
//   ook met een lopend plan en ook onder "Of doe iets anders"; met de vinger toont de eerste tik de stappen, je gaat niet meteen een tool in;
// - rechts alleen de namen van de stappen; de grote kaart links heeft hier geen draad en geen knop (dat staat rechts, niet twee keer);
// - het netwerk staat op de grote kaart, niet tegen de rand;
// - het volledige plan staat achter "Pas je plan aan" en gaat weer dicht met "Sluit";
// - "Laatst gebruikt" en "Onlangs" hebben een kruisje: weg van Start, je werk blijft; ze komen terug zodra er iets in verandert;
// - geen kaart over de volle breedte; zoeken haalt het routepaneel weg.
// BASE=http://127.0.0.1:8975 node scripts/functioneel/start-breed.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:8970', S = process.env.SHOTS || '.';
(async () => { const b = await chromium.launch(); const fout = []; let n = 0; const ok = (v, t) => { n++; console.log((v ? '  ok   ' : '  FOUT ') + t); if (!v) fout.push(t); };
  const meet = p => p.evaluate(() => { const r = s => { const e = typeof s === 'string' ? document.querySelector(s) : s; return e && e.getClientRects().length ? e.getBoundingClientRect() : null; }; const st = r('#start'), rk = r('#rk'), h = r('#stiles .stile.sh'), net = r('#stiles .stile.sh .sh-net'), mn = r('.main'), go = r('#rk .rk-go'), lijst = r('#rk .rk-draad, #rk .rk-los'), pl = r('#paths-wrap');
    return { rk:!!rk, naast:!!(rk && st && h && rk.left >= st.right && Math.abs(rk.top - h.top) < 12), rkT:(document.querySelector('#rk h3') || {}).textContent || '', knop:((document.querySelector('#rk .rk-go') || {}).innerText || '').trim(), knopBoven:!!(go && lijst && go.bottom <= lijst.top), knopH:go ? go.height : 0, klein:[...document.querySelectorAll('#rk .rk-draad small, #rk .rk-los small')].filter(e => e.getClientRects().length).length, stappen:document.querySelectorAll('#rk .rk-draad li').length,
      held:h ? Math.round(h.width) : 0, main:mn ? Math.round(mn.width) : 0, draad:!!r('#stiles .stile.sh .sh-draad'), cta:!!r('#stiles .stile.sh .st-cta'), net:net && h ? [Math.round(net.left - h.left), Math.round(h.right - net.right), Math.round(net.top - h.top), Math.round(h.bottom - net.bottom)] : null,
      plan:!!pl, breed:document.documentElement.scrollWidth <= innerWidth + 1, kijkt:(document.querySelector('#stiles .stile.kijkt') || { dataset:{} }).dataset.start, cur:typeof current !== 'undefined' ? current : null, viewer:typeof current !== 'undefined' && !!current, dlg:!!document.querySelector('.app-dlg-back:not([hidden]), dialog[open]') }; });
  for (const [w, vp, touch] of [['laptop', { width:1366, height:768 }, false], ['iPad liggend', { width:1180, height:820 }, true], ['kleine iPad liggend', { width:1024, height:768 }, true]]) {
    for (const loopt of [0, 1]) { const wl = w + (loopt ? ' met plan' : '');
      const c = await b.newContext({ viewport:vp, serviceWorkers:'block', hasTouch:touch, locale:'nl-BE' }); const p = await c.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
      await p.addInitScript(l => { localStorage.setItem('oc-app.welkom-weg', '1'); if (l) { localStorage.setItem('oc-app.paths-started', JSON.stringify(['project'])); localStorage.setItem('oc-app.path-ctx', JSON.stringify('project')); } }, loopt);
      await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(600); let m = await meet(p);
      ok(m.rk && m.naast && m.breed && m.held > 0 && m.held < m.main * 0.62, wl + ': twee zones, de stappen staan rechts naast de doelen, geen kaart over de volle breedte (' + m.held + ' van ' + m.main + ' px)');
      ok(m.rkT === 'Start een project' && m.kijkt === 'project' && m.stappen >= 5 && m.klein === 0, wl + ': rechts staat eerst het project, met alleen de namen van de ' + m.stappen + ' stappen');
      ok(m.knop === (loopt ? 'Ga verder' : 'Begin') && m.knopBoven && m.knopH >= 44, wl + ': één knop "' + m.knop + '", boven de stappen');
      ok(!m.draad && !m.cta, wl + ': de grote kaart heeft hier geen draad en geen eigen knop');
      ok(!m.net || m.net.every(x => x >= 8), wl + ': het netwerk staat op de kaart, niet tegen de rand (' + (m.net || []).join(', ') + ' px)');
      { const lijn = await p.evaluate(() => { const top = e => { let y = 0; for (; e; e = e.offsetParent) y += e.offsetTop; return y; }; return Math.round((top(document.getElementById('rk')) - top(document.querySelector('#stiles .stile.sh'))) * 10) / 10; }); ok(Math.abs(lijn) <= 1, wl + ': het vak met de stappen begint op dezelfde hoogte als de grote kaart, niet ter hoogte van de titel (v17.62, verschil ' + lijn + ' px)'); }
      { const nb = await p.evaluate(() => { const n = document.querySelector('#stiles .stile.sh .sh-net').getBoundingClientRect(), h = document.querySelector('#stiles .stile.sh').getBoundingClientRect(), t = [...document.querySelectorAll('#stiles .stile.sh b, #stiles .stile.sh .sh-sub')].map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }); return { deel:Math.round(n.width / h.width * 100), knopen:document.querySelectorAll('#stiles .stile.sh .sh-net circle').length, over:t.some(q => q.right > n.left + 2 && q.bottom > n.top && q.top < n.bottom) }; }); ok(nb.knopen >= 12 && !nb.over && (loopt || vp.width < 1100 || nb.deel >= 30), wl + ': het netwerk is ruim (' + nb.deel + '% van de kaart, ' + nb.knopen + ' knopen) en staat nooit over de tekst'); }
      ok(loopt ? !m.plan && await p.isVisible('#rk .rk-alle') : !(await p.$('#rk .rk-alle')), wl + (loopt ? ': het volledige plan staat achter "Pas je plan aan"' : ': zonder plan staat er geen "Pas je plan aan"'));
      // een ander doel aanwijzen: de stappen rechts wisselen, je gaat nog nergens heen
      const rij = p.locator('#stiles .stile[data-start="proces"]');
      if (touch) await rij.tap(); else await rij.hover(); await p.waitForTimeout(500); m = await meet(p);
      ok(m.rkT === 'Verbeter een proces' && m.kijkt === 'proces' && m.knop === 'Begin' && !m.viewer && !m.dlg && m.klein === 0, wl + ': ' + (touch ? 'een tik op' : 'de muis op') + ' "Verbeter een proces" toont rechts die stappen, je gaat nog nergens heen' + ' ' + JSON.stringify([m.rkT, m.kijkt, m.knop, m.viewer, m.dlg, m.klein]));
      if (w === 'iPad liggend') await p.screenshot({ path:S + '/start-breed-' + (loopt ? 'plan' : 'nieuw') + '.png' });
      const groep = p.locator('#stiles .stile[data-start="reset"]'); if (touch) await groep.tap(); else await groep.hover(); await p.waitForTimeout(500); m = await meet(p);
      ok(m.rkT === 'Kom even tot rust' && !m.viewer && m.klein === 0 && m.knop.length > 3, wl + ': ook "Kom even tot rust" toont eerst wat erin zit (' + m.knop + ')');
      if (touch) await rij.tap(); else await rij.hover(); await p.waitForTimeout(400);
      // de knop rechts begint echt
      await p.click('#rk .rk-go'); await p.waitForTimeout(1500); m = await meet(p); ok(m.viewer || m.dlg, wl + ': de knop rechts begint echt');
      ok(!js.length, wl + ': geen scriptfouten ' + js.join(' | ')); await c.close(); } }
  // het volledige plan open en weer dicht, zoeken
  { const c = await b.newContext({ viewport:{ width:1180, height:820 }, serviceWorkers:'block', hasTouch:true }); const p = await c.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('oc-app.welkom-weg', '1'); localStorage.setItem('oc-app.paths-started', JSON.stringify(['project'])); localStorage.setItem('oc-app.path-ctx', JSON.stringify('project')); });
    await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(600);
    await p.tap('#rk .rk-alle'); await p.waitForTimeout(700); let m = await meet(p); const pr = await p.evaluate(() => { const a = document.getElementById('paths-wrap').getBoundingClientRect(), s = document.getElementById('start').getBoundingClientRect(); return a.left >= s.right; });
    ok(m.plan && !m.rk && pr && await p.isVisible('#paths-wrap .sh-terug'), 'Pas je plan aan: het volledige plan staat rechts, in de plaats van de stappen');
    await p.reload({ waitUntil:'networkidle' }); await p.waitForTimeout(500); m = await meet(p); ok(m.plan && !m.rk, 'na herladen staat het plan nog open');
    await p.tap('#paths-wrap .sh-terug'); await p.waitForTimeout(500); m = await meet(p); ok(!m.plan && m.rk, 'Sluit: de stappen staan er weer');
    await p.fill('#hsearch input, #search', 'raci').catch(() => {}); await p.waitForTimeout(700); m = await meet(p); ok(!m.rk, 'zoeken haalt het routepaneel weg');
    ok(!js.length, 'plan en zoeken: geen scriptfouten ' + js.join(' | ')); await c.close(); }
  // de kruisjes op "Laatst gebruikt" en "Onlangs"
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['laptop', { width:1366, height:768 }]]) { const c = await b.newContext({ viewport:vp, serviceWorkers:'block' }); const p = await c.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('oc-app.welkom-weg', '1'); localStorage.setItem('oc-app.luik', JSON.stringify({ onlangs:'open' })); });
    await p.goto(B + '/', { waitUntil:'networkidle' }); const L = await p.evaluate(() => TOOLS.filter(t => hasData(t, lsKeys()) === null).map(t => t.id));
    const gebruik = (ids, dt) => p.evaluate(([ids, dt]) => { const u = store.get('usage', {}); ids.forEach((id, i) => { u[id] = { t:Date.now() + dt + i * 1000, n:1 }; }); store.set('usage', u); renderRecent(); }, [ids, dt]);
    const st = () => p.evaluate(() => { const z = s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }; const r = document.querySelector('#resume .resume'), k = document.querySelector('#resume .resume'), mn = document.querySelector('.main').getBoundingClientRect(); return { r:r ? r.dataset.id : '', laatst:z('#resume .resume'), onl:z('#recent-row'), pijl:z('#resume .rs-go') || z('#recent-row .luik-pijl'), x1:z('#resume .mw-x') ? document.querySelector('#resume .mw-x').getBoundingClientRect().width : 0, x2:z('#recent-row .mw-x') ? document.querySelector('#recent-row .mw-x').getBoundingClientRect().width : 0, kaart:k && k.getClientRects().length ? Math.round(k.getBoundingClientRect().width) : 0, main:Math.round(mn.width), sleutels:Object.keys(localStorage).filter(x => !x.startsWith('oc-app.')).sort().join() }; });
    await gebruik(L.slice(0, 4), -60000); await p.waitForTimeout(500); let s = await st(); const werk = s.sleutels;
    ok(s.laatst && s.onl && !s.pijl && s.x1 >= 44 && s.x2 >= 44, w + ': "Laatst gebruikt" en "Onlangs" hebben een kruisje van 44 px, geen pijl');
    { const k = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), a = r('#resume .mw-x svg'), ka = r('#resume .resume'), b = r('#recent-row .mw-x svg'), kb = r('#recent-row'); return { a:[Math.round(ka.right - a.right), Math.round(a.top - ka.top)], b:[Math.round(kb.right - b.right), Math.round(b.top - kb.top)], x:Math.round(a.right - b.right), bg:getComputedStyle(document.querySelector('#resume .mw-x svg')).backgroundColor === getComputedStyle(document.querySelector('#recent-row .mw-x svg')).backgroundColor, rond:Math.round(a.width) === Math.round(b.width) }; });
      ok(k.a[0] >= 8 && k.a[1] >= 8 && k.b[0] >= 8 && k.bg && k.rond && (w === 'gsm' ? Math.abs(k.x) <= 1 : k.a[0] === k.b[0] && k.a[1] === k.b[1]), w + ': de twee kruisjes zien er hetzelfde uit en staan op dezelfde plek in hun vak, niet tegen de rand (v17.62: ' + k.a.join('/') + ' en ' + k.b.join('/') + ' px)'); }
    if (w === 'laptop') ok(s.kaart < s.main * 0.62, w + ': "Laatst gebruikt" is geen kaart over de volle breedte (' + s.kaart + ' van ' + s.main + ' px)');
    const eerste = s.r; await p.click('#resume .mw-x'); await p.waitForTimeout(500); s = await st(); ok(!s.laatst && s.onl && s.sleutels === werk, w + ': kruisje op "Laatst gebruikt": de kaart is weg, Onlangs en je werk blijven');
    ok(await p.isVisible('#app-toast') && /Weggehaald van Start/.test(await p.innerText('#app-toast')), w + ': een melding zegt dat je werk blijft staan');
    await p.click('#app-toast-btn'); await p.waitForTimeout(500); s = await st(); ok(s.laatst, w + ': Ongedaan zet de kaart terug');
    await p.click('#resume .mw-x'); await p.waitForTimeout(300); await p.click('#recent-row .mw-x'); await p.waitForTimeout(500); s = await st(); ok(!s.laatst && !s.onl && !(await p.evaluate(() => document.getElementById('mywork').getClientRects().length)), w + ': beide weg: er blijft geen leeg vak staan');
    await p.reload({ waitUntil:'networkidle' }); await p.waitForTimeout(600); s = await st(); ok(!s.laatst && !s.onl && s.r === eerste, w + ': na herladen blijven ze weg zolang er niets verandert');
    if (w === 'gsm') await p.screenshot({ path:S + '/start-kruisje-weg.png' });
    await gebruik([L[1]], 5000); await p.waitForTimeout(500); s = await st(); ok(s.laatst && s.r === L[1] && s.onl, w + ': een andere laatst gebruikte tool: de kaart en Onlangs komen terug (' + s.r + ')');
    ok(!js.length, w + ': kruisjes, geen scriptfouten ' + js.join(' | ')); await c.close(); }
  console.log(`\n${n} controles, fouten: ${fout.length}`); fout.forEach(f => console.log('  - ' + f)); await b.close(); process.exit(fout.length ? 1 : 0); })();
