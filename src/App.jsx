import { useEffect, useState, useCallback } from 'react'
import {
  LayoutDashboard, Store, Users as UsersIcon, LogOut, ShieldCheck,
  Loader2, Menu, X, ChevronRight,
} from 'lucide-react'
import adminApi from './services/adminApi'
import Login from './pages/Login'
import Overview from './pages/Overview'
import Stores from './pages/Stores'
import UsersPage from './pages/Users'
import Toast from './components/Toast'
import './App.css'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'stores', label: 'Stores', icon: Store },
  { id: 'users', label: 'Users', icon: UsersIcon },
]

export default function App() {
  const [authChecked, setAuthChecked] = useState(false)
  const [adminEmail, setAdminEmail] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [toasts, setToasts] = useState([])
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleSessionExpired = useCallback(() => {
    adminApi.clearSession()
    setAdminEmail(null)
  }, [])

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

  const handleNavClick = (tabId) => {
    setActiveTab(tabId)
    setSidebarOpen(false)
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
        <div className="app-boot-inner">
          <Loader2 size={24} className="spin-icon" />
          <span>Loading...</span>
        </div>
      </div>
    )
  }

  if (!adminEmail) {
    return <Login onLoginSuccess={handleLoginSuccess} />
  }

  const activeItem = NAV_ITEMS.find((n) => n.id === activeTab)

  return (
    <div className="admin-shell">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-brand-icon">
              <ShieldCheck size={18} />
            </div>
            <div className="sidebar-brand-text">
              <span className="sidebar-brand-name">KadaiGPT</span>
              <span className="sidebar-brand-label">Admin</span>
            </div>
          </div>
          <button className="sidebar-close-btn" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-nav-section">
            <span className="sidebar-nav-label">Navigation</span>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => handleNavClick(item.id)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                  {isActive && <ChevronRight size={14} className="sidebar-nav-indicator" />}
                </button>
              )
            })}
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              {(adminEmail || '?')[0].toUpperCase()}
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-role">Administrator</span>
              <span className="sidebar-user-email">{adminEmail}</span>
            </div>
          </div>
          <button className="sidebar-logout-btn" onClick={handleLogout} title="Sign out">
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="main-wrapper">
        {/* Mobile top bar */}
        <header className="mobile-topbar">
          <button className="mobile-menu-btn" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <div className="mobile-topbar-title">
            <ShieldCheck size={16} />
            <span>KadaiGPT Admin</span>
          </div>
          <div className="mobile-topbar-spacer" />
        </header>

        {/* Page header */}
        <header className="page-topbar">
          <div className="page-topbar-left">
            <h1 className="page-topbar-title">{activeItem?.label || 'Dashboard'}</h1>
          </div>
        </header>

        {/* Content */}
        <main className="admin-main">
          <div className="admin-main-inner animate-in" key={activeTab}>
            {activeTab === 'overview' && <Overview adminEmail={adminEmail} onNavigate={setActiveTab} />}
            {activeTab === 'stores' && <Stores onSessionExpired={handleSessionExpired} onNotify={addToast} />}
            {activeTab === 'users' && <UsersPage onSessionExpired={handleSessionExpired} onNotify={addToast} />}
          </div>
        </main>
      </div>

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
