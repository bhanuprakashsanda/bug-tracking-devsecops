export function validateId(req, res, next, value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'ID must be a positive integer' });
  return next();
}
