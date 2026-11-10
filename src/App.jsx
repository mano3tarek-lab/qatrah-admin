import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Users from './pages/Users'
import UserDetails from './pages/Userdetails'
import Reports from './pages/Reports'
import DeletedAccounts from './pages/Deletedaccounts'
import Notifications from './pages/Notifications'
import Profile from './pages/Profile'
import Admins from './pages/Admins'
import ManageBadges from './pages/ManageBadges'
import ForgotPassword from './pages/Forgotpassword'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/users" element={<Users />} />
        <Route path="/users/:id" element={<UserDetails />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/deleted" element={<DeletedAccounts />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/admins" element={<Admins />} />
        <Route path="/badges" element={<ManageBadges />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}