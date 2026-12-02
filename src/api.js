const cookie = (name) => document.cookie.split('; ').find((c) => c.startsWith(name + '='))?.split('=')[1]

function errorText(d) {
  if (!d) return ''
  if (typeof d === 'string') return d
  if (Array.isArray(d)) return d.map(errorText).join(' ')
  if (d.detail) return errorText(d.detail)
  return Object.entries(d).map(([k, v]) => (k === 'non_field_errors' ? '' : `${k.replace(/_/g, ' ')}: `) + errorText(v)).join(' ')
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const opts = { method, credentials: 'same-origin', headers: {} }
  if (method !== 'GET') opts.headers['X-CSRFToken'] = decodeURIComponent(cookie('csrftoken') || '')
  if (form) opts.body = form
  else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json'
    opts.body = JSON.stringify(body)
  }
  let res
  try {
    res = await fetch('/api' + path, opts)
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?')
  }
  if (res.status === 204) return null
  let data
  let broken = false
  try { data = await res.json() } catch { data = {}; broken = true }
  // a good status with an unreadable body (cut off, or an HTML page) is a failure, never an empty answer
  if (broken && res.ok) throw new Error('The server sent an unreadable answer. Please try again.')
  if (!res.ok) throw Object.assign(new Error(errorText(data) || 'Something went wrong. Please try again.'), { status: res.status, data })
  return data
}

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
export const date = (iso) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
export const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function loadRazorpay() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve()
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.onload = resolve
    s.onerror = () => reject(new Error('Could not load Razorpay. Check your internet connection.'))
    document.body.appendChild(s)
  })
}

export async function payOnline(payment, brand) {
  await loadRazorpay()
  return new Promise((resolve, reject) => {
    const rz = new window.Razorpay({
      key: payment.key, amount: payment.amount, currency: payment.currency, name: brand,
      order_id: payment.razorpay_order_id, prefill: payment.prefill, theme: { color: '#10231f' },
      handler: (resp) => api('/payments/verify', { method: 'POST', body: { order_number: payment.order_number, ...resp } }).then(resolve, reject),
      modal: { ondismiss: () => reject(new Error('Payment was not completed. The order is saved in My Orders as payment pending.')) },
    })
    rz.open()
  })
}
