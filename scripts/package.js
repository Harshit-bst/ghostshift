// Use a fixed file list, timestamp and order. No workspace data is copied by glob.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const { version } = require('../package.json');
const manifest = require('../app/manifest.json');
assert.equal(version, manifest.version);
assert.deepEqual(manifest.permissions, ['activeTab', 'scripting']);
assert.equal(manifest.host_permissions, undefined);
const files = [
  'Inter-LICENSE.txt',
  'Lucide-LICENSE.txt',
  'core.js',
  'ghost.svg',
  'icons.js',
  'index.html',
  'inter.woff2',
  'lab.html',
  'lab.js',
  'main.js',
  'manifest.json',
  'page.js',
  'style.css',
  'worker.js',
];
assert.deepEqual(fs.readdirSync('app').sort(), files);
const name = 'GhostShift-' + version;
const dest = path.resolve('dist', name);
fs.mkdirSync(dest, { recursive: true });
for (const file of files) fs.copyFileSync('app/' + file, path.join(dest, file));
fs.copyFileSync('docs/START.md', path.join(dest, 'START.md'));
const paths = [...files, 'START.md'].map((f) => name + '/' + f);
for (const file of paths) {
  const target = path.join('dist', file);
  fs.chmodSync(target, 0o644);
  fs.utimesSync(target, 1609459200, 1609459200);
}
const zip = name + '.zip';
const opts = { cwd: 'dist', env: { ...process.env, TZ: 'UTC' } };
fs.rmSync('dist/' + zip, { force: true });
execFileSync('zip', ['-qX', '-0', zip, ...paths], opts);
assert.deepEqual(execFileSync('unzip', ['-Z1', zip], opts).toString().trim().split('\n'), paths);
const digest = createHash('sha256')
  .update(fs.readFileSync('dist/' + zip))
  .digest('hex');
fs.writeFileSync('dist/SHA256SUMS', digest + '  ' + zip + '\n');
console.log(digest, zip);
