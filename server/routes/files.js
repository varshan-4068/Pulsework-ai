import { Router } from 'express'
import { createFilesController } from '../controllers/filesController.js'
import { requireAuth } from '../middlewares/auth.js'
import { uploadSingleFile } from '../middlewares/upload.js'

export function createFilesRouter(getIO) {
  const router = Router()
  const { deleteFile, getFileById, getFiles, uploadFile } = createFilesController(getIO)

  router.get('/', requireAuth, getFiles)
  router.get('/:id', requireAuth, getFileById)
  router.post('/upload', requireAuth, uploadSingleFile('file'), uploadFile)
  router.delete('/:id', requireAuth, deleteFile)

  return router
}
