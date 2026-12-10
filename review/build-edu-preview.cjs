'use strict';

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const out = path.join(root, 'edu-preview-dist');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const write = (file, content) => {
  const destination = path.join(out, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, content);
};

function replaceOnce(content, pattern, replacement, label) {
  if ([...content.matchAll(pattern)].length !== 1) throw Error('Expected one ' + label);
  return content.replace(pattern, replacement);
}

const stampPath = path.join(root, 'review/edu-preview-source.txt');
const revision = process.env.WORKERS_CI_COMMIT_SHA
  || execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const source = fs.existsSync(stampPath) ? fs.readFileSync(stampPath, 'utf8').trim() : revision;
if (![source, revision].every(value => /^[a-f0-9]{40}$/.test(value))) throw Error('Missing Git revision');

const live = JSON.parse(read('review/edu-preview/live.json'));
const subjects = [
  { id: 'geometri', illustration: 'edu-lx/geometri.svg', name: 'Geometri', description: 'Öva mått, area, omkrets och volym.' },
  { id: 'algebra', illustration: 'edu-lx/algebra.svg', name: 'Algebra', description: 'Träna på uttryck, ekvationer och samband.' },
  { id: 'edu-input', illustration: 'edu-lx/history.svg', name: 'EDU INPUT', description: 'Läs och testa dina kunskaper om det amerikanska inbördeskriget.' },
].map(subject => {
  const file = subject.id + '.html';
  const version = read(file).match(/<meta name="edu-version" content="([\d.]+)">/)?.[1];
  if (!version) throw Error('Missing version for ' + file);
  return { ...subject, path: file, previewVersion: version, live: live.subjects[subject.id] };
});

fs.rmSync(out, { recursive: true, force: true });
for (const file of ['index.html', 'preview.css', 'preview.js']) write(file, read('review/edu-preview/' + file));
for (const file of ['edu-lx/theme.css', ...subjects.map(subject => subject.illustration), 'edu-live.css', 'edu-live-bank.js', 'edu-lab/engine.js', 'edu-lab/visuals.js',
  'edu-lab/topic-geometry.js', 'edu-input.css', 'edu-input/engine.mjs', 'edu-input/navigation.mjs', 'edu-input/content/catalog.json']) {
  write(file, read(file));
}
for (const id of JSON.parse(read('edu-input/content/catalog.json'))) {
  if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw Error('Invalid catalog ID');
  const file = 'edu-input/content/' + id + '.json';
  const content = read(file);
  write(file, content);
  const visual = JSON.parse(content).visual;
  for (const illustration of [visual?.illustration, visual?.overview?.asset].filter(file => file !== undefined)) {
    if (typeof illustration !== 'string' || !/^[a-z0-9-]+\.svg$/.test(illustration)) throw Error('Invalid illustration');
    const art = 'edu-lx/' + illustration;
    const svg = read(art);
    if (/<script\b|(?:href|src)\s*=\s*['"](?:https?:|\/\/)/i.test(svg)) throw Error('External or executable SVG: ' + art);
    write(art, svg);
  }
}
for (const [file, variable] of [['geometri.html', 'eduDb'], ['algebra.html', 'db']]) {
  const noScript = replaceOnce(read(file), /<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/[^"]+"><\/script>/g, '', file + ' external client');
  const pattern = new RegExp('const ' + variable + '=EDUDemo\\.active\\?null:window\\.supabase\\?\\.createClient\\([^;]+;', 'g');
  write(file, replaceOnce(noScript, pattern, 'const ' + variable + '=null;', file + ' client'));
}
write('edu-outbox.js', replaceOnce(read('edu-outbox.js'), /active=p\.has\("demo"\)/g, 'active=true', 'demo guard'));
write('edu-input.html', replaceOnce(read('edu-input.html'), /<a href="\.\/edu-guide\.html">EDU-guide<\/a>/g, '', 'guide link'));
let input = replaceOnce(read('edu-input/app.mjs'), /^const SUPABASE_URL=[^;]+;\nconst KEY=[^;]+;\n/gm, '', 'INPUT configuration');
input = replaceOnce(input, /^  await new Promise\(\(resolve, reject\) => \{[\s\S]+?(?=^\}\n\nasync function init)/gm,
  "  throw Error('Acceptansmiljön stöder endast demo.');\n", 'INPUT Auth');
write('edu-input/app.mjs', input);
write('edu.html', read('edu.html'));
let home = replaceOnce(read('edu-home.js'), /^const SUPABASE_URL=[^;]+;\nconst KEY=[^;]+;\n/gm, '', 'EDU home configuration');
home = replaceOnce(home, /^  await new Promise\(\(resolve, reject\) => \{[\s\S]+?(?=^\}\n\nstart\(\))/gm,
  "  throw Error('Öppna Min EDU från acceptanssidans demolänk.');\n", 'EDU home Auth');
home = replaceOnce(home, /^const acceptDemo = false;$/gm, 'const acceptDemo = true;', 'EDU admin demo');
write('edu-home.js', home);


write('_headers', [
  '/*',
  '  X-Robots-Tag: noindex, nofollow',
  "  Content-Security-Policy: default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'none'",
  '/revision.json',
  '  Cache-Control: no-store',
  '',
].join('\n'));
write('revision.json', JSON.stringify({ source, revision, live: { revision: live.revision, checked: live.checked }, subjects }, null, 2) + '\n');

if (fs.existsSync(path.join(root, 'review/build-hemma-lab.cjs'))) {
  require('./build-hemma-lab.cjs')({ root, out, read, write, replaceOnce, revision });
}

for (const file of fs.readdirSync(out, { recursive: true, withFileTypes: true })) {
  if (file.isFile() && /supabase\.co|cdn\.jsdelivr\.net\/npm\/@supabase|hemma3-auth|eyJhbGciOiJIUzI1NiIs/.test(fs.readFileSync(path.join(file.parentPath, file.name), 'utf8'))) {
    throw Error('Production credential or endpoint remains in ' + file.name);
  }
}
console.log('EDU preview built from ' + source + ' (' + revision + ')');
