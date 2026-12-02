import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { JsonEditor, blank, human } from './fields'
import { useStore } from '../store'

const head = { kicker: '', title: '', accent: '' }
export const TEMPLATES = {
  hero: { slides: [{ kicker: '', title: 'New headline', accent: '', text: '', cta_label: 'Shop now', cta_link: '/shop', image: '', image_source: '' }] },
  furnish_room: { ...head, text: '', video: '', poster: '', default_style: 'Classic', empty_image: '', image_source: '', shop_title: 'Shop this look', shop_note: '',
    styles: [{ name: 'Modern', image: '', wall: '#e9e4da', floor: '#b9a184', art: '#26262a', products: 'aria-3-seater-sofa:grey, teak-coffee-table:black' }] },
  story_build: { ...head, video: '', poster: '', image_source: '', layers: Array.from({ length: 4 }, () => ({ name: '', text: '', video_start: '' })) },
  story_layers: { ...head, video: '', poster: '', image_source: '', layers: Array.from({ length: 4 }, () => ({ name: '', text: '', video_start: '' })) },
  featured_products: { ...head, cta_label: 'View all', cta_link: '/shop', limit: 8 },
  categories: { ...head, image_source: '' }, offers: { ...head, note: '' }, product_gallery: { ...head, hint: '', source: 'new', category: '' }, testimonials: { ...head, image: '' },
  features: { ...head, items: [{ title: '', text: '' }] }, blog_latest: { ...head, limit: 3 },
  cta_banner: { title: '', accent: '', text: '', cta_label: '', cta_link: '', image: '' },
  image_text: { ...head, text: '', image: '', image_source: '', cta_label: '', cta_link: '' },
  rich_text: { title: '', body: '' }, contact_info: { ...head, text: '', hours: '' },
  contact_form: { title: 'Send a message', button: 'Send', success: 'Thank you!' },
}

// sections saved before a field existed still get an (empty) input for it
const NEW_FIELDS = ['furnish_room', 'story_build', 'story_layers', 'product_gallery', 'testimonials']
const withFields = (shape, value) => {
  if (Array.isArray(shape)) return Array.isArray(value) ? value.map((v) => withFields(shape[0], v)) : value
  if (!shape || typeof shape !== 'object') return value
  const out = { ...blank(shape), ...value }
  Object.keys(value || {}).forEach((k) => { if (k in shape) out[k] = withFields(shape[k], value[k]) })
  return out
}
const editable = (s) => (NEW_FIELDS.includes(s.kind) ? { ...s, content: withFields(TEMPLATES[s.kind], s.content) } : { ...s })

