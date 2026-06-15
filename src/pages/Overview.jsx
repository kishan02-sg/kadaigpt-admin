import { LayoutDashboard, Store, Users } from 'lucide-react'

export default function Overview({ adminEmail }) {
  return (
    <div className="page-content">
      <div className="page-header">
        <h2 className="page-title">Welcome back</h2>
        <p className="text-secondary">
          Signed in as <strong>{adminEmail}</strong>
        </p>
      </div>

      <div className="card overview-card">
        <div className="overview-icon">
          <LayoutDashboard size={32} />
        </div>
        <h3>Platform Admin Dashboard</h3>
        <p className="text-secondary">
          Use the <strong>Stores</strong> tab to browse, search, and manage every store on the
          platform — including suspending or reactivating accounts. Use the <strong>Users</strong>{' '}
          tab to search across all users, review login activity, and activate or deactivate
          accounts.
        </p>
        <div className="overview-quicklinks">
          <div className="overview-quicklink">
            <Store size={20} />
            <span>Stores — search, filter, suspend/activate</span>
          </div>
          <div className="overview-quicklink">
            <Users size={20} />
            <span>Users — search, filter, activate/deactivate, login history</span>
          </div>
        </div>
        <p className="text-secondary text-sm overview-note">
          Subscriptions, analytics, audit logs, and a database browser are planned for later
          phases.
        </p>
      </div>
    </div>
  )
}
