import { useRef, useState } from 'react'
import { api } from '../api'
import { useStore } from '../store'
import { COLORS, SHAPES } from '../three/shapes'

const LABELS = { video_start: 'Starts at (seconds)', otp_for_google: 'Ask for an email code after Google sign-in' }
export const human = (k) => LABELS[k] || k.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase())
const IMAGE_KEY = /(image|photo|poster|cover|logo|_url$|^url$)/i
const LONG_KEY = /^(text|body|quote|note|shop_note|content|description|products|address|footer_about|message|excerpt)$/i
const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v)
// PostgreSQL stores JSON keys in its own order, so show fields in a sensible order instead
const ORDER = ['name', 'label', 'kicker', 'title', 'accent', 'text', 'body', 'quote', 'note', 'hint', 'hours', 'button', 'success',
  'source', 'category', 'video', 'poster', 'default_style', 'empty_image', 'video_start',
  'cta_label', 'cta_link', 'image', 'image_source', 'shape', 'color', 'wall', 'floor', 'art', 'products', 'limit',
  'slides', 'styles', 'layers', 'items', 'shop_title', 'shop_note']
const rank = (k) => { const i = ORDER.indexOf(k); return i < 0 ? 99 : i }

export function ImageField({ value, onChange, accept = 'image/*' }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const input = useRef()
  const isModel = accept.includes('glb')
  const isVideo = accept.includes('mp4')
  const upload = async (file) => {
    if (!file) return
    // the server checks this too; checking here avoids a long upload that would be refused
    const limit = isModel || isVideo ? 25 : 8
    if (file.size > limit * 1024 * 1024) {
      setError(`File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). The limit for ${isVideo ? 'videos' : isModel ? '3D models' : 'images'} is ${limit} MB.`)
      return
    }
    setBusy(true); setError('')
    const form = new FormData()
    form.append('file', file)
    try { onChange((await api('/admin/upload', { method: 'POST', form })).url) } catch (e) { setError(e.message) }
    setBusy(false)
  }
  return (
    <div className="image-field">
      {value && !isModel && (isVideo ? <video src={value} muted controls preload="metadata" /> : <img src={value} alt="" />)}
      <div>
        <input value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={isModel ? '/media/… .glb' : isVideo ? 'MP4 URL or upload (up to 25 MB)' : 'Image URL or upload'} />
        <div className="row-btns">
          <button type="button" className="btn small ghost" disabled={busy} onClick={() => input.current.click()}>{busy ? 'Uploading…' : 'Upload'}</button>
          {value && <button type="button" className="linkish small" onClick={() => onChange('')}>Remove</button>}
        </div>
        <input ref={input} type="file" accept={accept} hidden onChange={(e) => { upload(e.target.files[0]); e.target.value = '' }} />
        {error && <p className="warn small">{error}</p>}
      </div>
    </div>
  )
}

export const blank = (v) => Array.isArray(v) ? [] : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)]))
  : typeof v === 'number' ? 0 : typeof v === 'boolean' ? false : ''

function ListEditor({ k, value, onChange }) {
  if (value.length && typeof value[0] !== 'object') {
    return <textarea rows={3} value={value.join('\n')} onChange={(e) => onChange(e.target.value.split('\n'))} aria-label={human(k)} />
  }
  const move = (i, d) => { const n = [...value]; [n[i], n[i + d]] = [n[i + d], n[i]]; onChange(n) }
  return (
    <div className="list-ed">
      {value.map((item, i) => (
        <fieldset key={i}>
          <legend>{human(k).replace(/s$/, '')} {i + 1}
            <span className="row-btns">
              <button type="button" disabled={!i} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
              <button type="button" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
              <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove">✕</button>
            </span>
          </legend>
          <JsonEditor value={item} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} />
        </fieldset>
      ))}
      <button type="button" className="btn small ghost" onClick={() => onChange([...value, value.length ? blank(value[0]) : { title: '', text: '' }])}>+ Add</button>
    </div>
  )
}

const SOURCES = [['new', 'Newest products'], ['category', 'One category'], ['featured', 'Featured products']]

