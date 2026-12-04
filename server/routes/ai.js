import { GoogleGenAI } from '@google/genai'
import { Router } from 'express'

const router = Router()

router.post('/', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim()
    const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash'
    if (!apiKey) {
      return res.status(500).json({ message: 'GEMINI_API_KEY is not configured in server/.env' })
    }

    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : ''
    if (!question || question.length > 4000) {
      return res.status(400).json({ message: 'Question must be 1 to 4000 characters' })
    }

    const ai = new GoogleGenAI({ apiKey })
    const result = await ai.models.generateContent({
      model,
      contents: question,
    })

    res.json({
      answer: result.text || '',
      model,
    })
  } catch (err) {
    console.error('AI error:', err.message)
    res.status(500).json({ message: 'Failed to generate AI response' })
  }
})

export default router
