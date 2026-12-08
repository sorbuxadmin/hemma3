import { validate, selectQuestions, shuffle, knowledge } from './engine.mjs';
import { arrows, pager, swipe } from './navigation.mjs';

const SUPABASE_URL='https://fbqcknanztysoekuragn.supabase.co';
const KEY='sb_publishable_Qc6zgUrUShbJ5hcy7UF9Dg_v5q7WD48';
const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const preview = query.get('preview') === '1';
const demo = window.EDUDemo;
const library = new Map();
const demoToken = query.get('demo');
const resumeKey = 'edu-lx-resume:' + demoToken;

function readLocal(key) {
  try { return JSON.parse(sessionStorage.getItem(key) || 'null'); }
  catch { return null; }
}

function writeLocal(key, value) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function remember(fragment) {
  if (demo.valid) writeLocal(resumeKey, { id: 'edu-input', fragment });
}

const draftKey = size => 'edu-lx-quiz:' + demoToken + ':' + active.id + ':' + active.revision + ':' + size;
let active, outbox, generation = 0;
const exercises = new Map();
const modes = { train: 'Träna', repeat: 'Repetera', quick: 'Quick 10', challenge: 'Challenge 30' };
const viewNames = { read: 'Läs', full: 'Hela A4-texten', understand: 'Förstå', results: 'Mina resultat', progression: 'Min progression', references: 'Källor' };
let selectedView = 'menu';
let finishedExercise = false;

function navigate(view) {
  if (location.hash === '#' + view) openView(view);
  else location.hash = view;
}

