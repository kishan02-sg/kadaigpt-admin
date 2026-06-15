// Maps store/user status & subscription tiers to badge variants.
// active -> green, suspended -> red, trial -> amber, closed -> gray.
const STATUS_VARIANT = {
  active: 'badge-success',
  suspended: 'badge-error',
  trial: 'badge-warning',
  closed: 'badge-neutral',
  true: 'badge-success',
  false: 'badge-error',
}

const STATUS_LABEL = {
  true: 'Active',
  false: 'Inactive',
}

export default function StatusBadge({ status, label }) {
  const key = String(status)
  const variant = STATUS_VARIANT[key] || 'badge-neutral'
  const text = label || STATUS_LABEL[key] || String(status)
  return <span className={`badge ${variant}`}>{text}</span>
}
