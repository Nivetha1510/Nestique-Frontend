import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { api, inr } from '../api'
import { Viewer } from '../three/Three'
import { useModel } from '../three/useModel'
import { COLORS } from '../three/shapes'
import { Price, ProductCard } from '../components/ui'
import { useStore } from '../store'

export default function Product() {
  const { slug } = useParams()
  const { products, addToCart, site } = useStore()
  const [p, setP] = useState(null)
  const [error, setError] = useState('')
  const [color, setColor] = useState('')
  const [qty, setQty] = useState(1)
  const [view, setView] = useState('3d')
  const [photo, setPhoto] = useState(0)
  useEffect(() => {
    setP(null); setError(''); setQty(1); setView('3d'); setPhoto(0)
    api(`/products/${slug}`).then((d) => {
      setP(d); setColor(d.colors?.[0] ?? ''); setView(d.images?.length ? 'photo' : '3d'); document.title = `${d.name} – NESTIQUE`
    }).catch((e) => setError(e.message))
  }, [slug])
  const model = useModel(p?.slug === slug ? p.model_url : '')
  if (error) return <section className="page center"><p>{error}</p><Link className="btn" to="/shop">Back to shop</Link></section>
  // while the next product loads, the previous one is still in state
  if (!p || p.slug !== slug) return <section className="page center"><div className="loader" /></section>
  const related = (products ?? []).filter((x) => x.category_slug === p.category_slug && x.id !== p.id).slice(0, 4)
  const s = site?.settings
  const builtIn = model.status === 'none' || model.status === 'failed'
  // a model without any upholstery cannot show colours, so it gets no swatches
  const swatches = builtIn || model.fabric > 0
  return (
    <section className="page">
      <p className="crumbs"><Link to="/shop">Shop</Link> / <Link to={`/shop?category=${p.category_slug}`}>{p.category}</Link> / {p.name}</p>
      <div className="product">
        <div>
          <div className="viewer">
            {p.images?.length > 0 && (
              <div className="view-tabs">
                <button className={view === 'photo' ? 'on' : ''} onClick={() => setView('photo')}>Photos</button>
                <button className={view === '3d' ? 'on' : ''} onClick={() => setView('3d')}>3D view</button>
              </div>
            )}
            <AnimatePresence mode="wait">
              {view === '3d' ? (
                <motion.div key="3d" className="fill" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <Viewer shape={p.shape} color={color} model={model} spin={false} />
                  <small className="hint">Drag to rotate · scroll or pinch to zoom</small>
                </motion.div>
              ) : (
                <motion.div key="photo" className="fill photos" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <img src={p.images[photo].url} alt={p.images[photo].alt} />
                  <div className="strip">{(p.images ?? []).map((im, i) => <button key={im.url} className={i === photo ? 'on' : ''} onClick={() => setPhoto(i)}><img src={im.url} alt="" /></button>)}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {view === '3d' && builtIn && s?.preview_note && <p className="viewer-note muted small center">{s.preview_note}</p>}
        </div>
        <div className="buy">
          <p className="kicker">{p.category}{p.room && ` · ${p.room}`}</p>
          <h1 className="h2">{p.name}</h1>
          <div className="big-price"><Price p={p} />{p.offer_percent > 0 && <span className="badge static">{p.offer_percent}% off</span>}</div>
          <p>{p.description}</p>
          {swatches && (
            <>
              <p className="label">Colour: <b>{color}</b></p>
              <div className="swatches">
                {(p.colors ?? []).map((c) => (
                  <motion.button key={c} whileTap={{ scale: 0.9 }} title={c} aria-label={c} aria-pressed={c === color}
                    className={c === color ? 'on' : ''} style={{ background: COLORS[c] || c }} onClick={() => setColor(c)} />
                ))}
              </div>
            </>
          )}
          <div className="qty-row">
            <div className="qty" aria-label="Quantity">
              <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Less">−</button><span>{qty}</span>
              <button onClick={() => setQty(Math.min(p.stock || 1, 20, qty + 1))} aria-label="More">+</button>
            </div>
            <button className="btn" disabled={!p.stock} onClick={() => addToCart(p.id, color, qty)}>{p.stock ? 'Add to cart' : 'Out of stock'}</button>
          </div>
          <p className={p.stock <= 5 ? 'warn small' : 'muted small'}>{p.stock ? (p.stock <= 5 ? `Only ${p.stock} left` : 'In stock') : 'Out of stock'}</p>
          {s && <ul className="perks"><li>Free delivery above {inr(s.free_shipping_over)}</li><li>GST {s.tax_percent}% added at checkout</li><li>Ask {s.agent_name} if you have questions</li></ul>}
        </div>
      </div>
      {related.length > 0 && <><h2 className="h3 spaced">You may also like</h2><div className="grid">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div></>}
    </section>
  )
}
