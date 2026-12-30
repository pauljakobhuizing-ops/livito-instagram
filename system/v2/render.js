// Rendert Beiträge aus posts.js mit Node-Playwright (läuft in der Cloud, ersetzt render.py ohne Python-Playwright).
// Aufruf: node render.js [id ...] [--nur-karussell] [--nur-reel] [--stills]
// Karussells -> media/v2/<id>-<n>.png, Reels -> media/v2/<id>.mp4 und <id>-cover.jpg, --stills -> system/v2/frames/<id>-<k>.png
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync, spawn } = require('child_process'), { once } = require('events');
const W = __dirname, OUT = path.join(W, '../../media/v2'), KLANG = path.join(W, '../klang'), FPS = 30;
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), flag = f => process.argv.includes(f);
const idxPath = path.join(OUT, 'index.json'), idx = fs.existsSync(idxPath) ? JSON.parse(fs.readFileSync(idxPath)) : {};
const seite = async (b, datei, height) => { const pg = await b.newPage({ viewport: { width: 1080, height }, deviceScaleFactor: 1 });
  await pg.goto('file://' + path.join(W, datei)); await pg.evaluate(() => document.fonts.ready.then(() => 1)); await pg.waitForTimeout(400); return pg; };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const gefunden = new Set(), b = await chromium.launch();
  if (!flag('--nur-reel') && !flag('--stills')) {
    const pg = await seite(b, 'karussell.html', 1350), over = [];
    let ids = await pg.$$eval('.slide', e => e.map(x => x.id)); if (args.length) ids = ids.filter(i => args.includes(i.replace(/-[^-]*$/, '')));
    for (const i of ids) { gefunden.add(i.replace(/-[^-]*$/, '')); await pg.locator(`[id="${i}"]`).screenshot({ path: `${OUT}/${i}.png` });
      if (await pg.$eval(`[id="${i}"]`, e => e.scrollHeight > e.clientHeight)) over.push(i); }
    console.log('Folien:', ids.length, 'Ueberlauf:', over); await pg.close();
  }
  if (!flag('--nur-karussell')) {
    const pg = await seite(b, 'reel.html', 1920);
    let rids = await pg.evaluate(() => POSTS.filter(p => p.typ === 'reel').map(p => p.id)); if (args.length) rids = rids.filter(i => args.includes(i));
    for (const rid of rids) {
      gefunden.add(rid); const { dur, cover } = await pg.evaluate(id => setPost(id), rid);
      const { klang, loop } = await pg.evaluate(id => { const p = POSTS.find(p => p.id === id); return { klang: F[p.format].klang, loop: !!p.loop }; }, rid);
      if (flag('--stills')) { fs.mkdirSync(W + '/frames', { recursive: true });
        const ts = await pg.evaluate(() => SEGS.map(s => Math.max(s.a + .5, (s.a + s.b) / 2)));
        for (let k = 0; k < ts.length; k++) { await pg.evaluate(t => setTime(t), ts[k]); await pg.screenshot({ path: `${W}/frames/${rid}-${k}.png` }); } continue; }
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-')), fade = loop ? `afade=t=in:st=0:d=0.04,afade=t=out:st=${dur - .04}:d=0.04` : `afade=t=in:st=0:d=0.3,afade=t=out:st=${dur - 1.2}:d=1.2`;
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-stream_loop', '-1', '-i', `${KLANG}/${klang}`, '-t', String(dur), '-af', fade, `${tmp}/bett.wav`]);
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', `${tmp}/bett.wav`,
        '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-preset', 'veryfast', '-r', String(FPS), '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', `${OUT}/${rid}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
      const ende = once(ff, 'close');
      for (let k = 0; k < Math.round(dur * FPS); k++) { await pg.evaluate(t => setTime(t), k / FPS); if (!ff.stdin.write(await pg.screenshot({ type: 'jpeg', quality: 92 }))) await once(ff.stdin, 'drain'); }
      ff.stdin.end(); const [code] = await ende; if (code) throw Error('ffmpeg ' + rid);
      await pg.evaluate(t => setTime(t), cover); await pg.screenshot({ path: `${OUT}/${rid}-cover.jpg`, type: 'jpeg', quality: 88 });
      idx[rid] = { dur, cover_ms: Math.trunc(cover * 1000) }; console.log('Reel', rid, dur, 's');
    }
  }
  await b.close(); const fehlt = args.filter(a => !gefunden.has(a)); if (fehlt.length && !(flag('--nur-karussell') || flag('--nur-reel') || flag('--stills'))) throw Error('Nicht in posts.js: ' + fehlt);
  fs.writeFileSync(idxPath, JSON.stringify(idx, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
