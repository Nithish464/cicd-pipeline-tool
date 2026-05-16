import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getPipelines, createPipeline, deletePipeline, triggerBuild, getAllBuilds } from '../services/api'
import { useAuth } from '../context/AuthContext'

const DEFAULT_STAGES = [
  { name: 'Install', command: 'npm install' },
  { name: 'Lint', command: 'npm run lint' },
  { name: 'Test', command: 'npm test' },
  { name: 'Build', command: 'npm run build' },
  { name: 'Deploy', command: 'docker build && docker push' },
]

const statusColor = { idle: '#94a3b8', running: '#f59e0b', success: '#10b981', failed: '#ef4444' }
const statusBg = { idle: '#1e293b', running: '#451a03', success: '#022c22', failed: '#1f0e0e' }

const inp = { width: '100%', padding: '9px 12px', border: '1px solid #334155', borderRadius: '8px', fontSize: '13px', background: '#0f172a', color: '#e2e8f0', marginBottom: '8px' }

export default function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [pipelines, setPipelines] = useState([])
  const [recentBuilds, setRecentBuilds] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', repo: '', branch: 'main' })
  const [triggering, setTriggering] = useState({})

  useEffect(() => {
    fetchAll()
    const interval = setInterval(fetchAll, 5000)
    return () => clearInterval(interval)
  }, [])

  async function fetchAll() {
    const [pRes, bRes] = await Promise.all([getPipelines(), getAllBuilds()])
    setPipelines(pRes.data)
    setRecentBuilds(bRes.data)
  }

  async function handleCreate() {
    if (!form.name || !form.repo) return
    await createPipeline({ ...form, stages: DEFAULT_STAGES })
    setForm({ name: '', repo: '', branch: 'main' })
    setShowForm(false)
    fetchAll()
  }

  async function handleTrigger(pipelineId) {
    setTriggering(prev => ({ ...prev, [pipelineId]: true }))
    try {
      const res = await triggerBuild(pipelineId)
      navigate(`/pipeline/${pipelineId}?buildId=${res.data._id}`)
    } finally {
      setTriggering(prev => ({ ...prev, [pipelineId]: false }))
    }
  }

  async function handleDelete(id) {
    await deletePipeline(id)
    fetchAll()
  }

  const stats = {
    total: pipelines.length,
    success: pipelines.filter(p => p.status === 'success').length,
    failed: pipelines.filter(p => p.status === 'failed').length,
    running: pipelines.filter(p => p.status === 'running').length,
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0f172a' }}>
      {/* Navbar */}
      <nav style={{ background: '#1e293b', borderBottom: '1px solid #334155', padding: '0 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '56px' }}>
        <span style={{ fontWeight: 700, fontSize: '16px', color: '#f8fafc' }}>⚙️ CI/CD Pipeline Tool</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '13px', color: '#94a3b8' }}>{user?.name}</span>
          <button onClick={logout} style={{ background: '#334155', color: '#94a3b8', padding: '6px 14px', borderRadius: '6px', fontSize: '12px' }}>Logout</button>
        </div>
      </nav>

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '1rem', marginBottom: '2rem' }}>
          {[
            { label: 'Total Pipelines', value: stats.total, color: '#818cf8' },
            { label: 'Successful', value: stats.success, color: '#10b981' },
            { label: 'Failed', value: stats.failed, color: '#ef4444' },
            { label: 'Running', value: stats.running, color: '#f59e0b' },
          ].map(s => (
            <div key={s.label} style={{ background: '#1e293b', borderRadius: '12px', padding: '1.25rem', border: '1px solid #334155' }}>
              <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '6px' }}>{s.label}</p>
              <p style={{ fontSize: '28px', fontWeight: 700, color: s.color }}>{s.value}</p>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '1.5rem' }}>
          {/* Pipelines */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9' }}>Pipelines</h2>
              <button onClick={() => setShowForm(!showForm)}
                style={{ background: '#6366f1', color: '#fff', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: 500 }}>
                + New Pipeline
              </button>
            </div>

            {showForm && (
              <div style={{ background: '#1e293b', borderRadius: '12px', padding: '1.25rem', border: '1px solid #334155', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '1rem', color: '#f1f5f9' }}>Create Pipeline</h3>
                <input style={inp} placeholder="Pipeline Name (e.g. My App)" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                <input style={inp} placeholder="Repository URL (e.g. github.com/user/repo)" value={form.repo} onChange={e => setForm({ ...form, repo: e.target.value })} />
                <input style={inp} placeholder="Branch (default: main)" value={form.branch} onChange={e => setForm({ ...form, branch: e.target.value })} />
                <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '10px' }}>
                  Default stages: Install → Lint → Test → Build → Deploy
                </p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={handleCreate} style={{ background: '#6366f1', color: '#fff', padding: '8px 20px', borderRadius: '8px', fontSize: '13px' }}>Create</button>
                  <button onClick={() => setShowForm(false)} style={{ background: '#334155', color: '#94a3b8', padding: '8px 20px', borderRadius: '8px', fontSize: '13px' }}>Cancel</button>
                </div>
              </div>
            )}

            {pipelines.length === 0 && !showForm && (
              <div style={{ background: '#1e293b', borderRadius: '12px', padding: '3rem', border: '1px solid #334155', textAlign: 'center', color: '#64748b' }}>
                <p style={{ fontSize: '32px', marginBottom: '8px' }}>🚀</p>
                <p>No pipelines yet. Create your first pipeline!</p>
              </div>
            )}

            {pipelines.map(p => (
              <div key={p._id} style={{ background: '#1e293b', borderRadius: '12px', padding: '1.25rem', border: `1px solid ${statusColor[p.status]}33`, marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: statusColor[p.status], display: 'inline-block', animation: p.status === 'running' ? 'pulse 1s infinite' : 'none' }} />
                      <Link to={`/pipeline/${p._id}`} style={{ fontWeight: 600, fontSize: '15px', color: '#f1f5f9' }}>{p.name}</Link>
                      <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '4px', background: statusBg[p.status], color: statusColor[p.status], fontWeight: 500 }}>
                        {p.status.toUpperCase()}
                      </span>
                    </div>
                    <p style={{ fontSize: '12px', color: '#64748b' }}>📁 {p.repo} · 🌿 {p.branch}</p>
                    <p style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                      {p.totalBuilds} builds · {p.lastRun ? `Last run: ${new Date(p.lastRun).toLocaleString()}` : 'Never run'}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => handleTrigger(p._id)} disabled={triggering[p._id] || p.status === 'running'}
                      style={{ background: '#10b981', color: '#fff', padding: '7px 14px', borderRadius: '7px', fontSize: '12px', fontWeight: 500, opacity: (triggering[p._id] || p.status === 'running') ? 0.5 : 1 }}>
                      {p.status === 'running' ? '⏳ Running' : '▶ Run'}
                    </button>
                    <button onClick={() => handleDelete(p._id)} style={{ background: '#334155', color: '#94a3b8', padding: '7px 12px', borderRadius: '7px', fontSize: '12px' }}>✕</button>
                  </div>
                </div>

                {/* Stage pills */}
                <div style={{ display: 'flex', gap: '6px', marginTop: '12px', flexWrap: 'wrap' }}>
                  {p.stages.map(s => (
                    <span key={s.name} style={{ fontSize: '11px', padding: '3px 10px', borderRadius: '4px', background: '#0f172a', color: '#94a3b8', border: '1px solid #334155' }}>
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Recent Builds */}
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9', marginBottom: '1rem' }}>Recent Builds</h2>
            <div style={{ background: '#1e293b', borderRadius: '12px', border: '1px solid #334155', overflow: 'hidden' }}>
              {recentBuilds.length === 0 && (
                <p style={{ textAlign: 'center', color: '#64748b', padding: '2rem', fontSize: '13px' }}>No builds yet</p>
              )}
              {recentBuilds.map(b => (
                <Link to={`/pipeline/${b.pipeline?._id}?buildId=${b._id}`} key={b._id}
                  style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 1rem', borderBottom: '1px solid #334155', textDecoration: 'none' }}>
                  <span style={{ fontSize: '16px' }}>{b.status === 'success' ? '✅' : b.status === 'failed' ? '❌' : '⏳'}</span>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '13px', fontWeight: 500, color: '#f1f5f9' }}>{b.pipeline?.name || 'Pipeline'}</p>
                    <p style={{ fontSize: '11px', color: '#64748b' }}>{new Date(b.createdAt).toLocaleString()}</p>
                  </div>
                  <span style={{ fontSize: '11px', color: statusColor[b.status], fontWeight: 500 }}>{b.status}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