function CategorySelect({ value, onChange, ...props }) {
  const { categories } = useStore()
  return (
    <select value={value || ''} onChange={(e) => onChange(e.target.value)} {...props}>
      <option value="">— choose a category —</option>
      {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
    </select>
  )
}

function Value({ k, v, onChange }) {
  const a = { 'aria-label': human(k) }
  // a time in the video: decimals allowed, and it may be left blank
  if (k === 'video_start') {
    return <input type="number" min="0" step="0.1" value={v ?? ''} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} {...a} />
  }
  if (k === 'source') {
    return <select value={v || 'new'} onChange={(e) => onChange(e.target.value)} {...a}>{SOURCES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
  }
  if (k === 'category') return <CategorySelect value={v} onChange={onChange} {...a} />
  if (typeof v === 'boolean') return <input type="checkbox" checked={v} onChange={(e) => onChange(e.target.checked)} {...a} />
  if (typeof v === 'number') return <input type="number" value={v} onChange={(e) => onChange(Number(e.target.value))} {...a} />
  if (Array.isArray(v)) return <ListEditor k={k} value={v} onChange={onChange} />
  if (v && typeof v === 'object') return <div className="nested"><JsonEditor value={v} onChange={onChange} /></div>
  if (k === 'shape') return <select value={v} onChange={(e) => onChange(e.target.value)} {...a}>{Object.keys(SHAPES).map((s) => <option key={s}>{s}</option>)}</select>
  if (k === 'color' && !isHex(v)) return <select value={v} onChange={(e) => onChange(e.target.value)} {...a}>{Object.keys(COLORS).map((c) => <option key={c}>{c}</option>)}</select>
  if (k === 'video') return <ImageField value={v} onChange={onChange} accept="video/mp4" />
  if (IMAGE_KEY.test(k) && !/source/i.test(k)) return <ImageField value={v} onChange={onChange} />
  if (isHex(v)) return <div className="row-btns"><input type="color" value={v} onChange={(e) => onChange(e.target.value)} /><input value={v} onChange={(e) => onChange(e.target.value)} /></div>
  if (LONG_KEY.test(k) || (v || '').length > 80) return <textarea rows={k === 'body' ? 10 : 3} value={v || ''} onChange={(e) => onChange(e.target.value)} {...a} />
  return <input value={v ?? ''} onChange={(e) => onChange(e.target.value)} {...a} />
}

export function JsonEditor({ value, onChange }) {
  if (!value || typeof value !== 'object') return null
  return (
    <div className="json-ed">
      {Object.entries(value).sort(([a], [b]) => rank(a) - rank(b)).map(([k, v]) => (
        <label key={k} className={Array.isArray(v) || (v && typeof v === 'object') ? 'wide' : ''}>
          <span>{human(k)}</span>
          <Value k={k} v={v} onChange={(nv) => onChange({ ...value, [k]: nv })} />
        </label>
      ))}
    </div>
  )
}

const toLocal = (iso) => (iso ? iso.slice(0, 16) : '')

export function Field({ f, value, onChange, options }) {
  const set = (v) => onChange(f.key, v)
  switch (f.type) {
    case 'textarea': return <textarea rows={f.rows || 4} value={value ?? ''} onChange={(e) => set(e.target.value)} />
    case 'number': return <input type="number" min={f.min ?? 0} value={value ?? 0} onChange={(e) => set(e.target.value === '' ? '' : Number(e.target.value))} />
    case 'checkbox': return <input type="checkbox" checked={!!value} onChange={(e) => set(e.target.checked)} />
    case 'select': return <select value={value ?? ''} onChange={(e) => set(e.target.value)}>{f.options.map((o) => <option key={o} value={o}>{human(o)}</option>)}</select>
    case 'fk': return (
      <select value={value ?? ''} onChange={(e) => set(e.target.value ? Number(e.target.value) : null)}>
        {!f.required && <option value="">— none —</option>}
        {(options || []).map((o) => <option key={o.id} value={o.id}>{o.name || o.title}</option>)}
      </select>
    )
    case 'datetime': return <input type="datetime-local" value={toLocal(value)} onChange={(e) => set(e.target.value || null)} />
    case 'image': return <ImageField value={value} onChange={set} accept={f.accept} />
    case 'tags': return <input value={(value || []).join(', ')} onChange={(e) => set(e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} placeholder="green, beige, grey" />
    case 'json': return <JsonEditor value={value || {}} onChange={set} />
    case 'images': return (
      <div className="list-ed">
        {(value || []).map((img, i) => (
          <fieldset key={i}>
            <legend>Image {i + 1} <button type="button" onClick={() => set(value.filter((_, j) => j !== i))} aria-label="Remove image">✕</button></legend>
            <ImageField value={img.url} onChange={(url) => set(value.map((x, j) => (j === i ? { ...x, url } : x)))} />
            <input placeholder="Alt text (describe the image)" value={img.alt} onChange={(e) => set(value.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))} />
            <input placeholder="Source, e.g. Unsplash photo by …" value={img.source} onChange={(e) => set(value.map((x, j) => (j === i ? { ...x, source: e.target.value } : x)))} />
          </fieldset>
        ))}
        <button type="button" className="btn small ghost" onClick={() => set([...(value || []), { url: '', alt: '', source: '', order: 0 }])}>+ Add image</button>
      </div>
    )
    default: return <input value={value ?? ''} onChange={(e) => set(e.target.value)} required={f.required} />
  }
}
