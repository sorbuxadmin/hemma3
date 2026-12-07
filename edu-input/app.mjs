import { validate, selectQuestions, shuffle, knowledge } from './engine.mjs';

const SUPABASE_URL='https://fbqcknanztysoekuragn.supabase.co';
const KEY='sb_publishable_Qc6zgUrUShbJ5hcy7UF9Dg_v5q7WD48';
const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const preview = query.get('preview') === '1';
const demo = window.EDUDemo;
const library = new Map();
let active, outbox, generation = 0;

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, action) {
  const node = element('button', text);
  node.type = 'button';
  node.onclick = action;
  return node;
}

async function json(url) {
  const response = await fetch(url);
  if (!response.ok) throw Error('Innehållet kunde inte hämtas.');
  return response.json();
}

function cite(node, ids, data) {
  const p = element('p', 'Källor: ');
  for (const id of ids) {
    if (p.childElementCount) p.append(', ');
    const a = element('a', String(data.sources.findIndex(s => s.id === id) + 1));
    a.href = '#source-' + id;
    p.append(a);
  }
  node.append(p);
}

function show(data) {
  active = data;
  generation++;
  $('section').hidden = false;
  $('activity').hidden = true;
  $('activity').replaceChildren();
  $('title').textContent = data.title;
  $('basis').textContent = data.subject + ' · Åk ' + data.grade
    + (data.basis === 'general-knowledge' ? ' · Allmänkunskap. Skolans provkrav kan skilja sig.' : ' · Baserat på skolunderlag.')
    + (data.review === 'draft' ? ' · Förhandsgranskning' : '');
  $('study').replaceChildren(element('h3', 'Läs'));
  for (const part of data.study) {
    const block = element('div');
    block.append(element('h4', part.title), element('p', part.text), element('small', part.origin === 'ai-synthesis' ? 'AI-sammanställning' : 'Sammanfattat källinnehåll'));
    cite(block, part.sourceIds, data);
    $('study').append(block);
  }
  $('timeline').replaceChildren(...data.timeline.map(item => {
    const li = element('li');
    li.append(element('strong', item.label), element('h4', item.title), element('p', item.text));
    cite(li, item.sourceIds, data);
    return li;
  }));
  $('sources').replaceChildren(...data.sources.map(source => {
    const li = element('li');
    li.id = 'source-' + source.id;
    const a = element('a', source.title);
    a.href = source.url;
    li.append(a);
    return li;
  }));
  renderResults();
}

let events = [];
function renderResults() {
  if (!active) return;
  const history = events.filter(e => e.section === active.id && e.payload.revision === active.revision);
  const latest = history.find(e => e.payload.mode !== 'card');
  const list = element('ul');
  for (const moment of active.moments) list.append(element('li', moment.title + ': ' + knowledge(moment.id, history)));
  const counts = history.filter(e => e.payload.mode !== 'card').length;
  $('progress').replaceChildren(
    element('p', 'Sparade quiz: ' + counts + ' · Flashcards: ' + (history.length - counts)),
    element('p', latest ? 'Senaste sparade quiz: ' + latest.payload.answers.filter(a => a.correct).length + ' av ' + latest.payload.answers.length + ' rätt' : 'Inget quizresultat sparat ännu.'),
    element('h4', 'Kunskap per moment'), list
  );
}

function record(mode, answers) {
  return outbox.enqueue({ p_id: crypto.randomUUID(), p_moment: active.id, p_payload: { mode, revision: active.revision, answers } });
}

function activity(...nodes) {
  const area = $('activity');
  area.hidden = false;
  area.replaceChildren(...nodes);
  const title = area.querySelector('h4');
  title.tabIndex = -1;
  title.focus();
  return area;
}

function startQuiz(size) {
  const current = ++generation;
  const history = events.filter(e => e.section === active.id && e.payload.revision === active.revision);
  const questions = selectQuestions(active, size, history);
  const answers = [];
  function next() {
    if (current !== generation) return;
    if (answers.length === size) {
      const correct = answers.filter(a => a.correct).length;
      const queued = record(size === 10 ? 'short' : 'long', answers);
      activity(element('h4', 'Quiz klart'), element('p', correct + ' av ' + size + ' rätt.'),
        element('p', queued ? 'Resultatet köades för synkronisering.' : 'Resultatet kunde inte sparas.'));
      return;
    }
    const question = questions[answers.length];
    const choices = element('div');
    choices.className = 'choices';
    const feedback = element('div');
    feedback.setAttribute('aria-live', 'polite');
    for (const choice of shuffle(question.choices)) {
      choices.append(button(choice.text, () => {
        if (current !== generation || feedback.childElementCount) return;
        const correct = question.correct === choice.id;
        answers.push({ question: question.id, moment: question.moment, choice: choice.id, correct });
        for (const b of choices.children) b.disabled = true;
        const key = question.choices.find(c => c.id === question.correct);
        feedback.append(element('p', (correct ? 'Rätt. ' : 'Rätt svar: ' + key.text + '. ') + question.feedback));
        cite(feedback, question.sourceIds, active);
        const continueButton = button(answers.length === size ? 'Visa resultat' : 'Nästa fråga', next);
        feedback.append(continueButton);
        continueButton.focus();
      }));
    }
    activity(element('h4', 'Fråga ' + (answers.length + 1) + ' av ' + size), element('p', question.prompt), choices, feedback);
  }
  next();
}

