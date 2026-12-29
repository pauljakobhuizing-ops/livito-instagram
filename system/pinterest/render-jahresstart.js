// Rendert Pins per Node-Playwright: node render-jahresstart.js [Praefix]; Ausgabe media/pinterest/<id>.png
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const pre = process.argv[2] || 'r', out = path.join(__dirname, '../../media/pinterest');
  const b = await chromium.launch(), pg = await b.newPage({ viewport:{ width:1000, height:1500 } });
  await pg.goto('file://' + path.join(__dirname, 'pin.html')); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(400);
  const ids = (await pg.$$eval('.pin', e => e.map(x => x.id))).filter(i => i.startsWith(pre));
  for (const i of ids) {
    const o = await pg.$eval('#' + i, e => { const m = e.querySelector('.mitte'); return e.scrollHeight > e.clientHeight || e.scrollWidth > e.clientWidth || m.scrollHeight > m.clientHeight + 1 || m.scrollWidth > m.clientWidth; });
    await pg.locator('#' + i).screenshot({ path: `${out}/${i}.png` }); if (o) console.log('UEBERLAUF', i);
  }
  console.log(ids.length, 'Pins'); await b.close();
})();
