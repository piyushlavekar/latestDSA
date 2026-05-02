import Progress from '../models/Progress.js';
import { getFlatQuestions } from '../utils/loadQuestions.js';
import { buildKey } from '../utils/questionKey.js';

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

export const list = async (req, res) => {
  const docs = await Progress.find({ user: req.user._id }).lean();
  res.json({ progress: docs });
};

// Upserts the progress doc for a single question and applies a partial update.
// Handles time-to-solve tracking:
//   - `opened: true` stamps openedAt (first open wins; won't overwrite an
//     existing unresolved timer).
//   - `solved: true` computes timeTakenMs from openedAt → now, then clears
//     openedAt so the next retry can start a fresh timer.
export const upsert = async (req, res) => {
  const { topic, pattern, difficulty, name, link } = req.body;
  if (!topic || !pattern || !difficulty || !name)
    return res.status(400).json({ message: 'topic, pattern, difficulty, name are required' });

  const questionKey = buildKey({ topic, pattern, difficulty, name });
  const existing = await Progress.findOne({ user: req.user._id, questionKey }).lean();

  const set = { topic, pattern, difficulty, name, link };
  const inc = {};

  if (req.body.opened === true && !existing?.openedAt) {
    set.openedAt = new Date();
  }

  if (typeof req.body.solved === 'boolean') {
    set.solved = req.body.solved;
    if (req.body.solved) {
      const solvedAt = new Date();
      set.solvedAt = solvedAt;
      const startedAt = set.openedAt || existing?.openedAt;
      if (startedAt) {
        set.timeTakenMs = solvedAt.getTime() - new Date(startedAt).getTime();
        set.openedAt = null; // reset the clock for future retries
      }
    } else {
      set.solvedAt = null;
    }
  }

  if (typeof req.body.starred === 'boolean') set.starred = req.body.starred;
  if (typeof req.body.note === 'string') set.note = req.body.note;
  if (req.body.markRevised === true) {
    set.lastRevisedAt = new Date();
    inc.revisionCount = 1;
  }

  const update = { $set: set, $setOnInsert: { user: req.user._id, questionKey } };
  if (Object.keys(inc).length) update.$inc = inc;

  const doc = await Progress.findOneAndUpdate(
    { user: req.user._id, questionKey },
    update,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json({ progress: doc });
};

export const stats = async (req, res) => {
  const flat = getFlatQuestions();
  const totalsByTopic = new Map();
  const totalsByDifficulty = { easy: 0, medium: 0, hard: 0 };
  for (const q of flat) {
    totalsByTopic.set(q.topic, (totalsByTopic.get(q.topic) || 0) + 1);
    totalsByDifficulty[q.difficulty] += 1;
  }

  const solved = await Progress.find({ user: req.user._id, solved: true }).lean();
  const solvedByTopic = new Map();
  const solvedByDifficulty = { easy: 0, medium: 0, hard: 0 };
  const timeByTopic = new Map(); // name -> { sum, count }
  let totalTimeSum = 0;
  let totalTimeCount = 0;

  for (const s of solved) {
    solvedByTopic.set(s.topic, (solvedByTopic.get(s.topic) || 0) + 1);
    solvedByDifficulty[s.difficulty] = (solvedByDifficulty[s.difficulty] || 0) + 1;
    if (typeof s.timeTakenMs === 'number' && s.timeTakenMs > 0) {
      const t = timeByTopic.get(s.topic) || { sum: 0, count: 0 };
      t.sum += s.timeTakenMs;
      t.count += 1;
      timeByTopic.set(s.topic, t);
      totalTimeSum += s.timeTakenMs;
      totalTimeCount += 1;
    }
  }

  const topics = Array.from(totalsByTopic.entries()).map(([name, total]) => {
    const t = timeByTopic.get(name);
    return {
      name,
      total,
      solved: solvedByTopic.get(name) || 0,
      avgTimeMs: t ? Math.round(t.sum / t.count) : null,
      timedSolves: t ? t.count : 0,
    };
  });

  res.json({
    total: flat.length,
    solved: solved.length,
    overallAvgTimeMs: totalTimeCount ? Math.round(totalTimeSum / totalTimeCount) : null,
    timedSolves: totalTimeCount,
    topics,
    difficulty: {
      easy: { total: totalsByDifficulty.easy, solved: solvedByDifficulty.easy },
      medium: { total: totalsByDifficulty.medium, solved: solvedByDifficulty.medium },
      hard: { total: totalsByDifficulty.hard, solved: solvedByDifficulty.hard },
    },
  });
};

// Revision rule: surface anything solved >= 3 days ago that has not been
// revised since its last solve. Once the user marks it revised, it drops off
// until they solve it again.
export const dueRevisions = async (req, res) => {
  const cutoff = new Date(Date.now() - THREE_DAYS_MS);

  const candidates = await Progress.find({
    user: req.user._id,
    solved: true,
    solvedAt: { $lte: cutoff },
  })
    .sort({ solvedAt: 1 })
    .lean();

  const due = candidates.filter(
    (p) => !p.lastRevisedAt || new Date(p.lastRevisedAt) < new Date(p.solvedAt)
  );

  res.json({ due });
};
