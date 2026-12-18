// v18.19: onder je werk staat één knop "Download of deel"; de keuzes klappen eronder open (panel v18.14, punt 5).
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8970';
let goed = 0, fout = 0; const ok = (v, t) => { if (v) goed++; else { fout++; console.log('  FOUT ' + t); } };
const keuzes = p => p.evaluate(() => [...document.querySelectorAll('.oc-exp > button, .oc-exp > a')].filter(e => e.getClientRects().length).length);
(async () => { const b = await chromium.launch();
  // 1. Tijdlijn, op drie schermen: dicht, open, kiezen, dicht
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['ipad', { width:820, height:1180 }], ['laptop', { width:1366, height:768 }]]) {
    const c = await b.newContext({ viewport:vp, serviceWorkers:'block', locale:'nl-BE', acceptDownloads:true }); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 140)));
    await p.goto(B + '/tijdlijn/', { waitUntil:'networkidle' }); await p.waitForTimeout(400); try { await p.locator('.oc-begin:visible').first().click({ timeout:1500 }); } catch {}
    await p.fill('#add-text', 'Lancering <b>x</b>'); await p.fill('#add-date', '2027-05-10'); await p.keyboard.press('Enter'); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(600);
    const k = p.locator('.oc-exp-open:visible');
    ok(await k.count() === 1, w + ': er staat één knop Download of deel (' + await k.count() + ')');
    ok(await keuzes(p) === 0, w + ': dicht staan er geen losse downloadknoppen');
    const m = await k.first().boundingBox(); ok(m && m.height >= 44 && m.x >= 0 && m.x + m.width <= vp.width, w + ': de knop is groot genoeg en past op het scherm');
    ok((await k.first().getAttribute('aria-expanded')) === 'false' && /Download of deel/.test(await k.first().innerText()), w + ': de knop zegt wat ze doet en dat ze dicht is');
    await k.first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
    const n = await keuzes(p); ok(n >= 3 && (await k.first().getAttribute('aria-expanded')) === 'true', w + ': open, ook met het toetsenbord: de keuzes staan er (' + n + ')');
    const klein = await p.evaluate(() => [...document.querySelectorAll('.oc-exp > button, .oc-exp > a')].filter(e => e.getClientRects().length).every(e => e.getBoundingClientRect().height >= 44));
    ok(klein, w + ': elke keuze is groot genoeg voor een vinger');
    const dl = await Promise.all([p.waitForEvent('download', { timeout:15000 }).catch(() => null), p.locator('.oc-exp > button:visible', { hasText:/Tekst/ }).first().click()]);
    ok(!!dl[0], w + ': regressie: een keuze downloadt nog echt (' + (dl[0] ? dl[0].suggestedFilename() : 'niets') + ')');
    await k.first().click(); await p.waitForTimeout(200); ok(await keuzes(p) === 0, w + ': nog eens klapt weer dicht');
    ok(!(await p.evaluate(() => !!document.querySelector('.milestone b, .ms b, main b > b'))) && !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), w + ': veiligheid en breedte: opmaak blijft tekst, niets steekt uit');
    ok(!errs.length, w + ': geen scriptfouten (' + errs.join(' / ') + ')');
    await c.close(); }
  // 2. Elke tool op gsm: nergens nog losse downloadknoppen onder je werk, en waar het blok staat, staat de knop
  const c = await b.newContext({ viewport:{ width:390, height:844 }, serviceWorkers:'block', locale:'nl-BE' }); const p = await c.newPage();
  const T = await (await fetch(B + '/tools.json')).json(); let met = 0;
  for (const t of (Array.isArray(T) ? T : T.tools)) {
    try { await p.goto(B + t.path, { waitUntil:'domcontentloaded' }); await p.waitForTimeout(450);
      const vb = p.locator('button:visible', { hasText:/^Voorbeeld bekijken$|^Bekijk een voorbeeld$|^Toon een voorbeeld$/ }).first(); if (await vb.count()) { await vb.click({ timeout:1500 }).catch(() => {}); await p.waitForTimeout(500); }
      const r = await p.evaluate(() => { const zie = e => e.getClientRects().length > 0; const R = [...document.querySelectorAll('.oc-exp')].filter(zie);
        return { rijen:R.length, los:R.filter(x => !x.hasAttribute('data-oc-open')).reduce((n, x) => n + [...x.querySelectorAll(':scope > button, :scope > a')].filter(zie).length, 0), knop:R.every(x => { const k = x.querySelector('.oc-exp-open'); return k && zie(k); }), breed:document.documentElement.scrollWidth > innerWidth + 1 }; });
      if (r.rijen) met++;
      ok(r.los === 0, t.id + ': geen losse downloadknoppen onder je werk (' + r.los + ')');
      ok(!r.rijen || r.knop, t.id + ': waar het blok staat, staat de knop Download of deel');
      ok(!r.breed, t.id + ': niets steekt uit op gsm');
    } catch (e) { ok(false, t.id + ': ' + String(e).slice(0, 80)); } }
  ok(met >= 10, 'het blok is in genoeg tools gezien om iets te bewijzen (' + met + ')');
  await b.close(); console.log('download-knop-18-19: ' + goed + '/' + (goed + fout) + ' goed'); process.exit(fout ? 1 : 0); })();
