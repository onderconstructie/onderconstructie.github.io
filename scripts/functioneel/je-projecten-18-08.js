// v18.08: "Je projecten" op iPad en laptop is zo hoog als zijn inhoud (geen wit gat onder één project) en groeit hoogstens tot het scherm; dan schuift de lijst.
// Hernoem en Dossier zijn twee gelijke knoppen naast elkaar: rechts in de kaart op breed scherm, onder de naam op gsm. Met het toetsenbord krijgt de kaart één rand, geen tweede erbinnen.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  const b = await chromium.launch(); const e = [];
  const open = async (vp, namen) => { const c = await b.newContext({ viewport: vp, serviceWorkers: 'block' }); await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); } catch {} });
    const p = await c.newPage(); p.on('pageerror', x => e.push(String(x))); await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
    await p.evaluate(N => { N.forEach(x => zetProject(x)); renderProject(); }, namen); await p.waitForTimeout(400); await p.locator('#proj-open').click(); await p.waitForTimeout(500); return p; };
  const maat = p => p.evaluate(() => { const r = x => { const q = x.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height, r: q.right, b: q.bottom }; }, d = document.getElementById('pjs'), nu = d.querySelector('.pj.nu'), a = nu.querySelector('.pj-acties'), k = [...a.children], inn = document.getElementById('pjs-in'), voet = document.querySelector('.pjs-voet');
    return { d: r(d), nu: r(nu), op: r(nu.querySelector('.pj-open')), k: k.map(x => ({ t: x.textContent.trim(), ...r(x), rad: getComputedStyle(x).borderRadius, f: getComputedStyle(x).fontSize })), schuif: inn.scrollHeight > inn.clientHeight + 1, voet: r(voet), vh: innerHeight, vw: innerWidth, breed: document.documentElement.scrollWidth, n: d.querySelectorAll('.pj').length }; });
  for (const [naam, vp] of [['laptop', { width: 1366, height: 800 }], ['iPad', { width: 1024, height: 768 }], ['iPad staand', { width: 768, height: 1024 }]]) {
    let p = await open(vp, ['Digitaal premieloket']), m = await maat(p);
    ok(m.d.h < 340 && m.d.h > 200, `${naam}, 1 project: het venster is zo hoog als zijn inhoud (${Math.round(m.d.h)})`);
    ok(m.d.w <= 576 + 1 && Math.abs((m.d.x + m.d.r) / 2 - m.vw / 2) < 9 && Math.abs((m.d.y + m.d.b) / 2 - m.vh / 2) < 2, `${naam}: het venster staat in het midden en is niet breder dan 576`);
    ok(m.k.length === 2 && m.k[0].t === 'Hernoem' && m.k[1].t === 'Dossier', `${naam}: eerst Hernoem, dan Dossier (${m.k.map(x => x.t)})`);
    ok(Math.abs(m.k[0].y - m.k[1].y) < 1 && Math.abs(m.k[0].h - m.k[1].h) < 1 && m.k[0].h >= 44 && m.k[0].r <= m.k[1].x, `${naam}: twee even hoge knoppen naast elkaar, minstens 44 hoog`);
    ok(m.k[0].rad === m.k[1].rad && m.k[0].f === m.k[1].f, `${naam}: zelfde afronding en lettergrootte`);
    ok(m.k[0].x >= m.op.r - 1 && m.k[1].r <= m.nu.r - 8 && Math.abs((m.k[0].y + m.k[0].h / 2) - (m.nu.y + m.nu.h / 2)) < 2, `${naam}: de knoppen staan rechts in de kaart, in het midden van de hoogte`);
    ok(m.breed <= m.vw, `${naam}: de pagina is niet breder dan het scherm`);
    // toetsenbord: één rand rond de kaart
    await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab'); await p.waitForTimeout(150);
    const f = await p.evaluate(() => { const a = document.activeElement, li = a.closest('.pj'); return { kl: a.className, zicht: a.matches(':focus-visible'), lijn: getComputedStyle(a).outlineStyle, sch: li ? getComputedStyle(li).boxShadow : '' }; });
    ok(f.kl === 'pj-open' && f.zicht && f.lijn === 'none' && /0\.3\)/.test(f.sch), `${naam}: met het toetsenbord krijgt de kaart één rand (${f.kl}, ${f.lijn})`);
    await p.context().close();
    p = await open(vp, Array.from({ length: 14 }, (_, i) => 'Project ' + (i + 1))); m = await maat(p);
    ok(m.n >= 8 && m.d.h <= m.vh - 47 && m.d.h <= 705 && m.schuif && m.voet.b <= m.d.b + 1 && m.d.y >= 0, `${naam}, veel projecten: het venster blijft binnen het scherm en de lijst schuift (${Math.round(m.d.h)} van ${m.vh})`);
    await p.locator('#pjs-nieuw').click({ trial: true }); ok(true, `${naam}: Nieuw project blijft aanklikbaar`);
    await p.context().close();
  }
  for (const vp of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) {
    const p = await open(vp, ['Herinrichting van het onthaal en de balie', 'Digitaal premieloket voor alle inwoners']), m = await maat(p), naam = 'gsm ' + vp.width;
    ok(Math.abs(m.d.h - m.vh) < 1 && m.d.y === 0, `${naam}: het scherm blijft volledig`);
    ok(m.k.length === 2 && m.k[0].y >= m.op.b - 1 && m.k[1].b <= m.nu.b - 8 && Math.abs(m.k[0].y - m.k[1].y) < 1 && m.k[0].h >= 44, `${naam}: Hernoem en Dossier staan onder de naam, naast elkaar`);
    ok(m.k[1].r <= m.nu.r && m.breed <= m.vw, `${naam}: niets valt buiten de kaart of het scherm`);
    const rest = await p.evaluate(() => [...document.querySelectorAll('.pj:not(.nu) .pj-acties')].map(a => [...a.children].map(x => x.textContent.trim()).join()));
    ok(rest.length === 1 && rest[0] === 'Dossier', `${naam}: een ander project heeft alleen Dossier (${rest})`);
    await p.locator('.pj.nu .pj-dos').click(); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => current === 'dossier' && !document.getElementById('pjs').open), `${naam}: Dossier opent het dossier`);
    await p.context().close();
  }
  ok(!e.length, 'geen fouten in de app' + (e[0] ? ' (' + e[0] + ')' : ''));
  await b.close(); console.log(`je-projecten-18-08: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
