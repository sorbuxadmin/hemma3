'use strict';

const SUPABASE_URL='https://fbqcknanztysoekuragn.supabase.co';
const KEY='sb_publishable_Qc6zgUrUShbJ5hcy7UF9Dg_v5q7WD48';
const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const topics = [
  ['geometry', 'Geometri', 'geometri.html'],
  ['algebra', 'Algebra', 'algebra.html'],
  ['input', 'Studieavsnitt', 'edu-input.html'],
];

function render(data, demo) {
  const links = topics.map(([key, title, page]) => {
    const activity = data[key];
    const link = document.createElement('a');
    const target = new URL(page, location.href);
    if (demo) {
      target.searchParams.set('demo', demo);
      if (key === 'input') target.searchParams.set('preview', '1');
    }
    link.href = target.href;
    const label = document.createElement('strong');
    label.textContent = title;
    const description = document.createElement('span');
    const parts = activity?.count ? [activity.count + ' sparade övningar'] : ['Ingen sparad aktivitet'];
    if (activity?.at) parts.push('Senast ' + new Intl.DateTimeFormat('sv-SE').format(new Date(activity.at)));
    if (activity?.independent) parts.push(activity.independent + ' självständiga lösningar');
    if (activity?.latestQuiz) parts.push('Senaste quiz: ' + activity.latestQuiz.correct + ' av ' + activity.latestQuiz.total + ' rätt');
    description.textContent = parts.join(' · ');
    link.append(label, description);
    return link;
  });
  $('subjects').replaceChildren(...links);
  $('subjects').hidden = false;
  $('return').hidden = !data.hemma;
}

async function start() {
  const demo = query.get('demo');
  if (query.has('demo')) {
    if (!/^\d{13}\.[a-f0-9]{32}$/.test(demo || '') || Number(demo.split('.')[0]) <= Date.now() ||
        Number(demo.split('.')[0]) > Date.now() + 604800000) throw Error('Demolänken är ogiltig eller har gått ut.');
    const saved = key => JSON.parse(sessionStorage.getItem(key) || 'null');
    const input = saved('edu-input-demo:' + demo) || [];
    const quiz = input.find(event => event.payload.mode !== 'card')?.payload.answers;
    const stats = {
      hemma: true,
      geometry: {count: saved('edu-demo:' + demo + ':geometry')?.seen.length},
      algebra: {count: saved('edu-demo:' + demo + ':algebra')?.seen.length},
      input: {count: input.length, latestQuiz: quiz && {correct: quiz.filter(answer => answer.correct).length, total: quiz.length}},
    };
    $('return').href = './?demo=' + encodeURIComponent(demo);
    $('status').textContent = 'Demo · aktivitet i den här fliken';
    render(stats, demo);
    return;
  }
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js';
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
  const db = window.supabase.createClient(SUPABASE_URL, KEY, {auth: {storageKey: 'hemma3-auth'}});
  const session = await db.auth.getSession();
  if (session.error) throw session.error;
  const user = session.data.session?.user.id;
  if (!user) {
    $('status').textContent = 'Logga in för att se din EDU-aktivitet.';
    $('sign-in').hidden = false;
    return;
  }
  let active = true;
  db.auth.onAuthStateChange((_, current) => {
    if (current?.user.id === user) return;
    active = false;
    $('subjects').replaceChildren();
    $('subjects').hidden = $('return').hidden = $('edu-logout').hidden = true;
    $('status').textContent = 'Sessionen ändrades. Öppna EDU igen.';
    $('sign-in').hidden = false;
  });
  $('edu-logout').hidden = false;
  $('edu-logout').onclick = async () => {
    const { error } = await db.auth.signOut();
    if (error) $('status').textContent = 'Utloggningen misslyckades.';
  };
  const {data, error} = await db.rpc('edu_home');
  if (!active) return;
  if (error) throw Error(error.code === '42501' ? 'Kontot har inte tillgång till EDU.' : 'EDU-aktiviteten kunde inte hämtas.');
  $('status').textContent = 'Din sparade aktivitet';
  render(data);
}

start().catch(error => { $('status').textContent = error.message || 'EDU kunde inte öppnas.'; });