export default function Content() {
  const { notify } = useStore()
  const [pages, setPages] = useState([])
  const [pageId, setPageId] = useState(null)
  const [sections, setSections] = useState(null)
  const [editing, setEditing] = useState(null)
  const [newKind, setNewKind] = useState('hero')
  useEffect(() => { api('/admin/pages/').then((p) => { setPages(p); setPageId(p[0]?.id) }) }, [])
  const load = useCallback(() => pageId && api(`/admin/sections/?page=${pageId}`).then(setSections), [pageId])
  useEffect(() => { setEditing(null); load() }, [load])

  const save = async (s) => {
    try { await api(`/admin/sections/${s.id}/`, { method: 'PUT', body: s }); notify('Saved – refresh the site to see it'); await load() } catch (e) { notify(e.message, 'error') }
  }
  const move = async (i, d) => {
    const list = [...sections];
    [list[i], list[i + d]] = [list[i + d], list[i]]
    await Promise.all(list.map((s, n) => (s.order !== n ? api(`/admin/sections/${s.id}/`, { method: 'PATCH', body: { order: n } }) : null)))
    load()
  }
  const add = async () => {
    const s = await api('/admin/sections/', { method: 'POST', body: { page: pageId, kind: newKind, label: human(newKind), order: sections.length, visible: true, content: TEMPLATES[newKind] } })
    await load()
    setEditing(s)
  }
  const remove = async (s) => {
    if (!window.confirm(`Delete the "${s.label || s.kind}" section?`)) return
    await api(`/admin/sections/${s.id}/`, { method: 'DELETE' })
    setEditing(null)
    load()
  }
  const page = pages.find((p) => p.id === pageId)
  return (
    <div>
      <h2>Pages & sections</h2>
      <p className="muted small">Edit every heading, text, image and button. Reorder or hide sections. Shop, cart and account pages use the navigation, footer and settings tabs.</p>
      <div className="filters">{pages.map((p) => <button key={p.id} className={p.id === pageId ? 'on' : ''} onClick={() => setPageId(p.id)}>{p.title}</button>)}</div>
      {page && (
        <details className="panel"><summary>Page title & SEO description</summary>
          <form className="form" onSubmit={async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); await api(`/admin/pages/${page.id}/`, { method: 'PATCH', body: f }); notify('Saved') }}>
            <label>Title<input name="title" defaultValue={page.title} /></label>
            <label>Meta description<input name="meta_description" defaultValue={page.meta_description} /></label>
            <button className="btn small">Save</button>
          </form>
        </details>
      )}
      {!sections ? <div className="loader" /> : (
        <div className="sections-list">
          {sections.map((s, i) => (
            <div key={s.id} className={`panel section-row ${s.visible ? '' : 'hidden-sec'}`}>
              <div className="section-bar">
                <span><b>{s.label || human(s.kind)}</b> <small className="muted">{s.kind}</small></span>
                <span className="row-btns">
                  <button disabled={!i} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
                  <button disabled={i === sections.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
                  <label className="small"><input type="checkbox" checked={s.visible} onChange={(e) => save({ ...s, visible: e.target.checked })} /> Visible</label>
                  <button className="linkish" onClick={() => setEditing(editing?.id === s.id ? null : editable(s))}>{editing?.id === s.id ? 'Close' : 'Edit'}</button>
                  <button className="linkish danger" onClick={() => remove(s)}>Delete</button>
                </span>
              </div>
              {editing?.id === s.id && (
                <div className="section-edit">
                  <label>Admin label<input value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} /></label>
                  {s.kind === 'furnish_room' && <p className="note small">Products: write product-slug:colour, separated by commas. Slugs are shown in Products. A video (MP4, up to 25 MB) is shown first: it follows the scroll, and when it ends the style buttons wipe to the style photos. “Default style” is the style the video shows (blank means Classic). Without a video, photos replace the 3D room once the empty room and every style have an image; use pictures taken from the same viewpoint. Image source is for your records and is not shown on the site.</p>}
                  {s.kind === 'product_gallery' && <p className="note small">Source picks the products shown. “Category” is used only when the source is “One category”. Products already in the Featured grid, and repeated photos, are left out.</p>}
                  {s.kind === 'testimonials' && <p className="note small">The cards come from the Testimonials tab. Image is an optional section background, shown under a soft cream layer.</p>}
                  {s.kind === 'story_layers' && <p className="note small">Optional video (MP4, up to 25 MB): it follows the scroll and the captions light up by time. “Starts at” is the second in the video when each caption is highlighted; leave it blank to share the time equally, and check it after changing the video. With no video, the 3D model opens into layers. Image source is for your records and is not shown on the site.</p>}
                  {s.kind === 'story_build' && <p className="note small">A video (MP4, up to 25 MB) replaces the 3D build and follows the scroll. The poster is shown while it loads. “Starts at” is the second in the video when each caption appears; leave it blank to share the time equally, and check it after changing the video. Image source is for your records and is not shown on the site.</p>}
                  <JsonEditor value={editing.content} onChange={(content) => setEditing({ ...editing, content })} />
                  <div className="row-btns"><button className="btn small" onClick={() => save(editing)}>Save section</button><button className="linkish" onClick={() => setEditing(null)}>Cancel</button></div>
                </div>
              )}
            </div>
          ))}
          <div className="panel row-btns">
            <select value={newKind} onChange={(e) => setNewKind(e.target.value)} aria-label="Section type">{Object.keys(TEMPLATES).map((k) => <option key={k} value={k}>{human(k)}</option>)}</select>
            <button className="btn small" onClick={add}>+ Add section</button>
          </div>
        </div>
      )}
    </div>
  )
}
