// De terugknop boven een tool in de app (v17.52): het logo van Onder Constructie in plaats van "Tools"; op een breed scherm met de naam erbij.
// Een tik brengt je terug naar de pagina waar je vandaan kwam. Kom je uit een andere tool, dan blijft het een pijltje met de naam van die tool.
// BASE=http://127.0.0.1:8975 node scripts/functioneel/terug-logo.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
const fout = []; let n = 0; const ok = (c, m) => { n++; console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
(async () => { const b = await chromium.launch();
  for (const w of [390, 1366]) { const c = await b.newContext({ viewport:{ width:w, height:800 }, serviceWorkers:'block', locale:'nl-BE' }); await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); localStorage.setItem('oc.welkom', '1'); } catch (e) {} });
    const p = await c.newPage(); const PE = []; p.on('pageerror', e => PE.push(String(e).slice(0, 120))); await p.goto(B + '/', { waitUntil:'networkidle' }); await p.click('.tab[data-tab="vergaderen"]'); await p.waitForTimeout(400);
    await p.evaluate(() => openTool('agenda')); await p.waitForTimeout(1500);
    const s = await p.evaluate(() => { const k = document.getElementById('back'), z = e => !!(e && e.getClientRects().length), l = k.querySelector('.back-logo'), t = k.querySelector('.back-lbl'), r = k.getBoundingClientRect(), lr = l.getBoundingClientRect();
      return { logo:z(l), logoB:Math.round(lr.width), naam:z(t) ? t.textContent : '', vakjes:z(k.querySelector('.back-grid')), aria:k.getAttribute('aria-label'), h:Math.round(r.height), b:Math.round(r.width), tekst:k.innerText.trim(), breed:document.documentElement.scrollWidth }; });
    ok(s.logo && s.logoB >= 26 && !s.vakjes && s.tekst !== 'Tools', `${w} px: terug toont het logo (${s.logoB} px), niet meer "Tools"`);
    ok(w < 700 ? s.naam === '' : s.naam === 'Onder Constructie', `${w} px: ${w < 700 ? 'geen naam erbij (te weinig plaats)' : 'de naam Onder Constructie staat erbij'}`);
    ok(s.aria === 'Terug naar Onder Constructie' && s.h >= 44 && s.b >= 44 && s.breed <= w, `${w} px: de knop is 44 px of groter en heet "Terug naar Onder Constructie"`);
    // uit een andere tool: pijltje met de naam van die tool, geen logo
    const t = await p.evaluate(() => { const k = document.getElementById('back'); k.classList.add('naar-tool'); k.querySelector('.back-lbl').textContent = 'Prioriteren'; const z = e => !!(e && e.getClientRects().length); const r = [z(k.querySelector('.back-logo')), z(k.querySelector('.back-lbl')), z(k.querySelector('.back-arrow'))]; renderBack(); return r; });
    ok(!t[0] && t[1] && t[2], `${w} px: uit een andere tool blijft het een pijltje met de naam van die tool`);
    await p.click('#back'); await p.waitForTimeout(700);
    const na = await p.evaluate(() => ({ tab:document.getElementById('home').dataset.tab, dicht:document.getElementById('viewer').getAttribute('aria-hidden') === 'true' }));
    ok(na.dicht && na.tab === 'vergaderen', `${w} px: een tik brengt je terug naar de pagina waar je vandaan kwam (${na.tab})`);
    ok(!PE.length, w + ' px: geen paginafouten' + (PE.length ? ': ' + PE[0] : '')); await c.close(); }
  console.log(`\n${n} controles, fouten: ${fout.length}`); fout.forEach(f => console.log('  - ' + f)); await b.close(); process.exit(fout.length ? 1 : 0); })();
