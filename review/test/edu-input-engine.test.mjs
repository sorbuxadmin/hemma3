import { readFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { validate, selectQuestions, knowledge } from '../../edu-input/engine.mjs';

const data = JSON.parse(await readFile(new URL('../../edu-input/content/usa-inbordeskrig.json', import.meta.url), 'utf8'));

test('schema validates the pilot and rejects invalid imports', () => {
  assert.equal(validate(data), data);
  const mutations = [
    x => x.schemaVersion++,
    x => x.sources[0].url = 'javascript:alert(1)',
    x => x.visual.overview.asset = '../external.svg',
    x => x.visual.overview.alt = '',
    x => x.visual.overview.sections[0].sourceIds = ['missing'],
    x => x.study[0].sourceIds = ['missing'],
    x => x.questions[0].moment = 'missing',
    x => x.questions[0].correct = 'missing',
    x => x.questions[0].prompt = x.questions[1].prompt,
    x => { x.review = 'reviewed'; delete x.reviewReference; },
  ];
  for (const mutate of mutations) {
    const candidate = structuredClone(data);
    mutate(candidate);
    assert.throws(() => validate(candidate), /Ogiltigt fält/);
  }
  const candidate = structuredClone(data);
  candidate.id = 'second-section';
  candidate.title = 'Syntetiskt avsnitt';
  delete candidate.timeline;
  delete candidate.visual.comparison;
  delete candidate.visual.overview;
  assert.equal(validate(candidate).id, 'second-section');
  delete candidate.visual.causes;
  assert.throws(() => validate(candidate), /visualizations/);
});

test('both quiz sizes cover all moments without repetition', () => {
  for (const size of [10, 30]) {
    const items = selectQuestions(data, size);
    assert.equal(items.length, size);
    assert.equal(new Set(items.map(item => item.id)).size, size);
    assert.equal(new Set(items.map(item => item.moment)).size, data.moments.length);
  }
  const missed = data.questions[0];
  const recent = [{ payload: { mode: 'short', answers: [{ question: missed.id, correct: false }] } }];
  assert.ok(selectQuestions(data, 10, recent).includes(missed));
});

test('flashcards, varied answers and spaced repetition yield distinct evidence', () => {
  const moment = data.moments[0].id;
  const event = (mode, at, ids) => ({
    at, payload: { mode, answers: ids.map(question => ({ question, moment, correct: true })) },
  });
  const first = '2026-12-01T10:00:00Z';
  const later = '2026-12-03T10:00:00Z';
  assert.equal(knowledge(moment, []), 'Ej påbörjat');
  assert.equal(knowledge(moment, [event('card', first, ['a'])]), 'Introducerad');
  assert.equal(knowledge(moment, [event('short', first, ['a','a','a'])]), 'Under inlärning');
  const varied = event('short', first, ['a','b','c']);
  assert.equal(knowledge(moment, [varied]), 'Självständig');
  assert.equal(knowledge(moment, [varied, event('short', later, ['a','b'])]), 'Befäst');
});
