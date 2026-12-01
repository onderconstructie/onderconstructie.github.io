// De melding onderaan in de app (v17.56), bijvoorbeeld na het stoppen van een plan.
// Licht en in de huisstijl, breed genoeg op een gsm (vroeger een smalle donkere kolom van 190 px), eerste zin als kop,
// Ongedaan doet wat het zegt, en tekst met code erin wordt nooit uitgevoerd.
// BASE=http://127.0.0.1:8975 node scripts/functioneel/melding-app.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
const fout = []; let n = 0; const ok = (c, m) => { n++; console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
(async () => { const b = await chromium.launch();
  for (const w of [390, 360, 1366]) { const c = await b.newContext({ viewport:{ width:w, height:800 }, serviceWorkers:'block', locale:'nl-BE' }); await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); localStorage.setItem('oc-app.welkom-weg', '1'); } catch (e) {} });
    const p = await c.newPage(); const PE = []; p.on('pageerror', e => PE.push(String(e).slice(0, 120))); await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
    await p.evaluate(() => { window.__terug = 0; appToast('Plan gestopt. Wat je invulde, blijft staan.', () => { window.__terug++; }); }); await p.waitForTimeout(450);
    const m = await p.evaluate(() => { const e = document.getElementById('app-toast'), r = e.getBoundingClientRect(), s = getComputedStyle(e), k = document.getElementById('app-toast-btn').getBoundingClientRect(), bg = s.backgroundColor.match(/\d+/g).map(Number);
      return { w:Math.round(r.width), h:Math.round(r.height), l:Math.round(r.left), re:Math.round(innerWidth - r.right), licht:bg.every(x => x > 235), kop:(e.querySelector('#app-toast-text b') || {}).textContent, rest:e.querySelector('#app-toast-text').textContent, kh:Math.round(k.height), kin:k.right <= r.right && k.left >= r.left, zicht:s.visibility === 'visible' && r.bottom <= innerHeight, breed:document.documentElement.scrollWidth <= innerWidth }; });
    ok(m.zicht && m.licht, `${w} px: de melding is zichtbaar en licht`);
    ok(w > 500 ? m.w >= 320 && m.w <= 480 : m.w >= w - 40 && m.l >= 8 && m.re >= 8, `${w} px: breed genoeg en binnen het scherm (${m.w} px breed, ${m.l} en ${m.re} px marge)`);
    ok(m.h <= 100, `${w} px: geen hoge kolom meer (${m.h} px hoog)`);
    ok(m.kop === 'Plan gestopt.' && m.rest === 'Plan gestopt.Wat je invulde, blijft staan.', `${w} px: de eerste zin staat als kop ("${m.kop}")`);
    ok(m.kh >= 44 && m.kin && m.breed, `${w} px: Ongedaan is groot genoeg (${m.kh} px) en staat in de melding`);
    await p.click('#app-toast-btn'); await p.waitForTimeout(350);
    ok(await p.evaluate(() => window.__terug === 1 && !document.getElementById('app-toast').classList.contains('show')), `${w} px: Ongedaan voert het terugzetten uit en sluit de melding`);
    await p.evaluate(() => appToast('Klaar <img src=x onerror="window.__x=1"> met code. En <b>vet</b>.')); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !window.__x && !document.querySelector('#app-toast img') && document.getElementById('app-toast-btn').hidden), `${w} px: code in de tekst wordt niet uitgevoerd; zonder terugzetten is er geen knop Ongedaan`);
    ok(!PE.length, `${w} px: geen paginafouten`); await c.close(); }
  console.log(`\n${n} controles, fouten: ${fout.length}`); fout.forEach(f => console.log('  - ' + f)); await b.close(); process.exit(fout.length ? 1 : 0); })();
