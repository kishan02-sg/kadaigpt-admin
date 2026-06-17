import { useCallback, useEffect, useState } from 'react'
import {
  Search, Store as StoreIcon, RefreshCw, Ban, CheckCircle2,
  X, Users, Package, FileText, Crown, ArrowUpCircle, XCircle,
} from 'lucide-react'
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

const TIERS = ['free', 'smart', 'pro', 'enterprise']
const CYCLES = ['monthly', 'yearly']

function formatDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return iso
  }
}

function tierColor(tier) {
  const colors = { free: '#6b7280', smart: '#3b82f6', pro: '#8b5cf6', enterprise: '#f59e0b' }
  return colors[tier] || '#6b7280'
}

// ─── Store Detail Panel ───────────────────────────────────────────────

function StoreDetail({ storeId, onClose, onSessionExpired, onNotify, onStoreChanged }) {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showPlanModal, setShowPlanModal] = useState(false)
  const [selectedTier, setSelectedTier] = useState('')
  const [selectedCycle, setSelectedCycle] = useState('monthly')
  const [planReason, setPlanReason] = useState('')
  const [planLoading, setPlanLoading] = useState(false)

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await adminApi.getStoreDetail(storeId)
      setDetail(data)
      setSelectedTier(data.subscription?.tier || 'free')
      setSelectedCycle(data.subscription?.billing_cycle || 'monthly')
    } catch (err) {
      if (err instanceof SessionExpiredError) { onSessionExpired(); return }
      setError(err.message || 'Failed to load store details.')
    } finally {
      setLoading(false)
    }
  }, [storeId, onSessionExpired])

  useEffect(() => { loadDetail() }, [loadDetail])

  const handleGrant = async () => {
    setPlanLoading(true)
    try {
      await adminApi.grantPlan(storeId, { tier: selectedTier, billing_cycle: selectedCycle, reason: planReason })
      onNotify?.({ type: 'success', message: `Plan upgraded to ${selectedTier.toUpperCase()}.` })
      setShowPlanModal(false)
      setPlanReason('')
      await loadDetail()
      onStoreChanged?.()
    } catch (err) {
      if (err instanceof SessionExpiredError) { onSessionExpired(); return }
      onNotify?.({ type: 'error', message: err.message || 'Failed to update plan.' })
    } finally {
      setPlanLoading(false)
    }
  }

  const handleCancel = async () => {
    if (!confirm('Cancel this store\'s subscription? They will revert to free tier limits.')) return
    setPlanLoading(true)
    try {
      await adminApi.cancelPlan(storeId, { reason: 'Admin cancelled' })
      onNotify?.({ type: 'success', message: 'Subscription cancelled.' })
      await loadDetail()
      onStoreChanged?.()
    } catch (err) {
      if (err instanceof SessionExpiredError) { onSessionExpired(); return }
      onNotify?.({ type: 'error', message: err.message || 'Failed to cancel.' })
    } finally {
      setPlanLoading(false)
    }
  }

  if (loading) return (
    <div className="store-detail-panel">
      <div className="detail-header">
        <h3>Store Details</h3>
        <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={18} /></button>
      </div>
      <LoadingState label="Loading store..." />
    </div>
  )

  if (error) return (
    <div className="store-detail-panel">
      <div className="detail-header">
        <h3>Store Details</h3>
        <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={18} /></button>
      </div>
      <div className="form-error">{error}</div>
    </div>
  )

  if (!detail) return null

  const sub = detail.subscription || {}
  const currentTier = sub.tier || 'free'
  const subStatus = sub.status || (currentTier === 'free' ? null : 'active')

  return (
    <div className="store-detail-panel">
      <div className="detail-header">
        <div>
          <h3>{detail.name}</h3>
          <span className="text-secondary text-sm">{detail.business_type || 'General'}{detail.phone ? ` · ${detail.phone}` : ''}</span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={18} /></button>
      </div>

      {/* Stats row */}
      <div className="detail-stats">
        <div className="detail-stat">
          <Users size={16} />
          <span>{detail.counts?.users || 0} users</span>
        </div>
        <div className="detail-stat">
          <Package size={16} />
          <span>{detail.counts?.products || 0} products</span>
        </div>
        <div className="detail-stat">
          <FileText size={16} />
          <span>{detail.counts?.bills || 0} bills</span>
        </div>
      </div>

      {/* Subscription section */}
      <div className="detail-section">
        <div className="detail-section-header">
          <h4><Crown size={16} /> Subscription Plan</h4>
        </div>
        <div className="plan-card">
          <div className="plan-card-info">
            <span className="plan-tier-badge" style={{ background: tierColor(currentTier) }}>
              {currentTier.toUpperCase()}
            </span>
            {subStatus && <StatusBadge status={subStatus} />}
            {sub.billing_cycle && <span className="text-secondary text-sm">{sub.billing_cycle}</span>}
            {sub.current_period_end && (
              <span className="text-secondary text-sm">expires {formatDate(sub.current_period_end)}</span>
            )}
          </div>
          <div className="plan-card-actions">
            <button className="btn btn-primary btn-sm" onClick={() => setShowPlanModal(true)}>
              <ArrowUpCircle size={14} />
              Change Plan
            </button>
            {currentTier !== 'free' && subStatus !== 'cancelled' && (
              <button className="btn btn-danger btn-sm" onClick={handleCancel} disabled={planLoading}>
                <XCircle size={14} />
                Cancel
              </button>
            )}
          </div>
        </div>

        {showPlanModal && (
          <div className="plan-modal">
            <h5>Change Subscription Plan</h5>
            <div className="plan-modal-fields">
              <label className="form-label">Plan Tier</label>
              <div className="tier-selector">
                {TIERS.map((t) => (
                  <button
                    key={t}
                    className={`tier-option ${selectedTier === t ? 'selected' : ''}`}
                    style={selectedTier === t ? { borderColor: tierColor(t), background: tierColor(t) + '18' } : {}}
                    onClick={() => setSelectedTier(t)}
                  >
                    {t.toUpperCase()}
                  </button>
                ))}
              </div>
              <label className="form-label mt-sm">Billing Cycle</label>
              <div className="tier-selector">
                {CYCLES.map((c) => (
                  <button
                    key={c}
                    className={`tier-option ${selectedCycle === c ? 'selected' : ''}`}
                    onClick={() => setSelectedCycle(c)}
                  >
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </button>
                ))}
              </div>
              <label className="form-label mt-sm">Reason (optional)</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Customer requested upgrade"
                value={planReason}
                onChange={(e) => setPlanReason(e.target.value)}
              />
            </div>
            <div className="plan-modal-actions">
              <button className="btn btn-secondary btn-sm" onClick={() => setShowPlanModal(false)}>Cancel</button>
              <button className="btn btn-primary btn-sm" onClick={handleGrant} disabled={planLoading}>
                {planLoading ? 'Updating...' : `Set to ${selectedTier.toUpperCase()}`}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Staff list */}
      <div className="detail-section">
        <div className="detail-section-header">
          <h4><Users size={16} /> Staff ({detail.users?.length || 0})</h4>
        </div>
        {detail.users?.length > 0 ? (
          <div className="staff-list">
            {detail.users.map((u) => (
              <div key={u.id} className="staff-row">
                <div className="staff-info">
                  <div className="cell-primary">{u.full_name}</div>
                  <div className="cell-secondary">{u.email}{u.staff_id ? ` · ${u.staff_id}` : ''}</div>
                </div>
                <div className="staff-meta">
                  <span className={`badge ${u.role === 'OWNER' ? 'badge-accent' : 'badge-primary'}`}>{u.role}</span>
                  <span className={`status-dot ${u.is_active ? 'active' : 'inactive'}`} title={u.is_active ? 'Active' : 'Inactive'} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-secondary text-sm" style={{ padding: '0.75rem' }}>No staff found.</p>
        )}
      </div>

      {/* Meta */}
      <div className="detail-section">
        <p className="text-secondary text-sm">
          Store #{detail.id} · Created {formatDate(detail.created_at)}
          {detail.gst_number ? ` · GST ${detail.gst_number}` : ''}
          {detail.address ? ` · ${detail.address}` : ''}
        </p>
      </div>
    </div>
  )
}

// ─── Main Stores page ─────────────────────────────────────────────────

export default function Stores({ onSessionExpired, onNotify }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [stores, setStores] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actioningId, setActioningId] = useState(null)
  const [selectedStoreId, setSelectedStoreId] = useState(null)

  const debouncedSearch = useDebouncedValue(search, 400)

  const loadStores = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await adminApi.getStores({ search: debouncedSearch, status: statusFilter, limit: 50, offset: 0 })
      setStores(result.stores || [])
      setTotal(result.total || 0)
    } catch (err) {
      if (err instanceof SessionExpiredError) { onSessionExpired(); return }
      setError(err.message || 'Failed to load stores.')
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, statusFilter, onSessionExpired])

  useEffect(() => { loadStores() }, [loadStores])

  const handleToggleStatus = async (e, store) => {
    e.stopPropagation()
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
      if (err instanceof SessionExpiredError) { onSessionExpired(); return }
      onNotify?.({ type: 'error', message: err.message || 'Action failed.' })
    } finally {
      setActioningId(null)
    }
  }

  return (
    <div className="stores-layout">
      <div className={`stores-list ${selectedStoreId ? 'has-detail' : ''}`}>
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
                placeholder="Search by name, phone, or GST..."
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
                    <tr
                      key={store.id}
                      className={`clickable-row ${selectedStoreId === store.id ? 'row-selected' : ''}`}
                      onClick={() => setSelectedStoreId(store.id)}
                    >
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
                        <span className="plan-tier-badge" style={{ background: tierColor(store.subscription?.tier || 'free') }}>
                          {(store.subscription?.tier || 'free').toUpperCase()}
                        </span>
                      </td>
                      <td className="cell-secondary">{formatDate(store.created_at)}</td>
                      <td>
                        {store.status === 'suspended' ? (
                          <button
                            className="btn btn-success btn-sm"
                            onClick={(e) => handleToggleStatus(e, store)}
                            disabled={actioningId === store.id}
                          >
                            <CheckCircle2 size={14} />
                            Activate
                          </button>
                        ) : (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={(e) => handleToggleStatus(e, store)}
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
      </div>

      {selectedStoreId && (
        <StoreDetail
          storeId={selectedStoreId}
          onClose={() => setSelectedStoreId(null)}
          onSessionExpired={onSessionExpired}
          onNotify={onNotify}
          onStoreChanged={loadStores}
        />
      )}
    </div>
  )
}
