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
import SimilarFoods from './pages/SimilarFoods'
import Recipes from './pages/Recipes'
import RecipeDetail from './pages/RecipeDetail'
import RecipeForm from './pages/RecipeForm'
import Clients from './pages/Clients'
import ClientDetail from './pages/ClientDetail'
import Plans from './pages/Plans'
import PlanEditor from './pages/PlanEditor'
import Nutritionists from './pages/Nutritionists'
import MyPlans from './pages/MyPlans'
import { ConfirmProvider } from './components/ConfirmDialog'
import { STAFF_ROLES, ROLE_LABELS, TRACKING_ROLES } from './constants'
import System from './pages/System'
import Chat from './pages/Chat'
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
        <Route path="/chat" element={<Chat />} />
        <Route path="/chat/:id" element={<Chat />} />
        <Route element={<ProtectedRoute roles={TRACKING_ROLES} />}>
          <Route path="/meals" element={<Meals />} />
          <Route path="/weekly" element={<WeeklyPage />} />
        </Route>


        <Route element={<ProtectedRoute roles={STAFF_ROLES} />}>
          <Route path="/foods" element={<Foods />} />
          <Route path="/codebooks" element={<Codebooks />} />
        </Route>
        <Route element={<ProtectedRoute roles={['Admin']} />}>
          <Route path="/users" element={<Users />} />
          <Route path="/audit" element={<AuditLog />} />
          <Route path="/system" element={<System />} />
        </Route>

        <Route path="/recipes" element={<Recipes />} />
        <Route path="/recipes/:id" element={<RecipeDetail />} />

        <Route element={<ProtectedRoute roles={STAFF_ROLES} />}>
          <Route path="/foods/:id/similar" element={<SimilarFoods />} />
          <Route path="/recipe-new" element={<RecipeForm />} />
          <Route path="/recipes/:id/edit" element={<RecipeForm />} />
        </Route>

        <Route element={<ProtectedRoute roles={['Nutritionist']} />}>
          <Route path="/clients" element={<Clients />} />
          <Route path="/clients/:id" element={<ClientDetail />} />
          <Route path="/plans" element={<Plans />} />
          <Route path="/plans/new" element={<PlanEditor />} />
          <Route path="/plans/:id/edit" element={<PlanEditor />} />
        </Route>

        <Route element={<ProtectedRoute roles={['User']} />}>
          <Route path="/advisor" element={<Nutritionists />} />
          <Route path="/my-plans" element={<MyPlans />} />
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