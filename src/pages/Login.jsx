import { useState } from 'react'
import { ShieldCheck, Loader2 } from 'lucide-react'
import adminApi from '../services/adminApi'
import './Login.css'

export default function Login({ onLoginSuccess }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!email || !password) {
      setError('Please enter both email and password.')
      return
    }

    setLoading(true)
    try {
      await adminApi.login(email, password)
      // Confirm the token is valid and belongs to an admin
      const pingResult = await adminApi.ping()
      onLoginSuccess(pingResult)
    } catch (err) {
      adminApi.clearSession()
      setError(err.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="admin-login-page">
      <div className="admin-login-card card">
        <div className="admin-login-header">
          <div className="admin-login-icon">
            <ShieldCheck size={28} />
          </div>
          <h1>KadaiGPT Admin</h1>
          <p className="text-secondary text-sm">Platform administration dashboard</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="admin-email">Email</label>
            <input
              id="admin-email"
              type="email"
              className="form-input"
              placeholder="admin@kadaigpt.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              autoFocus
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              disabled={loading}
            />
          </div>

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary admin-login-submit" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={18} className="spin-icon" />
                Signing in...
              </>
            ) : (
              'Sign in'
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
