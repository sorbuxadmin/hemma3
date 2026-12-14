'use strict';

const fs = require('node:fs');
const path = require('node:path');

module.exports = ({ root, out, read, write, replaceOnce, revision }) => {
  const stamp = path.join(root, 'review/hemma-lab-source.txt');
  const source = fs.existsSync(stamp) ? fs.readFileSync(stamp, 'utf8').trim() : revision;
  if (!/^[a-f0-9]{40}$/.test(source)) throw Error('Missing HEMMA LAB source revision');

  // Reuse the already stripped EDU assets on the same origin. Relative links
  // inside EDU and back to Hemma stay inside this acceptance route.
  const excluded = new Set(['index.html', 'preview.js', 'preview.css', 'revision.json', '_headers', 'hemma-lab']);
  for (const entry of fs.readdirSync(out)) {
    if (!excluded.has(entry)) fs.cpSync(path.join(out, entry), path.join(out, 'hemma-lab', entry), { recursive: true });
  }
  for (const file of ['hemma-hub.js', 'hemma-hub.css', 'hemma-update.js', 'hemma-family-inbox.js', 'hemma-document-reader.js', 'hemma-document-import.js', 'hemma-release.json']) write('hemma-lab/' + file, read(file));
  let guide = replaceOnce(read('edu-guide.html'), /<main>/g,
    '<main><p><a href="./" id="lab-return">Till Hemma</a></p>', 'EDU guide body');
  guide = replaceOnce(guide, /<\/main>/g, `<script>
    {
      const demo = new URLSearchParams(location.search).get('demo');
      if (demo) for (const link of document.querySelectorAll('#lab-return, a[href="geometri.html"], a[href="algebra.html"]')) {
        const url = new URL(link.href);
        url.searchParams.set('demo', demo);
        link.href = url.href;
      }
    }
  </script></main>`, 'EDU guide demo routing');
  write('hemma-lab/edu-guide.html', guide);

  const release = JSON.parse(read('hemma-release.json')).revision;
  const sourceHtml = read('index.html');
  if (sourceHtml.match(/<meta name="hemma-revision" content="([^"]+)">/)?.[1] !== release) throw Error('Hemma release marker and manifest differ');
  let home = replaceOnce(sourceHtml, /^const SUPABASE_URL=[^;]+;\nconst KEY=[^;]+;\n/gm, '', 'Hemma Auth configuration');
  home = replaceOnce(home, /\}else\{const script=document\.createElement\('script'\);script\.src=[^\n]+$/gm,
    '}', 'Hemma Auth bootstrap');
  home = replaceOnce(home, /for\(const q of people\)if\(!q\.role\)q\.role=\[[^\]]+\]\.includes\(q\.id\)\?'child':'adult';/g,
    '', 'production-only profile hints');
  home = replaceOnce(home, /<html lang="sv"([^>]*)>/g, '<html lang="sv"$1 data-hemma-lab="true">', 'Hemma LAB marker');
  home = replaceOnce(home, /(<script src="\.\/hemma-hub\.js[^"]*"><\/script>)/g,
    '<script src="./lab-entry.js"></script>$1<script src="./lab-family-inbox.js"></script>', 'Hemma LAB bootstrap');
  home = replaceOnce(home, /<strong id="demoBadge" hidden> · DEMO<\/strong>/g,
    '<strong id="demoBadge"> · HEMMA LAB</strong>', 'Hemma LAB badge');
  write('hemma-lab/index.html', home);
  write('hemma-lab/lab-entry.js', read('review/hemma-lab-entry.js'));
  write('hemma-lab/lab-family-inbox.js', read('review/lab-family-inbox.js'));
  write('hemma-lab/revision.json', JSON.stringify({ environment: 'HEMMA LAB', source, revision }, null, 2) + '\n');

  const headers = fs.readFileSync(path.join(out, '_headers'), 'utf8');
  write('_headers', headers + '/hemma-lab/revision.json\n  Cache-Control: no-store\n/hemma-lab/hemma-release.json\n  Cache-Control: no-store\n');
};
