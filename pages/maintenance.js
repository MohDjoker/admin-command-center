import { useEffect, useState } from 'react'
import Layout, { useApp } from '../components/Layout'

export default function Maintenance() {
  return <Layout title="Maintenance Tracker"><MaintenanceContent /></Layout>
}

const pColors = { critical:'var(--coral)', high:'var(--amber)', med:'var(--blue)', low:'var(--green)' }

function MaintenanceContent() {
  const { supabase, canWrite, showToast } = useApp()
  const [issues, setIssues] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ title:'', location:'', issue_type:'Electrical', description:'', priority:'med', due_date:'' })
  const [saving, setSaving] = useState(false)

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase.from('maintenance').select('*, profiles(full_name, email)').order('created_at', { ascending:false })
    setIssues(data || [])
    setLoading(false)
  }

  async function addIssue() {
    if (!form.title.trim() || !form.location.trim()) { showToast('Please fill in title and location', 'error'); return; }
    setSaving(true)
    const { data, error } = await supabase.from('maintenance').insert({ ...form, status:'open' }).select('*, profiles(full_name, email)').single()
    if (error) { showToast(error.message, 'error'); setSaving(false); return; }
    setIssues(prev => [data, ...prev])
    setForm({ title:'', location:'', issue_type:'Electrical', description:'', priority:'med', due_date:'' })
    setSaving(false); showToast('Issue reported!')
  }

  async function updateStatus(id, status) {
    const updates = { status, updated_at: new Date().toISOString() }
    if (status === 'done') updates.resolved_at = new Date().toISOString().split('T')[0]
    await supabase.from('maintenance').update(updates).eq('id', id)
    setIssues(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m))
    showToast('Status updated')
  }

  async function deleteIssue(id) {
    await supabase.from('maintenance').delete().eq('id', id)
    setIssues(prev => prev.filter(m => m.id !== id))
    showToast('Issue removed')
  }

  const filtered = issues.filter(m => filter === 'all' || m.status === filter).sort((a,b) => {
    const order = { critical:0, high:1, med:2, low:3 }
    return (order[a.priority]||4) - (order[b.priority]||4)
  })

  const counts = {
    open: issues.filter(m => m.status === 'open').length,
    progress: issues.filter(m => m.status === 'progress').length,
    done: issues.filter(m => m.status === 'done').length,
    critical: issues.filter(m => m.priority === 'critical' && m.status !== 'done').length,
  }

  return (
    <>
      <div className="grid-2" style={{ marginBottom:'24px' }}>
        {/* Form */}
        <div className="card">
          <div className="card-header">
            <div><div className="card-title">Report an Issue</div><div className="card-sub">Log a maintenance request</div></div>
          </div>
          {!canWrite ? (
            <div style={{ textAlign:'center', padding:'30px', color:'var(--text3)' }}>
              <div style={{ fontSize:'28px', marginBottom:'8px' }}>👁</div>
              <p style={{ fontSize:'13px' }}>You have view-only access.<br/>Contact an Admin to report issues.</p>
            </div>
          ) : <>
            <div className="form-row">
              <div className="form-group">
                <label>Location / Area *</label>
                <input value={form.location} onChange={e => setForm(f => ({...f, location:e.target.value}))} placeholder="e.g. Office Room 1" />
              </div>
              <div className="form-group">
                <label>Issue Type</label>
                <select value={form.issue_type} onChange={e => setForm(f => ({...f, issue_type:e.target.value}))}>
                  {['Electrical','Plumbing','HVAC / AC','Furniture','IT / Network','Cleaning','Security','Other'].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Issue Title *</label>
              <input value={form.title} onChange={e => setForm(f => ({...f, title:e.target.value}))} placeholder="Brief description" />
            </div>
            <div className="form-group">
              <label>Details</label>
              <textarea value={form.description} onChange={e => setForm(f => ({...f, description:e.target.value}))} placeholder="Describe the issue…" />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Priority</label>
                <select value={form.priority} onChange={e => setForm(f => ({...f, priority:e.target.value}))}>
                  <option value="low">Low</option><option value="med">Medium</option>
                  <option value="high">High</option><option value="critical">Critical</option>
                </select>
              </div>
              <div className="form-group">
                <label>Expected Fix By</label>
                <input type="date" value={form.due_date} onChange={e => setForm(f => ({...f, due_date:e.target.value}))} />
              </div>
            </div>
            <button className="btn btn-primary" style={{ width:'100%' }} onClick={addIssue} disabled={saving}>
              {saving ? 'Submitting…' : 'Submit Issue'}
            </button>
          </>}
        </div>

        {/* Summary */}
        <div className="card">
          <div className="card-header"><div className="card-title">Issue Summary</div></div>
          <div className="grid-4" style={{ gap:'10px' }}>
            <MiniStat val={counts.open} label="Open" color="var(--amber)" />
            <MiniStat val={counts.progress} label="In Progress" color="var(--teal)" />
            <MiniStat val={counts.done} label="Resolved" color="var(--green)" />
            <MiniStat val={counts.critical} label="Critical" color="var(--coral)" />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div><div className="card-title">All Issues</div><div className="card-sub">{filtered.length} shown</div></div>
          <select value={filter} onChange={e => setFilter(e.target.value)} style={{ background:'var(--navy2)', border:'1px solid var(--border2)', borderRadius:'var(--radius-sm)', padding:'6px 10px', color:'var(--text)', fontSize:'12px', fontFamily:'inherit' }}>
            <option value="all">All Status</option>
            <option value="open">Open</option>
            <option value="progress">In Progress</option>
            <option value="done">Done</option>
          </select>
        </div>

        {loading ? <div className="empty">Loading…</div> : filtered.length === 0 ? (
          <div className="empty">No issues {filter !== 'all' ? 'with this status' : 'reported yet'}</div>
        ) : filtered.map((m, i) => (
          <div key={m.id} style={{ display:'flex', gap:'16px', padding:'14px 0', borderBottom: i < filtered.length-1 ? '1px solid var(--border)' : 'none' }}>
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', width:'12px', flexShrink:0 }}>
              <div style={{ width:'12px', height:'12px', borderRadius:'50%', background: pColors[m.priority], marginTop:'4px' }}></div>
            </div>
            <div style={{ flex:1 }}>
              <div style={{ display:'flex', justifyContent:'space-between', gap:'12px', flexWrap:'wrap' }}>
                <div>
                  <div style={{ fontSize:'14px', fontWeight:500 }}>{m.title}</div>
                  <div style={{ fontSize:'12px', color:'var(--text3)', marginTop:'2px' }}>{m.location} · {m.issue_type}</div>
                </div>
                <div style={{ display:'flex', gap:'8px', flexShrink:0 }}>
                  {canWrite && m.status !== 'done' && (
                    <select value={m.status} onChange={e => updateStatus(m.id, e.target.value)} style={{ background:'var(--navy2)', border:'1px solid var(--border2)', borderRadius:'var(--radius-sm)', padding:'4px 8px', color:'var(--text)', fontSize:'12px', fontFamily:'inherit' }}>
                      <option value="open">Open</option>
                      <option value="progress">In Progress</option>
                      <option value="done">Mark Done</option>
                    </select>
                  )}
                  {canWrite && <button onClick={() => deleteIssue(m.id)} className="btn btn-danger btn-sm">✕</button>}
                </div>
              </div>
              {m.description && <div style={{ fontSize:'12px', color:'var(--text3)', marginTop:'5px' }}>{m.description}</div>}
              <div style={{ display:'flex', alignItems:'center', gap:'8px', marginTop:'8px', flexWrap:'wrap' }}>
                <span className={`badge badge-${m.status}`}>{m.status === 'progress' ? 'In Progress' : m.status === 'done' ? 'Resolved' : 'Open'}</span>
                <span className="tag tag-coral">{m.priority}</span>
                {m.due_date && <span style={{ fontSize:'11px', color:'var(--text3)' }}>Due: {m.due_date}</span>}
                <span style={{ fontSize:'11px', color:'var(--text3)', marginLeft:'auto' }}>
                  {m.profiles?.full_name || m.profiles?.email} · {m.created_at?.split('T')[0]}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

function MiniStat({ val, label, color }) {
  return (
    <div className="stat-card" style={{ padding:'14px' }}>
      <div className="stat-val" style={{ color, fontSize:'22px' }}>{val}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
}
