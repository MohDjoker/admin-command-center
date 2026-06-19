import { useEffect, useState } from 'react'
import Layout, { useApp } from '../components/Layout'
import Link from 'next/link'

export default function Dashboard() {
  return <Layout title="Dashboard"><DashboardContent /></Layout>
}

function DashboardContent() {
  const { supabase, profile, canWrite, showToast } = useApp()
  const [stats, setStats] = useState({ tasksDone:0, tasksTotal:0, itemsToday:0, openIssues:0, criticalIssues:0, weeklyDone:0, weeklyTotal:0 })
  const [recentTasks, setRecentTasks] = useState([])
  const [recentIssues, setRecentIssues] = useState([])
  const [weekChart, setWeekChart] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadDashboard() }, [])

  async function loadDashboard() {
    const today = new Date().toISOString().split('T')[0]

    const [{ data: tasks }, { data: daily }, { data: consumption }, { data: issues }] = await Promise.all([
      supabase.from('tasks').select('*'),
      supabase.from('tasks').select('*').eq('type', 'daily'),
      supabase.from('consumption').select('*').eq('date', today),
      supabase.from('maintenance').select('*').neq('status', 'done'),
    ])

    const dailyDone = (daily || []).filter(t => t.done).length
    const weekly = (tasks || []).filter(t => t.type === 'weekly')
    const weeklyDone = weekly.filter(t => t.done).length
    const critical = (issues || []).filter(m => m.priority === 'critical').length

    setStats({
      tasksDone: dailyDone,
      tasksTotal: (daily || []).length,
      itemsToday: (consumption || []).length,
      openIssues: (issues || []).length,
      criticalIssues: critical,
      weeklyDone,
      weeklyTotal: weekly.length,
    })

    setRecentTasks((daily || []).slice(0, 5))
    setRecentIssues((issues || []).slice(0, 4))

    // Week chart
    const days = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i)
      days.push(d.toISOString().split('T')[0])
    }
    const { data: weekConsumption } = await supabase.from('consumption').select('date').gte('date', days[0])
    const counts = days.map(day => (weekConsumption || []).filter(c => c.date === day).length)
    setWeekChart(days.map((day, i) => ({ day, count: counts[i], isToday: i === 6 })))
    setLoading(false)
  }

  async function toggleTask(id, done) {
    if (!canWrite) return
    await supabase.from('tasks').update({ done: !done }).eq('id', id)
    setRecentTasks(prev => prev.map(t => t.id === id ? { ...t, done: !done } : t))
    setStats(prev => ({ ...prev, tasksDone: prev.tasksDone + (done ? -1 : 1) }))
  }

  const taskPct = stats.tasksTotal ? Math.round(stats.tasksDone / stats.tasksTotal * 100) : 0
  const weeklyPct = stats.weeklyTotal ? Math.round(stats.weeklyDone / stats.weeklyTotal * 100) : 0
  const maxChart = Math.max(...weekChart.map(d => d.count), 1)

  if (loading) return <div className="empty">Loading dashboard…</div>

  return (
    <>
      {/* STAT CARDS */}
      <div className="grid-4" style={{ marginBottom:'24px' }}>
        <StatCard val={`${stats.tasksDone}/${stats.tasksTotal}`} label="Daily Tasks Done" color="var(--teal)" sub={`${taskPct}% complete`} />
        <StatCard val={stats.itemsToday} label="Items Consumed Today" color="var(--amber)" sub="Stationary & Refreshments" />
        <StatCard val={stats.openIssues} label="Open Maintenance Issues" color="var(--coral)" sub={`${stats.criticalIssues} critical`} />
        <StatCard val={`${weeklyPct}%`} label="Weekly Task Progress" color="var(--purple)" sub={`${stats.weeklyDone}/${stats.weeklyTotal} done`} />
      </div>

      <div className="grid-2" style={{ marginBottom:'24px' }}>
        {/* Today's tasks */}
        <div className="card">
          <div className="card-header">
            <div><div className="card-title">Today's Tasks</div><div className="card-sub">{new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</div></div>
            <Link href="/tasks" className="btn btn-ghost btn-sm">View All</Link>
          </div>
          <div style={{ marginBottom:'14px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', fontSize:'12px', color:'var(--text3)', marginBottom:'6px' }}>
              <span>Progress</span><span>{taskPct}%</span>
            </div>
            <div className="progress-bar"><div className="progress-fill" style={{ background:'var(--teal)', width:`${taskPct}%` }}></div></div>
          </div>
          {recentTasks.length ? recentTasks.map(t => (
            <div key={t.id} style={{ display:'flex', alignItems:'center', gap:'10px', padding:'10px 0', borderBottom:'1px solid var(--border)' }}>
              <div onClick={() => toggleTask(t.id, t.done)} style={{ width:'18px', height:'18px', borderRadius:'5px', border:`2px solid ${t.done ? 'var(--teal)' : 'var(--border2)'}`, background: t.done ? 'var(--teal)' : 'transparent', cursor: canWrite ? 'pointer' : 'default', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, fontSize:'11px', fontWeight:700, color:'#0F1629' }}>
                {t.done && '✓'}
              </div>
              <span style={{ fontSize:'13px', flex:1, color: t.done ? 'var(--text3)' : 'var(--text)', textDecoration: t.done ? 'line-through' : 'none' }}>{t.title}</span>
              <span className={`tag tag-${t.priority==='high'?'coral':t.priority==='med'?'amber':'teal'}`}>{t.priority}</span>
            </div>
          )) : <div className="empty">No daily tasks yet</div>}
        </div>

        {/* Maintenance alerts */}
        <div className="card">
          <div className="card-header">
            <div><div className="card-title">Active Maintenance Issues</div></div>
            <Link href="/maintenance" className="btn btn-ghost btn-sm">Manage</Link>
          </div>
          {recentIssues.length ? recentIssues.map(m => {
            const pColor = { critical:'var(--coral)', high:'var(--amber)', med:'var(--blue)', low:'var(--green)' }[m.priority]
            return (
              <div key={m.id} style={{ display:'flex', gap:'10px', padding:'10px 0', borderBottom:'1px solid var(--border)' }}>
                <div style={{ width:'10px', height:'10px', borderRadius:'50%', background:pColor, flexShrink:0, marginTop:'4px' }}></div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:'13px', fontWeight:500 }}>{m.title}</div>
                  <div style={{ fontSize:'11px', color:'var(--text3)', marginTop:'2px' }}>{m.location} · {m.issue_type}</div>
                </div>
                <span className={`badge badge-${m.status}`}>{m.priority}</span>
              </div>
            )
          }) : <div className="empty">No open issues 🎉</div>}
        </div>
      </div>

      {/* Week chart */}
      <div className="card">
        <div className="card-header">
          <div><div className="card-title">Consumption — Last 7 Days</div></div>
          <Link href="/consumption" className="btn btn-ghost btn-sm">Log Item</Link>
        </div>
        <div style={{ display:'flex', alignItems:'flex-end', gap:'8px', height:'120px' }}>
          {weekChart.map((d, i) => {
            const h = Math.max(8, Math.round((d.count / maxChart) * 100))
            const labels = ['M','T','W','T','F','S','S']
            return (
              <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:'6px', height:'100%' }}>
                <span style={{ fontSize:'11px', fontWeight:600, color: d.isToday ? 'var(--teal)' : 'var(--text2)' }}>{d.count}</span>
                <div style={{ flex:1, width:'100%', display:'flex', alignItems:'flex-end' }}>
                  <div style={{ width:'100%', height:`${h}%`, background: d.isToday ? 'var(--teal)' : 'rgba(0,212,170,0.2)', borderRadius:'6px 6px 0 0', transition:'height 0.5s' }}></div>
                </div>
                <span style={{ fontSize:'10px', color: d.isToday ? 'var(--teal)' : 'var(--text3)', fontWeight: d.isToday ? 600 : 400 }}>{labels[i]}</span>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}

function StatCard({ val, label, color, sub }) {
  return (
    <div className="stat-card">
      <div className="stat-val" style={{ color }}>{val}</div>
      <div className="stat-label">{label}</div>
      <div style={{ fontSize:'11px', color:'var(--text3)', marginTop:'6px' }}>{sub}</div>
    </div>
  )
}
