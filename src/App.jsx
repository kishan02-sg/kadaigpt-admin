import { useEffect, useState, useCallback } from 'react'
import { LayoutDashboard, Store, Users as UsersIcon, LogOut, ShieldCheck, Loader2 } from 'lucide-react'
import adminApi from './services/adminApi'
import Login from './pages/Login'
import Overview from './pages/Overview'
import Stores from './pages/Stores'
import UsersPage from './pages/Users'
import Toast from './components/Toast'
import './App.css'

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'stores', label: 'Stores', icon: Store },
  { id: 'users', label: 'Users', icon: UsersIcon },
]

export default function App() {
  const [authChecked, setAuthChecked] = useState(false)
  const [adminEmail, setAdminEmail] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [toasts, setToasts] = useState([])

  const handleSessionExpired = useCallback(() => {
    adminApi.clearSession()
    setAdminEmail(null)
  }, [])

  // On mount, if a token exists, verify it's still valid via /admin/ping
  useEffect(() => {
    const checkSession = async () => {
      if (adminApi.isAuthenticated()) {
        try {
          const result = await adminApi.ping()
          setAdminEmail(result.admin)
        } catch {
          adminApi.clearSession()
        }
      }
      setAuthChecked(true)
    }
    checkSession()
  }, [])

  const handleLoginSuccess = (pingResult) => {
    setAdminEmail(pingResult.admin)
  }

  const handleLogout = () => {
    adminApi.logout()
    setAdminEmail(null)
    setActiveTab('overview')
  }

  const addToast = (toast) => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { ...toast, id }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 5000)
  }

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  if (!authChecked) {
    return (
      <div className="app-boot">
        <Loader2 size={28} className="spin-icon" />
      </div>
    )
  }

  if (!adminEmail) {
    return <Login onLoginSuccess={handleLoginSuccess} />
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-brand">
          <ShieldCheck size={22} />
          <span>KadaiGPT Admin</span>
        </div>
        <div className="admin-topbar-right">
          <span className="admin-topbar-email text-secondary text-sm">{adminEmail}</span>
          <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </header>

      <nav className="admin-tabs">
        {TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              className={`admin-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={18} />
              {tab.label}
            </button>
          )
        })}
      </nav>

      <main className="admin-main">
        {activeTab === 'overview' && <Overview adminEmail={adminEmail} />}
        {activeTab === 'stores' && <Stores onSessionExpired={handleSessionExpired} onNotify={addToast} />}
        {activeTab === 'users' && <UsersPage onSessionExpired={handleSessionExpired} onNotify={addToast} />}
      </main>

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
