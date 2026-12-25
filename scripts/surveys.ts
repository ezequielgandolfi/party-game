import { readFileSync } from 'node:fs';
import { parseSurveys, SURVEYS } from '../src/games/survey/surveys.ts';

/** Lists surveys from docs/protoqa that Ask Anybody doesn't have yet: `npm run surveys -- [words] [--count 30]`. */
const args = process.argv.slice(2);
const at = args.indexOf('--count');
const count = at < 0 ? 30 : Number(args.splice(at, 2)[1]);
const words = args.join(' ').toLowerCase();

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
const taken = new Set(SURVEYS.flatMap((s) => [s.id, plain(s.question)]));
const all = parseSurveys(readFileSync(new URL('../docs/protoqa/surveys.txt', import.meta.url), 'utf8'));

const fits = all.filter(({ id, question, answers }) => {
  const total = answers.reduce((sum, a) => sum + a.count, 0);
  return !taken.has(id) && !taken.has(plain(question)) && question.length <= 85 && question.toLowerCase().includes(words)
    && answers.length >= 5 && answers.length <= 8 && total >= 85 && total <= 100
    && answers.every((a) => a.text.length <= 22 && a.count > 1);
});

const chosen = fits.map((s) => ({ s, order: Math.random() })).sort((a, b) => a.order - b.order).slice(0, count);
for (const { s } of chosen) console.log(`${s.id} ${s.question}\n${s.answers.map((a) => `${a.text} ${a.count}`).join(' | ')}`);
console.error(`${chosen.length} of ${fits.length} that fit`);
