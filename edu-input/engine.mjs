const identifier = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const string = (value, limit = 4000) => typeof value === 'string' && value.trim().length > 0 && value.length <= limit;
const unique = values => new Set(values).size === values.length;
const array = (value, min, max) => Array.isArray(value) && value.length >= min && value.length <= max;

function requireValid(value, field) {
  if (!value) throw new Error('Ogiltigt fält: ' + field);
}

export function validate(data) {
  requireValid(data && data.schemaVersion === 1, 'schemaVersion');
  requireValid(string(data.id, 80) && identifier.test(data.id), 'id');
  requireValid(Number.isSafeInteger(data.revision) && data.revision > 0 && data.revision <= 999999999, 'revision');
  requireValid(string(data.title, 160) && string(data.subject, 80) && Number.isInteger(data.grade) && data.grade >= 1 && data.grade <= 12, 'title / subject / grade');
  requireValid(['general-knowledge', 'school-material'].includes(data.basis) && ['draft', 'reviewed'].includes(data.review), 'basis / review');
  if (data.review === 'reviewed') requireValid(string(data.reviewReference, 300), 'reviewReference');
  requireValid(array(data.sources, 1, 50) && data.sources.every(s => s && string(s.id, 80) && identifier.test(s.id) && string(s.title, 200) && typeof s.url === 'string' && /^https:\/\/[^\s]+$/.test(s.url) && URL.canParse(s.url)) && unique(data.sources.map(s => s.id)), 'sources');
  const sourceIds = new Set(data.sources.map(s => s.id));
  const traceable = item => array(item.sourceIds, 1, 50) && unique(item.sourceIds) && item.sourceIds.every(id => sourceIds.has(id));
  requireValid(array(data.moments, 1, 10) && data.moments.every(m => m && string(m.id, 80) && identifier.test(m.id) && string(m.title, 120)) && unique(data.moments.map(m => m.id)), 'moments');
  const moments = new Set(data.moments.map(m => m.id));
  requireValid(array(data.study, 1, 20) && data.study.every(s => s && string(s.title, 160) && string(s.text) && ['source-summary', 'ai-synthesis'].includes(s.origin) && traceable(s)), 'study');
  if (data.timeline !== undefined) requireValid(array(data.timeline, 2, 20) && data.timeline.every(t => t && string(t.label, 48) && string(t.title, 160) && string(t.text, 500) && traceable(t)), 'timeline');
  if (data.visual !== undefined) {
    const visual = data.visual;
    const blocks = entries => array(entries, 2, 6)
      && entries.every(entry => entry && string(entry.title, 160) && string(entry.text, 500) && traceable(entry));
    requireValid(visual && string(visual.intro, 500)
      && typeof visual.illustration === 'string' && /^[a-z0-9-]+\.svg$/.test(visual.illustration)
      && (visual.causes === undefined || blocks(visual.causes))
      && (visual.comparison === undefined || blocks(visual.comparison)), 'visual');
    if (visual.overview !== undefined) {
      const overview = visual.overview;
      requireValid(overview && string(overview.title, 160)
        && typeof overview.asset === 'string' && /^[a-z0-9-]+\.svg$/.test(overview.asset)
        && string(overview.alt, 500) && string(overview.caption, 500)
        && array(overview.sections, 1, 8)
        && overview.sections.every(section => section && string(section.title, 160)
          && string(section.text, 2000) && traceable(section)), 'visual.overview');
    }
  }
  requireValid(data.timeline || data.visual?.causes || data.visual?.comparison || data.visual?.overview, 'visualizations');
  const item = x => x && string(x.id, 80) && identifier.test(x.id) && moments.has(x.moment) && traceable(x);
  requireValid(array(data.cards, 1, 100) && data.cards.every(c => item(c) && string(c.front, 500) && string(c.back, 1000)) && unique(data.cards.map(c => c.id)), 'cards');
  requireValid(array(data.questions, 30, 200), 'questions');
  for (const q of data.questions) {
    requireValid(item(q) && string(q.prompt, 500) && string(q.feedback, 1000), 'question');
    requireValid(array(q.choices, 2, 6) && q.choices.every(c => c && string(c.id, 24) && identifier.test(c.id) && string(c.text, 500)) && unique(q.choices.map(c => c.id)) && unique(q.choices.map(c => normalized(c.text))) && q.choices.some(c => c.id === q.correct), q.id + ' choices / correct');
  }
  requireValid(unique(data.questions.map(q => q.id)) && unique(data.questions.map(q => normalized(q.prompt))), 'dubbla frågor');
  requireValid([...moments].every(m => data.questions.some(q => q.moment === m)), 'frågetäckning');
  return data;
}

const normalized = text => text.trim().toLocaleLowerCase('sv').replace(/[?!.,]/g, '').replace(/\s+/g, ' ');

export function shuffle(items) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function selectQuestions(data, size, history = []) {
  requireValid([10, 30].includes(size), 'quiz size');
  const latestAnswers = new Map();
  for (const event of history) {
    if (event.payload.mode === 'card') continue;
    for (const answer of event.payload.answers) {
      if (!latestAnswers.has(answer.question)) latestAnswers.set(answer.question, answer.correct);
    }
  }
  const priority = question => latestAnswers.has(question.id) ? (latestAnswers.get(question.id) ? 0 : 2) : 1;
  const groups = data.moments.map(m => shuffle(data.questions.filter(q => q.moment === m.id))
    .sort((a, b) => priority(a) - priority(b)));
  const selected = [];
  while (selected.length < size) {
    for (const group of shuffle(groups)) {
      if (group.length && selected.length < size) selected.push(group.pop());
    }
  }
  return shuffle(selected);
}

// Self-ratings establish activity but only distinct, independently answered items count as evidence.
export function knowledge(moment, events) {
  const relevant = events.filter(event => event.payload.answers.some(answer => answer.moment === moment));
  if (!relevant.length) return 'Ej påbörjat';
  const correct = new Map();
  for (const event of relevant) {
    if (event.payload.mode === 'card') continue;
    for (const answer of event.payload.answers) {
      if (answer.moment === moment && answer.correct) {
        const dates = correct.get(answer.question) ?? new Set();
        dates.add(event.at.slice(0, 10));
        correct.set(answer.question, dates);
      }
    }
  }
  if (!correct.size) return relevant.some(event => event.payload.mode !== 'card') ? 'Under inlärning' : 'Introducerad';
  if (correct.size < 3) return 'Under inlärning';
  const dates = new Set([...correct.values()].flatMap(days => [...days]));
  return dates.size >= 2 && [...correct.values()].filter(days => days.size >= 2).length >= 2 ? 'Befäst' : 'Självständig';
}
