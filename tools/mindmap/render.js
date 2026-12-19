// Render a sketch mind map and check its spacing.
//   node tools/mindmap/render.js tools/mindmap/maps/<name>.js <out.png> [--scale 2]
// Prints every pair of texts that touch (closer than GAP px) and any text near the frame edge,
// and exits 1 if there are any, so the layout can be nudged and re-run. Text drawn inside one
// doodle (the phone's "15 / MIN") or inside the centre box is not compared with itself.
const path = require('path');
const { pathToFileURL } = require('url');
let chromium;
try { ({ chromium } = require('playwright-core')); } catch { ({ chromium } = require('playwright')); }

// Use the browser already on the machine: CHROME_PATH, else installed Chrome, else Edge,
// else a Playwright-managed Chromium if there is one.
async function launch() {
  if (process.env.CHROME_PATH) return chromium.launch({ executablePath: process.env.CHROME_PATH });
  const errs = [];
  for (const opt of [{ channel: 'chrome' }, { channel: 'msedge' }, {}]) {
    try { return await chromium.launch(opt); } catch (e) { errs.push(e.message.split('\n')[0]); }
  }
  throw new Error('no browser found. Install Chrome, or set CHROME_PATH.\n' + errs.join('\n'));
}

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const scale = Number(flag('--scale', 2));
const [mapArg, outArg] = args;
if (!mapArg || !outArg) { console.error('usage: node render.js <map.js> <out.png> [--scale 2]'); process.exit(2); }

const W = 2000, H = 1400, GAP = 6, EDGE = 30;
(async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: scale });
  const engine = path.join(__dirname, 'engine.html');
  const map = path.relative(__dirname, path.resolve(mapArg)).split(path.sep).join('/');
  await page.goto(pathToFileURL(engine).href + '?map=' + encodeURIComponent(map));   // works on Windows paths too
  await page.waitForFunction(() => window.FIT, null, { timeout: 15000 });
  const fit = await page.evaluate(() => window.FIT);
  if (fit.error) { console.error(fit.error); await browser.close(); process.exit(2); }
  await page.waitForTimeout(200);
  await page.screenshot({ path: outArg, clip: { x: 0, y: 0, width: W, height: H } });

  const rep = await page.evaluate(({ GAP, EDGE, W, H }) => {
    const layer = (t) => t.closest('#icons') ? 'icons' : t.closest('#center') ? 'center' : 'text';
    const els = [...document.querySelectorAll('text')].map(t => ({
      n: t.textContent.replace(/\s+/g, ' ').slice(0, 28), l: layer(t), r: t.getBoundingClientRect() }));
    const touching = [];
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
      const a = els[i], c = els[j];
      if (a.l !== 'text' && a.l === c.l) continue;
      const p = a.r, q = c.r;
      if (p.left < q.right + GAP && q.left < p.right + GAP && p.top < q.bottom + GAP && q.top < p.bottom + GAP)
        touching.push(`"${a.n}"  <>  "${c.n}"`);
    }
    const edge = els.filter(e => e.r.left < EDGE || e.r.top < EDGE || e.r.right > W - EDGE || e.r.bottom > H - EDGE)
      .map(e => `"${e.n}"`);
    return { touching, edge };
  }, { GAP, EDGE, W, H });
  await browser.close();

  console.log(`rendered ${outArg} (${W * scale}x${H * scale})`);
  for (const t of rep.touching) console.log('  TOUCHING  ' + t);
  for (const e of rep.edge) console.log('  NEAR EDGE ' + e);
  if (rep.touching.length || rep.edge.length) { console.log('spacing: FAIL. Nudge the layout and re-run.'); process.exit(1); }
  console.log('spacing: OK (no texts touching, none near the edge). Now look at the PNG for text over doodles or branches.');
})();
