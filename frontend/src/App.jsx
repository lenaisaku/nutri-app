import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthContext'
import ProtectedRoute from './auth/ProtectedRoute'
import Layout from './components/Layout'
import Login from './pages/Login'
import Profile from './pages/Profile'
import Foods from './pages/Foods'
import Users from './pages/Users'
import Dashboard from './pages/dashboard/Dashboard'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import ConfirmEmail from './pages/ConfirmEmail'
import Codebooks from './pages/Codebooks'
import AuditLog from './pages/AuditLog'
import Meals from './pages/Meals'
import WeeklyPage from './pages/WeeklyPage'
import { ConfirmProvider } from './components/ConfirmDialog'
import { STAFF_ROLES,ROLE_LABELS, TRACKING_ROLES } from './constants'

function AppRoutes() {
  const { user, setUser, loading } = useAuth()
  if (loading) return <p className="loading">Učitavanje...</p>

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <Login onLogin={setUser} />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/confirm-email" element={<ConfirmEmail />} />

      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />

  <Route element={<ProtectedRoute roles={TRACKING_ROLES} />}>
          <Route path="/meals" element={<Meals />} />
          <Route path="/weekly" element={<WeeklyPage />} />
        </Route>


        <Route element={<ProtectedRoute roles={STAFF_ROLES} />}>
          <Route path="/foods" element={<Foods />} />
        </Route>
        <Route element={<ProtectedRoute roles={['Admin']} />}>
          <Route path="/users" element={<Users />} />
          <Route path="/codebooks" element={<Codebooks />} />
          <Route path="/audit" element={<AuditLog />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ConfirmProvider>
          <AppRoutes />
        </ConfirmProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}