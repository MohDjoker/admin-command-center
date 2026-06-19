import { useEffect, useState } from 'react'
import Layout, { useApp } from '../components/Layout'

export default function Users() {
  return <Layout title="Manage Users"><UsersContent /></Layout>
}

function UsersContent() {
  const { supabase, isAdmin, showToast, profile } = useApp()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending:false })
    setUsers(data || [])
    setLoading(false)
  }

  async function changeRole(id, role) {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', id)
    if (error) { showToast(error.message, 'error'); return; }
    setUsers(prev => prev.map(u => u.id === id ? { ...u, role } : u))
    showToast('Role updated')
  }

  if (!isAdmin) {
    return (
      <div className="card">
        <div className="empty">
          <div style={{ fontSize:'28px', marginBottom:'10px' }}>🔒</div>
          <p>Only Admins can manage users.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Team Members</div>
          <div className="card-sub">{users.length} user{users.length !== 1 ? 's' : ''} · Manage roles and access</div>
        </div>
      </div>

      <div style={{ background:'rgba(0,212,170,0.06)', border:'1px solid rgba(0,212,170,0.15)', borderRadius:'var(--radius-sm)', padding:'12px 16px', marginBottom:'18px', fontSize:'12px', color:'var(--text2)' }}>
        💡 New users sign up at <code style={{ color:'var(--teal)' }}>/login</code> and start as <strong>Viewer</strong> by default. Promote them to Editor or Admin here.
      </div>

      {loading ? <div className="empty">Loading…</div> : (
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Change Role</th></tr></thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td style={{ fontWeight:500 }}>{u.full_name || '—'}</td>
                <td style={{ color:'var(--text2)' }}>{u.email}</td>
                <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                <td style={{ color:'var(--text3)', fontSize:'12px' }}>{u.created_at?.split('T')[0]}</td>
                <td>
                  <select
                    value={u.role}
                    onChange={e => changeRole(u.id, e.target.value)}
                    disabled={u.id === profile.id}
                    style={{ background:'var(--navy2)', border:'1px solid var(--border2)', borderRadius:'var(--radius-sm)', padding:'5px 10px', color:'var(--text)', fontSize:'12px', fontFamily:'inherit' }}
                  >
                    <option value="viewer">Viewer</option>
                    <option value="editor">Editor</option>
                    <option value="admin">Admin</option>
                  </select>
                  {u.id === profile.id && <span style={{ fontSize:'11px', color:'var(--text3)', marginLeft:'8px' }}>(you)</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div style={{ marginTop:'24px', padding:'16px', background:'var(--navy2)', borderRadius:'var(--radius)', border:'1px solid var(--border)' }}>
        <div style={{ fontSize:'13px', fontWeight:600, marginBottom:'10px' }}>Role Permissions</div>
        <div style={{ display:'grid', gap:'8px', fontSize:'12px', color:'var(--text2)' }}>
          <div><span className="badge badge-admin" style={{ marginRight:'8px' }}>Admin</span>Full access — add/edit/delete everything, manage users</div>
          <div><span className="badge badge-editor" style={{ marginRight:'8px' }}>Editor</span>Can add and edit tasks, consumption, and maintenance issues</div>
          <div><span className="badge badge-viewer" style={{ marginRight:'8px' }}>Viewer</span>Read-only — can see dashboards and reports, cannot edit</div>
        </div>
      </div>
    </div>
  )
}
