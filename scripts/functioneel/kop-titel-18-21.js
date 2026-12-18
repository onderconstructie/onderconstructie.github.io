// v18.21: in elke tool staat de titel op een gsm binnen de kop, onder niets anders, en botst het pictogram niet met de knoppen rechtsboven.
// Aanleiding: in Hartmeditatie zat de titel half achter de tabs en raakte het hartje het sterretje.
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8970';
let goed = 0, fout = 0; const ok = (v, t) => { if (v) goed++; else { fout++; console.log('  FOUT ' + t); } };
(async () => { const b = await chromium.launch();
  const T0 = await (await fetch(B + '/tools.json')).json(), T = Array.isArray(T0) ? T0 : T0.tools;
  for (const [w, vp] of [['gsm', { width:390, height:844 }], ['kleine gsm', { width:360, height:640 }]]) {
    const c = await b.newContext({ viewport:vp, serviceWorkers:'block', locale:'nl-BE' }); const p = await c.newPage(); let gezien = 0;
    for (const t of T) {
      try { await p.goto(B + t.path, { waitUntil:'domcontentloaded' }); await p.waitForTimeout(450);
        const r = await p.evaluate(() => { const h = document.querySelector('header[data-oc-kop]'); if (!h) return null; const t = h.querySelector('h1'); if (!t || !t.getClientRects().length) return null;
          const a = h.getBoundingClientRect(), q = t.getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
          const ac = h.querySelector('.oc-kop-acties'), ar = ac && ac.getClientRects().length ? ac.getBoundingClientRect() : null;
          const raakt = x => !!(x && ar && x.getClientRects().length && (() => { const z = x.getBoundingClientRect(); return z.left < ar.right - 1 && z.right > ar.left + 1 && z.top < ar.bottom - 1 && z.bottom > ar.top + 1; })());
          const pic = [...h.querySelectorAll('.logo-mark, .oc-logo, .logo')].filter(x => !x.querySelector('h1'));
          return { binnen:q.top >= a.top - 1 && q.bottom <= a.bottom + 1 && q.left >= -1 && q.right <= innerWidth + 1, vrij:!e || t.contains(e) || e.contains(t), botst:raakt(t) || pic.some(raakt), tekst:t.textContent.trim().slice(0, 30) }; });
        if (!r) continue; gezien++;
        ok(r.binnen, w + ' ' + t.id + ': de titel staat binnen de kop (' + r.tekst + ')');
        ok(r.vrij, w + ' ' + t.id + ': niets ligt over de titel');
        ok(!r.botst, w + ' ' + t.id + ': titel en pictogram botsen niet met de knoppen rechtsboven');
      } catch (e) { ok(false, w + ' ' + t.id + ': ' + String(e).slice(0, 80)); } }
    ok(gezien >= 65, w + ': bijna elke tool heeft een kop met een titel (' + gezien + ')');
    await c.close(); }
  await b.close(); console.log('kop-titel-18-21: ' + goed + '/' + (goed + fout) + ' goed'); process.exit(fout ? 1 : 0); })();
