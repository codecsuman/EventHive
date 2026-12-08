export function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error)
  if (error.name === 'VersionError') {
    return res.status(409).json({ error: 'This event changed. Refresh and try again.' })
  }

  if (error?.name === 'MulterError') {
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'Image must be 2 MB or smaller.'
      : 'Image upload failed. Please try again.'
    return res.status(400).json({ error: message })
  }

  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON.' })
  }

  const status = error.status ?? 500
  const message = status >= 500 ? 'Internal server error.' : error.message || 'Invalid request.'
  res.status(status).json({ error: message, ...(error.fieldErrors && { errors: error.fieldErrors }) })
}
