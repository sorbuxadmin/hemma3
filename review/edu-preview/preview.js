'use strict';

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const supplied = query.get('demo');
const now = Date.now();
const valid = supplied && /^\d{13}\.[a-f0-9]{32}$/.test(supplied)
  && Number(supplied.split('.')[0]) > now && Number(supplied.split('.')[0]) <= now + 604800000;
const token = valid ? supplied : (now + 86400000) + '.' + Array.from(
  crypto.getRandomValues(new Uint8Array(16)), value => value.toString(16).padStart(2, '0')
).join('');

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

async function start() {
  const response = await fetch('./revision.json', { cache: 'no-store' });
  if (!response.ok) throw Error();
  const build = await response.json();
  for (const subject of build.subjects) {
    const card = element('article', '', 'subject');
    const link = element('a', 'Öppna ' + subject.name, 'open');
    const target = new URL(subject.path, location.href);
    target.searchParams.set('demo', token);
    if (!subject.live) target.searchParams.set('preview', '1');
    link.href = target.href;
    const versions = 'Preview v' + subject.previewVersion
      + (subject.live ? ' · Live v' + subject.live.version : ' · Ej produktionspublicerad');
    card.append(element('span', subject.live ? 'LIVE' : 'PRE-PROD', 'badge ' + (subject.live ? 'live' : 'pre-prod')),
      element('h2', subject.name), element('p', subject.description), element('p', versions, 'versions'), link);
    $('subjects').append(card);
  }
  $('status').hidden = true;
  $('build').textContent = 'Källrevision ' + build.source.slice(0, 12) + ' · Livestatus kontrollerad ' + build.live.checked;
}

start().catch(() => { $('status').textContent = 'Ämnena kunde inte laddas. Ladda om sidan och försök igen.'; });
