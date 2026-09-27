export function notFound(_req, res) {
  res.status(404).json({ error: 'Route not found' });
}

export function errorHandler(error, _req, res, _next) {
  if (error?.name === 'ZodError') {
    return res.status(400).json({ error: 'Invalid request', details: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })) });
  }
  if (error?.code === '23505') return res.status(409).json({ error: 'A record with that value already exists' });
  if (error?.code === '23503') return res.status(400).json({ error: 'Referenced record does not exist' });
  console.error('Request failed', error);
  return res.status(error.status || 500).json({ error: error.status ? error.message : 'Internal server error' });
}
