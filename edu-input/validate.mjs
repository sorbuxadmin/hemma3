import { readFile } from 'node:fs/promises';
import { validate } from './engine.mjs';

const root = new URL('./content/', import.meta.url);
const file = async path => JSON.parse(await readFile(path, 'utf8'));
const ids = await file(new URL('catalog.json', root));
if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length) throw Error('Ogiltig katalog');
for (const id of ids) {
  if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw Error('Ogiltigt katalog-ID');
  const entry = validate(await file(new URL(id + '.json', root)));
  if (entry.id !== id) throw Error('Filnamn och ID måste stämma överens');
  console.log(entry.id + ': giltigt innehåll');
}
for (const candidate of process.argv.slice(2)) console.log(validate(await file(candidate)).id + ': giltigt importunderlag');
