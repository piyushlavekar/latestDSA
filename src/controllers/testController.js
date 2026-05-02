import { getFlatQuestions } from '../utils/loadQuestions.js';

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const generate = (req, res) => {
  const { topics = [], difficulties = [], count = 10 } = req.body || {};
  let pool = getFlatQuestions();
  if (Array.isArray(topics) && topics.length) pool = pool.filter((q) => topics.includes(q.topic));
  if (Array.isArray(difficulties) && difficulties.length)
    pool = pool.filter((q) => difficulties.includes(q.difficulty));

  const n = Math.max(1, Math.min(Number(count) || 10, 50));
  const picked = shuffle(pool).slice(0, n);
  res.json({ questions: picked });
};
