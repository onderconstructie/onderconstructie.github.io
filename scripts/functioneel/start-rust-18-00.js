// v18.04: de link staat in de voet (gsm: Even pauze, breder: Hoofd vol? Even pauze), niet meer op Start.
// v18.00: op Start stond onder de doelen één lichte regel "Hoofd vol? Kom even tot rust". Geen vijfde doel: het blijven er vier.
// v18.02: de link heet "Druk even op pauze", met een pauzeknop, zonder onderstreping. v18.03: de kring errond is weg, niets pulseert.
// v18.01: een tik opent het venster Kom even tot rust met alleen de vier pauzetools (Adem, Hier & Nu, Hartmeditatie, Relaxroulette); een rij opent de tool. Op gsm, iPad en laptop in beeld, 44px hoog, niets breder dan het scherm.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  const b = await chromium.launch();
  for (const [naam, w, h] of [['gsm', 390, 844], ['ipad', 820, 1180], ['laptop', 1366, 768]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await c.addInitScript(() => { try { if (!localStorage.getItem('oc-app.welkom-weg')) localStorage.setItem('oc-app.welkom-weg', 'true'); } catch {} });
    const p = await c.newPage(); const e = []; p.on('pageerror', x => e.push(String(x)));
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
    const s = await p.evaluate(() => { const k = document.querySelector('#sh-rust-k'), r = k.getBoundingClientRect();
      return { t: k.innerText.replace(/\s+/g, ' ').trim(), inVoet: !!k.closest('footer .ft-links'), stijl: k.className, kh: r.height, ic: !!k.querySelector('svg'), opStart: !!document.querySelector('#sh-rust, #start .sh-rust'),
        beweegt: [k, ...k.querySelectorAll('*')].map(e => getComputedStyle(e).animationName).join(), doelen: document.querySelectorAll('#stiles .stile').length, breed: document.documentElement.scrollWidth > innerWidth }; });
    ok(s.inVoet && s.stijl === 'ft-link' && s.ic && s.t === (w < 700 ? 'Even pauze' : 'Hoofd vol? Even pauze'), naam + ': v18.04: de link staat in de voet, als gewone voetlink met pictogram: ' + s.t);
    ok(!s.opStart && s.doelen === 4, naam + ': op Start staat de regel niet meer, het blijven vier doelen');
    ok(s.kh >= 44 && !s.breed && /^none(,none)*$/.test(s.beweegt), naam + ': 44px hoog, niets te breed, niets beweegt: ' + JSON.stringify(s));
    await p.evaluate(() => document.querySelector('#sh-rust-k').scrollIntoView({ block: 'center' }));
    await p.click('#sh-rust-k'); await p.waitForTimeout(600);
    const d = await p.evaluate(() => { const d = document.querySelector('#rust'); return { open: d.open, h: d.querySelector('h2').textContent, rijen: [...d.querySelectorAll('.rust-rij')].map(r => r.querySelector('b').textContent.replace(/\u00AD/g, '')), ic: [...d.querySelectorAll('.rust-rij .wr-ic img')].filter(i => i.complete && i.naturalWidth > 0).length, laag: Math.min(...[...d.querySelectorAll('.rust-rij')].map(r => r.getBoundingClientRect().height)), schuif: d.scrollHeight > d.clientHeight + 1, breed: d.scrollWidth > d.clientWidth + 1, focus: document.activeElement.className }; });
    ok(d.open && d.h === 'Kom even tot rust' && d.rijen.join() === 'Adem,Hier & Nu,Hartmeditatie,Relaxroulette' && d.ic === 4, naam + ': een tik opent het venster met alleen de vier pauzetools, elk met pictogram: ' + JSON.stringify(d));
    ok(d.laag >= 44 && !d.schuif && !d.breed && /rust-rij/.test(d.focus), naam + ': rijen van minstens 44px, past zonder schuiven, focus op de eerste rij');
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    ok(await p.evaluate(() => !document.querySelector('#rust').open && document.activeElement.id === 'sh-rust-k'), naam + ': Esc sluit, de focus staat terug op de link');
    await p.click('#sh-rust-k'); await p.waitForTimeout(400); await p.click('#rust .rust-rij[data-rust="adem"]'); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => !document.querySelector('#rust').open && current === 'adem' && document.documentElement.classList.contains('in-tool')), naam + ': een rij opent de tool (Adem)');
    ok(!e.length, naam + ': geen scriptfouten ' + e.join(' | ')); await c.close(); }
  await b.close(); console.log(`start-rust-18-00: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
