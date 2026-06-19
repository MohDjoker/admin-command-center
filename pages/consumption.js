import { useEffect, useState } from 'react'
import Layout, { useApp } from '../components/Layout'

export default function Consumption() {
  return <Layout title="Consumption Log"><ConsumptionContent /></Layout>
}

const catEmoji = { stationary:'📎', refreshment:'☕', cleaning:'🧹', other:'📦' }
const catColors = { stationary:'tag-blue', refreshment:'tag-amber', cleaning:'tag-teal', other:'tag-purple' }

function ConsumptionContent() {
  const { supabase, canWrite, showToast } = useApp()
  const today = new Date().toISOString().split('T')[0]
  const [history, setHistory] = useState([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ category:'stationary', item_name:'', quantity:1, unit:'pcs', date:today, cost:'', notes:'' })
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadHistory() }, [])

  async function loadHistory() {
    const { data } = await supabase.from('consumption').select('*, profiles(full_name, email)').order('date', { ascending:false }).order('created_at', { ascending:false })
    setHistory(data || [])
    setLoading(false)
  }

  async function addItem() {
    if (!form.item_name.trim()) { showToast('Please enter an item name', 'error'); return; }
    setSaving(true)
    const { data, error } = await supabase.from('consumption').insert({
      category: form.category,
      item_name: form.item_name,
      quantity: parseFloat(form.quantity) || 1,
      unit: form.unit,
      date: form.date,
      cost: parseFloat(form.cost) || 0,
      notes: form.notes,
    }).select('*, profiles(full_name, email)').single()
    if (error) { showToast(error.message, 'error'); setSaving(false); return; }
    setHistory(prev => [data, ...prev])
    setForm(f => ({ ...f, item_name:'', quantity:1, cost:'', notes:'' }))
    setSaving(false); showToast('Item logged!')
  }

  async function deleteItem(id) {
    await supabase.from('consumption').delete().eq('id', id)
    setHistory(prev => prev.filter(c => c.id !== id))
    showToast('Item removed')
  }

  const todayItems = history.filter(c => c.date === today)
  const filtered = history.filter(c => !search || c.item_name.toLowerCase().includes(search.toLowerCase()) || c.category.includes(search.toLowerCase()))

  return (
    <>
      <div className="grid-2" style={{ marginBottom:'24px' }}>
        {/* Form */}
        <div className="card">
          <div className="card-header">
            <div><div className="card-title">Log Consumption</div><div className="card-sub">Track daily usage</div></div>
          </div>
          {!canWrite ? (
            <div style={{ textAlign:'center', padding:'30px', color:'var(--text3)' }}>
              <div style={{ fontSize:'28px', marginBottom:'8px' }}>👁</div>
              <p style={{ fontSize:'13px' }}>You have view-only access.<br/>Contact an Admin to log items.</p>
            </div>
          ) : <>
            <div className="form-row">
              <div className="form-group">
                <label>Category</label>
                <select value={form.category} onChange={e => setForm(f => ({...f, category:e.target.value}))}>
                  <option value="stationary">📎 Stationary</option>
                  <option value="refreshment">☕ Refreshment</option>
                  <option value="cleaning">🧹 Cleaning Supply</option>
                  <option value="other">📦 Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Item Name *</label>
                <input type="text" value={form.item_name} onChange={e => setForm(f => ({...f, item_name:e.target.value}))} placeholder="e.g. A4 Paper, Coffee" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Quantity</label>
                <input type="number" value={form.quantity} onChange={e => setForm(f => ({...f, quantity:e.target.value}))} min="0.1" step="0.5" />
              </div>
              <div className="form-group">
                <label>Unit</label>
                <select value={form.unit} onChange={e => setForm(f => ({...f, unit:e.target.value}))}>
                  {['pcs','pack','box','kg','L','set','bottle','ream'].map(u => <option key={u}>{u}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Date</label>
                <input type="date" value={form.date} onChange={e => setForm(f => ({...f, date:e.target.value}))} />
              </div>
              <div className="form-group">
                <label>Cost (optional)</label>
                <input type="number" value={form.cost} onChange={e => setForm(f => ({...f, cost:e.target.value}))} placeholder="0.00" step="0.01" />
              </div>
            </div>
            <div className="form-group">
              <label>Notes</label>
              <textarea value={form.notes} onChange={e => setForm(f => ({...f, notes:e.target.value}))} placeholder="Any additional notes…" style={{ minHeight:'60px' }} />
            </div>
            <button className="btn btn-primary" style={{ width:'100%' }} onClick={addItem} disabled={saving}>
              {saving ? 'Saving…' : 'Log Item'}
            </button>
          </>}
        </div>

        {/* Today */}
        <div className="card">
          <div className="card-header">
            <div><div className="card-title">Today's Usage</div><div className="card-sub">{todayItems.length} item{todayItems.length !== 1 ? 's' : ''} logged</div></div>
          </div>
          {todayItems.length === 0 ? <div className="empty">Nothing logged today</div> :
            todayItems.map(c => (
              <div key={c.id} style={{ display:'flex', alignItems:'flex-start', gap:'10px', padding:'11px 0', borderBottom:'1px solid var(--border)' }}>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:'13px', fontWeight:500 }}>{catEmoji[c.category]} {c.item_name}</div>
                  <div style={{ display:'flex', gap:'8px', marginTop:'4px', flexWrap:'wrap' }}>
                    <span className={`tag ${catColors[c.category]}`}>{c.category}</span>
                    <span style={{ fontSize:'11px', color:'var(--text3)' }}>{c.quantity} {c.unit}</span>
                    {c.cost > 0 && <span style={{ fontSize:'11px', color:'var(--green)' }}>${Number(c.cost).toFixed(2)}</span>}
                  </div>
                </div>
                {canWrite && <button onClick={() => deleteItem(c.id)} style={{ background:'none', border:'none', color:'var(--text3)', cursor:'pointer', fontSize:'16px', padding:'2px' }}>✕</button>}
              </div>
            ))
          }
        </div>
      </div>

      {/* History */}
      <div className="card">
        <div className="card-header">
          <div><div className="card-title">Consumption History</div><div className="card-sub">{filtered.length} records</div></div>
          <div style={{ display:'flex', alignItems:'center', gap:'8px', background:'var(--navy2)', border:'1px solid var(--border2)', borderRadius:'var(--radius-sm)', padding:'7px 12px', width:'200px' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text3)" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search items…" style={{ background:'none', border:'none', outline:'none', color:'var(--text)', fontSize:'13px', flex:1, fontFamily:'inherit' }} />
          </div>
        </div>
        {loading ? <div className="empty">Loading…</div> : (
          <table>
            <thead>
              <tr><th>Date</th><th>Category</th><th>Item</th><th>Qty</th><th>Cost</th><th>Logged By</th>{canWrite && <th></th>}</tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan="7" style={{ textAlign:'center', color:'var(--text3)', padding:'30px' }}>No records found</td></tr>
              ) : filtered.map(c => (
                <tr key={c.id}>
                  <td style={{ color:'var(--text3)', fontSize:'12px' }}>{c.date}</td>
                  <td><span className={`tag ${catColors[c.category]}`}>{catEmoji[c.category]} {c.category}</span></td>
                  <td style={{ fontWeight:500 }}>{c.item_name}</td>
                  <td style={{ color:'var(--text2)' }}>{c.quantity} {c.unit}</td>
                  <td style={{ color:'var(--green)' }}>{c.cost > 0 ? `$${Number(c.cost).toFixed(2)}` : '—'}</td>
                  <td style={{ color:'var(--text3)', fontSize:'12px' }}>{c.profiles?.full_name || c.profiles?.email || '—'}</td>
                  {canWrite && <td><button onClick={() => deleteItem(c.id)} className="btn btn-danger btn-sm">Remove</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}
