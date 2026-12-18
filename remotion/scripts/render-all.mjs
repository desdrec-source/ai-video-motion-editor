// Bulk renderer: bundles once, renders every shot in the manifest.
//   node scripts/render-all.mjs                 -> render all (unchanged shots are skipped)
//   node scripts/render-all.mjs LevelsOverview  -> render only these ids
//   node scripts/render-all.mjs --still         -> render a poster PNG per shot instead of video
//   node scripts/render-all.mjs --force         -> re-render even if the shot looks unchanged
//   node scripts/render-all.mjs --scale=2       -> 2x output (only for a 4K master; see make-tsx)
// Opaque shots -> out/<id>.mp4 (h264). transparent:true shots -> out/<id>.mov (ProRes 4444 + alpha).
//
// Default scale is 1: shots are authored at delivery size (1920x1080 / 1080x1920) and brand.md §7
// delivers 1080p. 2x renders 4x the pixels (and 4x the ProRes for alpha shots) for no visible gain
// on a 1080p master.
//
// Skip-if-unchanged: each output records a fingerprint of everything that can change its pixels
// that we can see cheaply — the shot file and every local file it imports (followed recursively), src/lib,
// brand.ts, fonts.ts, Root/index, the lockfile, the render options, and the size+mtime of every
// file under media/library and media/projects/<group>. A shot is skipped only if its output exists
// and that fingerprint matches. Pass --force after changing anything else it depends on.
import { bundle } from '@remotion/bundler';
import { selectComposition, renderMedia, renderStill } from '@remotion/renderer';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'fs';
import { createHash } from 'crypto';
import { fileURLToPath } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mediaRoot = path.join(root, '..', 'media');
const args = process.argv.slice(2);
const stillMode = args.includes('--still');
const force = args.includes('--force');
const scaleArg = args.find((a) => a.startsWith('--scale='));
const SCALE = scaleArg ? Number(scaleArg.split('=')[1]) : 1;
const onlyIds = args.filter((a) => !a.startsWith('--'));

const manifest = JSON.parse(readFileSync(path.join(root, 'src', 'shots.manifest.json'), 'utf8'));
const outDir = path.join(root, 'out');
mkdirSync(outDir, { recursive: true });
const cachePath = path.join(outDir, '.render-cache.json');
const cache = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, 'utf8')) : {};

// ---- fingerprinting ----
function walk(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const p = path.join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}
const fileHash = (h, p) => { h.update(path.relative(root, p)); h.update('\0'); h.update(readFileSync(p)); h.update('\0'); };
const statHash = (h, p) => { const st = statSync(p); h.update(`${path.relative(mediaRoot, p)}:${st.size}:${st.mtimeMs}\n`); };

// shared inputs: hashed once per run
const shared = createHash('sha256');
for (const p of walk(path.join(root, 'src', 'lib'))) fileHash(shared, p);
for (const f of ['brand.ts', 'fonts.ts', 'Root.tsx', 'index.ts']) {
  const p = path.join(root, 'src', f);
  if (existsSync(p)) fileHash(shared, p);
}
for (const f of ['package-lock.json']) {
  const p = path.join(root, f);
  if (existsSync(p)) fileHash(shared, p);
}
for (const p of walk(path.join(mediaRoot, 'library'))) statHash(shared, p);
const sharedDigest = shared.digest('hex');

const groupDigests = new Map();
function groupDigest(group) {
  if (!groupDigests.has(group)) {
    const h = createHash('sha256');
    for (const p of walk(path.join(mediaRoot, 'projects', group))) statHash(h, p);
    groupDigests.set(group, h.digest('hex'));
  }
  return groupDigests.get(group);
}

