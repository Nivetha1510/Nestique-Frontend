import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { api, inr } from '../api'
import Thumb from '../three/Thumb'
import { useStore } from '../store'

export function Summary({ cart }) {
  return (
    <dl className="summary">
      <dt>Subtotal</dt><dd>{inr(cart.subtotal)}</dd>
      {cart.offer_discount > 0 && <><dt>Offer savings</dt><dd className="ok">−{inr(cart.offer_discount)}</dd></>}
      {cart.coupon_discount > 0 && <><dt>Coupon {cart.coupon_code}</dt><dd className="ok">−{inr(cart.coupon_discount)}</dd></>}
      <dt>GST ({cart.tax_percent}%)</dt><dd>{inr(cart.tax)}</dd>
      <dt>Delivery</dt><dd>{cart.shipping ? inr(cart.shipping) : 'Free'}</dd>
      <dt className="total">Total</dt><dd className="total">{inr(cart.total)}</dd>
    </dl>
  )
}

export default function Cart() {
  const { cart, setCart, notify } = useStore()
  const [code, setCode] = useState('')
  const go = useNavigate()
  const call = async (path, opts) => { try { setCart(await api(path, opts)) } catch (e) { notify(e.message, 'error') } }
  if (!cart) return <section className="page center"><div className="loader" /></section>
  if (!cart.items?.length) return (
    <section className="page center empty"><h1 className="h2">Your cart is <em>empty.</em></h1><p className="muted">Find something you love, or ask our stylist for ideas.</p><Link className="btn" to="/shop">Browse the collection</Link></section>
  )
  const short = cart.free_shipping_over - (cart.subtotal - cart.offer_discount - cart.coupon_discount)
  return (
    <section className="page checkout">
      <div>
        <h1 className="h2">Your <em>cart</em></h1>
        {short > 0 && <p className="note">Add {inr(short)} more for free delivery.</p>}
        <AnimatePresence initial={false}>
          {cart.items.map((i) => (
            <motion.div key={i.item_id} className="row" layout exit={{ opacity: 0, x: -40 }}>
              {i.image ? <img className="thumb photo" src={i.image} alt={i.name} /> : <Thumb shape={i.shape} color={i.color} alt={i.name} />}
              <div><Link to={`/product/${i.slug}`}><b>{i.name}</b></Link><p className="muted small">{i.color} · {inr(i.unit_price)} each{i.offer_percent > 0 && ` (${i.offer_percent}% off)`}</p>
                <button className="linkish small" onClick={() => call(`/cart/items/${i.item_id}`, { method: 'DELETE' })}>Remove</button></div>
              <div className="qty">
                <button aria-label="Less" onClick={() => call(`/cart/items/${i.item_id}`, { method: 'PATCH', body: { qty: i.qty - 1 } })}>−</button>
                <span>{i.qty}</span>
                <button aria-label="More" disabled={i.qty >= i.stock} onClick={() => call(`/cart/items/${i.item_id}`, { method: 'PATCH', body: { qty: i.qty + 1 } })}>+</button>
              </div>
              <b>{inr(i.line_total)}</b>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <aside className="panel sticky">
        <h3>Order summary</h3>
        {cart.coupon_code ? (
          <p className="ok small">{cart.coupon_code} applied · <button className="linkish small" onClick={() => call('/cart/coupon', { method: 'DELETE' })}>remove</button></p>
        ) : (
          <form className="coupon" onSubmit={(e) => { e.preventDefault(); call('/cart/coupon', { method: 'POST', body: { code } }) }}>
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Coupon code" aria-label="Coupon code" />
            <button className="btn small">Apply</button>
          </form>
        )}
        <Summary cart={cart} />
        <button className="btn full" onClick={() => go('/checkout')}>Checkout</button>
      </aside>
    </section>
  )
}
