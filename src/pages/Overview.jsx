import { LayoutDashboard, Store, Users, ArrowRight, Clock } from 'lucide-react'

export default function Overview({ adminEmail, onNavigate }) {
  return (
    <div className="page-content">
      <div className="page-header">
        <h2 className="page-title">Welcome back</h2>
        <p className="text-secondary text-sm">
          Signed in as <strong style={{ color: 'var(--text-primary)' }}>{adminEmail}</strong>
        </p>
      </div>

      {/* Quick nav cards */}
      <div className="overview-stats-grid">
        <div className="overview-stat-card" onClick={() => onNavigate?.('stores')}>
          <div className="overview-stat-header">
            <span className="overview-stat-label">Stores</span>
            <div className="overview-stat-icon orange">
              <Store size={16} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span className="overview-stat-label" style={{ textTransform: 'none', letterSpacing: 'normal' }}>
              Browse, search, and manage stores
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: 'var(--primary-400)', fontWeight: 500 }}>
            <span>Go to Stores</span>
            <ArrowRight size={12} />
          </div>
        </div>

        <div className="overview-stat-card" onClick={() => onNavigate?.('users')}>
          <div className="overview-stat-header">
            <span className="overview-stat-label">Users</span>
            <div className="overview-stat-icon blue">
              <Users size={16} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span className="overview-stat-label" style={{ textTransform: 'none', letterSpacing: 'normal' }}>
              Review users, roles, and login activity
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: 'var(--primary-400)', fontWeight: 500 }}>
            <span>Go to Users</span>
            <ArrowRight size={12} />
          </div>
        </div>

        <div className="overview-stat-card" style={{ cursor: 'default' }}>
          <div className="overview-stat-header">
            <span className="overview-stat-label">Coming Soon</span>
            <div className="overview-stat-icon green">
              <Clock size={16} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span className="overview-stat-label" style={{ textTransform: 'none', letterSpacing: 'normal' }}>
              Analytics, audit logs, and database browser
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 500 }}>
            <span>Planned for future phases</span>
          </div>
        </div>
      </div>

      {/* Welcome info card */}
      <div className="overview-welcome-card">
        <div className="overview-welcome-header">
          <div className="overview-welcome-icon">
            <LayoutDashboard size={22} />
          </div>
          <div className="overview-welcome-text">
            <h3>Platform Admin Dashboard</h3>
            <p className="text-secondary text-sm">Manage the KadaiGPT kirana store POS platform</p>
          </div>
        </div>

        <div className="overview-quicklinks">
          <div className="overview-quicklink" onClick={() => onNavigate?.('stores')}>
            <Store size={18} />
            <div>
              <div className="overview-quicklink-label">Stores</div>
              <div className="overview-quicklink-desc">Search, filter, suspend/activate, manage plans</div>
            </div>
          </div>
          <div className="overview-quicklink" onClick={() => onNavigate?.('users')}>
            <Users size={18} />
            <div>
              <div className="overview-quicklink-label">Users</div>
              <div className="overview-quicklink-desc">Search, filter, activate/deactivate, login history</div>
            </div>
          </div>
        </div>

        <p className="overview-note">
          Subscriptions analytics, audit logs, and a database browser are planned for later phases.
        </p>
      </div>
    </div>
  )
}
