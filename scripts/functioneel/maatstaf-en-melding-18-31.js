// v18.31: (1) het antwoord op "Waaraan zie je dat het af is?" is geen taak en geen onderdeel; (2) een deel dat je opsplitst, is niet "weg uit de bron";
// iets dat echt gewist is, wel; (3) een melding wacht zolang een venster of keuzevak open staat.
// BASE=http://127.0.0.1:8970 node scripts/functioneel/maatstaf-en-melding-18-31.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970); const S = process.env.SHOTS || '';
const fout = []; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
const NB = 'Digitaal onthaal', PE = [];
(async () => { const b = await chromium.launch();
  const c = await b.newContext({ viewport:{ width:390, height:844 }, isMobile:true, hasTouch:true, serviceWorkers:'block', locale:'nl-BE' }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => PE.push(String(e).slice(0, 160)));
  const open = async (u, ms) => { await p.goto(B + u, { waitUntil:'load' }); await p.waitForTimeout(ms); };
  const lees = k => p.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k), melding = () => p.evaluate(() => { const m = document.getElementById('ocs-melding'); return m && m.offsetParent !== null || m && getComputedStyle(m).display !== 'none' ? m.textContent.replace(/\s+/g, ' ').trim() : ''; });
  const taken = async () => (await lees('oc.share.mindmap')).lists[0].items.filter(i => i.type === 'taak').map(i => i.text);
  await open('/privacy/', 200);
  await p.evaluate(n => { const z = (k, v) => localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem('oc-app.welkom-weg', '1'); z('oc.project', { name:n, since:1 }); z('oc-app.projects', [n]);
    z('oc.share.opdracht', { id:'opdracht', tool:'Projectopdracht', updated:1, lists:[{ name:n, project:n, items:[{ type:'onderdeel', text:'Een aanmeldzuil' }, { type:'onderdeel', text:'Een afsprakenmodule' }] }] }); }, NB);
  // het Takenbord neemt de delen over vóór ze opgesplitst zijn
  await open('/mindmap/?sjabloon=productboom', 1500); ok((await taken()).join() === 'Een aanmeldzuil,Een afsprakenmodule', 'voor het opsplitsen: de twee delen zijn taken');
  await open('/kanban/', 1500); await p.locator('small:visible', { hasText:'taken uit' }).first().click(); await p.waitForSelector('.ocs-back');
  await p.locator('.ocs-back').getByText('alles', { exact:true }).first().click(); await p.click('.ocs-back .ocs-ok'); await p.waitForTimeout(600);
  // alleen een maatstaf invullen, dan ook een deel
  await open('/mindmap/?sjabloon=productboom', 1000); await p.getByText('Lijst', { exact:true }).click(); await p.waitForTimeout(300);
  const L = p.locator('[aria-label="Idee op niveau 2"]');
  await L.nth(1).fill('Aanmelden duurt 1 minuut'); await p.waitForTimeout(900);
  ok((await taken()).join() === 'Een aanmeldzuil,Een afsprakenmodule', 'maatstaf ingevuld: geen taak, en het deel zelf blijft een taak (' + (await taken()).join(', ') + ')');
  await L.nth(0).fill('Toestel bestellen'); await p.waitForTimeout(900);
  const alles = (await lees('oc.share.mindmap')).lists[0].items;
  ok((await taken()).join() === 'Toestel bestellen,Een afsprakenmodule' && !alles.some(i => i.text === 'Aanmelden duurt 1 minuut'), 'deel ingevuld: dat is de taak, de maatstaf ligt nergens klaar (ook niet als onderdeel)');
  await open('/mindmap/', 900); await p.evaluate(() => { save(); }); await p.waitForTimeout(500);
  ok(!(await taken()).includes('Aanmelden duurt 1 minuut') && JSON.stringify(await lees('mindmap.v1')).includes('Aanmelden duurt 1 minuut'), 'na herladen nog altijd geen taak, en de maatstaf staat in de kaart');
  // 2. opgesplitst is niet weg; gewist wel
  await open('/kanban/', 1300); ok(!/niet meer in|heet nu/.test(await melding()) && JSON.stringify(await lees('sprintflow_kanban_v5')).includes('Een aanmeldzuil'), 'Takenbord: een opgesplitst deel is niet weg en krijgt geen andere naam (' + (await melding()).slice(0, 60) + ')');
  if (S) await p.screenshot({ path:S + '/m-kanban.png' });
  await open('/mindmap/', 900); await p.evaluate(() => { const m = cur(), i = m.nodes.findIndex(n => n.text === 'Een afsprakenmodule'); let j = i + 1; while (j < m.nodes.length && m.nodes[j].level > m.nodes[i].level) j++; m.nodes.splice(i, j - i); save(); }); await p.waitForTimeout(500);
  await open('/kanban/', 1300); ok(/‘Een afsprakenmodule’ staat niet meer in/.test(await melding()), 'Takenbord: een echt gewist deel wordt wel gemeld (' + (await melding()).slice(0, 60) + ')');
  // 3. RACI: de melding wacht tot het keuzevak dicht is
  await p.evaluate(n => localStorage.setItem('oc.vanzelf', '1'), NB); await open('/raci/', 400);
  if (!(await p.isVisible('#task-input'))) { await p.locator('button:visible', { hasText:/^Begin/ }).first().click(); await p.waitForTimeout(400); }
  await p.fill('#task-input', 'Testtaak'); await p.press('#task-input', 'Enter'); await p.fill('#role-input', 'Sara'); await p.press('#role-input', 'Enter'); await p.waitForTimeout(300);
  await p.evaluate(() => ocShare.meld({ hernoemd:[], klaar:[], weg:[{ t:'Iets', bron:'Productboom' }] })); await p.waitForTimeout(250); ok(/Iets/.test(await melding()), 'RACI: de melding is er');
  await p.locator('[aria-label^="Testtaak, Sara"]').click(); await p.waitForSelector('.kies'); await p.waitForTimeout(450); ok(!(await melding()), 'keuzevak open: de melding wacht');
  if (S) await p.screenshot({ path:S + '/m-raci.png' });
  await p.waitForTimeout(9500); await p.locator('.kies-klaar').click({ timeout:2000 }); await p.waitForTimeout(450); ok(/Iets/.test(await melding()), 'keuzevak dicht: de melding komt terug, ook na lang wachten');
  await p.locator('#ocs-melding [data-m="ok"]').click(); await p.waitForTimeout(300); ok(!(await p.$('#ocs-melding')), 'Oké sluit ze');
  await p.evaluate(() => ocShare.meld({ hernoemd:[], klaar:[], weg:[{ t:'Iets', bron:'Productboom' }] })); await p.waitForTimeout(9800); ok(!(await p.$('#ocs-melding')), 'zonder venster verdwijnt ze vanzelf na negen seconden');
  ok(!PE.length, 'geen paginafouten ' + PE.join(' | ')); console.log(fout.length ? fout.length + ' FOUT' : 'alles ok'); await b.close(); process.exit(fout.length ? 1 : 0); })().catch(e => { console.error('CRASH', e.message.slice(0, 500)); process.exit(2); });
