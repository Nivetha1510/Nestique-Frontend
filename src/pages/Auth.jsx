import { useId, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import GoogleButton from '../components/GoogleButton'
import { useStore } from '../store'

const RULES = [[/.{8,}/, '8+ characters'], [/[A-Z]/, 'Uppercase'], [/[a-z]/, 'Lowercase'], [/\d/, 'Number'], [/[^A-Za-z0-9]/, 'Symbol']]

export function PasswordInput({ name = 'password', placeholder = 'Password', withRules, label }) {
  const id = useId()
  const [value, setValue] = useState('')
  const [show, setShow] = useState(false)
  return (
    <div className="pw">
      {label && <label htmlFor={id}>{label}</label>}
      <div className="pw-row">
        <input id={id} name={name} type={show ? 'text' : 'password'} placeholder={placeholder} aria-label={label ? undefined : placeholder} required
          value={value} onChange={(e) => setValue(e.target.value)} autoComplete={withRules ? 'new-password' : 'current-password'} />
        <button type="button" className="linkish small" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
      </div>
      {withRules && <div className="rules">{RULES.map(([re, label]) => <span key={label} className={re.test(value) ? 'ok' : ''}>{re.test(value) ? '✓' : '•'} {label}</span>)}</div>}
    </div>
  )
}

export function Login() {
  const { site, user, setUser, loadCart, notify } = useStore()
  const [params] = useSearchParams()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const go = useNavigate()
  const next = params.get('next') || '/account'
  if (user && mode !== 'otp') return <Navigate to={next} replace />

  const send = async (path, body) => {
    setBusy(true); setError('')
    try {
      const data = await api(path, { method: 'POST', body })
      if (data.otp_required) { setEmail(data.email); setMode('otp') } else if (data.user) {
        setUser(data.user)
        await loadCart()
        notify(`Welcome, ${data.user.name || data.user.email}`)
        go(data.user.is_admin && next === '/account' ? '/admin' : next)
      }
    } catch (err) { setError(err.message) }
    setBusy(false)
  }
  const submit = (path) => (e) => {
    e.preventDefault()
    send(path, Object.fromEntries(new FormData(e.target)))
  }
  const resend = async () => {
    try { await api('/auth/resend-otp', { method: 'POST' }); notify('A new code has been sent') } catch (e) { setError(e.message) }
  }

  return (
    <section className="page auth">
      <div className="panel form">
        {mode === 'otp' ? (
          <form onSubmit={submit('/auth/verify-otp')}>
            <h1 className="h3">Check your email</h1>
            <p className="muted">We sent a 6-digit code to <b>{email}</b>. It expires in 10 minutes.</p>
            <input name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} placeholder="6-digit code" aria-label="Verification code" required autoFocus className="otp" />
            {error && <p className="warn">{error}</p>}
            <button className="btn full" disabled={busy}>{busy ? 'Checking…' : 'Verify and continue'}</button>
            <p className="small">Didn't get it? <button type="button" className="linkish" onClick={resend}>Send again</button> · <button type="button" className="linkish" onClick={() => setMode('login')}>Back</button></p>
          </form>
        ) : (
          <>
            <div className="tabs">
              <button className={mode === 'login' ? 'on' : ''} onClick={() => { setMode('login'); setError('') }}>Log in</button>
              <button className={mode === 'register' ? 'on' : ''} onClick={() => { setMode('register'); setError('') }}>Create account</button>
            </div>
            <div className="auth-head">
              <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
              <p className="small muted">{mode === 'login' ? 'Log in to see your orders and cart.' : 'Save your cart and track your orders.'}</p>
            </div>
            <form className="form" key={mode} onSubmit={submit(mode === 'login' ? '/auth/login' : '/auth/register')}>
              {mode === 'register' && <label>Full name<input name="name" placeholder="Your full name" required minLength={2} autoComplete="name" /></label>}
              <label>Email<input name="email" type="email" placeholder="you@example.com" required autoComplete="email" /></label>
              <PasswordInput label="Password" placeholder={mode === 'register' ? 'Create a password' : 'Your password'} withRules={mode === 'register'} />
              {error && <p className="warn">{error}</p>}
              <button className="btn full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Continue' : 'Create account'}</button>
              {mode === 'login' && <Link className="link small" to="/forgot-password">Forgot password?</Link>}
            </form>
            {site?.google_client_id && (
              <GoogleButton clientId={site.google_client_id} busy={busy} onStart={() => setError('')}
                onCredential={(credential) => send('/auth/google/', { credential })} />
            )}
            <p className="small muted auth-note">For your security, we email you a one-time code {site?.settings?.otp_for_google === false ? 'when you sign in with a password' : 'every time you sign in'}.</p>
          </>
        )}
      </div>
    </section>
  )
}

export function Forgot() {
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const send = async (e) => {
    e.preventDefault()
    try { setMsg((await api('/auth/password-reset', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) })).message) } catch (err) { setError(err.message) }
  }
  return (
    <section className="page auth">
      <form className="panel form" onSubmit={send}>
        <h1 className="h3">Reset your password</h1>
        <input name="email" type="email" placeholder="Your email" aria-label="Email" required />
        {msg && <p className="ok">{msg}</p>}{error && <p className="warn">{error}</p>}
        <button className="btn full">Send reset link</button>
        <Link className="link small" to="/login">Back to log in</Link>
      </form>
    </section>
  )
}

export function Reset() {
  const { uid, token } = useParams()
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const save = async (e) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))
    if (f.password !== f.confirm) return setError('The two passwords do not match.')
    try { await api('/auth/password-reset/confirm', { method: 'POST', body: { uid, token, password: f.password } }); setDone(true) } catch (err) { setError(err.message) }
  }
  return (
    <section className="page auth">
      <form className="panel form" onSubmit={save}>
        <h1 className="h3">Choose a new password</h1>
        {done ? <><p className="ok">Password changed. You can log in now.</p><Link className="btn" to="/login">Log in</Link></> : (
          <><PasswordInput withRules placeholder="New password" /><PasswordInput name="confirm" placeholder="Confirm password" />
            {error && <p className="warn">{error}</p>}<button className="btn full">Save password</button></>
        )}
      </form>
    </section>
  )
}
