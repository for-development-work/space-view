import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const htmlPath = resolve(repositoryRoot, 'content/sky.html');
const mainPath = resolve(repositoryRoot, 'content/js/main.js');
const html = readFileSync(htmlPath, 'utf8');
const main = readFileSync(mainPath, 'utf8');

function localAssetPaths(markup) {
  const paths = [];
  for (const tag of markup.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    const attr = tag[0].match(/\b(?:src|href)=["']([^"']+)["']/i);
    if (!attr) continue;
    const value = attr[1];
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#|data:)/i.test(value)) continue;
    paths.push(value.split(/[?#]/, 1)[0]);
  }
  return paths;
}

function localModuleReferences(source) {
  const refs = [];
  for (const match of source.matchAll(/\bfrom\s*["'](\.{1,2}\/[^"']+)["']|\bimport\s*["'](\.{1,2}\/[^"']+)["']/g)) {
    refs.push(match[1] || match[2]);
  }
  for (const match of source.matchAll(/new URL\(\s*["'](\.{1,2}\/[^"']+)["']\s*,\s*import\.meta\.url\s*\)/g)) {
    refs.push(match[1]);
  }
  return refs;
}

test('HTML element IDs are unique', () => {
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
  assert.ok(ids.length > 0, 'expected the page to contain DOM IDs');
  assert.equal(new Set(ids).size, ids.length, 'duplicate DOM IDs found');
});

test('literal DOM lookups in main.js resolve to existing HTML IDs', () => {
  const ids = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]));
  const lookups = new Set([...main.matchAll(/\$\(\s*["']([^"']+)["']\s*\)/g)].map(match => match[1]));
  const missing = [...lookups].filter(id => !ids.has(id));
  assert.deepEqual(missing, [], 'main.js references DOM IDs that are absent from sky.html');
});

test('local HTML assets exist', () => {
  for (const asset of localAssetPaths(html)) {
    const absolutePath = resolve(dirname(htmlPath), asset);
    assert.ok(existsSync(absolutePath), `missing local HTML asset: ${asset}`);
  }
});

test('classic CDN dependencies load before the application module', () => {
  const three = html.indexOf('three.min.js');
  const astronomy = html.indexOf('astronomy.browser.min.js');
  const entry = html.indexOf('type="module"');
  assert.ok(three >= 0, 'Three.js CDN script not found');
  assert.ok(astronomy > three, 'Astronomy Engine must load after Three.js and before the app module');
  assert.ok(entry > astronomy, 'application module must load after both classic CDN dependencies');
  assert.match(html.slice(entry, entry + 200), /src=["']\.\/js\/main\.js["']/);
});

test('map geometry builder factory is initialized before map construction', () => {
  assert.ok(main.includes('const buildMapGeometry=createMapGeometryBuilder(THREE)'));
  assert.ok(main.includes('await buildMapGeometry(els,normalizeElement'));
});

test('star labels use the shared label-sprite helper', () => {
  assert.match(main, /const starLbl=STARS\.map\(s=>[\s\S]*?const l=label\(s\[0\],'#cfe2ff'\)/);
  assert.doesNotMatch(main, /\blab\s*\(/, 'removed map-label helper must not be referenced');
});

test('all local imports and module-relative worker assets resolve', () => {
  const visited = new Set();
  const pending = [mainPath];

  while (pending.length) {
    const current = pending.pop();
    if (visited.has(current)) continue;
    visited.add(current);
    const source = readFileSync(current, 'utf8');

    for (const reference of localModuleReferences(source)) {
      const target = resolve(dirname(current), reference);
      assert.ok(existsSync(target), `missing local module/worker reference: ${reference} from ${current}`);
      if (target.endsWith('.js')) pending.push(target);
    }
  }

  assert.ok(visited.size >= 2, 'expected the app entry point to reach local modules');
});