function startCards() {
  const current = ++generation;
  const cards = shuffle(active.cards);
  function next() {
    if (current !== generation) return;
    const card = cards.pop();
    if (!card) {
      activity(element('h4', 'Flashcards klara'));
      return;
    }
    activity(element('h4', card.front), button('Visa svar', () => {
      const block = element('div');
      block.append(element('p', card.back));
      cite(block, card.sourceIds, active);
      const rate = rating => {
        if (current !== generation) return;
        if (record('card', [{ question: card.id, moment: card.moment, rating }])) next();
        else $('status').textContent = 'Självskattningen kunde inte sparas.';
      };
      block.append(button('Jag kom ihåg', () => rate('remembered')), button('Öva igen', () => rate('repeat')));
      activity(element('h4', card.front), block);
    }));
  }
  next();
}

async function connect() {
  if (demo.active) {
    if (!demo.valid) throw Error('Demolänken är ogiltig eller har gått ut.');
    $('home').href = demo.home();
    const key = 'edu-input-demo:' + query.get('demo');
    return { identity: demo.identity, rpc: async event => {
      const current = JSON.parse(sessionStorage.getItem(key) || '[]');
      if (event && !current.some(row => row.id === event.p_id)) {
        current.unshift({ id: event.p_id, section: event.p_moment, at: new Date().toISOString(), payload: event.p_payload });
        sessionStorage.setItem(key, JSON.stringify(current.slice(0, 200)));
      }
      return current.slice(0, 200);
    }};
  }
  await new Promise((resolve, reject) => {
    const script = element('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js';
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
  const db = window.supabase.createClient(SUPABASE_URL, KEY, { auth: { storageKey: 'hemma3-auth' } });
  const identity = () => window.EDUIdentity(db);
  const owner = await identity();
  if (!owner) throw Error('Logga in i Hemma för att öppna studieavsnitten.');
  db.auth.onAuthStateChange((_, session) => {
    if (owner === (session ? 'user:' + session.user.id : null)) return;
    events = [];
    active = null;
    generation++;
    $('section').hidden = true;
    $('section').querySelector('#progress').replaceChildren();
    $('activity').replaceChildren();
    $('catalog').replaceChildren();
    $('status').textContent = 'Sessionen har ändrats. Öppna sidan igen via Hemma.';
  });
  return { identity: async () => await identity() === owner ? owner : null, rpc: async (event = {}) => {
    const { data, error } = await db.rpc('edu_input_events', event);
    if (error) throw error;
    return data;
  }};
}

async function init() {
  const options = await connect();
  const ids = await json('./edu-input/content/catalog.json');
  if (!Array.isArray(ids) || !ids.length || ids.some(id => typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))) throw Error('Ogiltig katalog.');
  for (const id of ids) {
    const data = validate(await json('./edu-input/content/' + id + '.json'));
    if (id !== data.id) throw Error('Katalogens ID stämmer inte.');
    if (preview || data.review === 'reviewed') library.set(id, data);
  }
  if (!library.size) {
    $('status').textContent = 'Inga granskade studieavsnitt är publicerade ännu.';
    return;
  }
  outbox = window.EDUOutbox({
    ...options,
    subject: 'input',
    onState(value) { events = Array.isArray(value) ? value : []; renderResults(); },
    onStatus(message) { $('status').textContent = demo.active ? 'Demo · resultat sparas i den här fliken.' : message; }
  });
  if (!await outbox.init() || !await options.identity()) return;
  const selected = library.get(query.get('section')) ?? library.values().next().value;
  for (const data of library.values()) $('catalog').append(button(data.title, () => show(data)));
  $('short').onclick = () => startQuiz(10);
  $('long').onclick = () => startQuiz(30);
  $('cards').onclick = startCards;
  show(selected);
  window.addEventListener('online', outbox.sync);
  window.addEventListener('focus', outbox.sync);
  setInterval(outbox.sync, 15000);
}

init().catch(error => { $('status').textContent = error.message || 'Studieavsnitten kunde inte öppnas.'; });
