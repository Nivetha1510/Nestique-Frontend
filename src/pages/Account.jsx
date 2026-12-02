import { useEffect, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { api, date, inr } from '../api'
import { Timeline } from '../components/ui'
import Reviews from '../components/Reviews'
import { useStore } from '../store'
import { AddressForm } from './Checkout'

const Status = ({ o }) => <span className={`status ${o.status}`}>{o.status_label}</span>

export function Account() {
  const { user } = useStore()
  const [orders, setOrders] = useState(null)
  const [addresses, setAddresses] = useState([])
  useEffect(() => {
    if (user) { api('/orders/mine').then(setOrders); api('/auth/addresses').then(setAddresses) }
  }, [user])
  if (user === null) return <Navigate to="/login?next=/account" replace />
  if (!user || !orders) return <section className="page center"><div className="loader" /></section>
  const remove = async (id) => { await api(`/auth/addresses/${id}`, { method: 'DELETE' }); setAddresses(addresses.filter((a) => a.id !== id)) }
  return (
    <section className="page account">
      <h1 className="h2">Hello, <em>{user.name || user.email}</em></h1>
      <div className="two">
        <div>
          <h3>My orders</h3>
          {orders.length ? orders.map((o) => (
            <Link key={o.number} to={`/account/orders/${o.number}`} className="order-row">
              <span><b>{o.number}</b><small>{date(o.created)} · {o.items.length} item(s)</small></span>
              <Status o={o} /><b>{inr(o.total)}</b>
            </Link>
          )) : <p className="muted">No orders yet. <Link to="/shop">Start shopping</Link></p>}
        </div>
        <div>
          <h3>Saved addresses</h3>
          {addresses.map((a) => <div key={a.id} className="panel small pre">{a.text}<br /><button className="linkish small" onClick={() => remove(a.id)}>Delete</button></div>)}
          <details><summary>Add an address</summary><AddressForm onSaved={(a) => setAddresses([a, ...addresses])} /></details>
        </div>
      </div>
    </section>
  )
}

export function OrderView() {
  const { number } = useParams()
  const { user } = useStore()
  const [o, setO] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { if (user) api(`/orders/mine/${number}`).then(setO).catch((e) => setError(e.message)) }, [user, number])
  if (user === null) return <Navigate to={`/login?next=/account/orders/${number}`} replace />
  if (error) return <section className="page center"><p>{error}</p></section>
  if (!o) return <section className="page center"><div className="loader" /></section>
  return (
    <section className="page checkout">
      <div>
        <Link to="/account" className="link">← My orders</Link>
        <h1 className="h2">Order <em>{o.number}</em></h1>
        <p><Status o={o} /> · {date(o.created)}</p>
        {o.payment_method === 'razorpay' && o.payment_status !== 'paid' && <p className="note">Payment pending. If you paid, it will update shortly. Otherwise contact us with your order number.</p>}
        {o.tracking_number && <p className="panel">Courier: <b>{o.courier}</b> · Tracking number: <b>{o.tracking_number}</b></p>}
        <h3>Tracking</h3>
        <Timeline events={o.events} />
        <Reviews key={o.number} order={o} />
      </div>
      <aside className="panel">
        <h3>Items</h3>
        {o.items.map((i, n) => <p key={n} className="small">{i.qty} × {i.name} ({i.color}) · {inr(i.unit_price * i.qty)}</p>)}
        <dl className="summary">
          <dt>Subtotal</dt><dd>{inr(o.subtotal)}</dd>
          {o.offer_discount > 0 && <><dt>Offer savings</dt><dd>−{inr(o.offer_discount)}</dd></>}
          {o.coupon_discount > 0 && <><dt>Coupon {o.coupon_code}</dt><dd>−{inr(o.coupon_discount)}</dd></>}
          <dt>GST</dt><dd>{inr(o.tax)}</dd><dt>Delivery</dt><dd>{o.shipping ? inr(o.shipping) : 'Free'}</dd>
          <dt className="total">Total</dt><dd className="total">{inr(o.total)}</dd>
        </dl>
        <p className="small muted">{o.payment_method === 'cod' ? 'Cash on delivery' : `Online · ${o.payment_status}`}</p>
        <h3>Delivery to</h3><p className="small pre">{o.address}</p>
      </aside>
    </section>
  )
}

export function Track() {
  const [params] = useSearchParams()
  const [o, setO] = useState(null)
  const [error, setError] = useState('')
  const find = async (e) => {
    e.preventDefault(); setError(''); setO(null)
    const f = Object.fromEntries(new FormData(e.target))
    try { setO(await api(`/orders/track?number=${encodeURIComponent(f.number)}&email=${encodeURIComponent(f.email)}`)) } catch (err) { setError(err.message) }
  }
  return (
    <section className="page narrow">
      <p className="kicker">Order tracking</p>
      <h1 className="h2">Where is my <em>order?</em></h1>
      <form className="panel form inline" onSubmit={find}>
        <input name="number" placeholder="Order number, e.g. NQ2612..." defaultValue={params.get('number') || ''} required aria-label="Order number" />
        <input name="email" type="email" placeholder="Email used for the order" required aria-label="Email" />
        <button className="btn">Track</button>
      </form>
      {error && <p className="warn">{error}</p>}
      {o && <div className="panel"><h3>{o.number} · <Status o={o} /></h3>
        {o.tracking_number && <p>Courier: <b>{o.courier}</b> · Tracking number: <b>{o.tracking_number}</b></p>}
        <Timeline events={o.events} /></div>}
    </section>
  )
}
