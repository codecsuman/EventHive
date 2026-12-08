import multer from 'multer'

const MAX_IMAGE_BYTES = 2 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 2,
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
      const error = new Error('Image must be a JPG, PNG or WebP file.')
      error.field = file.fieldname
      return callback(error)
    }
    callback(null, true)
  },
})

function runUpload(middleware, fieldNames) {
  return (req, res, next) => {
    middleware(req, res, (error) => {
      if (!error) return next()

      const field = error.field || fieldNames[0] || 'image'

      if (error instanceof multer.MulterError) {
        const message = error.code === 'LIMIT_FILE_SIZE'
          ? 'Image must be 2 MB or smaller.'
          : 'Image upload failed. Please try again.'
        return res.status(400).json({ error: message, errors: { [field]: message } })
      }

      const message = error.message || 'Image upload failed. Please try again.'
      return res.status(400).json({ error: message, errors: { [field]: message } })
    })
  }
}

/**
 * Accept one optional image field and keep it in memory so it can be
 * streamed to Cloudinary after validation.
 */
export function uploadSingleImage(fieldName) {
  return runUpload(imageUpload.single(fieldName), [fieldName])
}

/**
 * Accept several optional image fields (for example banner and logo).
 * Every file is kept in memory for Cloudinary after validation.
 */
export function uploadImageFields(fieldNames) {
  const middleware = imageUpload.fields(fieldNames.map((name) => ({ name, maxCount: 1 })))
  return runUpload(middleware, fieldNames)
}
