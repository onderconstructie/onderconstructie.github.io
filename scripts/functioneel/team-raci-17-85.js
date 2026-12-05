// v17.85, uit de gebruikerstest van v17.75 (I6):
// - Projectleider en kernteam uit de Projectopdracht staan vanzelf als rol in de RACI-matrix (soort 'teamlid': alleen de RACI neemt ze over,
//   de Betrokkenenradar niet). De opdrachtgever blijft één keer.
// - "Werk bij uit de RACI-matrix" vult het kernteam aan: wie in de opdracht al staat, blijft; wie in de RACI een rol kreeg, komt erbij.
//   De projectleider en de opdrachtgever komen niet in het kernteam. Zonder iets nieuws komt er geen voorstel.
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FOUT ') + m); if (!c) fout++; };
(async () => { const b = await chromium.launch(), PE = [], P = 'Digitaal premieloket';
  const c = await b.newContext({ viewport:{ width:390, height:844 }, isMobile:true, hasTouch:true, serviceWorkers:'block', locale:'nl-BE' }); await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); } catch (e) {} });
  const p = await c.newPage(); p.on('pageerror', e => PE.push(p.url().replace(B, '') + ': ' + String(e).slice(0, 160))); p.on('dialog', d => d.accept());
  const open = async (u, ms) => { await p.goto(B + u, { waitUntil:'networkidle' }); await p.waitForTimeout(ms || 2500); };
  await open('/privacy/', 300);
  await p.evaluate(P => { localStorage.setItem('oc.project', JSON.stringify({ name:P, since:1 })); localStorage.setItem('oc-app.projects', JSON.stringify([P])); }, P);
  await open('/opdracht/', 1500);
  await p.evaluate(P => { const o = cur(); o.name = P; o.waarom = 'Aanvragen duren te lang'; o.opleveren = 'Een online loket'; o.opdrachtgever = 'Els Peeters'; o.projectleider = 'Sofie Maes'; o.kernteam = 'Jonas De Smet (IT), Fatima El Amrani (dossierbeheer), Lies Vandenbroucke (communicatie)'; o.vol = true; save(); if (typeof ocPublish === 'function') ocPublish(); }, P);
  await open('/opdracht/', 1500);
  let sh = await p.evaluate(() => JSON.parse(localStorage.getItem('oc.share.opdracht') || '{"lists":[]}').lists.flatMap(l => l.items).filter(i => i.type === 'teamlid').map(i => i.text + '/' + i.note));
  ok(sh.length === 4 && sh[0] === 'Sofie Maes/Projectleider' && sh.includes('Jonas De Smet (IT)/Kernteam'), 'Projectopdracht legt projectleider en drie teamleden klaar (' + sh.join(', ').slice(0, 90) + ')');
  await open('/raci/', 4000);
  let rol = await p.evaluate(() => cur().roles.map(r => r.name));
  ok(['Els Peeters', 'Sofie Maes', 'Jonas De Smet (IT)', 'Fatima El Amrani (dossierbeheer)', 'Lies Vandenbroucke (communicatie)'].every(n => rol.includes(n)) && rol.length === 5, 'RACI-matrix: opdrachtgever, projectleider en kernteam staan vanzelf als rol, elk één keer (' + rol.length + ')');
  await open('/stakeholders/', 2500);
  const st = await p.evaluate(() => { try { return ocShare.sources(['betrokkene'], 'stakeholders').flatMap(s => s.items.map(i => i.text)); } catch (e) { return ['?']; } });
  ok(!st.some(t => /Jonas|Fatima|Lies|Sofie/.test(t)), 'Betrokkenenradar: het team wordt daar niet aangeboden als betrokkene');
  await open('/opdracht/', 2000);
  ok(await p.evaluate(() => !aanbodNu.kernteam && cur().kernteam.split(',').length === 3), 'Projectopdracht: niets nieuws in de RACI, dus geen voorstel; het kernteam blijft drie mensen');
  await open('/raci/', 1500); await p.evaluate(() => { const m = cur(); m.roles.push({ id:'x' + Date.now(), name:'Externe leverancier' }); save(); }); await p.waitForTimeout(400);
  await open('/opdracht/', 2000);
  const voor = await p.evaluate(() => ({ a:aanbodNu.kernteam || '', wat:aanbodNu.kernteam ? BRON.kernteam.wat(aanbodNu.kernteam) : '' }));
  ok(/Externe leverancier/.test(voor.a) && /Fatima/.test(voor.a) && /Daar staat ook: Externe leverancier\. Wie hier al staat, blijft\./.test(voor.wat), 'Projectopdracht: het voorstel zegt wat erbij komt (' + voor.wat + ')');
  await p.evaluate(() => bronNeem('kernteam')); await p.waitForTimeout(600);
  const na = await p.evaluate(() => cur().kernteam);
  ok(/Jonas De Smet \(IT\)/.test(na) && /Fatima/.test(na) && /Lies/.test(na) && /Externe leverancier/.test(na) && !/Sofie/.test(na) && !/Els Peeters/.test(na), 'na "Werk bij": niemand weg, de nieuwe rol erbij, projectleider en opdrachtgever niet in het kernteam (' + na.slice(0, 110) + ')');
  await open('/opdracht/', 2000); ok(await p.evaluate(() => !aanbodNu.kernteam), 'daarna komt hetzelfde voorstel niet terug');
  await open('/raci/', 3500); rol = await p.evaluate(() => cur().roles.map(r => r.name)); ok(rol.length === 6 && rol.filter(n => /Externe/.test(n)).length === 1, 'RACI-matrix: geen dubbele rollen na het heen en weer (' + rol.length + ')');
  ok(!PE.length, 'geen paginafouten' + (PE[0] ? ' (' + PE[0] + ')' : ''));
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0); })();
