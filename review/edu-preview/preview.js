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

function stored(key) {
  try { return JSON.parse(sessionStorage.getItem(key) || 'null'); }
  catch { return null; }
}

const resumeKey = 'edu-lx-resume:' + token;
$('demo-home').href = './edu.html?demo=' + encodeURIComponent(token);
if (!valid) {
  const local = new URL(location.href);
  local.searchParams.set('demo', token);
  history.replaceState(null, '', local);
}

function progress(subject) {
  if (subject.id === 'edu-input') {
    const events = stored('edu-input-demo:' + token) || [];
    const latest = events.find(event => event.payload.mode !== 'card');
    if (latest) {
      const answers = latest.payload.answers;
      return 'Senaste demoquiz: ' + answers.filter(answer => answer.correct).length + ' av ' + answers.length;
    }
    const cards = new Set(events.filter(event => event.payload.mode === 'card').flatMap(event => event.payload.answers.map(answer => answer.question)));
    return cards.size ? 'Flashcards övade: ' + cards.size : 'Ingen demoaktivitet än';
  }
  const id = subject.id === 'geometri' ? 'geometry' : 'algebra';
  const solved = stored('edu-demo:' + token + ':' + id)?.seen?.length ?? 0;
  return solved ? 'Sparade svar i demon: ' + solved : 'Ingen demoaktivitet än';
}

function subjectLink(subject, label, fragment = '') {
  const target = new URL(subject.path, location.href);
  target.searchParams.set('demo', token);
  if (!subject.live) target.searchParams.set('preview', '1');
  target.hash = fragment;
  const link = element('a', label, 'open');
  link.href = target.href;
  link.addEventListener('click', () => {
    try { sessionStorage.setItem(resumeKey, JSON.stringify({ id: subject.id, fragment })); } catch {}
  });
  return link;
}

async function start() {
  const response = await fetch('./revision.json', { cache: 'no-store' });
  if (!response.ok) throw Error();
  const build = await response.json();
  const last = stored(resumeKey);
  const recent = build.subjects.find(subject => subject.id === last?.id);
  if (recent) {
    $('resume').replaceChildren(element('h2', 'Fortsätt där du slutade'),
      subjectLink(recent, 'Fortsätt med ' + recent.name, last.fragment));
    $('resume').hidden = false;
  }
  for (const subject of build.subjects) {
    const card = element('article', '', 'subject');
    const art = element('img', '');
    art.src = subject.illustration;
    art.alt = '';
    art.width = 640;
    art.height = 320;
    const versions = 'Preview v' + subject.previewVersion
      + (subject.live ? ' · Live v' + subject.live.version : ' · Ej produktionspublicerad');
    const content = element('div', '', 'subject-body');
    content.append(element('span', subject.live ? 'LIVE' : 'PRE-PROD', 'badge ' + (subject.live ? 'live' : 'pre-prod')),
      element('h2', subject.name), element('p', subject.description), element('p', progress(subject), 'progress-note'),
      element('p', versions, 'versions'));
    card.append(art, content, subjectLink(subject, 'Öppna ' + subject.name));
    $('subjects').append(card);
  }
  $('status').hidden = true;
  $('build').textContent = 'Källrevision ' + build.source.slice(0, 12) + ' · Livestatus kontrollerad ' + build.live.checked;
}

start().catch(() => { $('status').textContent = 'Ämnena kunde inte laddas. Ladda om sidan och försök igen.'; });
