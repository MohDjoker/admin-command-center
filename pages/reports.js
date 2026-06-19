import { useEffect, useState } from 'react'
import Layout, { useApp } from '../components/Layout'

export default function Reports() {
  return <Layout title="Reports & Analytics"><ReportsContent /></Layout>
}

const catColors = { stationary:'tag-blue', refreshment:'tag-amber', cleaning:'tag-teal', other:'tag-purple' }

function ReportsContent() {
  const { supabase } = useApp()
  const [stats, setStats] = useState({ totalTasks:0, totalDone:0, totalItems:0, totalCost:0 })
  const [topItems, setTopItems] = useState([])
  const [maintByType, setMaintByType] = useState({})
  const [resolvedCount, setResolvedCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadReports() }, [])

  async function loadReports() {
    const [{ data: tasks }, { data: consumption }, { data: maintenance }] = await Promise.all([
      supabase.from('tasks').select('done'),
      supabase.from('consumption').select('item_name, category, quantity, cost'),
      supabase.from('maintenance').select('issue_type, status, resolved_at'),
    ])

    setStats({
      totalTasks: (tasks || []).length,
      totalDone: (tasks || []).filter(t => t.done).length,
      totalItems: (consumption || []).length,
      totalCost: (consumption || []).reduce((s, c) => s + (Number(c.cost) || 0), 0),
    })

    const itemMap = {}
    ;(consumption || []).forEach(c => {
      const k = c.item_name + '|' + c.category
      if (!itemMap[k]) itemMap[k] = { name: c.item_name, cat: c.category, qty: 0 }
      itemMap[k].qty += Number(c.quantity)
    })
    setTopItems(Object.values(itemMap).sort((a,b) => b.qty - a.qty).slice(0, 8))

    const resolved = (maintenance || []).filter(m => m.status === 'done')
    setResolvedCount(resolved.length)
    const byType = {}
    resolved.forEach(m => { byType[m.issue_type] = (byType[m.issue_type] || 0) + 1 })
    setMaintByType(byType)

    setLoading(false)
  }

  if (loading) return <div className="empty">Loading reports…</div>

  return (
    <>
      <div className="grid-4" style={{ marginBottom:'24px' }}>
        <div className="stat-card"><div className="stat-val" style={{ color:'var(--teal)' }}>{stats.totalTasks}</div><div className="stat-label">Total Tasks Created</div></div>
        <div className="stat-card"><div className="stat-val" style={{ color:'var(--green)' }}>{stats.totalDone}</div><div className="stat-label">Tasks Completed</div></div>
        <div className="stat-card"><div className="stat-val" style={{ color:'var(--amber)' }}>{stats.totalItems}</div><div className="stat-label">Items Consumed (Total)</div></div>
        <div className="stat-card"><div className="stat-val" style={{ color:'var(--purple)' }}>${stats.totalCost.toFixed(2)}</div><div className="stat-label">Total Cost Logged</div></div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header"><div className="card-title">Top Consumed Items</div></div>
          <table>
            <thead><tr><th>Item</th><th>Category</th><th>Total Qty</th></tr></thead>
            <tbody>
              {topItems.length === 0 ? (
                <tr><td colSpan="3" style={{ textAlign:'center', color:'var(--text3)', padding:'30px' }}>No data yet</td></tr>
              ) : topItems.map((i, idx) => (
                <tr key={idx}>
                  <td style={{ fontWeight:500 }}>{i.name}</td>
                  <td><span className={`tag ${catColors[i.cat] || 'tag-purple'}`}>{i.cat}</span></td>
                  <td style={{ color:'var(--teal)', fontWeight:600 }}>{i.qty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">Maintenance Resolution</div></div>
          {resolvedCount === 0 ? <div className="empty">No resolved issues yet</div> : (
            <>
              <div style={{ marginBottom:'14px' }}>
                <span style={{ fontSize:'24px', fontWeight:700, color:'var(--green)' }}>{resolvedCount}</span>
                <span style={{ fontSize:'13px', color:'var(--text3)', marginLeft:'8px' }}>issues resolved total</span>
              </div>
              {Object.entries(maintByType).map(([type, count]) => (
                <div key={type} style={{ display:'flex', justifyContent:'space-between', padding:'9px 0', borderTop:'1px solid var(--border)' }}>
                  <span style={{ fontSize:'13px' }}>{type}</span>
                  <span style={{ fontSize:'13px', fontWeight:600, color:'var(--teal)' }}>{count}</span>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </>
  )
}
