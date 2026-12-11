import { useEffect, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { io } from 'socket.io-client'
import api, { clearSession, getStoredUser, getToken, NotificationContext, saveSession, SOCKET_URL } from '@/helpers'
import AIPage from '@/pages/AI'
import ApprovalsPage from '@/pages/Approvals'
import DashboardPage from '@/pages/Dashboard'
import FilesPage from '@/pages/Files'
import LandingPage from '@/pages/Landing'
import LoginPage from '@/pages/Login'
import RegisterPage from '@/pages/Register'
import TasksPage from '@/pages/Tasks'
import TeamPage from '@/pages/Team'

async function fetchWorkspaceData() {
  const [meRes, teamsRes, tasksRes, membersRes, filesRes, notificationsRes] = await Promise.all([
    api.get('/auth/me'),
    api.get('/teams'),
    api.get('/tasks'),
    api.get('/members'),
    api.get('/files'),
    api.get('/notifications'),
  ])
  const meUser = meRes.data?.user || null
  let pendingUsers = []
  if (meUser?.isAdmin) {
    const pendingRes = await api.get('/members/pending')
    pendingUsers = pendingRes.data || []
  }
  return {
    meUser,
    teams: teamsRes.data || [],
    tasks: tasksRes.data,
    members: membersRes.data,
    pendingUsers,
    files: filesRes.data,
    notifications: notificationsRes.data,
  }
}

function App() {
  const [user, setUser] = useState(() => getStoredUser())
  const [teams, setTeams] = useState([])
  const [tasks, setTasks] = useState([])
  const [members, setMembers] = useState([])
  const [pendingUsers, setPendingUsers] = useState([])
  const [files, setFiles] = useState([])
  const [notifications, setNotifications] = useState([])
  const [latestToast, setLatestToast] = useState(null)
  const [dbError, setDbError] = useState('')
  const refreshWorkspaceRef = useRef(null)

  useEffect(() => {
    function handleSignoutEvent() {
      setUser(null)
      setTeams([])
      setTasks([])
      setMembers([])
      setPendingUsers([])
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
    setTeams(data.teams || [])
    setTasks(data.tasks)
    setMembers(data.members)
    setPendingUsers(data.pendingUsers || [])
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
    refreshWorkspaceRef.current = refreshWorkspace
  })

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

    const socket = SOCKET_URL
      ? io(SOCKET_URL, { auth: { token } })
      : io({ auth: { token } })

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
      if (updated.id === user.id) {
        refreshWorkspaceRef.current?.()
      }
    })

    socket.on('workspace:member-deleted', ({ id }) => {
      setMembers((prev) => prev.filter((m) => m.id !== id))
      setPendingUsers((prev) => prev.filter((m) => m.id !== id))
    })

    socket.on('workspace:signup-request', (pendingUser) => {
      setPendingUsers((prev) =>
        prev.some((u) => u.id === pendingUser.id) ? prev : [pendingUser, ...prev],
      )
    })

    socket.on('workspace:account-deactivated', () => {
      clearSession()
      setUser(null)
    })

    return () => socket.disconnect()
  }, [user?.id, user?.isAdmin, user?.teamId])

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
        teamId: res.data.teamId,
        teamName: res.data.teamName,
      }
      saveSession(getToken(), nextUser)
      setUser(nextUser)
    }
  }

  async function handleDeleteMember(memberId) {
    await api.delete(`/members/${memberId}`)
    setMembers((prev) => prev.filter((member) => member.id !== memberId))
    setPendingUsers((prev) => prev.filter((member) => member.id !== memberId))
    await refreshWorkspace()
  }

  async function handleCreateTeam(teamPayload) {
    const res = await api.post('/teams', teamPayload)
    setTeams((prev) => [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name)))
    return res.data
  }

  async function handleEditTeam(teamPayload) {
    const res = await api.put(`/teams/${teamPayload.id}`, teamPayload)
    await refreshWorkspace()
    return res.data
  }

  async function handleDeleteTeam(teamId) {
    await api.delete(`/teams/${teamId}`)
    setTeams((prev) => prev.filter((team) => team.id !== teamId))
  }

  async function handleApproveUser(userId, payload) {
    const res = await api.post(`/members/${userId}/approve`, payload)
    setPendingUsers((prev) => prev.filter((u) => u.id !== userId))
    if (res.data?.member) {
      setMembers((prev) => [res.data.member, ...prev.filter((m) => m.id !== userId)])
    }
    await refreshWorkspace()
    return res.data
  }

  async function handleRejectUser(userId) {
    const res = await api.post(`/members/${userId}/reject`)
    if (res.data?.member) {
      setPendingUsers((prev) => prev.map((u) => (u.id === userId ? res.data.member : u)))
    }
    return res.data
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

  async function handleUnlockMember(memberId) {
    const res = await api.post(`/members/${memberId}/unlock`)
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
                <DashboardPage
                  tasks={tasks}
                  members={members}
                  teams={teams}
                  pendingCount={pendingUsers.filter((u) => u.approvalStatus === 'pending').length}
                  currentUser={user}
                  dbError={dbError}
                />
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
                  teams={teams}
                  currentUser={user}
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
                  teams={teams}
                  currentUser={user}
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
                  teams={teams}
                  currentUser={user}
                  dbError={dbError}
                  onEditMember={handleEditMember}
                  onDeleteMember={handleDeleteMember}
                  onReportMember={handleReportMember}
                  onToggleActivation={handleToggleMemberActivation}
                  onUnlockMember={handleUnlockMember}
                  onCreateTeam={handleCreateTeam}
                  onEditTeam={handleEditTeam}
                  onDeleteTeam={handleDeleteTeam}
                />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route
            path="/approvals"
            element={
              user ? (
                user.isAdmin ? (
                  <ApprovalsPage
                    pendingUsers={pendingUsers}
                    teams={teams}
                    dbError={dbError}
                    onApproveUser={handleApproveUser}
                    onRejectUser={handleRejectUser}
                    onDeleteUser={handleDeleteMember}
                  />
                ) : (
                  <Navigate to="/dashboard" replace />
                )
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
