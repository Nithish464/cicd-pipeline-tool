import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../services/api'
import { useAuth } from '../context/AuthContext'

const page = { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a' }
const card = { background: '#1e293b', borderRadius: '16px', padding: '2.5rem', width: '100%', maxWidth: '400px', border: '1px solid #334155' }
const inp = { width: '100%', padding: '11px 14px', border: '1px solid #334155', borderRadius: '8px', fontSize: '14px', marginBottom: '12px', background: '#0f172a', color: '#e2e8f0' }

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login: authLogin } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit() {
    setLoading(true); setError('')
    try {
      const res = await login(form)
      authLogin(res.data); navigate('/')
    } catch (e) {
      setError(e.response?.data?.error || 'Login failed')
    } finally { setLoading(false) }
  }

  return (
    <div style={page}>
      <div style={card}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ fontSize: '36px', marginBottom: '8px' }}>⚙️</div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#f8fafc' }}>CI/CD Pipeline Tool</h1>
          <p style={{ color: '#94a3b8', fontSize: '13px', marginTop: '4px' }}>Sign in to manage pipelines</p>
        </div>
        <input style={inp} placeholder="Email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
        <input style={inp} placeholder="Password" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
        {error && <p style={{ color: '#f87171', fontSize: '13px', marginBottom: '8px' }}>{error}</p>}
        <button onClick={handleSubmit} disabled={loading}
          style={{ background: '#6366f1', color: '#fff', width: '100%', padding: '12px', borderRadius: '8px', fontSize: '14px', fontWeight: 500 }}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
        <p style={{ textAlign: 'center', marginTop: '1rem', fontSize: '13px', color: '#94a3b8' }}>
          No account? <Link to="/register" style={{ color: '#818cf8' }}>Register</Link>
        </p>
      </div>
    </div>
  )
}
