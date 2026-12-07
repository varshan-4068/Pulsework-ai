import multer from 'multer'

export const MAX_FILE_SIZE_MB = 10
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
})

export function uploadSingleFile(fieldName = 'file') {
  const middleware = upload.single(fieldName)
  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!err) return next()

      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(413).json({
            message: `File size limit exceeded. Maximum allowed file size is ${MAX_FILE_SIZE_MB} MB.`,
          })
        }
        return res.status(400).json({
          message: err.message || 'Invalid file upload request.',
        })
      }

      return res.status(err.statusCode || 400).json({
        message: err.message || 'Failed to process uploaded file.',
      })
    })
  }
}
