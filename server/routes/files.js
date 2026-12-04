import { Router } from 'express'
import mongoose from 'mongoose'
import { cloudinary, hasCloudConfig, upload, uploadToCloud } from '../config/cloud.js'
import { File } from '../models.js'

const router = Router()

function toDto(doc) {
  const obj = doc.toObject()
  obj.id = obj._id.toString()
  delete obj._id
  delete obj.__v
  return obj
}

router.get('/', async (_req, res) => {
  try {
    const files = await File.find().sort({ createdAt: -1 })
    res.json(files.map(toDto))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!hasCloudConfig()) {
      return res.status(500).json({ message: 'Cloudinary credentials missing in server/.env' })
    }
    if (!req.file) {
      return res.status(400).json({ message: 'Please select a file' })
    }
    const result = await uploadToCloud(req.file.buffer, req.file.originalname)
    const saved = await File.create({
      originalName: req.file.originalname,
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format || '',
      resourceType: result.resource_type || 'auto',
      bytes: result.bytes || req.file.size || 0,
      uploadedBy: req.user?.fullName || req.user?.email || 'workspace',
    })
    res.status(201).json(toDto(saved))
  } catch (err) {
    console.error('File upload error:', err.message)
    res.status(500).json({ message: 'Failed to upload file' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid file ID' })
    }
    const file = await File.findById(req.params.id)
    if (!file) return res.status(404).json({ message: 'File not found' })
    if (hasCloudConfig() && file.publicId) {
      await cloudinary.uploader.destroy(file.publicId, { resource_type: file.resourceType || 'image' })
    }
    await File.findByIdAndDelete(req.params.id)
    res.json({ deleted: true, id: req.params.id })
  } catch (err) {
    console.error('File delete error:', err.message)
    res.status(500).json({ message: 'Failed to delete file' })
  }
})

export default router
