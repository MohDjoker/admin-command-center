import { useEffect, useState } from 'react'
import Layout, { useApp } from '../components/Layout'

export default function Tasks() {
  return <Layout title="Task Tracker"><TasksContent /></Layout>
}

function TasksContent() {
  const { supabase, canWrite, showToast } = useApp()
  const [activeTab, setActiveTab] = useState('daily')
  const [tasks, setTasks] = useState({ daily:[], weekly:[], monthly:[] })
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ title:'', priority:'med', category:'Admin', due_date:'', notes:'' })
  const [saving, setSaving] = useState(false)

  useEffect(() => { loadTasks() }, [])

  async function loadTasks() {
    const { data } = await supabase.from('tasks').select('*').order('created_at', { ascending:false })
    if (data) {
      setTasks({
        daily: data.filter(t => t.type === 'daily'),
        weekly: data.filter(t => t.type === 'weekly'),
        monthly: data.filter(t => t.type === 'monthly'),
      })
    }
  }

  async function toggleTask(id, done) {
    if (!canWrite) { showToast('View-only access — cannot edit tasks', 'error'); return; }
    await supabase.from('tasks').update({ done: !done, updated_at: new Date().toISOString() }).eq('id', id)
    setTasks(prev => {
      const updated = {}
      for (const type of ['daily','weekly','monthly']) {
        updated[type] = prev[type].map(t => t.id === id ? { ...t, done: !done } : t)
      }
      return updated
    })
  }

  async function deleteTask(id, type) {
    if (!canWrite) { showToast('View-only access', 'error'); return; }
    await supabase.from('tasks').delete().eq('id', id)
    setTasks(prev => ({ ...prev, [type]: prev[type].filter(t => t.id !== id) }))
    showToast('Task deleted')
  }

  async function addTask() {
    if (!form.title.trim()) { showToast('Please enter a title', 'error'); return; }
    setSaving(true)
    const { data, error } = await supabase.from('tasks').insert({ ...form, type: activeTab }).select().single()
    if (error) { showToast(error.message, 'error'); setSaving(false); return; }
    setTasks(prev => ({ ...prev, [activeTab]: [data, ...prev[activeTab]] }))
    setForm({ title:'', priority:'med', category:'Admin', due_date:'', notes:'' })
    setShowModal(false); setSaving(false)
    showToast('Task added!')
  }

  const TABS = ['daily','weekly','monthly']
  const tabColors = { daily:'var(--teal)', weekly:'var(--purple)', monthly:'var(--amber)' }
  const current = tasks[activeTab]
  const done = current.filter(t => t.done).length
  const pct = current.length ? Math.round(done / current.length * 100) : 0

  return (
    <>
      {/* Tabs */}
      <div style={{ display:'flex', gap:'4px', background:'var(--navy2)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', padding:'4px', marginBottom:'22px' }}>
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            style={{ flex:1, padding:'9px 12px', borderRadius:'6px', fontSize:'13px', fontWeight:500, cursor:'pointer', border:'none', background: activeTab===tab ? tabColors[tab] : 'transparent', color: activeTab===tab ? '#0F1629' : 'var(--text3)', transition:'all 0.15s' }}>
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
            <span style={{ marginLeft:'6px', background: activeTab===tab ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.08)', borderRadius:'20px', padding:'1px 7px', fontSize:'11px' }}>
              {tasks[tab].length}
            </span>
          </button>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">{activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Tasks</div>
            <div className="card-sub">{done}/{current.length} completed</div>
          </div>
          {canWrite && <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>+ Add Task</button>}
        </div>

        {/* Progress */}
        <div style={{ marginBottom:'18px' }}>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:'12px', color:'var(--text3)', marginBottom:'6px' }}>
            <span>Progress</span><span style={{ fontWeight:600, color: tabColors[activeTab] }}>{pct}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ background: tabColors[activeTab], width:`${pct}%` }}></div>
          </div>
        </div>

        {current.length === 0 ? (
          <div className="empty">
            {canWrite ? `No ${activeTab} tasks yet — add your first one!` : `No ${activeTab} tasks found.`}
          </div>
        ) : current.map(t => {
          const pColor = t.priority==='high' ? 'var(--coral)' : t.priority==='med' ? 'var(--amber)' : 'var(--green)'
          const isOverdue = t.due_date && new Date(t.due_date) < new Date() && !t.done
          return (
            <div key={t.id} style={{ display:'flex', alignItems:'flex-start', gap:'12px', padding:'13px 0', borderBottom:'1px solid var(--border)' }}>
              <div style={{ width:'10px', height:'10px', borderRadius:'50%', background:pColor, flexShrink:0, marginTop:'5px' }}></div>
              <div onClick={() => toggleTask(t.id, t.done)} style={{ width:'18px', height:'18px', borderRadius:'5px', border:`2px solid ${t.done ? 'var(--teal)' : 'var(--border2)'}`, background: t.done ? 'var(--teal)' : 'transparent', cursor: canWrite ? 'pointer' : 'default', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, marginTop:'1px', fontSize:'11px', fontWeight:700, color:'#0F1629' }}>
                {t.done && '✓'}
              </div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:'14px', fontWeight:500, color: t.done ? 'var(--text3)' : 'var(--text)', textDecoration: t.done ? 'line-through' : 'none' }}>{t.title}</div>
                <div style={{ display:'flex', alignItems:'center', gap:'8px', marginTop:'5px', flexWrap:'wrap' }}>
                  <span className="tag tag-teal">{t.category}</span>
                  <span className={`tag tag-${t.priority==='high'?'coral':t.priority==='med'?'amber':'teal'}`}>{t.priority} priority</span>
                  {t.due_date && <span style={{ fontSize:'11px', color: isOverdue ? 'var(--coral)' : 'var(--text3)' }}>{isOverdue ? '⚠ Overdue: ' : 'Due: '}{t.due_date}</span>}
                </div>
                {t.notes && <div style={{ fontSize:'12px', color:'var(--text3)', marginTop:'5px' }}>{t.notes}</div>}
              </div>
              {canWrite && (
                <button onClick={() => deleteTask(t.id, activeTab)} style={{ background:'none', border:'none', color:'var(--text3)', cursor:'pointer', fontSize:'16px', padding:'2px 6px', flexShrink:0 }} title="Delete">✕</button>
              )}
            </div>
          )
        })}
      </div>

      {/* MODAL */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Add {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Task</div>
              <button onClick={() => setShowModal(false)} style={{ background:'none', border:'none', color:'var(--text3)', cursor:'pointer', fontSize:'20px' }}>✕</button>
            </div>
            <div className="form-group">
              <label>Task Title *</label>
              <input type="text" value={form.title} onChange={e => setForm(f => ({...f, title:e.target.value}))} placeholder="What needs to be done?" autoFocus />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Priority</label>
                <select value={form.priority} onChange={e => setForm(f => ({...f, priority:e.target.value}))}>
                  <option value="low">Low</option>
                  <option value="med">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="form-group">
                <label>Category</label>
                <select value={form.category} onChange={e => setForm(f => ({...f, category:e.target.value}))}>
                  {['Admin','Operations','Finance','HR','IT','Facilities','Other'].map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Due Date</label>
              <input type="date" value={form.due_date} onChange={e => setForm(f => ({...f, due_date:e.target.value}))} />
            </div>
            <div className="form-group">
              <label>Notes</label>
              <textarea value={form.notes} onChange={e => setForm(f => ({...f, notes:e.target.value}))} placeholder="Any details…" />
            </div>
            <button className="btn btn-primary" style={{ width:'100%' }} onClick={addTask} disabled={saving}>
              {saving ? 'Saving…' : 'Save Task'}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
