import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import api, { clearSession, getStoredUser, getToken, saveSession } from '@/lib/api'
import AIPage from '@/pages/AI'
import DashboardPage from '@/pages/Dashboard'
import FilesPage from '@/pages/Files'
import LandingPage from '@/pages/Landing'
import LoginPage from '@/pages/Login'
import RegisterPage from '@/pages/Register'
import TasksPage from '@/pages/Tasks'
import TeamPage from '@/pages/Team'

function App() {
  const [user, setUser] = useState(() => getStoredUser())
  const [tasks, setTasks] = useState([])
  const [members, setMembers] = useState([])
  const [files, setFiles] = useState([])
  const [dbError, setDbError] = useState('')

  useEffect(() => {
    const handleSignoutEvent = () => {
      setUser(null)
      setTasks([])
      setMembers([])
      setFiles([])
    }
    window.addEventListener('pw-signout', handleSignoutEvent)
    return () => window.removeEventListener('pw-signout', handleSignoutEvent)
  }, [])

  useEffect(() => {
    if (!user) return
    let active = true

    async function loadWorkspaceData() {
      try {
        const [meRes, tasksRes, membersRes, filesRes] = await Promise.all([
          api.get('/auth/me'),
          api.get('/tasks'),
          api.get('/members'),
          api.get('/files'),
        ])
        if (!active) return
        if (meRes.data?.user) {
          saveSession(getToken(), meRes.data.user)
          setUser((prev) =>
            JSON.stringify(prev) === JSON.stringify(meRes.data.user)
              ? prev
              : meRes.data.user,
          )
        }
        setTasks(tasksRes.data)
        setMembers(membersRes.data)
        setFiles(filesRes.data)
        setDbError('')
      } catch (err) {
        if (!active) return
        if (err?.response?.status === 401) {
          clearSession()
          setUser(null)
          return
        }
        setDbError(
          'Database server not reachable. Start the backend server on port 5000 with MongoDB running.',
        )
      }
    }

    loadWorkspaceData()
    return () => {
      active = false
    }
  }, [user])

  const handleAuthSuccess = (token, authUser) => {
    saveSession(token, authUser)
    setUser(authUser)
  }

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

  const handleEditMember = async (updatedMember) => {
    const res = await api.put(`/members/${updatedMember.id}`, updatedMember)
    setMembers((prev) =>
      prev.map((member) =>
        member.id === updatedMember.id ? res.data : member,
      ),
    )
    if (user && updatedMember.id === user.id) {
      const nextUser = {
        ...user,
        fullName: res.data.name,
        email: res.data.email,
        role: res.data.role,
        status: res.data.status,
        isAdmin: res.data.isAdmin,
      }
      saveSession(getToken(), nextUser)
      setUser(nextUser)
    }
  }

  const handleDeleteMember = async (memberId) => {
    await api.delete(`/members/${memberId}`)
    setMembers((prev) => prev.filter((member) => member.id !== memberId))
  }

  const handleReportMember = async (memberId, payload) => {
    const res = await api.post(`/members/${memberId}/report`, payload)
    setMembers((prev) =>
      prev.map((member) => (member.id === memberId ? res.data : member)),
    )
  }

  const handleUploadFile = async (formData) => {
    const res = await api.post('/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    setFiles((prev) => [res.data, ...prev])
    return res.data
  }

  const handleDeleteFile = async (fileId) => {
    await api.delete(`/files/${fileId}`)
    setFiles((prev) => prev.filter((file) => file.id !== fileId))
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<LandingPage user={user} />}
        />
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <LoginPage onAuthSuccess={handleAuthSuccess} />
            )
          }
        />
        <Route
          path="/register"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <RegisterPage onAuthSuccess={handleAuthSuccess} />
            )
          }
        />
        <Route
          path="/dashboard"
          element={
            user ? (
              <DashboardPage tasks={tasks} members={members} dbError={dbError} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/tasks"
          element={
            user ? (
              <TasksPage
                tasks={tasks}
                members={members}
                dbError={dbError}
                onAddTask={handleAddTask}
                onEditTask={handleEditTask}
                onDeleteTask={handleDeleteTask}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/files"
          element={
            user ? (
              <FilesPage
                files={files}
                dbError={dbError}
                onUploadFile={handleUploadFile}
                onDeleteFile={handleDeleteFile}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/team"
          element={
            user ? (
              <TeamPage
                members={members}
                currentUser={user}
                dbError={dbError}
                onEditMember={handleEditMember}
                onDeleteMember={handleDeleteMember}
                onReportMember={handleReportMember}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/ai"
          element={user ? <AIPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="*"
          element={<Navigate to={user ? '/dashboard' : '/'} replace />}
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
