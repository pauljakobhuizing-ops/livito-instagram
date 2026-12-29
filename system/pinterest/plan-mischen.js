// Mischt Challenge- und Artikel-Pins: 12:30 Challenge, 20:30 Artikel, ab 02.01.2027. Prueft Ziele und Linkabstand.
const fs = require('fs'); const R = require('./pins-jahresstart.js'), S = require('./pins-challenges.js');
const mittag = ['s01','r12','s02','s03','s04','s05','s06','s07','s08','s09','s10','s11','s12','r13','r16'];
const abend = ['r01','r04','r02','r08','r06','r05','r11','r07','r18','r09','r15','r10','r14','r17'];
// r03 (52 Wochen) pausiert, bis es dazu eine eigene Vorlage gibt.
const alle = [...R.filter(p => p.id !== 'r03-52-wochen'), ...S], find = k => alle.find(p => p.id.startsWith(k + '-'));
for (const p of S) if (p.typ === 'kreise' && p.n * p.wert !== +p.ziel.replace(/\D/g, '')) throw Error('Ziel ' + p.id);
const plan = []; mittag.forEach((m, i) => [[m, '12:30'], [abend[i], '20:30']].filter(x => x[0]).forEach(([k, zeit]) => { const p = find(k);
  plan.push({ id:p.id, datum:`2027-01-${String(i + 2).padStart(2, '0')}`, zeit, board:p.board, titel:p.titel, text:p.text, alt:p.alt, h:p.h,
    link:`https://die-livito-methode.de${p.url}?utm_source=pinterest&utm_medium=social&utm_campaign=jahresstart-2027&utm_content=${p.id}`, bild:`media/pinterest/${p.id}.png` }); }));
if (new Set(plan.map(p => p.id)).size !== alle.length) throw Error('Pins fehlen oder doppelt');
const last = {}; for (const p of plan) { const u = p.link.split('?')[0], t = Date.parse(p.datum); if (last[u] && (t - last[u]) / 864e5 < 7) throw Error('Abstand ' + u); last[u] = t;
  if (p.titel.length > 100 || p.text.length > 270 || /[–—]/.test(JSON.stringify(p))) console.log('Text pruefen', p.id); }
fs.writeFileSync('plan-jahresstart.json', JSON.stringify(plan, null, 1));
let m = `# Pinterest-Runde 3: 29 Pins zum Jahresstart\n\nStand 29.12.2026. Von Paul freigegeben am 29.12.2026. 2. bis 16. Januar 2027, zwei Pins am Tag, am 16. einer. Mittags meist eine Spar-Challenge.\n`;
for (const p of plan) m += `\n## ${p.datum.slice(8)}.01., ${p.zeit} Uhr: ${p.h}\n\n- Titel: ${p.titel}\n- Beschreibung: ${p.text}\n- Pinnwand: ${p.board}\n- Ziel: ${p.link.split('?')[0]}\n`;
fs.writeFileSync('/mnt/project-files/pinterest/Jahresstart-Pins-Runde-3.md', m); console.log(plan.length, 'Pins im Plan');
