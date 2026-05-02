import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildKey } from './questionKey.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CANDIDATES = [
  path.resolve(__dirname, '../../dsa_questions.json'),
  path.resolve(__dirname, '../data/dsa_questions.json'),
];

let cache = null;
let flatCache = null;

const loadRaw = () => {
  for (const p of CANDIDATES) {
    if (fs.existsSync(p)) {
      const raw = fs.readFileSync(p, 'utf-8');
      return JSON.parse(raw);
    }
  }
  throw new Error('dsa_questions.json not found in backend/ or backend/src/data/');
};

export const getCatalog = () => {
  if (!cache) cache = loadRaw();
  return cache;
};

// Flattens nested topics→patterns→questions into a list with composite keys.
export const getFlatQuestions = () => {
  if (flatCache) return flatCache;

  const catalog = getCatalog();
  const out = [];
  const topics = catalog.topics || [];

  for (const t of topics) {
    const topicName = t.topic?.name || t.name;
    const patterns = t.topic?.patterns || t.patterns || [];
    for (const p of patterns) {
      const patternName = p.pattern?.name || p.name;
      const qs = p.pattern?.questions || p.questions || {};
      for (const diff of ['easy', 'medium', 'hard']) {
        const arr = qs[diff] || [];
        for (const entry of arr) {
          const q = entry.question || entry;
          out.push({
            topic: topicName,
            pattern: patternName,
            difficulty: diff,
            name: q.name,
            link: q.link || '',
            questionKey: buildKey({
              topic: topicName,
              pattern: patternName,
              difficulty: diff,
              name: q.name,
            }),
          });
        }
      }
    }
  }

  flatCache = out;
  return flatCache;
};
