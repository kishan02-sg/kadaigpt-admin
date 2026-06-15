export default function EmptyState({ icon, title, text }) {
  return (
    <div className="empty-state">
      {icon}
      <div className="empty-state-title">{title}</div>
      {text && <p className="empty-state-text">{text}</p>}
    </div>
  )
}
