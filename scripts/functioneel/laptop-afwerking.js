// Afwerking op een breed scherm (v17.54).
// 1. De balk met tabs kleeft tegen de bovenrand en is dekkend: er schuift niets boven of doorheen.
// 2. Retro, beginscherm: de knop "Wat liep stroef? Neem over" staat in het midden, onder de beginkaart.
// 3. Privacy: de inhoudstafel staat links naast het blad en blijft in beeld.
// 4. Open in Kladblok staat niet in tools waar de tekst een tekening niet kan vervangen (Sponsorschap en vier andere); elders blijft het.
// 5. Prioriteren: de assen Impact en Inspanning geven uitleg als je erover gaat.
// 6. Visgraat: de naam van een soort staat volledig in het vakje.
// 7. Weerstand: de gekozen tab is groen, niet zwart.
// BASE=http://127.0.0.1:8975 node scripts/functioneel/laptop-afwerking.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
const fout = []; let n = 0; const ok = (c, m) => { n++; console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
const NB = 'Premieloket';
(async () => { const b = await chromium.launch();
  const c = await b.newContext({ viewport:{ width:1366, height:800 }, serviceWorkers:'block', locale:'nl-BE' });
  await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); localStorage.setItem('oc.welkom', '1'); } catch (e) {} });
  const p = await c.newPage(); const PE = []; p.on('pageerror', e => PE.push(String(e).slice(0, 120)));

  // 1. tabbalk
  await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
  await p.evaluate(() => { document.body.style.minHeight = '3000px'; }); await p.mouse.wheel(0, 900); await p.waitForTimeout(500);
  const t = await p.evaluate(() => { const e = document.getElementById('tabbar'), s = getComputedStyle(e); return { top:Math.round(e.getBoundingClientRect().top), pos:s.position, bg:s.backgroundColor, y:Math.round(scrollY) }; });
  ok(t.y > 100 && t.pos === 'sticky' && t.top === 0, `de balk met tabs kleeft tegen de bovenrand (top ${t.top} px na ${t.y} px scrollen)`);
  ok(t.bg === 'rgb(255, 255, 255)', `de balk is dekkend wit (${t.bg})`);

  // 2. retro
  await p.goto(B + '/privacy/', { waitUntil:'networkidle' });
  await p.evaluate(NB => { const z = (k, v) => localStorage.setItem(k, JSON.stringify(v)); z('oc.project', { name:NB, since:1 }); z('oc-app.projects', [NB]);
    z('oc.share.risico', { id:'risico', tool:'Risicomatrix', updated:Date.now(), lists:[{ name:NB, project:NB, items:['Leverancier te laat', 'Te weinig testers'].map(t => ({ type:'risico', text:t })) }] }); }, NB);
  await p.goto(B + '/retro/', { waitUntil:'networkidle' }); await p.waitForTimeout(800);
  const r = await p.evaluate(() => { const k = document.getElementById('oc-imp'), e = document.getElementById('empty-board'); if (!k || k.hidden || !e || e.hidden) return null; const a = k.getBoundingClientRect(), d = e.getBoundingClientRect(); return Math.round(Math.abs((a.left + a.right) / 2 - (d.left + d.right) / 2)); });
  ok(r !== null && r <= 2, `Retro, beginscherm: de overneemknop staat in het midden onder de kaart (verschil ${r} px)`);
  await p.locator('main button:visible').filter({ hasText:/^Begin/ }).first().click(); await p.waitForTimeout(900);
  const r2 = await p.evaluate(() => { const k = document.getElementById('oc-imp'), d = document.getElementById('board'); return Math.round(Math.abs(k.getBoundingClientRect().left - d.getBoundingClientRect().left)); });
  ok(r2 <= 2, `Retro, bord: de overneemknop begint gelijk met de eerste kolom (verschil ${r2} px)`);

  // 3. privacy
  await p.goto(B + '/privacy/', { waitUntil:'networkidle' }); await p.waitForTimeout(300);
  const v = await p.evaluate(() => { const t = document.querySelector('main .toc'), bl = document.querySelector('main .blad'), a = t.getBoundingClientRect(), d = bl.getBoundingClientRect(); return { links:a.right <= d.left, top:Math.round(Math.abs(a.top - d.top)), pos:getComputedStyle(t).position, b:Math.round(d.width), breed:document.documentElement.scrollWidth <= innerWidth }; });
  ok(v.links && v.top <= 4 && v.pos === 'sticky', `Privacy: de inhoudstafel staat links naast het blad en blijft in beeld (${v.pos}, ${v.top} px verschil)`);
  ok(v.b >= 600 && v.b <= 800 && v.breed, `Privacy: het blad is leesbaar breed (${v.b} px), niets valt buiten beeld`);
  await p.setViewportSize({ width:390, height:800 }); await p.waitForTimeout(300);
  ok(await p.evaluate(() => { const t = document.querySelector('main .toc').getBoundingClientRect(), d = document.querySelector('main .blad').getBoundingClientRect(); return t.bottom <= d.top; }), 'Privacy op gsm: de inhoudstafel blijft boven het blad');
  await p.setViewportSize({ width:1366, height:800 });

  // 4. Kladblok
  const klad = async pad => { await p.goto(B + pad, { waitUntil:'networkidle' }); await p.waitForTimeout(700); return p.evaluate(() => ({ er:document.querySelectorAll('[data-oc-klad]').length, zicht:[...document.querySelectorAll('[data-oc-klad], [data-oc-proxy]')].filter(e => getComputedStyle(e).display !== 'none').length })); };
  for (const pad of ['/sponsor/', '/energie/', '/gedrag/', '/mindmap/', '/stroom/']) { const k = await klad(pad); ok(k.zicht === 0, `${pad}: Open in Kladblok staat er niet (${k.zicht} zichtbaar)`); }
  const kr = await klad('/rondje/'); ok(kr.er > 0 && kr.zicht > 0, '/rondje/: Open in Kladblok blijft daar wel bestaan');

  // 5. Prioriteren
  await p.goto(B + '/prioriteit/', { waitUntil:'networkidle' }); await p.locator('button:visible:has-text("Voorbeeld bekijken"), #example:visible').first().click(); await p.waitForTimeout(4500);
  for (const naam of ['Impact', 'Inspanning']) { const a = p.locator('svg .as').filter({ hasText:naam }).first(); await a.scrollIntoViewIfNeeded(); await a.hover(); await p.waitForTimeout(350);
    const tip = await p.evaluate(() => { const e = document.getElementById('as-tip'); return e && !e.hidden ? e.textContent.trim() : ''; });
    ok(tip.length > 20, `Prioriteren: de as ${naam} geeft uitleg ("${tip.slice(0, 50)}...")`); await p.mouse.move(5, 5); await p.waitForTimeout(150); }
  await p.keyboard.press('Escape');

  // 6. Visgraat
  await p.goto(B + '/visgraat/', { waitUntil:'networkidle' }); await p.locator('button:visible:has-text("Voorbeeld bekijken"), #example:visible, [data-act="example"]:visible').first().click(); await p.waitForTimeout(1500);
  const vg = await p.evaluate(() => { const ts = [...document.querySelectorAll('main svg rect[fill="#047857"] + text')]; return { n:ts.length, kort:ts.filter(e => /…|\.\.\.$/.test(e.textContent)).length, buiten:ts.filter(e => { const r = e.previousElementSibling.getBoundingClientRect(), x = e.getBoundingClientRect(); return x.left < r.left - 1 || x.right > r.right + 1; }).length }; });
  ok(vg.n >= 4 && vg.kort === 0 && vg.buiten === 0, `Visgraat: ${vg.n} soorten staan volledig in hun vakje (afgeknipt ${vg.kort}, buiten het vakje ${vg.buiten})`);

  // 7. Weerstand
  await p.goto(B + '/weerstand/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
  const beg = p.locator('main button:visible').filter({ hasText:/^Begin|Voorbeeld bekijken/ }).first(); if (await beg.count()) { await beg.click(); await p.waitForTimeout(1200); }
  const wt = await p.evaluate(() => { const e = document.querySelector('.tab.active'); if (!e) return null; const m = getComputedStyle(e).backgroundColor.match(/\d+/g).map(Number); return { bg:m.join(','), groen:m[1] > m[0] + 40 && m[1] > m[2] }; });
  ok(wt && wt.groen, `Weerstand: de gekozen tab is groen (${wt ? wt.bg : 'geen tab gevonden'})`);

  ok(!PE.length, 'geen paginafouten' + (PE.length ? ': ' + PE[0] : ''));
  console.log(`\n${n} controles, fouten: ${fout.length}`); fout.forEach(f => console.log('  - ' + f)); await b.close(); process.exit(fout.length ? 1 : 0); })();
