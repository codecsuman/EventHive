export function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error)
  const status = error.status ?? 500
  const message = status >= 500 ? 'Internal server error.' : 'Invalid request.'
  res.status(status).json({ error: message })
}
