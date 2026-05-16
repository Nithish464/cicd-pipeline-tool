import { useState, useEffect } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import { getPipelineBuilds, getBuild, triggerBuild } from '../services/api'

const statusColor = { pending: '#64748b', running: '#f59e0b', success: '#10b981', failed: '#ef4444' }
const statusIcon = { pending: '⏸', running: '⏳', success: '✅', failed: '❌' }

export default function PipelineDetail() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const [builds, setBuilds] = useState([])
  const [selectedBuild, setSelectedBuild] = useState(null)
  const [activeBuildId, setActiveBuildId] = useState(searchParams.get('buildId'))
  const [triggering, setTriggering] = useState(false)

  useEffect(() => {
    fetchBuilds()
  }, [id])

  useEffect(() => {
    if (!activeBuildId) return
    const interval = setInterval(async () => {
      const res = await getBuild(activeBuildId)
      setSelectedBuild(res.data)
      setBuilds(prev => prev.map(b => b._id === res.data._id ? res.data : b))
      if (res.data.status !== 'running') clearInterval(interval)
    }, 2000)
    return () => clearInterval(interval)
  }, [activeBuildId])

  async function fetchBuilds() {
    const res = await getPipelineBuilds(id)
    setBuilds(res.data)
    if (activeBuildId) {
      const build = res.data.find(b => b._id === activeBuildId)
      if (build) setSelectedBuild(build)
    } else if (res.data.length > 0) {
      setSelectedBuild(res.data[0])
      setActiveBuildId(res.data[0]._id)
    }
  }

  async function handleTrigger() {
    setTriggering(true)
    try {
      const res = await triggerBuild(id)
      setActiveBuildId(res.data._id)
      setSelectedBuild(res.data)
      setBuilds(prev => [res.data, ...prev])
    } finally { setTriggering(false) }
  }

  const formatDuration = (ms) => ms ? `${(ms / 1000).toFixed(1)}s` : '-'

  return (
    <div style={{ minHeight: '100vh', background: '#0f172a' }}>
      <nav style={{ background: '#1e293b', borderBottom: '1px solid #334155', padding: '0 2rem', display: 'flex', alignItems: 'center', gap: '1rem', height: '56px' }}>
        <Link to="/" style={{ color: '#94a3b8', fontSize: '13px' }}>← Back</Link>
        <span style={{ color: '#334155' }}>|</span>
        <span style={{ fontWeight: 600, fontSize: '15px', color: '#f1f5f9' }}>⚙️ Pipeline Details</span>
        <div style={{ marginLeft: 'auto' }}>
          <button onClick={handleTrigger} disabled={triggering || selectedBuild?.status === 'running'}
            style={{ background: '#10b981', color: '#fff', padding: '7px 16px', borderRadius: '7px', fontSize: '13px', fontWeight: 500, opacity: (triggering || selectedBuild?.status === 'running') ? 0.5 : 1 }}>
            {triggering ? 'Starting...' : '▶ Run Pipeline'}
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2rem 1.5rem', display: 'grid', gridTemplateColumns: '260px 1fr', gap: '1.5rem' }}>
        {/* Build history */}
        <div>
          <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#94a3b8', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Build History</h3>
          <div style={{ background: '#1e293b', borderRadius: '12px', border: '1px solid #334155', overflow: 'hidden' }}>
            {builds.length === 0 && (
              <p style={{ color: '#64748b', padding: '1.5rem', fontSize: '13px', textAlign: 'center' }}>No builds yet</p>
            )}
            {builds.map((b, i) => (
              <div key={b._id} onClick={() => { setSelectedBuild(b); setActiveBuildId(b._id) }}
                style={{ padding: '12px 1rem', borderBottom: '1px solid #334155', cursor: 'pointer', background: selectedBuild?._id === b._id ? '#0f172a' : 'transparent' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>{statusIcon[b.status]}</span>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '13px', fontWeight: 500, color: '#f1f5f9' }}>Build #{builds.length - i}</p>
                    <p style={{ fontSize: '11px', color: '#64748b' }}>{new Date(b.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Build detail */}
        <div>
          {!selectedBuild ? (
            <div style={{ background: '#1e293b', borderRadius: '12px', border: '1px solid #334155', padding: '4rem', textAlign: 'center', color: '#64748b' }}>
              <p style={{ fontSize: '32px', marginBottom: '8px' }}>🚀</p>
              <p>Run a pipeline to see build details</p>
            </div>
          ) : (
            <>
              {/* Stage progress */}
              <div style={{ background: '#1e293b', borderRadius: '12px', border: '1px solid #334155', padding: '1.25rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#f1f5f9' }}>Pipeline Stages</h3>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', color: statusColor[selectedBuild.status], fontWeight: 600 }}>{selectedBuild.status.toUpperCase()}</span>
                    {selectedBuild.duration > 0 && <span style={{ fontSize: '12px', color: '#64748b' }}>({formatDuration(selectedBuild.duration)})</span>}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                  {selectedBuild.stages.map((s, i) => (
                    <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                      <div style={{
                        width: '100%', height: '6px', borderRadius: '3px',
                        background: s.status === 'success' ? '#10b981' : s.status === 'failed' ? '#ef4444' : s.status === 'running' ? '#f59e0b' : '#334155',
                        transition: 'background 0.3s'
                      }} />
                      <span style={{ fontSize: '10px', color: '#94a3b8' }}>{s.name}</span>
                      <span style={{ fontSize: '10px', color: statusColor[s.status] }}>{statusIcon[s.status]} {s.duration ? formatDuration(s.duration) : ''}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stage logs */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {selectedBuild.stages.map((s, i) => (
                  <div key={i} style={{ background: '#1e293b', borderRadius: '10px', border: `1px solid ${statusColor[s.status]}44`, overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 1rem', borderBottom: s.logs ? '1px solid #334155' : 'none' }}>
                      <span>{statusIcon[s.status]}</span>
                      <span style={{ fontWeight: 600, fontSize: '13px', color: '#f1f5f9' }}>{s.name}</span>
                      <span style={{ fontSize: '11px', color: '#64748b', marginLeft: 'auto' }}>{s.duration ? formatDuration(s.duration) : ''}</span>
                    </div>
                    {s.logs && (
                      <pre style={{ padding: '12px 1rem', fontSize: '12px', color: '#94a3b8', background: '#0f172a', margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                        {s.logs}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
