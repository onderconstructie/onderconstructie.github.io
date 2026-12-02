// "Waarom zo?" onderaan in Hoe werkt dit? (v17.73, proef in Eerst alleen): hoe stevig de onderbouwing is (draad met drie knopen),
// wat de tool niet doet, hoogstens één regel bron. Werkt ook zonder JavaScript, past op elk scherm, voert niets uit.
const { chromium } = require('playwright');
(async () => {
  const BASE = process.env.BASE || 'http://127.0.0.1:8970', b = await chromium.launch(); let fout = 0;
  const ok = (v, t) => { console.log((v ? 'ok   ' : 'FOUT ') + t); if (!v) fout++; };
  const MATEN = [[320, 640], [390, 844], [820, 1180], [1366, 900]];
  for (const [w, h] of MATEN) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); const fouten = [];
    p.on('pageerror', e => fouten.push(e.message));
    await p.goto(BASE + '/eerst-alleen/#hoe-werkt-dit'); await p.waitForTimeout(700);
    const r = await p.evaluate(() => {
      const d = document.querySelector('details.explain'), w = d && d.querySelector('.oc-w');
      const rect = w && w.getBoundingClientRect();
      return { open: !!(d && d.open), binnen: !!w && !!w.closest('.oc-u-doe'), titel: w && w.querySelector('.oc-w-titel').textContent,
        aan: w ? w.querySelectorAll('.oc-w-draad i.aan').length : -1, knopen: w ? w.querySelectorAll('.oc-w-draad i').length : -1,
        label: w && w.querySelector('.oc-w-stevig').textContent.trim(), bron: w ? w.querySelectorAll('.oc-w-bron').length : -1,
        grens: w && /Wat de tool niet doet/.test(w.textContent), chip: [...document.querySelectorAll('.oc-u-chip')].some(c => /Prioriteren/.test(c.textContent)),
        breed: document.documentElement.scrollWidth > innerWidth, inBeeld: rect && rect.left >= 0 && rect.right <= innerWidth + 0.5,
        handlers: w ? [...w.querySelectorAll('*')].some(e => [...e.attributes].some(a => /^on/i.test(a.name))) : true,
        dubbel: w && document.querySelector('.oc-u-intro') && document.querySelector('.oc-u-intro').textContent.includes(w.querySelector('p').textContent.slice(0, 40)) };
    });
    const tag = w + ' px: ';
    ok(r.open && r.binnen, tag + 'Waarom zo? staat in Hoe werkt dit?');
    ok(r.titel === 'Waarom zo?' && r.knopen === 3 && r.aan === 3 && r.label === 'Stevig onderbouwd', tag + 'drie knopen aan, met het woord erbij');
    ok(r.grens && r.bron === 1, tag + 'wat de tool niet doet, en één regel bron');
    ok(r.chip, tag + 'Prioriteren staat bij Werkt samen met');
    ok(!r.breed && r.inBeeld, tag + 'niets buiten het scherm');
    ok(!r.handlers && !r.dubbel, tag + 'geen inline handlers, geen herhaling van de inleiding');
    ok(!fouten.length, tag + 'geen fouten in de pagina' + (fouten.length ? ' (' + fouten[0] + ')' : ''));
    if (process.env.SHOTS) { const el = await p.$('details.explain'); await el.screenshot({ path: process.env.SHOTS + '/waarom-' + w + '.png' }); }
    await p.close();
  }
  // zonder JavaScript blijft het leesbaar
  const c = await b.newContext({ javaScriptEnabled: false }); const p = await c.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto(BASE + '/eerst-alleen/'); await p.evaluate(() => { document.querySelector('details.explain').open = true; }).catch(() => {});
  const t = await p.$eval('details.explain', d => d.textContent);
  ok(/Waarom zo\?/.test(t) && /Stevig onderbouwd/.test(t), 'zonder JavaScript: de tekst staat er');
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0);
})();
