import { useState } from 'react'
import { ShieldCheck, Loader2, Lock, Mail } from 'lucide-react'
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
    <div className="login-page">
      <div className="login-container">
        {/* Left brand area */}
        <div className="login-brand-side">
          <div className="login-brand-content">
            <div className="login-brand-icon">
              <ShieldCheck size={28} />
            </div>
            <h1 className="login-brand-title">KadaiGPT</h1>
            <p className="login-brand-subtitle">Platform Administration</p>
            <div className="login-brand-divider" />
            <p className="login-brand-desc">
              Manage stores, users, and subscriptions across the KadaiGPT platform.
            </p>
          </div>
          <div className="login-brand-footer">
            <span>Secure admin access only</span>
          </div>
        </div>

        {/* Right form area */}
        <div className="login-form-side">
          <div className="login-form-content">
            <div className="login-form-header">
              <h2>Sign in</h2>
              <p>Enter your admin credentials to continue</p>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="login-field">
                <label className="login-label" htmlFor="admin-email">
                  Email address
                </label>
                <div className="login-input-wrapper">
                  <Mail size={16} className="login-input-icon" />
                  <input
                    id="admin-email"
                    type="email"
                    className="login-input"
                    placeholder="admin@kadaigpt.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="username"
                    autoFocus
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="login-field">
                <label className="login-label" htmlFor="admin-password">
                  Password
                </label>
                <div className="login-input-wrapper">
                  <Lock size={16} className="login-input-icon" />
                  <input
                    id="admin-password"
                    type="password"
                    className="login-input"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    disabled={loading}
                  />
                </div>
              </div>

              {error && (
                <div className="login-error" role="alert">
                  {error}
                </div>
              )}

              <button type="submit" className="login-submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 size={16} className="spin-icon" />
                    Signing in...
                  </>
                ) : (
                  'Sign in'
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
