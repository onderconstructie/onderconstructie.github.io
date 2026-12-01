// v17.61: "Waarom deze app?" en één link "Disclaimer en privacy".
// - onderaan de app staat "Waarom?" (op de plek van Privacy) en één link naar de pagina Disclaimer en privacy; geen losse link Privacy meer;
// - het scherm Waarom: logo, netwerk, een kop, korte tekst, één knop; past op een kleine gsm, sluit met de knop, het kruisje, Escape en een tik ernaast;
//   de focus komt terug op de link; "Bekijk de film" opent de film;
// - de pagina heet Disclaimer en privacy: de disclaimer staat eerst, dan privacy; de inhoudstafel volgt die volgorde;
// - de link onderaan elke tool zegt ook "Disclaimer en privacy".
// BASE=http://127.0.0.1:8975 node scripts/functioneel/waarom-en-disclaimer.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
const fout = []; let n = 0; const ok = (c, m) => { n++; console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
(async () => { const b = await chromium.launch();
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['kleine gsm', { width:360, height:640 }], ['laptop', { width:1366, height:768 }]]) {
    const c = await b.newContext({ viewport:vp, serviceWorkers:'block', locale:'nl-BE' }); const p = await c.newPage(); const PE = []; p.on('pageerror', e => PE.push(String(e).slice(0, 140)));
    await p.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); } catch (e) {} });
    await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
    const v = await p.evaluate(() => { const L = [...document.querySelectorAll('.ft-links .ft-link')].filter(e => e.getClientRects().length); return { t:L.map(e => e.innerText.trim()), priv:L.filter(e => /^\/privacy/.test(e.getAttribute('href') || '')).map(e => e.getAttribute('href') + '|' + e.innerText.trim()), h:Math.min(...L.map(e => e.getBoundingClientRect().height)), breed:document.documentElement.scrollWidth <= innerWidth }; });
    ok(v.priv.length === 1 && v.priv[0] === '/privacy/|' + (vp.width < 700 ? 'Disclaimer' : 'Disclaimer en privacy') && !v.t.includes('Privacy'), w + ': één link naar de pagina, geen losse link Privacy (' + v.priv.join(' ') + ')');
    ok(v.t.includes(vp.width < 700 ? 'Waarom?' : 'Waarom deze app?') && v.t.length === 6 && v.h >= 44 && v.breed, w + ': "Waarom" staat bij de zes links onderaan, elk 44 px (' + v.t.join(', ') + ')');
    await p.click('#waarom-open'); await p.waitForTimeout(400);
    const d = await p.evaluate(() => { const e = document.getElementById('waarom'), r = e.getBoundingClientRect(), z = s => { const x = e.querySelector(s); return !!x && x.getClientRects().length > 0; }; return { open:e.open, in:r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= 0 && r.right <= innerWidth, logo:z('.wr-logo svg'), net:z('.wr-net') && getComputedStyle(e.querySelector('.wr-net')).pointerEvents === 'none', kop:e.querySelector('h2').innerText, zinnen:e.querySelectorAll('.wr-in > p:not(.wr-kick)').length, focus:document.activeElement.id, knop:e.querySelector('#waarom-go').getBoundingClientRect().height, schuift:e.scrollHeight > e.clientHeight + 1, streep:/[–—]/.test(e.innerText), breed:document.documentElement.scrollWidth <= innerWidth }; });
    ok(d.open && d.in && d.breed, w + ': het scherm staat volledig in beeld' + (d.schuift ? ' (de tekst schuift binnenin)' : ''));
    ok(d.logo && d.net && /beginner/.test(d.kop) && d.zinnen === 3 && !d.streep, w + ': logo, netwerk, een kop en drie korte alinea\'s, zonder gedachtestreepjes ("' + d.kop + '")');
    ok(d.focus === 'waarom-go' && d.knop >= 44, w + ': de focus staat op de knop Begin (' + Math.round(d.knop) + ' px)');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok(await p.evaluate(() => !document.getElementById('waarom').open && document.activeElement.id === 'waarom-open'), w + ': Escape sluit, de focus staat weer op de link');
    await p.click('#waarom-open'); await p.waitForTimeout(300); await p.click('#waarom-x'); await p.waitForTimeout(300); ok(await p.evaluate(() => !document.getElementById('waarom').open), w + ': het kruisje sluit');
    await p.click('#waarom-open'); await p.waitForTimeout(300); await p.mouse.click(3, 3); await p.waitForTimeout(300); ok(await p.evaluate(() => !document.getElementById('waarom').open), w + ': een tik naast het scherm sluit');
    await p.click('#waarom-open'); await p.waitForTimeout(300); await p.click('#waarom-film'); await p.waitForTimeout(500); ok(await p.evaluate(() => !document.getElementById('waarom').open && document.getElementById('film').open), w + ': "Bekijk de film" opent de film'); await p.keyboard.press('Escape');
    // de pagina
    await p.goto(B + '/privacy/', { waitUntil:'networkidle' }); await p.waitForTimeout(400);
    const g = await p.evaluate(() => { const y = id => document.getElementById(id).getBoundingClientRect().top; return { h1:document.querySelector('h1').innerText, titel:document.title, orde:y('voorwaarden') < y('privacy') && y('privacy') < y('buiten') && y('buiten') < y('gedeelde-computer') && y('gedeelde-computer') < y('werk'), toc:[...document.querySelectorAll('.toc a')].map(a => a.getAttribute('href')).join(), belofte:!!document.querySelector('#privacy .belofte') && !document.querySelector('header .belofte'), breed:document.documentElement.scrollWidth <= innerWidth, links:[...document.querySelectorAll('main a[href^="/"]')].length }; });
    ok(g.h1 === 'Disclaimer en privacy' && /^Disclaimer en privacy/.test(g.titel), w + ': de pagina heet Disclaimer en privacy');
    ok(g.orde && g.toc === '#voorwaarden,#privacy,#buiten,#gedeelde-computer,#werk' && g.belofte && g.breed, w + ': de disclaimer staat eerst, dan privacy; de inhoudstafel volgt die volgorde');
    // de link onderaan een tool
    for (const pad of ['/raci/', '/swot/']) { await p.goto(B + pad, { waitUntil:'networkidle' }); await p.waitForTimeout(700); const t = await p.evaluate(() => { const a = document.querySelector('.oc-voorw a'); return a ? a.textContent + '|' + a.getAttribute('href') : 'geen'; }); ok(t === 'Disclaimer en privacy|/privacy/', w + ': ' + pad + ' linkt onderaan naar "Disclaimer en privacy" (' + t + ')'); }
    ok(!PE.length, w + ': geen paginafouten' + (PE.length ? ': ' + PE[0] : '')); await c.close(); }
  console.log(`\n${n} controles, fouten: ${fout.length}`); fout.forEach(f => console.log('  - ' + f)); await b.close(); process.exit(fout.length ? 1 : 0); })();
