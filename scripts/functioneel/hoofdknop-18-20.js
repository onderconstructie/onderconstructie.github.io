// v18.20: één volle groene knop per beginscherm (panel v18.14, punt 5), en een kortere uitleg bij Vergadernotities.
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8970';
let goed = 0, fout = 0; const ok = (v, t) => { if (v) goed++; else { fout++; console.log('  FOUT ' + t); } };
// volle groene knoppen die je ziet, buiten kop, menu's en vensters
const vol = p => p.evaluate(() => [...document.querySelectorAll('button, a')].filter(e => e.getClientRects().length && !e.closest('header, .oc-kop, dialog, details, [role="menu"]')).filter(e => { const k = getComputedStyle(e).backgroundColor.match(/[\d.]+/g) || [], q = e.getBoundingClientRect(); return k.length >= 3 && +k[1] > 110 && +k[0] < 60 && +k[2] < 140 && (k[3] === undefined || +k[3] > 0.9) && q.width > 60 && q.top < innerHeight && q.bottom > 0; }).map(e => e.textContent.trim().slice(0, 18)));
(async () => { const b = await chromium.launch();
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['ipad', { width:820, height:1180 }], ['laptop', { width:1366, height:768 }]]) {
    const c = await b.newContext({ viewport:vp, serviceWorkers:'block', locale:'nl-BE' }); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 140)));
    for (const t of ['projectbudget', 'kennisbank']) {
      await p.goto(B + '/' + t + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(400);
      const zie = s => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }, s);
      ok(await zie('#ocStart') && !(await zie('#form')), w + ' ' + t + ': het beginscherm toont de startkaart, niet het formulier eronder');
      const g = await vol(p); ok(g.length === 1 && /^Begin/.test(g[0]), w + ' ' + t + ': één volle groene knop, Begin (' + g.join(' | ') + ')');
      await p.locator('#ocStart .oc-begin').click(); await p.waitForTimeout(700); await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(200);
      ok(await zie('#form') && !(await zie('#ocStart')), w + ' ' + t + ': na Begin staat het formulier er');
      await p.fill('#name', 'Drukwerk <b>x</b>'); await p.reload({ waitUntil:'networkidle' }); await p.waitForTimeout(400);
      await p.evaluate(() => { try { localStorage.clear(); } catch (e) {} }); await p.reload({ waitUntil:'networkidle' }); await p.waitForTimeout(400);
      await p.locator('#example').click(); await p.waitForTimeout(700);
      ok(await zie('#form') && !(await zie('#ocStart')), w + ' ' + t + ': regressie: met het voorbeeld staat het formulier er');
      ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), w + ' ' + t + ': niets steekt uit');
      await p.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
    }
    // een gekozen keuze is lichtgroen: alleen de hoofdknop is vol groen
    for (const [t, sel] of [['vergaderkost', '.chip.active'], ['mixer', '.mode button[aria-pressed="true"]'], ['focus', '.mode-tab.active'], ['hart', '.recipient-chip.active']]) {
      await p.goto(B + '/' + t + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
      const k = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const c = getComputedStyle(e), f = x => (x.match(/[\d.]+/g) || []).map(Number), bg = f(c.backgroundColor), fg = f(c.color), L = v => { const a = v.slice(0, 3).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; }; const l1 = L(bg), l2 = L(fg); return { licht:bg[0] > 200 && bg[1] > 230, contrast:(Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05), h:e.getBoundingClientRect().height }; }, sel);
      ok(k && k.licht, w + ' ' + t + ': de gekozen keuze is lichtgroen, niet vol groen');
      ok(k && k.contrast >= 4.5, w + ' ' + t + ': de tekst op de gekozen keuze is goed leesbaar (' + (k ? k.contrast.toFixed(1) : '?') + ')');
    }
    if (w === 'gsm') {
      await p.goto(B + '/notities/', { waitUntil:'networkidle' }); await p.waitForTimeout(600);
      const m = await p.evaluate(() => (document.querySelector('.oc-u-meta') || {}).textContent || ''); const min = +(m.match(/(\d+) minu/) || [])[1];
      ok(min <= 2, 'de uitleg van Vergadernotities leest in hooguit 2 minuten (' + m + ')');
      const u = await p.evaluate(() => { const d = document.querySelector('details.explain'); return d ? d.textContent : ''; });
      ok(/Typen twee mensen in dezelfde regel/.test(u) && /niet op een iPhone of iPad/.test(u), 'wat je moet weten over samenwerken staat er nog');
      ok(!/<script|onerror=/i.test(await p.evaluate(() => document.querySelector('details.explain').innerHTML)), 'veiligheid: geen script in de uitleg');
    }
    ok(!errs.length, w + ': geen scriptfouten (' + errs.join(' / ') + ')');
    await c.close(); }
  await b.close(); console.log('hoofdknop-18-20: ' + goed + '/' + (goed + fout) + ' goed'); process.exit(fout ? 1 : 0); })();
