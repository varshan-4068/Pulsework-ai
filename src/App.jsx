import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import api from '@/lib/api'
import DashboardPage from '@/pages/DashboardPage'
import LandingPage from '@/pages/LandingPage'
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import TasksPage from '@/pages/TasksPage'
import TeamPage from '@/pages/TeamPage'

function App() {
  const [tasks, setTasks] = useState([])
  const [members, setMembers] = useState([])
  const [dbError, setDbError] = useState('')

  useEffect(() => {
    let active = true

    async function loadWorkspaceData() {
      try {
        const [tasksRes, membersRes] = await Promise.all([
          api.get('/tasks'),
          api.get('/members'),
        ])
        if (!active) return
        setTasks(tasksRes.data)
        setMembers(membersRes.data)
        setDbError('')
      } catch {
        if (!active) return
        setDbError('Database server not reachable. Start the backend server on port 5000 with MongoDB running.')
      }
    }

    loadWorkspaceData()
    return () => {
      active = false
    }
  }, [])

  const handleAddTask = async (newTask) => {
    const res = await api.post('/tasks', newTask)
    setTasks((prev) => [res.data, ...prev])
  }

  const handleEditTask = async (updatedTask) => {
    const res = await api.put(`/tasks/${updatedTask.id}`, updatedTask)
    setTasks((prev) =>
      prev.map((task) => (task.id === updatedTask.id ? res.data : task)),
    )
  }

  const handleDeleteTask = async (taskId) => {
    await api.delete(`/tasks/${taskId}`)
    setTasks((prev) => prev.filter((task) => task.id !== taskId))
  }

  const handleAddMember = async (newMember) => {
    const res = await api.post('/members', newMember)
    setMembers((prev) => [res.data, ...prev])
  }

  const handleEditMember = async (updatedMember) => {
    const res = await api.put(`/members/${updatedMember.id}`, updatedMember)
    setMembers((prev) =>
      prev.map((member) =>
        member.id === updatedMember.id ? res.data : member,
      ),
    )
  }

  const handleDeleteMember = async (memberId) => {
    await api.delete(`/members/${memberId}`)
    setMembers((prev) => prev.filter((member) => member.id !== memberId))
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/dashboard"
          element={<DashboardPage tasks={tasks} members={members} dbError={dbError} />}
        />
        <Route
          path="/tasks"
          element={
            <TasksPage
              tasks={tasks}
              members={members}
              dbError={dbError}
              onAddTask={handleAddTask}
              onEditTask={handleEditTask}
              onDeleteTask={handleDeleteTask}
            />
          }
        />
        <Route
          path="/team"
          element={
            <TeamPage
              members={members}
              dbError={dbError}
              onAddMember={handleAddMember}
              onEditMember={handleEditMember}
              onDeleteMember={handleDeleteMember}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
