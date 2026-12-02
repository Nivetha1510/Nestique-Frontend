import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api, date, inr } from '../api'
import { Timeline } from '../components/ui'
import { useStore } from '../store'

const STATUSES = ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled']

function Detail({ o, onSaved }) {
  const { notify } = useStore()
  const [f, setF] = useState({ status: o.status, courier: o.courier, tracking_number: o.tracking_number, location: '', note: '' })
  const [busy, setBusy] = useState(false)
  const save = async (e) => {
    e.preventDefault()
    if (f.status === 'cancelled' && o.status !== 'cancelled' && !window.confirm('Cancel this order? Stock will be returned and it cannot be reopened.')) return
    setBusy(true)
    try { onSaved(await api(`/admin/orders-list/${o.number}`, { method: 'PATCH', body: f })); setF((x) => ({ ...x, note: '', location: '' })); notify('Order updated, customer emailed') } catch (err) { notify(err.message, 'error') }
    setBusy(false)
  }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <div className="panel order-detail">
      <h3>{o.number} <span className={`status ${o.status}`}>{o.status_label}</span></h3>
      <div className="two">
        <div>
          <p><b>{o.name}</b> · {o.email} · {o.phone}</p>
          <p className="small pre">{o.address}</p>
          {o.items.map((i, n) => <p key={n} className="small">{i.qty} × {i.name} ({i.color}) · {inr(i.unit_price * i.qty)}</p>)}
          <p>Total <b>{inr(o.total)}</b> · {o.payment_method === 'cod' ? 'Cash on delivery' : 'Online'} · payment {o.payment_status}</p>
          {o.coupon_code && <p className="small">Coupon {o.coupon_code} (−{inr(o.coupon_discount)})</p>}
        </div>
        <form onSubmit={save} className="form">
          <label>Status<select value={f.status} onChange={set('status')} disabled={o.status === 'cancelled'}>{STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></label>
          <label>Courier<input value={f.courier} onChange={set('courier')} placeholder="e.g. Delhivery" /></label>
          <label>Tracking number<input value={f.tracking_number} onChange={set('tracking_number')} /></label>
          <label>Current location<input value={f.location} onChange={set('location')} placeholder="e.g. Coimbatore hub" /></label>
          <label>Note for customer<input value={f.note} onChange={set('note')} placeholder="e.g. Left the warehouse" /></label>
          <button className="btn small" disabled={busy || o.status === 'cancelled'}>Save tracking update</button>
        </form>
      </div>
      <h4>Tracking history</h4>
      <Timeline events={o.events} />
    </div>
  )
}

export default function Orders() {
  const [params] = useSearchParams()
  const [rows, setRows] = useState(null)
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(params.get('open'))
  const load = useCallback(() => api(`/admin/orders-list?status=${status}&q=${encodeURIComponent(q)}`).then(setRows), [status, q])
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [load])
  const current = rows?.find((o) => o.number === open)
  return (
    <div>
      <h2>Orders & tracking</h2>
      <div className="filters">
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search number, name, email" />
      </div>
      {current && <Detail key={current.number + current.events.length} o={current} onSaved={(o) => setRows(rows.map((r) => (r.number === o.number ? o : r)))} />}
      {!rows ? <div className="loader" /> : (
        <div className="scroll"><table>
          <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.number} className={o.number === open ? 'sel' : ''} onClick={() => { setOpen(o.number); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
                <td><button className="linkish">{o.number}</button></td><td>{o.name}</td><td>{date(o.created)}</td><td>{inr(o.total)}</td>
                <td>{o.payment_method === 'cod' ? 'COD' : 'Online'} · {o.payment_status}</td><td><span className={`status ${o.status}`}>{o.status_label}</span></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="muted">No orders found.</td></tr>}
          </tbody>
        </table></div>
      )}
    </div>
  )
}
