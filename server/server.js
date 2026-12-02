import cors from 'cors'
import express from 'express'
import mongoose from 'mongoose'
import Member from './models/Member.js'
import Task from './models/Task.js'
import authRoutes from './routes/authRoutes.js'
import memberRoutes from './routes/memberRoutes.js'
import taskRoutes from './routes/taskRoutes.js'

const PORT = 5000
const MONGO_URI = 'mongodb://localhost:27017/pulseworks_ai'

const app = express()
app.use(cors())
app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/members', memberRoutes)

async function seedIfEmpty() {
  const memberCount = await Member.countDocuments()
  if (memberCount === 0) {
    await Member.insertMany([
      {
        name: 'Alex Morgan',
        role: 'Product Lead',
        email: 'alex@pulseworks.ai',
        status: 'Active',
      },
      {
        name: 'Priya Nair',
        role: 'AI Systems Engineer',
        email: 'priya@pulseworks.ai',
        status: 'Active',
      },
      {
        name: 'Jordan Lee',
        role: 'Frontend Developer',
        email: 'jordan@pulseworks.ai',
        status: 'Active',
      },
      {
        name: 'Samira Patel',
        role: 'Operations Manager',
        email: 'samira@pulseworks.ai',
        status: 'Active',
      },
    ])
  }

  const taskCount = await Task.countDocuments()
  if (taskCount === 0) {
    await Task.insertMany([
      {
        title: 'Review AI workflow prompts',
        description: 'Audit sprint summary prompts and verify output formatting.',
        priority: 'High',
        status: 'In Progress',
        assignee: 'Priya Nair',
        dueDate: '2026-12-05',
      },
      {
        title: 'Prepare weekly team pulse report',
        description: 'Compile delivery metrics for engineering and product sync.',
        priority: 'Medium',
        status: 'Open',
        assignee: 'Alex Morgan',
        dueDate: '2026-12-08',
      },
    ])
  }
}

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log(`Connected to MongoDB at ${MONGO_URI}`)
    await seedIfEmpty()
    app.listen(PORT, () => {
      console.log(`PulseWorks-AI API running on http://localhost:${PORT}`)
    })
  })
  .catch((error) => {
    console.error('MongoDB connection error:', error.message)
    process.exit(1)
  })
