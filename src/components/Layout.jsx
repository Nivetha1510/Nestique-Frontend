import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useStore } from '../store'

export function Nav() {
  const { site, user, cart, setUser, loadCart, notify } = useStore()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const loc = useLocation()
  const go = useNavigate()
  const bar = useRef()
  useEffect(() => setOpen(false), [loc.pathname])
  useEffect(() => {
    // sticky 3D sections sit just below the header, whatever its height
    const set = () => bar.current && document.documentElement.style.setProperty('--top', `${bar.current.offsetHeight}px`)
    set()
    window.addEventListener('resize', set)
    return () => window.removeEventListener('resize', set)
  }, [site])
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const s = site?.settings || {}
  const logout = async () => {
    await api('/auth/logout', { method: 'POST' })
    setUser(null)
    loadCart()
    notify('You are logged out')
    go('/')
  }
  return (
    <header ref={bar} className={`top ${scrolled ? 'scrolled' : ''}`}>
      {s.demo_banner && <div className="demo-banner" role="note">{s.demo_banner}</div>}
      {s.announcement && <div className="announce">{s.announcement}</div>}
      <nav>
        <Link to="/" className="logo" aria-label={s.brand}>
          {s.logo_url ? <img src={s.logo_url} alt={s.brand} /> : <>{s.brand || 'NESTIQUE'}<small>{s.tagline}</small></>}
        </Link>
        <button className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><span /><span /></button>
        <div className={`links ${open ? 'open' : ''}`}>
          {(site?.nav ?? []).map((n) => <NavLink key={n.url + n.label} to={n.url} end={n.url === '/'}>{n.label}</NavLink>)}
          <span className="sep" />
          {user?.is_admin && <NavLink to="/admin">Admin</NavLink>}
          {user ? <><NavLink to="/account">My account</NavLink><button className="linkish" onClick={logout}>Log out</button></>
            : <NavLink to="/login">Log in</NavLink>}
          <NavLink to="/cart" className="cart-link">Cart <span className="count">{cart?.count || 0}</span></NavLink>
        </div>
      </nav>
    </header>
  )
}

const SOCIALS = [
  ['instagram', 'Instagram', <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></>],
  ['facebook', 'Facebook', <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" fill="currentColor" stroke="none" />],
  ['x', 'X (Twitter)', <path d="M4 4l6.8 9.2L4.3 20h1.9l5.5-5.9 4.3 5.9H20l-7.1-9.6L19.2 4h-1.9l-5.1 5.5L8.2 4H4z" fill="currentColor" stroke="none" />],
]

const Svg = ({ children, size = 18 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
)
const Arrow = () => <Svg size={13}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>

function Newsletter() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState({ busy: false, msg: '', error: false })
  async function submit(e) {
    e.preventDefault()
    setState({ busy: true, msg: '', error: false })
    try {
      const res = await api('/newsletter/', { method: 'POST', body: { email } })
      setEmail('')
      setState({ busy: false, msg: res.message, error: false })
    } catch (err) {
      setState({ busy: false, msg: err.message, error: true })
    }
  }
  return (
    <form className="news" onSubmit={submit} noValidate>
      <label htmlFor="news-email" className="sr">Your email address</label>
      <input id="news-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address"
        autoComplete="email" required maxLength={254} />
      <button className="btn small" disabled={state.busy}>{state.busy ? 'Please wait…' : 'Subscribe'}</button>
      <p className={`news-msg ${state.error ? 'bad' : ''}`} role="status" aria-live="polite">{state.msg}</p>
    </form>
  )
}

export function Footer() {
  const { site, categories } = useStore()
  if (!site) return null
  const s = site.settings || {}
  const quick = (site.footer || []).find((c) => c.title === 'Quick Links')?.links ?? []
  const copy = (s.copyright || '© {year} NESTIQUE. All rights reserved.').replace('{year}', new Date().getFullYear())
  const link = (l) => ((l.url ?? '').startsWith('/') ? <Link key={l.label} to={l.url}><Arrow />{l.label}</Link>
    : <a key={l.label} href={l.url} target="_blank" rel="noopener noreferrer"><Arrow />{l.label}</a>)
  return (
    <footer>
      <div className="foot-grid">
        <div className="foot-brand">
          <p className="logo">{s.brand}</p>
          <p className="gold">{s.tagline}</p>
          <p className="muted-light">{s.footer_about}</p>
          <div className="socials">
            {SOCIALS.filter(([key]) => s.social?.[key]).map(([key, label, icon]) => (
              <a key={key} href={s.social[key]} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}><Svg size={19}>{icon}</Svg></a>
            ))}
          </div>
        </div>
        <div className="foot-links" role="navigation" aria-label="Quick links">
          <h4>Quick Links</h4>
          {quick.map(link)}
        </div>
        <div className="foot-links" role="navigation" aria-label="Shop by category">
          <h4>Shop by Category</h4>
          {(categories ?? []).map((c) => <Link key={c.slug} to={`/shop?category=${c.slug}`}><Arrow />{c.name}</Link>)}
        </div>
        <div>
          <h4>Contact Info</h4>
          {s.phone && <a className="contact-row" href={`tel:${s.phone.replace(/\s/g, '')}`}><Svg><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></Svg>{s.phone}</a>}
          {s.email && <a className="contact-row" href={`mailto:${s.email}`}><Svg><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></Svg>{s.email}</a>}
          {s.address && <p className="contact-row"><Svg><path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></Svg><span className="pre">{s.address}</span></p>}
        </div>
        <div>
          <h4>Stay inspired</h4>
          <p className="muted-light">Get decor ideas and new arrivals in your inbox.</p>
          <Newsletter />
        </div>
      </div>
      <div className="foot-bar">
        <p>{copy}</p>
        <div><Link to="/contact">Privacy</Link><Link to="/contact">Terms</Link></div>
      </div>
    </footer>
  )
}
