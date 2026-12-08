'use strict';

const SUPABASE_URL='https://fbqcknanztysoekuragn.supabase.co';
const KEY='sb_publishable_Qc6zgUrUShbJ5hcy7UF9Dg_v5q7WD48';
const acceptDemo = false;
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

function element(tag, label) {
  const node = document.createElement(tag);
  node.textContent = label;
  return node;
}

function formatDate(value) {
  return new Intl.DateTimeFormat('sv-SE', {dateStyle: 'medium'}).format(new Date(value));
}

function showViews(loadProgress, loadAdmin, demo) {
  const body = $('edu-detail-body');
  let request = 0;
  const select = (id, title) => {
    request++;
    $('subjects').hidden = id !== 'edu-subjects';
    $('edu-detail').hidden = id === 'edu-subjects';
    $('edu-detail-title').textContent = title;
    body.replaceChildren();
    for (const tab of $('edu-views').querySelectorAll('button')) {
      tab.setAttribute('aria-pressed', String(tab.id === id));
    }
  };
  const button = (label, action) => {
    const node = element('button', label);
    node.type = 'button';
    node.onclick = action;
    return node;
  };
  const display = async (load, render) => {
    const current = ++request;
    body.replaceChildren(element('p', 'Hämtar aktivitet …'));
    try {
      const result = await load();
      if (current === request) {
        body.replaceChildren();
        render(result);
      }
    } catch {
      if (current === request) body.replaceChildren(element('p', 'Aktiviteten kunde inte hämtas.'));
    }
  };
  function renderProgress(data, personal = false) {
    body.append(element('p', data.count ? data.count + ' sparade aktiviteter' : 'Ingen sparad aktivitet ännu.'));
    for (const [subject, title, page] of topics) {
      const items = data.items.filter(item => item.subject === subject);
      if (!items.length) continue;
      const list = document.createElement('ul');
      for (const item of items) {
        const name = item.item.replace(/[-_:]+/g, ' ');
        const facts = subject === 'input'
          ? item.cards + ' kort · ' + item.quizzes + ' quiz'
          : item.attempts + ' övningar · ' + item.independent + ' självständiga · ' + item.supported + ' med stöd';
        const row = element('li', name + ' · ' + facts + ' · Senast ' + formatDate(item.latest));
        if (item.latestQuiz) {
          row.append(element('div', 'Senaste quiz: ' + item.latestQuiz.correct + ' av ' + item.latestQuiz.total + ' rätt'));
        }
        if (item.knowledge) {
          const labels = [['introduced', 'introducerade'], ['learning', 'under inlärning'],
            ['independent', 'självständiga'], ['consolidated', 'befästa']];
          const levels = labels.filter(([key]) => item.knowledge[key])
            .map(([key, label]) => item.knowledge[key] + ' ' + label);
          const details = document.createElement('details');
          const moments = document.createElement('ul');
          const status = {introduced: 'Introducerad', learning: 'Under inlärning', independent: 'Självständig', consolidated: 'Befäst'};
          for (const moment of item.knowledge.moments) {
            moments.append(element('li', moment.id.replace(/[-_:]+/g, ' ') + ' · ' + status[moment.level]));
          }
          details.append(element('summary', 'Kunskapsmoment: ' + levels.join(' · ')), moments);
          row.append(details);
        }
        if (personal && subject === 'input') {
          const links = document.createElement('div');
          for (const [view, label] of [['train', 'Fortsätt träna'], ['repeat', 'Repetera']]) {
            const url = new URL(page, location.href);
            url.searchParams.set('section', item.item);
            if (demo) {
              url.searchParams.set('demo', demo);
              url.searchParams.set('preview', '1');
            }
            url.hash = view;
            const link = element('a', label);
            link.href = url.href;
            links.append(link, document.createTextNode(' '));
          }
          row.append(links);
        }
        list.append(row);
      }
      body.append(element('h3', title), list);
    }
  }
  function showAdmin(after) {
    select('edu-admin', 'EDU Admin');
    display(() => loadAdmin({after_id: after}), page => {
      const list = document.createElement('ul');
      for (const account of page.users) {
        const row = document.createElement('li');
        const name = account.name || 'EDU-konto ' + account.user_id;
        const open = button(name, () => {
          select('edu-admin', name);
          display(() => loadAdmin({account: account.user_id}), data => {
            renderProgress(data);
            body.append(button('Till användarlistan', () => showAdmin(after)));
          });
        });
        row.append(open, document.createTextNode(account.count
          ? ' · ' + account.count + ' aktiviteter · Senast ' + formatDate(account.latest)
          : ' · Ingen sparad aktivitet'));
        list.append(row);
      }
      body.append(list);
      if (!page.users.length) body.append(element('p', 'Inga EDU-konton på den här sidan.'));
      if (after) body.append(button('Första sidan', () => showAdmin()));
      if (page.next) body.append(button('Nästa sida', () => showAdmin(page.next)));
    });
  }
  $('edu-subjects').onclick = () => select('edu-subjects', '');
  $('edu-progress').onclick = () => {
    select('edu-progress', 'Min progression');
    display(loadProgress, data => renderProgress(data, true));
  };
  $('edu-admin').onclick = () => showAdmin();
  $('edu-views').hidden = false;
  select('edu-subjects', '');
  return () => {
    request++;
    body.replaceChildren();
    $('edu-detail-title').textContent = '';
    $('edu-detail').hidden = $('edu-views').hidden = $('edu-admin').hidden = true;
  };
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
    const demoProgress = (subject, item, count, cards = 0) => ({
      subject, item, attempts: count, independent: 0, supported: 0, cards,
      quizzes: subject === 'input' ? count - cards : 0, latest: new Date().toISOString(),
    });
    const demoItems = [
      demoProgress('geometry', 'Geometri', stats.geometry.count || 0),
      demoProgress('algebra', 'Algebra', stats.algebra.count || 0),
      ...Array.from(new Set(input.map(event => event.section))).filter(Boolean).map(section => {
        const events = input.filter(event => event.section === section);
        const activity = demoProgress('input', section, events.length, events.filter(event => event.payload.mode === 'card').length);
        const latest = events.find(event => event.payload.mode !== 'card')?.payload.answers;
        activity.latest = events[0].at;
        if (latest) activity.latestQuiz = {correct: latest.filter(answer => answer.correct).length, total: latest.length};
        return activity;
      }),
    ].filter(item => item.attempts);
    const example = demoProgress('geometry', 'Omkrets', 2);
    showViews(() => ({count: demoItems.reduce((sum, item) => sum + item.attempts, 0), items: demoItems}),
      ({account}) => account ? {count: 2, items: [example]} : {
        users: [{user_id: 'demo', name: 'Exempelanvändare (demo)', count: 2, latest: example.latest}],
      }, demo);
    $('edu-admin').hidden = !acceptDemo;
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
  let clearViews;
  db.auth.onAuthStateChange((_, current) => {
    if (current?.user.id === user) return;
    active = false;
    clearViews?.();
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
  const rpc = async (name, args) => {
    const result = await db.rpc(name, args);
    if (!active || result.error) throw Error('EDU-aktiviteten kunde inte hämtas.');
    return result.data;
  };
  const loadProgress = () => rpc('edu_progress');
  clearViews = showViews(loadProgress, args => rpc('edu_admin', args));
  try {
    const progress = await loadProgress();
    if (active) $('edu-admin').hidden = progress?.admin !== true;
  } catch {
    // The subject links remain usable if the progress request fails.
  }
}

start().catch(error => { $('status').textContent = error.message || 'EDU kunde inte öppnas.'; });
