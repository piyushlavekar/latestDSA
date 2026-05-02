export const slug = (s) =>
  String(s || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export const buildKey = ({ topic, pattern, difficulty, name }) =>
  [topic, pattern, difficulty, name].map(slug).join('|');
