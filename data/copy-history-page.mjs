/** Owner-authorised local copy. HTML, helper scripts, CSS and fonts remain byte-for-byte originals. */
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { resolve, relative, dirname, sep } from 'node:path';
import { createHash } from 'node:crypto';

const source = resolve('../tpf GITHUB'), destination = resolve('public/reference/lonesome-road');
const copied = new Map();
function copy(file) {
  const input = resolve(source, file), output = resolve(destination, file);
  if (!input.toLowerCase().startsWith(source.toLowerCase() + sep) || !output.toLowerCase().startsWith(destination.toLowerCase() + sep)) throw Error('Copy outside reference directory');
  if (copied.has(file)) return;
  const bytes = readFileSync(input); mkdirSync(dirname(output), { recursive: true }); copyFileSync(input, output);
  copied.set(file, createHash('sha256').update(bytes).digest('hex'));
  if (file.endsWith('.css')) {
    const css = bytes.toString('utf8');
    for (const match of css.matchAll(/url\(\s*['"]?([^)'"\s]+)['"]?\s*\)/g)) {
      if (/^(?:data:|https?:|\/\/|#)/.test(match[1])) continue;
      copy(relative(source, resolve(dirname(input), match[1])).replaceAll('\\', '/'));
    }
  }
}
const html = readFileSync(resolve(source, 'lonesome-road.html'), 'utf8');
copy('lonesome-road.html');
for (const match of html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)=["']([^"']+)["']/gi)) {
  if (/^(?:https?:|\/\/|data:|#)/.test(match[1])) continue;
  copy(match[1]);
}
// Preserve the explicit font licences with the referenced fonts.
for (const file of readdirSync(resolve(source, 'assets/fonts/licenses'))) copy(`assets/fonts/licenses/${file}`);
writeFileSync(resolve(destination, 'import.json'), JSON.stringify({ source: '../tpf GITHUB', files: Object.fromEntries(copied) }, null, 2) + '\n');
console.log(`Copied original Lonesome Road and ${copied.size - 1} supporting files, including font licences.`);
