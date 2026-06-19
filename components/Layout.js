import { useEffect, useState, createContext, useContext } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { createClient } from '../lib/supabase'

export const AppContext = createContext({})
export const useApp = () => useContext(AppContext)

const NAV = [
  { href:'/', label:'Dashboard', icon:'M3 3h7v7H3V3zm11 0h7v7h-7V3zM3 14h7v7H3v-7zm11 0h7v7h-7v-7z' },
  { href:'/tasks', label:'Tasks', icon:'M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11' },
  { href:'/consumption', label:'Consumption', icon:'M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z' },
  { href:'/maintenance', label:'Maintenance', icon:'M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z' },
  { href:'/reports', label:'Reports', icon:'M18 20V10M12 20V4M6 20v-6' },
]

const ADMIN_NAV = [
  { href:'/users', label:'Manage Users', icon:'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zm10 5s-3-1-3-3' },
]

export default function Layout({ children, title }) {
  const supabase = createClient()
  const router = useRouter()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.push('/login'); return; }
      const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setProfile(data)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') router.push('/login')
    })
    return () => subscription.unsubscribe()
  }, [])

  function showToast(msg, type = 'success') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  async function signOut() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const canWrite = profile?.role === 'admin' || profile?.role === 'editor'
  const isAdmin = profile?.role === 'admin'

  if (loading) return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--navy)' }}>
      <div style={{ textAlign:'center', color:'var(--text3)' }}>
        <div style={{ width:'40px', height:'40px', border:'3px solid var(--border2)', borderTopColor:'var(--teal)', borderRadius:'50%', margin:'0 auto 14px', animation:'spin 0.8s linear infinite' }}></div>
        <p style={{ fontSize:'13px' }}>Loading…</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  )

  return (
    <AppContext.Provider value={{ profile, canWrite, isAdmin, showToast, supabase }}>
      <div style={{ display:'flex', minHeight:'100vh' }}>

        {/* SIDEBAR */}
        <aside style={{ width:'230px', background:'var(--navy2)', borderRight:'1px solid var(--border)', display:'flex', flexDirection:'column', position:'fixed', top:0, left:0, bottom:0, zIndex:100 }}>
          <div style={{ padding:'20px 16px 16px', borderBottom:'1px solid var(--border)' }}>
            <div style={{ width:'36px', height:'36px', background:'var(--teal)', borderRadius:'10px', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, fontSize:'16px', color:'#0F1629', marginBottom:'10px' }}>A</div>
            <div style={{ fontSize:'14px', fontWeight:600 }}>Admin Center</div>
            <div style={{ fontSize:'11px', color:'var(--text3)', marginTop:'2px' }}>Company Management</div>
          </div>

          <nav style={{ flex:1, padding:'12px 8px', overflowY:'auto' }}>
            <div style={{ fontSize:'10px', fontWeight:600, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.08em', padding:'0 8px', marginBottom:'8px' }}>Navigation</div>
            {[...NAV, ...(isAdmin ? ADMIN_NAV : [])].map(item => {
              const active = router.pathname === item.href
              return (
                <Link key={item.href} href={item.href} style={{ display:'flex', alignItems:'center', gap:'10px', padding:'9px 10px', borderRadius:'var(--radius-sm)', color: active ? 'var(--teal)' : 'var(--text2)', background: active ? 'rgba(0,212,170,0.1)' : 'transparent', fontSize:'13.5px', fontWeight: active ? 500 : 400, marginBottom:'2px', transition:'all 0.15s' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={item.icon}/>
                  </svg>
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div style={{ padding:'14px 16px', borderTop:'1px solid var(--border)' }}>
            <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'12px' }}>
              <div style={{ width:'34px', height:'34px', borderRadius:'50%', background:'linear-gradient(135deg, var(--teal), var(--purple))', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'13px', fontWeight:700, color:'#fff', flexShrink:0 }}>
                {(profile?.full_name || profile?.email || 'U')[0].toUpperCase()}
              </div>
              <div style={{ overflow:'hidden' }}>
                <div style={{ fontSize:'13px', fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{profile?.full_name || profile?.email}</div>
                <span className={`badge badge-${profile?.role}`} style={{ fontSize:'10px' }}>{profile?.role}</span>
              </div>
            </div>
            <button onClick={signOut} className="btn btn-ghost btn-sm" style={{ width:'100%' }}>Sign Out</button>
          </div>
        </aside>

        {/* MAIN */}
        <main style={{ marginLeft:'230px', flex:1, display:'flex', flexDirection:'column' }}>
          {/* TOPBAR */}
          <header style={{ background:'var(--navy2)', borderBottom:'1px solid var(--border)', padding:'0 28px', height:'58px', display:'flex', alignItems:'center', justifyContent:'space-between', position:'sticky', top:0, zIndex:50 }}>
            <div>
              <div style={{ fontSize:'15px', fontWeight:600 }}>{title}</div>
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:'12px' }}>
              {!canWrite && <span className="tag tag-purple" style={{ fontSize:'11px' }}>View Only</span>}
              <span style={{ fontSize:'12px', color:'var(--text3)' }}>{new Date().toLocaleDateString('en-US', { weekday:'short', month:'short', day:'numeric' })}</span>
            </div>
          </header>

          <div style={{ padding:'28px', flex:1 }}>
            {children}
          </div>
        </main>

        {/* TOAST */}
        {toast && (
          <div className="toast">
            <div style={{ width:'20px', height:'20px', borderRadius:'50%', background: toast.type === 'success' ? 'rgba(52,211,153,0.2)' : 'rgba(255,107,107,0.2)', color: toast.type === 'success' ? 'var(--green)' : 'var(--coral)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'12px', fontWeight:700 }}>
              {toast.type === 'success' ? '✓' : '✕'}
            </div>
            {toast.msg}
          </div>
        )}
      </div>
    </AppContext.Provider>
  )
}
