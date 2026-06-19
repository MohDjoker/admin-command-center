import { useState } from 'react'
import { createClient } from '../lib/supabase'
import { useRouter } from 'next/router'

export default function LoginPage() {
  const supabase = createClient()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mode, setMode] = useState('login') // 'login' | 'signup' | 'reset'
  const [message, setMessage] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true); setError(''); setMessage('')
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
      else router.push('/')
    } else if (mode === 'signup') {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) setError(error.message)
      else setMessage('Check your email to confirm your account, then log in.')
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email)
      if (error) setError(error.message)
      else setMessage('Password reset email sent — check your inbox.')
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--navy)', padding:'20px' }}>
      <div style={{ width:'100%', maxWidth:'420px' }}>
        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:'36px' }}>
          <div style={{ width:'52px', height:'52px', background:'var(--teal)', borderRadius:'14px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'22px', fontWeight:'800', color:'#0F1629', margin:'0 auto 16px' }}>A</div>
          <h1 style={{ fontSize:'22px', fontWeight:'700', marginBottom:'6px' }}>Admin Command Center</h1>
          <p style={{ fontSize:'13px', color:'var(--text3)' }}>Company Management Platform</p>
        </div>

        <div className="card">
          <div style={{ marginBottom:'22px' }}>
            <h2 style={{ fontSize:'16px', fontWeight:'600', marginBottom:'4px' }}>
              {mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Reset Password'}
            </h2>
            <p style={{ fontSize:'12px', color:'var(--text3)' }}>
              {mode === 'login' ? 'Enter your credentials to access the dashboard' :
               mode === 'signup' ? 'New accounts require Admin approval to access' :
               'Enter your email to receive a reset link'}
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email Address</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" required />
            </div>
            {mode !== 'reset' && (
              <div className="form-group">
                <label>Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} />
              </div>
            )}

            {error && (
              <div style={{ background:'rgba(255,107,107,0.1)', border:'1px solid rgba(255,107,107,0.25)', borderRadius:'var(--radius-sm)', padding:'10px 14px', marginBottom:'14px', fontSize:'13px', color:'var(--coral)' }}>
                {error}
              </div>
            )}
            {message && (
              <div style={{ background:'rgba(0,212,170,0.1)', border:'1px solid rgba(0,212,170,0.25)', borderRadius:'var(--radius-sm)', padding:'10px 14px', marginBottom:'14px', fontSize:'13px', color:'var(--teal)' }}>
                {message}
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ width:'100%', marginBottom:'14px' }} disabled={loading}>
              {loading ? 'Please wait…' : mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
            </button>
          </form>

          <div style={{ display:'flex', justifyContent:'space-between', fontSize:'12px', color:'var(--text3)' }}>
            {mode === 'login' ? (
              <>
                <button onClick={() => setMode('signup')} style={{ background:'none', border:'none', color:'var(--teal)', cursor:'pointer', fontSize:'12px' }}>Create account</button>
                <button onClick={() => setMode('reset')} style={{ background:'none', border:'none', color:'var(--text3)', cursor:'pointer', fontSize:'12px' }}>Forgot password?</button>
              </>
            ) : (
              <button onClick={() => setMode('login')} style={{ background:'none', border:'none', color:'var(--teal)', cursor:'pointer', fontSize:'12px' }}>← Back to sign in</button>
            )}
          </div>
        </div>

        <p style={{ textAlign:'center', fontSize:'11px', color:'var(--text3)', marginTop:'20px' }}>
          Secured by Supabase Auth · Role-based access control
        </p>
      </div>
    </div>
  )
}
