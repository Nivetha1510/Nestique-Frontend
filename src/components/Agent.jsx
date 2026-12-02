import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { api, inr, payOnline } from '../api'
import { useStore } from '../store'

// shrinks a photo in the browser first: faster to send and to analyse, and a phone photo is often huge
function shrink(file, max = 1280) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * k)
      canvas.height = Math.round(img.height * k)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      canvas.toBlob((blob) => (blob ? resolve({ blob, preview: canvas.toDataURL('image/jpeg', 0.5) }) : reject(new Error('x'))), 'image/jpeg', 0.85)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Please choose a JPG, PNG or WebP photo.')) }
    img.src = url
  })
}

const IDEAS = ['What offers do you have?', 'Suggest a sofa under ₹35,000', 'How long is delivery?', 'Where is my order?']

// turns "/product/slug" and "/account/orders/NUMBER" in a reply into links
function Linked({ text }) {
  return text.split(/(\/(?:product|account\/orders)\/[\w-]+)/).map((part, i) => (i % 2 ? <Link key={i} to={part}>{part.startsWith('/product') ? 'View product' : 'View order'}</Link> : part))
}

export default function Agent() {
  const { site, user, loadCart, loadCatalog, notify } = useStore()
  const s = site?.settings || {}
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [log, setLog] = useState([])
  const end = useRef()
  const file = useRef()
  const [analysing, setAnalysing] = useState(false)
  const go = useNavigate()
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [log, open, busy])

  async function send(message) {
    if (!message.trim() || busy) return
    setText('')
    setBusy(true)
    setLog((l) => [...l, { me: message }])
    try {
      const data = await api('/agent/chat', { method: 'POST', body: { message } })
      setLog((l) => [...l, data])
    } catch (e) {
      setLog((l) => [...l, { reply: e.message, mode: 'error' }])
    }
    setBusy(false)
  }

  async function sendPhoto(e) {
    const chosen = e.target.files?.[0]
    e.target.value = ''
    if (!chosen || busy) return
    if (!/^image\/(jpeg|png|webp)$/.test(chosen.type)) return notify('Please choose a JPG, PNG or WebP photo.', 'error')
    setBusy(true)
    setAnalysing(true)
    try {
      const { blob, preview } = await shrink(chosen)
      setLog((l) => [...l, { me: 'Here is a photo of my room', preview }])
      const form = new FormData()
      form.append('image', blob, 'room.jpg')
      const data = await api('/agent/photo', { method: 'POST', form })
      setLog((l) => [...l, data])
    } catch (err) {
      setLog((l) => [...l, { reply: err.message, mode: 'error' }])
    }
    setAnalysing(false)
    setBusy(false)
  }

  async function decide(action, decision) {
    const mark = (status, extra = {}) => setLog((l) => l.map((m) => ({
      ...m, actions: m.actions?.map((a) => (a.id === action.id ? { ...a, status, ...extra } : a)),
    })))
    try {
      const res = await api(`/agent/actions/${action.id}/${decision}`, { method: 'POST' })
      if (decision === 'cancel') return mark('cancelled')
      await loadCart()
      if (res.order) {
        mark('done', { order: res.order.number })
        loadCatalog()
        if (res.payment) {
          try {
            await payOnline(res.payment, s.brand)
            notify('Payment received. Thank you!')
          } catch (e) { notify(e.message, 'error') }
        }
        go(`/account/orders/${res.order.number}`)
      } else {
        mark('done')
        notify(res.message || 'Done')
      }
    } catch (e) { notify(e.message, 'error') }
  }

  return (
    <>
      <motion.button className="agent-btn" onClick={() => setOpen(!open)} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
        aria-expanded={open}>{open ? 'Close' : `✦ Ask ${s.agent_name || 'Nest'}`}</motion.button>
      <AnimatePresence>
        {open && (
          <motion.aside className="agent" role="dialog" aria-label="Shopping assistant"
            initial={{ opacity: 0, y: 30, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 30 }}>
            <header><b>{s.agent_name || 'Nest'}</b><small>{s.brand} stylist</small></header>
            <div className="agent-log" aria-live="polite">
              <div className="bot">{s.agent_greeting}</div>
              {log.map((m, i) => m.me ? <div key={i} className="me">{m.preview && <img src={m.preview} alt="Your room photo" className="me-photo" />}{m.me}</div> : (
                <div key={i} className="bot">
                  <p className="pre"><Linked text={m.reply} /></p>
                  {m.actions?.map((a) => (
                    <div key={a.id} className="action">
                      <b>{a.kind === 'place_order' ? 'Place this order?' : 'Add to cart?'}</b>
                      {a.payload.items.map((it) => <p key={it.product_id + it.color}>{it.qty} × {it.name} ({it.color}) · {inr(it.unit_price * it.qty)}</p>)}
                      {a.kind === 'place_order' && <p className="small pre">{a.payload.address}{'\n'}Payment: {a.payload.payment_method === 'cod' ? 'Cash on delivery' : 'Online (Razorpay)'}{'\n'}GST and delivery are added at confirmation.</p>}
                      {a.status === 'pending' ? (
                        <div className="row-btns">
                          <button className="btn small" onClick={() => decide(a, 'confirm')}>Confirm</button>
                          <button className="linkish" onClick={() => decide(a, 'cancel')}>Cancel</button>
                        </div>
                      ) : <p className="small">{a.status === 'done' ? (a.order ? <>Order <Link to={`/account/orders/${a.order}`}>{a.order}</Link> placed ✓</> : 'Done ✓') : 'Cancelled'}</p>}
                    </div>
                  ))}
                  {m.chips?.length > 0 && (
                    <div className="chips">{m.chips.map((q) => <button key={q} type="button" onClick={() => send(q)} disabled={busy}>{q}</button>)}</div>
                  )}
                  {m.mode === 'offline' && m.note && <small className="muted">{m.note}</small>}
                </div>
              ))}
              {busy && (analysing
                ? <div className="bot" role="status">Analysing your room, this can take up to a minute<span className="typing"><span /><span /><span /></span></div>
                : <div className="bot typing"><span /><span /><span /></div>)}
              <div ref={end} />
            </div>
            {!user && <p className="small muted center">Log in to ask about your orders or to order through chat.</p>}
            <div className="ideas">{IDEAS.map((q) => <button key={q} onClick={() => send(q)}>{q}</button>)}</div>
            <form onSubmit={(e) => { e.preventDefault(); send(text) }}>
              <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={sendPhoto} />
              <button type="button" className="attach" onClick={() => file.current.click()} disabled={busy}
                aria-label="Upload a photo of your room" title="Upload a photo of your room">📷</button>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about products, offers, delivery…" maxLength={800} aria-label="Message" />
              <button className="btn small" disabled={busy}>Send</button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  )
}
