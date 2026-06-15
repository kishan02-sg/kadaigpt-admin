import { useCallback, useEffect, useState } from 'react'
import { Search, Store as StoreIcon, RefreshCw, Ban, CheckCircle2 } from 'lucide-react'
import adminApi, { SessionExpiredError } from '../services/adminApi'
import { useDebouncedValue } from '../utils/useDebouncedValue'
import StatusBadge from '../components/StatusBadge'
import LoadingState from '../components/LoadingState'
import EmptyState from '../components/EmptyState'

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'trial', label: 'Trial' },
  { value: 'closed', label: 'Closed' },
]

function formatDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return iso
  }
}

export default function Stores({ onSessionExpired, onNotify }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [stores, setStores] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actioningId, setActioningId] = useState(null)

  const debouncedSearch = useDebouncedValue(search, 400)

  const loadStores = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await adminApi.getStores({ search: debouncedSearch, status: statusFilter, limit: 50, offset: 0 })
      setStores(result.stores || [])
      setTotal(result.total || 0)
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        onSessionExpired()
        return
      }
      setError(err.message || 'Failed to load stores.')
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, statusFilter, onSessionExpired])

  useEffect(() => {
    loadStores()
  }, [loadStores])

  const handleToggleStatus = async (store) => {
    const isSuspended = store.status === 'suspended'
    setActioningId(store.id)
    try {
      if (isSuspended) {
        await adminApi.activateStore(store.id)
        onNotify?.({ type: 'success', message: `${store.name} has been activated.` })
      } else {
        await adminApi.suspendStore(store.id)
        onNotify?.({ type: 'success', message: `${store.name} has been suspended.` })
      }
      await loadStores()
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

  return (
    <div className="page-content">
      <div className="page-header">
        <h2 className="page-title">Stores</h2>
        <p className="text-secondary">{total} store{total === 1 ? '' : 's'} total</p>
      </div>

      <div className="filters-bar">
        <div className="search-input flex-1">
          <Search size={18} className="icon" />
          <input
            type="text"
            className="form-input"
            placeholder="Search by name, phone, or GST number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="form-select filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <button className="btn btn-secondary" onClick={loadStores} disabled={loading} title="Refresh">
          <RefreshCw size={16} className={loading ? 'spin-icon' : ''} />
          Refresh
        </button>
      </div>

      {error && <div className="form-error mb-md">{error}</div>}

      {loading ? (
        <LoadingState label="Loading stores..." />
      ) : stores.length === 0 ? (
        <EmptyState
          icon={<StoreIcon size={40} />}
          title="No stores found"
          text={search || statusFilter ? 'Try adjusting your search or filters.' : 'No stores have been created yet.'}
        />
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Store</th>
                <th>Owner</th>
                <th>Status</th>
                <th>Users</th>
                <th>Plan</th>
                <th>Created</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {stores.map((store) => (
                <tr key={store.id}>
                  <td>
                    <div className="cell-primary">{store.name}</div>
                    <div className="cell-secondary">{store.business_type || '—'}{store.phone ? ` · ${store.phone}` : ''}</div>
                  </td>
                  <td>
                    {store.owner ? (
                      <>
                        <div className="cell-primary">{store.owner.full_name}</div>
                        <div className="cell-secondary">{store.owner.email}</div>
                      </>
                    ) : (
                      <span className="text-secondary">No owner</span>
                    )}
                  </td>
                  <td><StatusBadge status={store.status} /></td>
                  <td>{store.user_count}</td>
                  <td>
                    <span className="badge badge-primary">{store.subscription?.tier || 'free'}</span>
                  </td>
                  <td className="cell-secondary">{formatDate(store.created_at)}</td>
                  <td>
                    {store.status === 'suspended' ? (
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => handleToggleStatus(store)}
                        disabled={actioningId === store.id}
                      >
                        <CheckCircle2 size={14} />
                        Activate
                      </button>
                    ) : (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleToggleStatus(store)}
                        disabled={actioningId === store.id}
                      >
                        <Ban size={14} />
                        Suspend
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
