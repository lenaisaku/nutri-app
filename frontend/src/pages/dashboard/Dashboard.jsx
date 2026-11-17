import { useAuth } from '../../auth/AuthContext'
import UserDashboard from './UserDashboard'
import NutritionistDashboard from './NutritionistDashboard'
import AdminDashboard from './AdminDashboard'
import PendingDashboard from './PendingDashboard'
import './Dashboard.css'

export default function Dashboard() {
  const { user } = useAuth()
  console.log(user.role)
  if (user.role === 'Admin') return <AdminDashboard user={user} />
  if (user.role === 'Nutritionist') return <NutritionistDashboard user={user} />
  if (user.role === 'PendingNutritionist') return <PendingDashboard user={user} />
  return <UserDashboard user={user} />
}