import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, date, inr } from '../api'

function Bars({ rows, value, label }) {
  const max = Math.max(1, ...rows.map((r) => r[value]))
  return rows.length ? rows.map((r) => (
    <div key={r.name} className="bar"><span>{r.name}</span><i style={{ width: `${(r[value] / max) * 55}%` }} /><b>{r[value]} {label}</b></div>
  )) : <p className="muted small">No data yet.</p>
}

export default function Dashboard() {
  const [s, setS] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api('/admin/stats').then(setS).catch((e) => setError(e.message)) }, [])
  if (error) return <p className="warn">{error}</p>
  if (!s) return <div className="loader" />
  return (
    <div>
      <h2>Dashboard</h2>
      <div className="stats">
        <div className="panel"><small>Orders (not cancelled)</small><h3>{s.orders}</h3></div>
        <div className="panel"><small>Order value</small><h3>{inr(s.revenue)}</h3></div>
        <div className="panel"><small>Paid online</small><h3>{inr(s.paid_revenue)}</h3></div>
        <div className="panel"><small>New messages</small><h3>{s.messages_open}</h3></div>
      </div>
      <div className="two">
        <div className="panel"><h3>Units sold per product</h3><Bars rows={s.units_sold} value="units" label="sold" /></div>
        <div className="panel"><h3>In customers' carts</h3><p className="muted small">How many carts hold each product right now</p><Bars rows={s.in_carts} value="carts" label="carts" /></div>
      </div>
      <div className="two">
        <div className="panel"><h3>Orders by status</h3>
          {Object.entries(s.by_status).map(([k, v]) => <p key={k}><span className={`status ${k}`}>{k.replace(/_/g, ' ')}</span> {v}</p>)}
          {!Object.keys(s.by_status).length && <p className="muted small">No orders yet.</p>}
        </div>
        <div className="panel"><h3>Low stock (5 or fewer)</h3>
          {s.low_stock.length ? s.low_stock.map((p) => <p key={p.id} className="warn">{p.name}: {p.stock}</p>) : <p className="muted small">All good.</p>}
        </div>
      </div>
      <div className="panel"><h3>Recent orders</h3>
        {s.recent.map((o) => <Link key={o.number} className="order-row" to={`/admin/orders?open=${o.number}`}><span><b>{o.number}</b><small>{date(o.created)}</small></span><span className={`status ${o.status}`}>{o.status_label}</span><b>{inr(o.total)}</b></Link>)}
        {!s.recent.length && <p className="muted small">No orders yet.</p>}
      </div>
    </div>
  )
}
