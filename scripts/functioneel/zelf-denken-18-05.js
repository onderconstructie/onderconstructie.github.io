// v18.05: Waarom deze app? en het welkom zeggen waar de app om draait: het denkwerk doe je zelf.
// Waarom: een ijsberg (het antwoord is het topje, jouw denkwerk zit eronder), de kop, één alinea, drie punten. Geen bronregel: het boek staat alleen in het ontwerpdocument.
// Welkom: dezelfde drie punten en een zin die het denken bij jou legt. Past op een gewone gsm en een lage laptop zonder schuiven.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  const b = await chromium.launch();
  for (const [naam, w, h, past] of [['gsm', 390, 844, true], ['kleine gsm', 360, 640, false], ['ipad', 820, 1180, true], ['laptop', 1366, 768, true]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); const p = await c.newPage(); const e = []; p.on('pageerror', x => e.push(String(x)));
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForSelector('#wiz[open]'); await p.waitForTimeout(700);
    const wz = await p.evaluate(() => ({ p: document.querySelector('#wiz .wz-p').innerText.replace(/\s+/g, ' '), punten: [...document.querySelectorAll('.wz-punten li b')].map(x => x.textContent) }));
    ok(/Deze app zet je op weg en laat het denken bij jou: daar leer je van\./.test(wz.p) && wz.punten.join('|') === 'Stap voor stap.|AI pas op het einde.|Alleen van jou.', naam + ': het welkom legt het denken bij jou: ' + wz.p + ' / ' + wz.punten.join('|'));
    await p.click('#wz-skip'); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('#waarom-open').click()); await p.waitForTimeout(600);
    const d = await p.evaluate(() => { const d = document.querySelector('#waarom'), ij = d.querySelector('.wr-ijs'), r = ij.getBoundingClientRect(), dr = d.getBoundingClientRect(), tk = [...ij.querySelectorAll('text')].map(t => ({ t: t.textContent, r: t.getBoundingClientRect() }));
      return { h: d.querySelector('h2').textContent, p: d.querySelector('.wr-in > p:not(.wr-kick):not(.wr-bron)').innerText.replace(/\s+/g, ' '), punten: [...d.querySelectorAll('.wr-punten li b')].map(x => x.textContent).join('|'),
        ijs: r.width > 200 && r.height > 80 && r.bottom < d.querySelector('h2').getBoundingClientRect().top, ijsBoven: r.top >= dr.top, aria: ij.getAttribute('aria-label'), tekst: tk.map(x => x.t).join('|'), tekstBinnen: tk.every(x => x.r.left >= dr.left && x.r.right <= dr.right),
        zwart: [...ij.querySelectorAll('*')].some(x => /^rgb\(0, 0, 0\)$/.test(getComputedStyle(x).stroke) && getComputedStyle(x).strokeWidth !== '0px' && x.tagName !== 'text' && x.tagName !== 'svg' && x.tagName !== 'g'),
        logo: !!d.querySelector('.wr-logo') && d.querySelector('.wr-logo').getClientRects().length === 0, bron: (d.querySelector('.wr-bron') || {}).innerText, bronnen: d.querySelectorAll('.wr-bron').length, alles: d.innerText,
        schuif: d.scrollHeight > d.clientHeight + 1, breed: d.scrollWidth > d.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth }; });
    ok(d.h === 'Het denkwerk doe je zelf' && /wie het lastige denkwerk overslaat, leert er weinig van\. Deze app zet je op weg en laat het denken bij jou\./.test(d.p), naam + ': kop en alinea zeggen waarom: ' + d.h + ' / ' + d.p);
    ok(d.ijs && (!past || d.ijsBoven) && d.tekst === 'Het antwoord|Jouw denkwerk|Daar leer je van.' && d.tekstBinnen && /ijsberg/.test(d.aria) && !d.zwart && d.logo, naam + ': de ijsberg staat boven de kop, met zijn drie woorden binnen het venster, zonder zwart: ' + JSON.stringify([d.ijs, d.tekst, d.tekstBinnen, d.zwart, d.logo]));
    ok(d.punten === 'Stap voor stap.|AI pas op het einde.|Alleen van jou.', naam + ': dezelfde drie punten als het welkom: ' + d.punten);
    ok(d.bronnen === 0 && !/Mollick|Co-Existence/.test(d.alles), naam + ': geen bronregel in het venster (de app noemt het boek niet)');
    ok(!d.breed && (!past || !d.schuif), naam + ': niets te breed' + (past ? ', past zonder schuiven' : ''));
    ok(!e.length, naam + ': geen scriptfouten ' + e.join(' | ')); await c.close(); }
  await b.close(); console.log(`zelf-denken-18-05: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
