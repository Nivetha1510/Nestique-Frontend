import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api, payOnline } from '../api'
import { useStore } from '../store'
import { Summary } from './Cart'

export const ADDRESS_FIELDS = [
  ['full_name', 'Full name'], ['phone', 'Phone'], ['line1', 'Address line 1'], ['line2', 'Address line 2 (optional)'],
  ['city', 'City'], ['state', 'State'], ['pincode', 'PIN code'],
]

export function AddressForm({ onSaved }) {
  const [error, setError] = useState('')
  const save = async (e) => {
    e.preventDefault()
    try { onSaved(await api('/auth/addresses', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) })) } catch (err) { setError(err.message) }
  }
  return (
    <form className="address-form" onSubmit={save}>
      {ADDRESS_FIELDS.map(([k, label]) => (
        <input key={k} name={k} placeholder={label} aria-label={label} required={k !== 'line2'}
          {...(k === 'pincode' ? { pattern: '\\d{6}', inputMode: 'numeric', title: '6-digit PIN code' } : {})}
          {...(k === 'phone' ? { inputMode: 'tel', pattern: '[0-9+ ]{10,15}' } : {})} />
      ))}
      {error && <p className="warn">{error}</p>}
      <button className="btn small">Save address</button>
    </form>
  )
}

export default function Checkout() {
  const { user, cart, site, loadCart, loadCatalog, notify } = useStore()
  const [addresses, setAddresses] = useState(null)
  const [addressId, setAddressId] = useState(null)
  const [method, setMethod] = useState('cod')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const go = useNavigate()
  useEffect(() => {
    if (user) api('/auth/addresses').then((a) => { setAddresses(a); setAddressId(a[0]?.id ?? null) })
  }, [user])
  useEffect(() => { if (site?.payments_enabled) setMethod('razorpay') }, [site])
  if (user === null) return <Navigate to="/login?next=/checkout" replace />
  if (!cart || !addresses) return <section className="page center"><div className="loader" /></section>
  if (!cart.items.length) return <section className="page center"><p>Your cart is empty.</p><Link className="btn" to="/shop">Shop</Link></section>

  const place = async () => {
    setBusy(true); setError('')
    try {
      const { order, payment } = await api('/orders/checkout', { method: 'POST', body: { address_id: addressId, payment_method: method } })
      await Promise.all([loadCart(), loadCatalog()])
      if (payment) {
        try { await payOnline(payment, site.settings.brand); notify('Payment received. Thank you!') } catch (e) { notify(e.message, 'error') }
      } else notify('Order placed!')
      go(`/account/orders/${order.number}`)
    } catch (e) { setError(e.message) }
    setBusy(false)
  }

  return (
    <section className="page checkout">
      <div>
        <h1 className="h2">Checkout</h1>
        <h3>1. Delivery address</h3>
        <div className="choices">
          {addresses.map((a) => (
            <label key={a.id} className={`choice ${a.id === addressId ? 'on' : ''}`}>
              <input type="radio" name="addr" checked={a.id === addressId} onChange={() => setAddressId(a.id)} />
              <span className="pre">{a.text}</span>
            </label>
          ))}
        </div>
        <details open={!addresses.length}><summary>Add a new address</summary>
          <AddressForm onSaved={(a) => { setAddresses([a, ...addresses]); setAddressId(a.id) }} />
        </details>
        <h3>2. Payment</h3>
        <div className="choices">
          <label className={`choice ${method === 'razorpay' ? 'on' : ''} ${site.payments_enabled ? '' : 'disabled'}`}>
            <input type="radio" name="pay" disabled={!site.payments_enabled} checked={method === 'razorpay'} onChange={() => setMethod('razorpay')} />
            <span><b>Pay online</b> – cards, UPI, net banking (Razorpay){!site.payments_enabled && <small className="muted"><br />Not set up yet: add Razorpay test keys in backend/.env</small>}</span>
          </label>
          <label className={`choice ${method === 'cod' ? 'on' : ''}`}>
            <input type="radio" name="pay" checked={method === 'cod'} onChange={() => setMethod('cod')} />
            <span><b>Cash on delivery</b></span>
          </label>
        </div>
      </div>
      <aside className="panel sticky">
        <h3>Summary</h3>
        {cart.items.map((i) => <p key={i.item_id} className="small">{i.qty} × {i.name} ({i.color})</p>)}
        <Summary cart={cart} />
        {error && <p className="warn">{error}</p>}
        <button className="btn full" disabled={busy || !addressId} onClick={place}>{busy ? 'Placing order…' : method === 'cod' ? 'Place order' : 'Pay securely'}</button>
        {!addressId && <p className="small muted">Add a delivery address to continue.</p>}
      </aside>
    </section>
  )
}
