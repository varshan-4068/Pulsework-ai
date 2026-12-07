import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { io } from 'socket.io-client'
import api, { clearSession, getStoredUser, getToken, NotificationContext, saveSession } from '@/helpers'
import AIPage from '@/pages/AI'
import DashboardPage from '@/pages/Dashboard'
import FilesPage from '@/pages/Files'
import LandingPage from '@/pages/Landing'
import LoginPage from '@/pages/Login'
import RegisterPage from '@/pages/Register'
import TasksPage from '@/pages/Tasks'
import TeamPage from '@/pages/Team'

async function fetchWorkspaceData() {
  const [meRes, tasksRes, membersRes, filesRes, notificationsRes] = await Promise.all([
    api.get('/auth/me'),
    api.get('/tasks'),
    api.get('/members'),
    api.get('/files'),
    api.get('/notifications'),
  ])
  return {
    meUser: meRes.data?.user || null,
    tasks: tasksRes.data,
    members: membersRes.data,
    files: filesRes.data,
    notifications: notificationsRes.data,
  }
}

function App() {
  const [user, setUser] = useState(() => getStoredUser())
  const [tasks, setTasks] = useState([])
  const [members, setMembers] = useState([])
  const [files, setFiles] = useState([])
  const [notifications, setNotifications] = useState([])
  const [latestToast, setLatestToast] = useState(null)
  const [dbError, setDbError] = useState('')

  useEffect(() => {
    function handleSignoutEvent() {
      setUser(null)
      setTasks([])
      setMembers([])
      setFiles([])
      setNotifications([])
      setLatestToast(null)
    }
    window.addEventListener('pw-signout', handleSignoutEvent)
    return () => window.removeEventListener('pw-signout', handleSignoutEvent)
  }, [])

  function applyWorkspaceData(data) {
    if (data.meUser) {
      saveSession(getToken(), data.meUser)
      setUser((prev) =>
        JSON.stringify(prev) === JSON.stringify(data.meUser) ? prev : data.meUser,
      )
    }
    setTasks(data.tasks)
    setMembers(data.members)
    setFiles(data.files)
    setNotifications(data.notifications || [])
    setDbError('')
  }

  function handleWorkspaceError(err) {
    if (err?.response?.status === 401) {
      clearSession()
      setUser(null)
      return
    }
    setDbError('Database server not reachable. Start the backend server on port 5000 with MongoDB running.')
  }

  async function refreshWorkspace() {
    try {
      const data = await fetchWorkspaceData()
      applyWorkspaceData(data)
    } catch (err) {
      handleWorkspaceError(err)
    }
  }

  useEffect(() => {
    if (!user) return
    let active = true

    async function load() {
      try {
        const data = await fetchWorkspaceData()
        if (!active) return
        applyWorkspaceData(data)
      } catch (err) {
        if (!active) return
        handleWorkspaceError(err)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [user])

  useEffect(() => {
    const token = getToken()
    if (!user?.id || !token) return undefined

    const socket = io({ auth: { token } })

    socket.on('workspace:notification', (notification) => {
      setNotifications((prev) =>
        prev.some((n) => n.id === notification.id) ? prev : [notification, ...prev],
      )
      setLatestToast(notification)
    })

    socket.on('workspace:member-updated', (updated) => {
      setMembers((prev) =>
        prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m)),
      )
    })

    socket.on('workspace:member-deleted', ({ id }) => {
      setMembers((prev) => prev.filter((m) => m.id !== id))
    })

    socket.on('workspace:account-deactivated', () => {
      clearSession()
      setUser(null)
    })

    return () => socket.disconnect()
  }, [user?.id])

  function handleAuthSuccess(token, authUser) {
    saveSession(token, authUser)
    setUser(authUser)
  }

  async function handleAddTask(newTask) {
    const res = await api.post('/tasks', newTask)
    setTasks((prev) => [res.data, ...prev])
  }

  async function handleEditTask(updatedTask) {
    const res = await api.put(`/tasks/${updatedTask.id}`, updatedTask)
    setTasks((prev) => prev.map((task) => (task.id === updatedTask.id ? res.data : task)))
  }

  async function handleDeleteTask(taskId) {
    await api.delete(`/tasks/${taskId}`)
    setTasks((prev) => prev.filter((task) => task.id !== taskId))
  }

  async function handleEditMember(updatedMember) {
    const res = await api.put(`/members/${updatedMember.id}`, updatedMember)
    setMembers((prev) => prev.map((member) => (member.id === updatedMember.id ? res.data : member)))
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

  async function handleDeleteMember(memberId) {
    await api.delete(`/members/${memberId}`)
    setMembers((prev) => prev.filter((member) => member.id !== memberId))
  }

  async function handleReportMember(memberId, payload) {
    const res = await api.post(`/members/${memberId}/report`, payload)
    setMembers((prev) => prev.map((member) => (member.id === memberId ? res.data : member)))
  }

  async function handleToggleMemberActivation(memberId, isActive) {
    const res = await api.patch(`/members/${memberId}/activation`, { isActive })
    if (res.data?.member) {
      setMembers((prev) => prev.map((member) => (member.id === memberId ? res.data.member : member)))
    }
    if (res.data?.notification) {
      setNotifications((prev) =>
        prev.some((n) => n.id === res.data.notification.id)
          ? prev
          : [res.data.notification, ...prev],
      )
      setLatestToast(res.data.notification)
    }
    return res.data
  }

  async function markAsRead(notificationId) {
    setNotifications((prev) =>
      prev.map((item) => (item.id === notificationId ? { ...item, read: true } : item)),
    )
    try {
      await api.patch(`/notifications/${notificationId}/read`)
    } catch {
      return
    }
  }

  async function markAllAsRead() {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })))
    try {
      await api.post('/notifications/read-all')
    } catch {
      return
    }
  }

  async function clearAllNotifications() {
    setNotifications([])
    try {
      await api.post('/notifications/clear')
    } catch {
      return
    }
  }

  async function handleUploadFile(formData) {
    const res = await api.post('/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    setFiles((prev) => [res.data, ...prev])
    return res.data
  }

  async function handleDeleteFile(fileId) {
    await api.delete(`/files/${fileId}`)
    setFiles((prev) => prev.filter((file) => file.id !== fileId))
  }

  const notificationContextValue = {
    notifications,
    unreadCount: notifications.filter((n) => !n.read).length,
    latestToast,
    dismissToast: () => setLatestToast(null),
    markAsRead,
    markAllAsRead,
    clearAll: clearAllNotifications,
  }

  return (
    <NotificationContext.Provider value={notificationContextValue}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage user={user} />} />
          <Route
            path="/login"
            element={user ? <Navigate to="/dashboard" replace /> : <LoginPage onAuthSuccess={handleAuthSuccess} />}
          />
          <Route
            path="/register"
            element={user ? <Navigate to="/dashboard" replace /> : <RegisterPage onAuthSuccess={handleAuthSuccess} />}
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
                  onToggleActivation={handleToggleMemberActivation}
                />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route
            path="/ai"
            element={
              user ? (
                <AIPage
                  tasks={tasks}
                  members={members}
                  files={files}
                  dbError={dbError}
                  onRefreshWorkspace={refreshWorkspace}
                />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route path="*" element={<Navigate to={user ? '/dashboard' : '/'} replace />} />
        </Routes>
      </BrowserRouter>
    </NotificationContext.Provider>
  )
}

export default App