// local imports of a TS/TSX file, followed recursively: './helpers', '../../lib/kit', '../data.json'
const IMPORT_RE = /(?:from\s+|import\s*\(?\s*|require\s*\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g;
function resolveLocal(fromFile, spec) {
  const base = path.resolve(path.dirname(fromFile), spec);
  for (const c of [base, ...['.tsx', '.ts', '.jsx', '.js', '.json'].map((e) => base + e),
    ...['index.tsx', 'index.ts', 'index.js'].map((i) => path.join(base, i))]) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  return null;
}
function localDeps(entry) {
  const seen = new Set();
  const stack = [entry];
  while (stack.length) {
    const f = stack.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    if (!/\.(tsx?|jsx?)$/.test(f)) continue;
    for (const m of readFileSync(f, 'utf8').matchAll(IMPORT_RE)) {
      const r = resolveLocal(f, m[1]);
      if (r) stack.push(r);
    }
  }
  return [...seen].sort();
}

function fingerprint(shot, opts) {
  const h = createHash('sha256');
  h.update(sharedDigest);
  h.update(JSON.stringify({ ...shot, ...opts }));
  if (shot.file) {
    const abs = path.join(root, shot.file);
    for (const dep of localDeps(abs)) fileHash(h, dep);
    const group = path.relative(path.join(root, 'src', 'shots'), abs).split(path.sep)[0];
    h.update(groupDigest(group));
  } else {
    h.update(`nofile:${Date.now()}`); // old manifest without file paths: never skip
  }
  return h.digest('hex');
}

// ---- plan ----
const plan = [];
for (const shot of manifest) {
  if (onlyIds.length && !onlyIds.includes(shot.id)) continue;
  const transparent = !!shot.transparent;
  const ext = stillMode ? 'png' : transparent ? 'mov' : 'mp4';
  const out = path.join(outDir, `${shot.id}.${ext}`);
  const fp = fingerprint(shot, { scale: SCALE, still: stillMode });
  const key = `${shot.id}.${ext}`;
  const fresh = !force && existsSync(out) && cache[key] === fp;
  plan.push({ shot, transparent, out, fp, key, fresh });
}
if (manifest.some((s) => !s.file)) console.log('note: shots.manifest.json predates skip-if-unchanged; run `npm run gen` once so unchanged shots can be skipped');
const todo = plan.filter((p) => !p.fresh);
for (const p of plan.filter((p) => p.fresh)) console.log(`  unchanged, skipped: ${p.shot.id}`);
if (!todo.length) {
  console.log(`done: 0 shot(s) rendered, ${plan.length} up to date (--force to re-render)`);
  process.exit(0);
}

console.log('bundling...');
// publicDir must be passed explicitly: remotion.config.ts only applies to the CLI,
// not the programmatic bundle() API. core/media is the public root (see MIGRATION.md).
const serveUrl = await bundle({ entryPoint: path.join(root, 'src', 'index.ts'), publicDir: mediaRoot });

let n = 0;
for (const { shot, transparent, out, fp, key } of todo) {
  const composition = await selectComposition({ serveUrl, id: shot.id });

  if (stillMode) {
    await renderStill({
      serveUrl, composition, output: out, scale: SCALE, overwrite: true,
      frame: Math.floor(composition.durationInFrames * 0.6),
      imageFormat: transparent ? 'png' : 'jpeg',
    });
    console.log('  still ->', path.relative(root, out));
  } else {
    await renderMedia({
      serveUrl, composition, outputLocation: out, scale: SCALE, overwrite: true,
      codec: transparent ? 'prores' : 'h264',
      proResProfile: transparent ? '4444' : undefined,
      pixelFormat: transparent ? 'yuva444p10le' : 'yuv420p',
      imageFormat: transparent ? 'png' : 'jpeg',
      crf: transparent ? undefined : 18,
      onProgress: ({ progress }) => process.stdout.write(`\r  ${shot.id}: ${Math.round(progress * 100)}%   `),
    });
    process.stdout.write('\n');
    console.log('  ->', path.relative(root, out));
  }
  cache[key] = fp;
  writeFileSync(cachePath, JSON.stringify(cache, null, 1)); // after each shot, so a crash keeps progress
  n++;
}
console.log(`done: ${n} shot(s) rendered, ${plan.length - n} up to date, scale ${SCALE}`);
