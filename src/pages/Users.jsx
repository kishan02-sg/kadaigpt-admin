import { useCallback, useEffect, useState } from 'react'
import { Search, Users as UsersIcon, RefreshCw, UserCheck, UserX, X } from 'lucide-react'
import adminApi, { SessionExpiredError } from '../services/adminApi'
import { useDebouncedValue } from '../utils/useDebouncedValue'
import StatusBadge from '../components/StatusBadge'
import LoadingState from '../components/LoadingState'
import EmptyState from '../components/EmptyState'

const ROLE_OPTIONS = [
  { value: '', label: 'All roles' },
  { value: 'owner', label: 'Owner' },
  { value: 'manager', label: 'Manager' },
  { value: 'cashier', label: 'Cashier' },
  { value: 'inventory_manager', label: 'Inventory Manager' },
  { value: 'admin', label: 'Admin' },
]

const ACTIVE_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
]

function formatDateTime(iso) {
  if (!iso) return 'Never'
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export default function Users({ onSessionExpired, onNotify }) {
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [activeFilter, setActiveFilter] = useState('')
  const [users, setUsers] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actioningId, setActioningId] = useState(null)

  const [selectedUser, setSelectedUser] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')

  const debouncedSearch = useDebouncedValue(search, 400)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await adminApi.getUsers({
        search: debouncedSearch,
        role: roleFilter,
        isActive: activeFilter,
        limit: 50,
        offset: 0,
      })
      setUsers(result.users || [])
      setTotal(result.total || 0)
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        onSessionExpired()
        return
      }
      setError(err.message || 'Failed to load users.')
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, roleFilter, activeFilter, onSessionExpired])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const handleToggleActive = async (user, e) => {
    e.stopPropagation()
    setActioningId(user.id)
    try {
      if (user.is_active) {
        await adminApi.deactivateUser(user.id)
        onNotify?.({ type: 'success', message: `${user.email} has been deactivated.` })
      } else {
        await adminApi.activateUser(user.id)
        onNotify?.({ type: 'success', message: `${user.email} has been activated.` })
      }
      await loadUsers()
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        onSessionExpired()
        return
      }
      onNotify?.({ type: 'error', message: err.message || 'Action failed.' })
    } finally {
      setActioningId(null)
    }
  }

  const openDetail = async (user) => {
    setSelectedUser({ ...user, recent_logins: undefined })
    setDetailLoading(true)
    setDetailError('')
    try {
      const detail = await adminApi.getUserDetail(user.id)
      setSelectedUser(detail)
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        onSessionExpired()
        return
      }
      setDetailError(err.message || 'Failed to load user details.')
    } finally {
      setDetailLoading(false)
    }
  }

  const closeDetail = () => {
    setSelectedUser(null)
    setDetailError('')
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <h2 className="page-title">Users</h2>
        <p className="text-secondary">{total} user{total === 1 ? '' : 's'} total</p>
      </div>

      <div className="filters-bar">
        <div className="search-input flex-1">
          <Search size={18} className="icon" />
          <input
            type="text"
            className="form-input"
            placeholder="Search by email, name, or staff ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="form-select filter-select"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          {ROLE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <select
          className="form-select filter-select"
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value)}
        >
          {ACTIVE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <button className="btn btn-secondary" onClick={loadUsers} disabled={loading} title="Refresh">
          <RefreshCw size={16} className={loading ? 'spin-icon' : ''} />
          Refresh
        </button>
      </div>

      {error && <div className="form-error mb-md">{error}</div>}

      {loading ? (
        <LoadingState label="Loading users..." />
      ) : users.length === 0 ? (
        <EmptyState
          icon={<UsersIcon size={40} />}
          title="No users found"
          text={search || roleFilter || activeFilter ? 'Try adjusting your search or filters.' : 'No users have been created yet.'}
        />
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Store</th>
                <th>Status</th>
                <th>Last login</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} onClick={() => openDetail(user)}>
                  <td>
                    <div className="cell-primary">{user.full_name || '—'}</div>
                    <div className="cell-secondary">{user.email}</div>
                  </td>
                  <td><span className="badge badge-info">{user.role}</span></td>
                  <td className="cell-secondary">{user.store_name || '—'}</td>
                  <td><StatusBadge status={user.is_active} /></td>
                  <td className="cell-secondary">{formatDateTime(user.last_login)}</td>
                  <td>
                    {user.is_active ? (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={(e) => handleToggleActive(user, e)}
                        disabled={actioningId === user.id}
                      >
                        <UserX size={14} />
                        Deactivate
                      </button>
                    ) : (
                      <button
                        className="btn btn-success btn-sm"
                        onClick={(e) => handleToggleActive(user, e)}
                        disabled={actioningId === user.id}
                      >
                        <UserCheck size={14} />
                        Activate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedUser && (
        <div className="modal-overlay" onClick={closeDetail}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title">{selectedUser.full_name || selectedUser.email}</div>
                <div className="cell-secondary">{selectedUser.email}</div>
              </div>
              <button className="modal-close" onClick={closeDetail} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="user-detail-grid">
                <div>
                  <div className="form-label">Role</div>
                  <span className="badge badge-info">{selectedUser.role}</span>
                </div>
                <div>
                  <div className="form-label">Status</div>
                  <StatusBadge status={selectedUser.is_active} />
                </div>
                <div>
                  <div className="form-label">Store</div>
                  <div>{selectedUser.store_name || '—'}</div>
                </div>
                <div>
                  <div className="form-label">Staff ID</div>
                  <div>{selectedUser.staff_id || '—'}</div>
                </div>
                <div>
                  <div className="form-label">Phone</div>
                  <div>{selectedUser.phone || '—'}</div>
                </div>
                <div>
                  <div className="form-label">Created</div>
                  <div>{formatDateTime(selectedUser.created_at)}</div>
                </div>
              </div>

              <h4 className="recent-logins-title">Recent login activity</h4>

              {detailLoading ? (
                <LoadingState label="Loading login history..." />
              ) : detailError ? (
                <div className="form-error">{detailError}</div>
              ) : !selectedUser.recent_logins || selectedUser.recent_logins.length === 0 ? (
                <p className="text-secondary text-sm">No login history recorded.</p>
              ) : (
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Method</th>
                        <th>Result</th>
                        <th>IP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedUser.recent_logins.map((login) => (
                        <tr key={login.id} className="non-clickable-row">
                          <td className="cell-secondary">{formatDateTime(login.created_at)}</td>
                          <td>{login.login_method || '—'}</td>
                          <td>
                            {login.success ? (
                              <span className="badge badge-success">Success</span>
                            ) : (
                              <span className="badge badge-error" title={login.failure_reason || ''}>
                                {login.failure_reason || 'Failed'}
                              </span>
                            )}
                          </td>
                          <td className="cell-secondary">{login.ip_address || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
