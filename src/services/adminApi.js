// KadaiGPT Platform Admin Dashboard — API client
// Talks to the same FastAPI backend as the main KadaiGPT app, but only
// exercises the /api/v1/admin/* endpoints. Token stored separately under
// `kadai_admin_token` so the admin app never collides with the main app's
// `kadai_token` (even if both run on the same browser/profile).

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
  || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:8000/api/v1')

const TOKEN_KEY = 'kadai_admin_token'

class SessionExpiredError extends Error {
  constructor(message = 'Session expired. Please log in again.') {
    super(message)
    this.name = 'SessionExpiredError'
  }
}

class AdminApiService {
  constructor() {
    this.baseUrl = API_BASE_URL
    this.token = localStorage.getItem(TOKEN_KEY)
  }

  setToken(token) {
    this.token = token
    if (token) {
      localStorage.setItem(TOKEN_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_KEY)
    }
  }

  getToken() {
    return this.token || localStorage.getItem(TOKEN_KEY)
  }

  isAuthenticated() {
    return !!this.getToken()
  }

  clearSession() {
    this.setToken(null)
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    }

    const token = this.getToken()
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    let response
    try {
      response = await fetch(url, { ...options, headers })
    } catch {
      throw new Error('Could not reach the server. Please check your connection and try again.')
    }

    if (response.status === 401) {
      this.clearSession()
      throw new SessionExpiredError()
    }

    let data = null
    try {
      data = await response.json()
    } catch {
      // No JSON body (e.g. empty 204) — leave data as null
    }

    if (!response.ok) {
      if (data?.detail && Array.isArray(data.detail)) {
        const messages = data.detail.map((err) => err.msg || err.message || JSON.stringify(err))
        throw new Error(messages.join(', '))
      }
      const message = data?.detail || data?.message || `Request failed (${response.status})`
      throw new Error(typeof message === 'string' ? message : 'Request failed')
    }

    return data
  }

  // ==================== AUTH ====================

  /** OAuth2 password flow — application/x-www-form-urlencoded, NOT JSON. */
  async login(email, password) {
    const formData = new URLSearchParams()
    formData.append('username', email)
    formData.append('password', password)

    const response = await fetch(`${this.baseUrl}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData,
    })

    let data
    try {
      data = await response.json()
    } catch {
      throw new Error('Server is starting up. Please wait a moment and try again.')
    }

    if (!response.ok) {
      if (Array.isArray(data.detail)) {
        const messages = data.detail.map((err) => err.msg || err.message || JSON.stringify(err))
        throw new Error(messages.join(', '))
      }
      throw new Error(typeof data.detail === 'string' ? data.detail : 'Login failed')
    }

    this.setToken(data.access_token)
    return data
  }

  logout() {
    this.clearSession()
  }

  /** Confirm the stored token is valid and belongs to an admin. */
  async ping() {
    return this.request('/admin/ping')
  }

  // ==================== STORES ====================

  async getStores({ search = '', status = '', plan = '', limit = 50, offset = 0 } = {}) {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (status) params.set('status', status)
    if (plan) params.set('plan', plan)
    params.set('limit', String(limit))
    params.set('offset', String(offset))
    return this.request(`/admin/stores?${params.toString()}`)
  }

  async getStoreDetail(storeId) {
    return this.request(`/admin/stores/${storeId}`)
  }

  async getStoreUsers(storeId) {
    return this.request(`/admin/stores/${storeId}/users`)
  }

  async suspendStore(storeId) {
    return this.request(`/admin/stores/${storeId}/suspend`, { method: 'POST' })
  }

  async activateStore(storeId) {
    return this.request(`/admin/stores/${storeId}/activate`, { method: 'POST' })
  }

  // ==================== SUBSCRIPTIONS ====================

  async grantPlan(storeId, { tier, billing_cycle = 'monthly', reason = '' }) {
    return this.request(`/admin/subscriptions/${storeId}/grant`, {
      method: 'POST',
      body: JSON.stringify({ tier, billing_cycle, reason }),
    })
  }

  async cancelPlan(storeId, { reason = '' } = {}) {
    return this.request(`/admin/subscriptions/${storeId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    })
  }

  // ==================== USERS ====================

  async getUsers({ search = '', role = '', storeId = '', isActive = '', limit = 50, offset = 0 } = {}) {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (role) params.set('role', role)
    if (storeId !== '' && storeId !== null && storeId !== undefined) params.set('store_id', String(storeId))
    if (isActive !== '' && isActive !== null && isActive !== undefined) params.set('is_active', String(isActive))
    params.set('limit', String(limit))
    params.set('offset', String(offset))
    return this.request(`/admin/users?${params.toString()}`)
  }

  async getUserDetail(userId) {
    return this.request(`/admin/users/${userId}`)
  }

  async activateUser(userId) {
    return this.request(`/admin/users/${userId}/activate`, { method: 'POST' })
  }

  async deactivateUser(userId) {
    return this.request(`/admin/users/${userId}/deactivate`, { method: 'POST' })
  }
}

const adminApi = new AdminApiService()
export default adminApi
export { SessionExpiredError }
