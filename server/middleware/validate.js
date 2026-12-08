/**
 * Validate req.body with a Zod schema. On failure, return the first
 * message for each field so the client can show field-level errors.
 */
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body)

    if (result.success) {
      req.body = result.data
      return next()
    }

    const errors = {}
    for (const issue of result.error.issues) {
      const field = issue.path.length > 0 ? issue.path.join('.') : 'form'
      if (!errors[field]) errors[field] = issue.message
    }

    return res.status(422).json({
      error: 'Please fix the highlighted fields.',
      errors,
    })
  }
}
