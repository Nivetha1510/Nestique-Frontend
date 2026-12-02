// Review form on a delivered order. One review per product; shown on the site after an admin approves it.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'

function ReviewForm({ number, productId, onSent }) {
  const [state, setState] = useState({ busy: false, error: '' })
  const send = async (e) => {
    e.preventDefault()
    setState({ busy: true, error: '' })
    const f = Object.fromEntries(new FormData(e.target))
    try {
      await api(`/orders/mine/${number}/review`, { method: 'POST', body: { product_id: productId, rating: Number(f.rating), quote: f.quote } })
      onSent(productId)
    } catch (err) { setState({ busy: false, error: err.message }) }
  }
  return (
    <form className="form" onSubmit={send}>
      <label>Rating
        <select name="rating" defaultValue="" required>
          <option value="" disabled>Choose…</option>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n} of 5)</option>)}
        </select>
      </label>
      <label>Your review<textarea name="quote" rows={3} minLength={10} maxLength={500} required /></label>
      <p className="small muted">Your first name, last initial and city appear with the review.</p>
      {state.error && <p className="warn small">{state.error}</p>}
      <button className="btn small" disabled={state.busy}>{state.busy ? 'Sending…' : 'Send review'}</button>
    </form>
  )
}

export default function Reviews({ order }) {
  const [sent, setSent] = useState({})
  if (order.status !== 'delivered') return null
  // the same product bought in two colours is reviewed once
  const items = [...new Map(order.items.filter((i) => i.product_id).map((i) => [i.product_id, i])).values()]
  const done = { ...order.reviews, ...sent }
  if (!items.length) return null
  return (
    <div className="reviews">
      <h3>Review your items</h3>
      {items.map((i) => (
        <div key={i.product_id} className="panel">
          <b>{i.slug ? <Link to={`/product/${i.slug}`}>{i.name}</Link> : i.name}</b>
          {done[i.product_id]
            ? <p className="ok small">{done[i.product_id] === 'published' ? 'Your review is published. Thank you!' : 'Thank you! Your review will appear once it is approved.'}</p>
            : <details><summary>Write a review</summary><ReviewForm number={order.number} productId={i.product_id} onSent={(id) => setSent((s) => ({ ...s, [id]: 'pending' }))} /></details>}
        </div>
      ))}
    </div>
  )
}
