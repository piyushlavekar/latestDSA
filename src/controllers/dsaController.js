import { getCatalog, getFlatQuestions } from '../utils/loadQuestions.js';

export const catalog = (_req, res) => res.json(getCatalog());

export const flat = (_req, res) => res.json({ questions: getFlatQuestions() });

export const topics = (_req, res) => {
  const cat = getCatalog();
  res.json({
    topics: (cat.topics || []).map((t) => ({
      name: t.topic?.name || t.name,
      patternCount: (t.topic?.patterns || t.patterns || []).length,
    })),
  });
};
