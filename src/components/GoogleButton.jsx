// "Continue with Google" using Google Identity Services. Its script is loaded only when this button is shown.
import { useEffect, useRef, useState } from 'react'

const SRC = 'https://accounts.google.com/gsi/client'
const CANCELLED = 'Google sign-in was not completed. Try again, or use your email and password.'
const FAILED = 'Google sign-in is not available. Check your internet connection and reload the page, or use your email and password.'

let loading
function loadGoogle() {
  loading ||= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SRC
    s.async = true
    s.onload = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error(FAILED)))
    s.onerror = () => reject(new Error(FAILED))
    document.head.appendChild(s)
  }).catch((e) => { loading = null; document.querySelector(`script[src="${SRC}"]`)?.remove(); throw e })
  return loading
}

// Google may only be set up once per visit, so it calls whichever button is on screen now
let receive = () => {}
let readyFor

export default function GoogleButton({ clientId, busy, onStart, onCredential }) {
  const slot = useRef()
  const watch = useRef()
  const latest = useRef({})
  latest.current = { onStart, onCredential }
  const [message, setMessage] = useState('')

  useEffect(() => {
    let gone = false
    const stop = () => clearInterval(watch.current)
    // Google does not report a closed window, so we notice that the visitor came back without a result
    const wait = () => {
      stop()
      setMessage('')
      latest.current.onStart()
      let left = false
      let back = 0
      watch.current = setInterval(() => {
        if (!document.hasFocus()) { left = true; back = 0 } else if (left && ++back >= 4) { stop(); setMessage(CANCELLED) }
      }, 500)
    }
    receive = (response) => {
      stop()
      if (!response?.credential) return setMessage(CANCELLED)
      setMessage('')
      latest.current.onCredential(response.credential)
    }
    loadGoogle().then((google) => {
      if (gone) return
      if (readyFor !== clientId) {
        google.initialize({ client_id: clientId, callback: (response) => receive(response) })
        readyFor = clientId
      }
      slot.current.replaceChildren()
      google.renderButton(slot.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center',
        locale: 'en', width: Math.min(slot.current.clientWidth, 400), click_listener: wait })
    }).catch((e) => { if (!gone) setMessage(e.message) })
    return () => { gone = true; stop(); receive = () => {} }
  }, [clientId])

  return (
    <div className="google">
      <div className="or">or</div>
      <div className="google-slot" ref={slot} />
      {busy && <p className="small muted" role="status">Please wait…</p>}
      {message && <p className="small warn" role="alert">{message}</p>}
    </div>
  )
}