function openView(request, focus = true) {
  if (!active) return;
  const aliases = { study: 'read', 'timeline-heading': 'understand', practice: 'train' };
  const view = Object.hasOwn(aliases, request) ? aliases[request] : request.startsWith('source-') ? 'references' : request;
  const target = Object.hasOwn(viewNames, view) || Object.hasOwn(modes, view) ? view : 'menu';
  if (target !== selectedView && Object.hasOwn(modes, selectedView)) {
    if (!finishedExercise) exercises.set(selectedView, [...$('activity').childNodes]);
    else exercises.delete(selectedView);
    $('activity').replaceChildren();
    finishedExercise = false;
  }
  if ($('visual-dialog').open) closeZoom();
  selectedView = target;
  const exercise = Object.hasOwn(modes, target);
  const panel = exercise ? 'exercise' : target;
  document.querySelectorAll('[data-view]').forEach(node => { node.hidden = node.dataset.view !== panel; });
  $('section-nav').hidden = target === 'menu';
  if (target === 'menu') refreshQuizButtons();
  $('catalog').hidden = target !== 'menu' || library.size < 2;
  $('current-view').textContent = modes[target] || viewNames[target] || '';
  if (target !== 'references') remember('#' + target);
  if (exercise && !$('activity').hasChildNodes()) {
    if (exercises.has(target)) $('activity').replaceChildren(...exercises.get(target));
    else if (target === 'quick' || target === 'challenge') startQuiz(target === 'quick' ? 10 : 30);
    else if (target === 'repeat') startRepetition();
    else startCards();
  }
  const visible = document.querySelector('[data-view="' + panel + '"]');
  const source = request.startsWith('source-') && document.getElementById(request);
  if (source) {
    source.tabIndex = -1;
    source.focus();
  } else {
    if (focus) visible.querySelector('h2, h3, h4')?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function closeZoom() {
  const dialog = $('visual-dialog');
  if (dialog.open) dialog.close();
  $('visual-content').append(...$('visual-zoom-content').childNodes);
}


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

function storyBlock(part, data) {
  const block = element('div');
  block.className = 'story';
  block.append(element('h4', part.title), element('p', part.text),
    element('small', part.origin === 'ai-synthesis' ? 'AI-sammanställning' : 'Sammanfattat källinnehåll'));
  cite(block, part.sourceIds, data);
  return block;
}

function show(data) {
  active = data;
  generation++;
  selectedView = 'menu';
  finishedExercise = false;
  exercises.clear();
  $('activity').replaceChildren();
  $('outcome').replaceChildren();
  $('section').hidden = false;
  $('title').textContent = data.title;
  $('basis').textContent = data.subject + ' · Åk ' + data.grade
    + (data.basis === 'general-knowledge' ? ' · Allmänkunskap' : ' · Skolunderlag')
    + (data.review === 'draft' ? ' · Förhandsgranskning' : '');
  $('intro').textContent = data.visual?.intro || '';
  $('intro').hidden = !data.visual;
  const illustration = $('illustration');
  illustration.hidden = !data.visual;
  if (data.visual) illustration.src = './edu-lx/' + data.visual.illustration;
  else illustration.removeAttribute('src');

  const positionKey = 'edu-lx-reader:' + demoToken + ':' + data.id + ':' + data.revision;
  const positions = demo.valid ? readLocal(positionKey) || {} : {};
  const save = (key, value) => {
    positions[key] = value;
    if (demo.valid) writeLocal(positionKey, positions);
  };
  pager($('chapters'), { count: data.study.length, label: 'Kapitel', render: index => storyBlock(data.study[index], data),
    initial: positions.chapter, onSelect: index => save('chapter', index) });
  $('full-story').replaceChildren(...data.study.map(part => storyBlock(part, data)));
  $('sources').replaceChildren(...data.sources.map(source => {
    const li = element('li');
    li.id = 'source-' + source.id;
    const a = element('a', source.title);
    a.href = source.url;
    li.append(a);
    return li;
  }));

  const visuals = [];
  if (data.visual?.overview) visuals.push({ id: 'atlas', title: data.visual.overview.title, choice: 'Atlas', overview: data.visual.overview });
  if (data.timeline) visuals.push({ id: 'timeline', title: 'Tidslinje', choice: 'Tidslinje', entries: data.timeline,
    label: 'Händelse', railLabels: data.timeline.map(entry => entry.label) });
  if (data.visual?.causes) visuals.push({ id: 'causes', title: 'Orsaker och samband', choice: 'Samband', entries: data.visual.causes, label: 'Steg' });
  if (data.visual?.comparison) visuals.push({ id: 'compare', title: 'Jämför', choice: 'Jämför', entries: data.visual.comparison, label: 'Perspektiv' });
  $('understand-summary').textContent = data.visual?.overview ? 'Illustrerad översikt och tidslinje'
    : data.timeline ? 'Tidslinje och fördjupning' : 'Samband och fördjupning';
  const visualButtons = visuals.map(({ title, choice }, index) => {
    const item = button(choice, () => draw(index));
    item.setAttribute('aria-label', title);
    return item;
  });
  const sequenceIds = visuals.filter(visual => !visual.overview).map(visual => visual.id);
  const visualPanels = visuals.map(visual => {
    const panel = element('div');
    if (visual.overview) {
      panel.append(renderOverview(visual.overview, data));
      return panel;
    }
    const sequence = element('div');
    const position = 'visual-' + visual.id;
    panel.append(element('h4', visual.title), sequence);
    pager(sequence, { count: visual.entries.length, railLabels: visual.railLabels, label: visual.label,
      initial: positions[position] ?? positions['visual-' + sequenceIds.indexOf(visual.id)],
      onSelect: step => save(position, step), render: step => {
        const entry = visual.entries[step];
        const card = element('article');
        card.className = 'visual-card';
        if (entry.label) card.append(element('strong', entry.label));
        card.append(element('h5', entry.title), element('p', entry.text));
        cite(card, entry.sourceIds, data);
        return card;
      }});
    return panel;
  });
  function draw(index) {
    save('visual', visuals[index].id);
    visualButtons.forEach((item, i) => item.setAttribute('aria-pressed', String(i === index)));
    $('visual-content').replaceChildren(visualPanels[index]);
  }
  $('visual-options').replaceChildren(...visualButtons);
  const remembered = Number.isInteger(positions.visual) ? sequenceIds[positions.visual] : positions.visual;
  draw(Math.max(0, visuals.findIndex(visual => visual.id === remembered)));
  refreshQuizButtons();
  renderResults();
}

function renderOverview(overview, data) {
  const block = element('div');
  block.className = 'atlas-overview';
  const figure = element('figure');
  const scroll = element('div');
  scroll.className = 'atlas-scroll';
  scroll.setAttribute('role', 'region');
  scroll.setAttribute('aria-label', 'Illustrerad atlas');
  scroll.tabIndex = 0;
  const image = element('img');
  image.src = './edu-lx/' + overview.asset;
  image.alt = overview.alt;
  scroll.append(image);
  figure.append(scroll, element('figcaption', overview.caption));
  const alternative = element('details');
  alternative.className = 'atlas-alternative';
  alternative.append(element('summary', 'Läs textalternativ och källor'));
  for (const section of overview.sections) {
    const detail = element('section');
    detail.append(element('h5', section.title), element('p', section.text));
    cite(detail, section.sourceIds, data);
    alternative.append(detail);
  }
  block.append(element('h4', overview.title), figure, alternative);
  return block;
}

function startRepetition() {
  const latest = new Map();
  for (const event of events) {
    if (event.section !== active.id || event.payload.revision !== active.revision || event.payload.mode !== 'card') continue;
    const answer = event.payload.answers[0];
    if (!latest.has(answer.question)) latest.set(answer.question, answer.rating);
  }
  const deck = active.cards.filter(card => latest.get(card.id) === 'repeat');
  if (deck.length) startCards(deck);
  else activity(element('h4', 'Inga kort väntar på repetition'), element('p', 'Markera ett osäkert kort när du tränar så visas det här.'),
    button('Till träningen', () => navigate('train')));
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
  );
  $('knowledge').replaceChildren(list);
}

function record(mode, answers) {
  const queued = outbox.enqueue({ p_id: crypto.randomUUID(), p_moment: active.id, p_payload: { mode, revision: active.revision, answers } });
  if (queued && mode === 'card' && selectedView !== 'repeat') exercises.delete('repeat');
  return queued;
}

function activity(...nodes) {
  const area = $('activity');
  area.replaceChildren(...nodes);
  const title = area.querySelector('h4');
  title.tabIndex = -1;
  title.focus();
  return area;
}

function refreshQuizButtons() {
  for (const [size, id, label] of [[10, 'short', 'Quick 10'], [30, 'long', 'Challenge 30']]) {
    const saved = demo.valid && readLocal(draftKey(size));
    $(id).querySelector('strong').textContent = saved ? 'Fortsätt ' + label : label;
  }
}

function startQuiz(size) {
  const current = generation;
  const history = events.filter(e => e.section === active.id && e.payload.revision === active.revision);
  const key = draftKey(size);
  const saved = demo.valid && readLocal(key);
  const byId = new Map(active.questions.map(question => [question.id, question]));
  const usable = saved && Array.isArray(saved.order) && Array.isArray(saved.answers) && saved.order.length === size && new Set(saved.order).size === size
    && saved.order.every(id => byId.has(id)) && saved.answers.length <= size
    && saved.answers.every((answer, index) => answer.question === saved.order[index]);
  const questions = usable ? saved.order.map(id => byId.get(id)) : selectQuestions(active, size, history);
  const answers = usable ? saved.answers : [];
  function checkpoint() {
    if (demo.valid) writeLocal(key, { order: questions.map(question => question.id), answers });
  }
  function next() {
    if (current !== generation) return;
    if (answers.length === size) {
      const correct = answers.filter(a => a.correct).length;
      const queued = record(size === 10 ? 'short' : 'long', answers);
      if (queued && demo.valid) writeLocal(key, null);
      refreshQuizButtons();
      const review = button('Öva begreppen med flashcards', () => navigate('train'));
      $('outcome').replaceChildren(element('h4', 'Quiz klart'), element('p', correct + ' av ' + size + ' rätt.'),
        element('p', queued ? 'Resultatet köades för synkronisering.' : 'Resultatet kunde inte sparas.'), review);
      finishedExercise = true;
      navigate('results');
      return;
    }
    const question = questions[answers.length];
    const choices = element('div');
    choices.className = 'choices';
    const feedback = element('div');
    feedback.className = 'feedback';
    feedback.setAttribute('aria-live', 'polite');
    for (const choice of shuffle(question.choices)) {
      const option = button(choice.text, () => {
        if (current !== generation || feedback.childElementCount) return;
        const correct = question.correct === choice.id;
        answers.push({ question: question.id, moment: question.moment, choice: choice.id, correct });
        for (const b of choices.children) b.disabled = true;
        checkpoint();
        bar.value = answers.length;
        for (const b of choices.children) {
          if (b.dataset.choice === question.correct) b.classList.add('correct');
          else if (b === option) b.classList.add('incorrect');
        }
        const key = question.choices.find(c => c.id === question.correct);
        feedback.append(element('p', (correct ? 'Rätt. ' : 'Rätt svar: ' + key.text + '. ') + question.feedback));
        cite(feedback, question.sourceIds, active);
        const continueButton = button(answers.length === size ? 'Visa resultat' : 'Nästa fråga', next);
        feedback.append(continueButton);
        continueButton.focus();
      });
      option.dataset.choice = choice.id;
      choices.append(option);
    }
    const bar = element('progress');
    bar.className = 'quiz-progress';
    bar.max = size;
    bar.value = answers.length;
    bar.setAttribute('aria-label', 'Besvarade frågor');
    activity(element('h4', 'Fråga ' + (answers.length + 1) + ' av ' + size), bar, element('p', question.prompt), choices, feedback);
  }
  next();
}

function startCards(repeatDeck) {
  const current = generation;
  const history = events.filter(event => event.section === active.id && event.payload.revision === active.revision);
  const latest = new Map();
  for (const event of history) {
    if (event.payload.mode !== 'card') continue;
    const answer = event.payload.answers[0];
    if (!latest.has(answer.question)) latest.set(answer.question, answer.rating);
  }
  const cards = repeatDeck || shuffle(active.cards).sort((a, b) => Number(latest.get(b.id) === 'repeat') - Number(latest.get(a.id) === 'repeat'));
  const assessed = new Map();
  const feedback = element('p', '');
  feedback.setAttribute('role', 'status');
  let position = 0;
  const counter = element('h4');
  const face = button('', flip);
  face.className = 'flash-card';
  const details = element('div');
  details.id = 'card-answer';
  face.setAttribute('aria-controls', details.id);
  const controls = element('div');
  controls.className = 'card-controls';
  const previous = button('Föregående kort', () => move(position - 1));
  const following = button('Nästa kort', () => move(position + 1));
  controls.append(previous, following);
  const dots = element('div');
  dots.className = 'card-dots';
  const indicators = cards.map((_, i) => button('', () => move(i)));
  indicators.forEach((dot, i) => {
    dot.setAttribute('aria-label', 'Visa kort ' + (i + 1));
    dots.append(dot);
  });

  function move(index) {
    if (current !== generation || index < 0 || index >= cards.length) return;
    position = index;
    counter.textContent = 'Kort ' + (position + 1) + ' av ' + cards.length;
    face.textContent = cards[position].front;
    face.setAttribute('aria-label', 'Visa svar: ' + cards[position].front);
    face.setAttribute('aria-expanded', 'false');
    details.hidden = true;
    details.replaceChildren();
    previous.disabled = position === 0;
    following.disabled = position === cards.length - 1;
    indicators.forEach((dot, i) => dot.setAttribute('aria-current', String(i === position)));
  }

  function flip() {
    const card = cards[position];
    if (!details.hidden) { move(position); return; }
    face.textContent = card.back;
    face.setAttribute('aria-expanded', 'true');
    face.setAttribute('aria-label', 'Visa fråga: ' + card.back);
    details.hidden = false;
    cite(details, card.sourceIds, active);
    const rate = rating => {
      if (current !== generation || !record('card', [{ question: card.id, moment: card.moment, rating }])) {
        feedback.textContent = 'Självskattningen kunde inte sparas.';
        return;
      }
      assessed.set(card.id, rating);
      feedback.textContent = rating === 'repeat' ? 'Markerat för repetition.' : 'Självskattning sparad.';
      if (assessed.size === cards.length) {
        if (selectedView === 'repeat') finishedExercise = true;
        const repeat = cards.filter(entry => assessed.get(entry.id) === 'repeat');
        const summary = element('p', assessed.size + ' kort bedömda. ' + repeat.length + ' markerade för repetition.');
        activity(element('h4', 'Flashcards klara'), summary,
          repeat.length ? button('Repetera osäkra begrepp', () => startCards(repeat)) : button('Öva alla kort igen', () => startCards()));
      } else {
        const next = cards.findIndex((entry, index) => index > position && !assessed.has(entry.id));
        move(next === -1 ? cards.findIndex(entry => !assessed.has(entry.id)) : next);
        face.focus();
      }
    };
    const rating = element('div');
    rating.className = 'card-controls';
    rating.append(button('Jag kom ihåg', () => rate('remembered')), button('Öva igen', () => rate('repeat')));
    details.append(rating);
  }

  swipe(face, delta => move(position + delta));
  arrows(face, delta => move(position + delta));
  move(0);
  activity(counter, face, details, controls, dots, feedback);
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
    for (const id of ['progress', 'outcome', 'knowledge', 'activity']) $(id).replaceChildren();
    exercises.clear();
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
  for (const data of library.values()) $('catalog').append(button(data.title, () => { show(data); navigate('menu'); }));
  $('zoom').onclick = () => {
    const zoom = $('visual-zoom-content');
    zoom.append(...$('visual-content').childNodes);
    $('zoom-scale').hidden = !zoom.querySelector('.atlas-overview');
    zoom.classList.remove('magnified');
    $('zoom-scale').setAttribute('aria-pressed', 'false');
    $('zoom-scale').textContent = 'Förstora detaljer';
    $('visual-dialog').showModal();
  };
  $('zoom-scale').onclick = () => {
    const expanded = $('visual-zoom-content').classList.toggle('magnified');
    $('zoom-scale').setAttribute('aria-pressed', String(expanded));
    $('zoom-scale').textContent = expanded ? 'Visa hela bilden' : 'Förstora detaljer';
  };
  $('close-zoom').onclick = closeZoom;
  $('visual-dialog').addEventListener('close', () => {
    if ($('visual-dialog').open) return;
    $('visual-content').append(...$('visual-zoom-content').childNodes);
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.hash !== location.hash) return;
    event.preventDefault();
    openView(link.hash.slice(1));
  });
  window.addEventListener('hashchange', () => openView(location.hash.slice(1)));
  show(selected);
  openView(location.hash.slice(1), Boolean(location.hash));
  window.addEventListener('online', outbox.sync);
  window.addEventListener('focus', outbox.sync);
  setInterval(outbox.sync, 15000);
}

init().catch(error => { $('status').textContent = error.message || 'Studieavsnitten kunde inte öppnas.'; });
