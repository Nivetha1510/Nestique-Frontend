import { useEffect, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { api, inr } from '../api'
import { useStore } from '../store'
import ErrorBoundary from '../components/ErrorBoundary'
import { SHAPES } from '../three/shapes'
import Crud from './Crud'
import Dashboard from './Dashboard'
import Orders from './Orders'
import Content from './Content'
import { JsonEditor } from './fields'

const yes = (v) => (v ? '✓' : '—')

// a missing or empty value never breaks the form: text becomes "", the social links an object with the three icons
const SOCIAL_KEYS = ['instagram', 'facebook', 'x']
function safeSettings(data) {
  const out = Object.fromEntries(Object.entries(data && typeof data === 'object' ? data : {}).map(([k, v]) => [k, v ?? '']))
  const social = out.social && typeof out.social === 'object' && !Array.isArray(out.social) ? out.social : {}
  out.social = { ...Object.fromEntries(SOCIAL_KEYS.map((k) => [k, ''])), ...Object.fromEntries(Object.entries(social).map(([k, v]) => [k, v ?? ''])) }
  return out
}

function Settings() {
  const { notify, loadSite } = useStore()
  const [s, setS] = useState(null)
  useEffect(() => { api('/admin/settings').then((d) => setS(safeSettings(d))).catch((e) => notify(e.message, 'error')) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (!s) return <div className="loader" />
  const save = async () => {
    try { setS(safeSettings(await api('/admin/settings', { method: 'PUT', body: s }))); await loadSite(); notify('Settings saved') } catch (e) { notify(e.message, 'error') }
  }
  return (
    <div>
      <h2>Site settings</h2>
      <p className="muted small">Brand, logo, announcement bar, footer text and copyright (“{'{year}'}” becomes the current year), social links (Instagram, Facebook, X: leave one empty to hide its icon), contact details, tax, delivery charges, the assistant's name and the email code for Google sign-in (admins are always asked for it).</p>
      <div className="panel"><JsonEditor value={s} onChange={setS} /><button className="btn small" onClick={save}>Save settings</button></div>
    </div>
  )
}

const LINKS = [['', 'Dashboard'], ['orders', 'Orders & tracking'], ['products', 'Products'], ['categories', 'Categories'],
  ['offers', 'Offers'], ['coupons', 'Coupons'], ['content', 'Pages & sections'], ['nav', 'Navigation'], ['footer', 'Footer links'],
  ['testimonials', 'Testimonials'], ['blog', 'Blog'], ['knowledge', 'AI knowledge base'], ['messages', 'Messages'], ['newsletter', 'Subscribers'], ['settings', 'Settings']]

export default function AdminApp() {
  const { user, loadCatalog, loadSite } = useStore()
  const loc = useLocation()
  if (user === undefined) return <section className="page center"><div className="loader" /></section>
  if (!user) return <Navigate to="/login?next=/admin" replace />
  if (!user.is_admin) return <section className="page center"><p>This area is for store admins only.</p></section>
  return (
    <section className="admin">
      <aside className="admin-nav">{LINKS.map(([to, label]) => <NavLink key={to} to={`/admin/${to}`} end>{label}</NavLink>)}</aside>
      <div className="admin-main">
        <ErrorBoundary resetKey={loc.pathname}>
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="content" element={<Content />} />
          <Route path="settings" element={<Settings />} />
          <Route path="products" element={<Crud resource="products" title="Products" onChange={loadCatalog}
            hint="Shape picks the built-in 3D model. Upload a .glb file to use your own model. Images need an alt text and source."
            blank={{ name: '', slug: '', category: null, room: '', description: '', price: 1000, stock: 10, colors: ['brown'], shape: 'chair', model_url: '', featured: false, active: true, images: [] }}
            fields={[{ key: 'name', label: 'Name', required: true }, { key: 'slug', label: 'Slug', help: 'leave empty to create from name' },
              { key: 'category', label: 'Category', type: 'fk', resource: 'categories', required: true }, { key: 'room', label: 'Room' },
              { key: 'price', label: 'Price (₹)', type: 'number', min: 1 }, { key: 'stock', label: 'Stock', type: 'number' },
              { key: 'colors', label: 'Colours', type: 'tags', help: 'comma separated' }, { key: 'shape', label: '3D shape', type: 'select', options: Object.keys(SHAPES) },
              { key: 'featured', label: 'Featured on home', type: 'checkbox' }, { key: 'active', label: 'Visible in shop', type: 'checkbox' },
              { key: 'description', label: 'Description', type: 'textarea' }, { key: 'model_url', label: '3D model (.glb)', type: 'image', accept: '.glb' },
              { key: 'images', label: 'Photos', type: 'images' }]}
            columns={[{ label: 'Name', key: 'name' }, { label: 'Slug', key: 'slug' }, { label: 'Price', render: (r) => inr(r.price) },
              { label: 'Stock', render: (r) => <span className={r.stock <= 5 ? 'warn' : ''}>{r.stock}</span> },
              { label: 'In carts', key: 'in_carts' }, { label: 'Featured', render: (r) => yes(r.featured) }, { label: 'Visible', render: (r) => yes(r.active) }]} />} />
          <Route path="categories" element={<Crud resource="categories" title="Categories" onChange={loadCatalog}
            blank={{ name: '', slug: '', description: '', image_url: '', order: 0, active: true }}
            fields={[{ key: 'name', label: 'Name', required: true }, { key: 'slug', label: 'Slug', help: 'optional' }, { key: 'order', label: 'Order', type: 'number' },
              { key: 'active', label: 'Visible', type: 'checkbox' }, { key: 'description', label: 'Description' }, { key: 'image_url', label: 'Image', type: 'image' }]}
            columns={[{ label: 'Name', key: 'name' }, { label: 'Slug', key: 'slug' }, { label: 'Order', key: 'order' }, { label: 'Visible', render: (r) => yes(r.active) }]} />} />
          <Route path="offers" element={<Crud resource="offers" title="Offers" onChange={loadCatalog}
            hint="Pick a category or a single product. The best offer applies automatically at checkout."
            blank={{ title: '', description: '', percent: 10, product: null, category: null, image_url: '', starts: null, ends: null, active: true }}
            fields={[{ key: 'title', label: 'Title', required: true }, { key: 'percent', label: 'Discount %', type: 'number', min: 1 },
              { key: 'category', label: 'Category', type: 'fk', resource: 'categories' }, { key: 'product', label: 'Or one product', type: 'fk', resource: 'products' },
              { key: 'starts', label: 'Starts', type: 'datetime' }, { key: 'ends', label: 'Ends', type: 'datetime' }, { key: 'active', label: 'Active', type: 'checkbox' },
              { key: 'description', label: 'Description' }, { key: 'image_url', label: 'Banner image', type: 'image' }]}
            columns={[{ label: 'Title', key: 'title' }, { label: '%', key: 'percent' },
              { label: 'Applies to', render: (r, o) => (o.product?.find((x) => x.id === r.product)?.name || o.category?.find((x) => x.id === r.category)?.name || '—') },
              { label: 'Ends', render: (r) => (r.ends ? new Date(r.ends).toLocaleDateString('en-IN') : 'No end') }, { label: 'Active', render: (r) => yes(r.active) }]} />} />
          <Route path="coupons" element={<Crud resource="coupons" title="Coupons"
            blank={{ code: '', description: '', kind: 'percent', value: 10, min_order: 0, max_uses: 0, valid_until: null, active: true }}
            fields={[{ key: 'code', label: 'Code', required: true }, { key: 'kind', label: 'Type', type: 'select', options: ['percent', 'flat'] },
              { key: 'value', label: 'Value (% or ₹)', type: 'number', min: 1 }, { key: 'min_order', label: 'Minimum order (₹)', type: 'number' },
              { key: 'max_uses', label: 'Max uses', type: 'number', help: '0 = unlimited' }, { key: 'valid_until', label: 'Valid until', type: 'datetime' },
              { key: 'active', label: 'Active', type: 'checkbox' }, { key: 'description', label: 'Description' }]}
            columns={[{ label: 'Code', key: 'code' }, { label: 'Discount', render: (r) => (r.kind === 'percent' ? `${r.value}%` : inr(r.value)) },
              { label: 'Min order', render: (r) => inr(r.min_order) }, { label: 'Used', render: (r) => `${r.used}${r.max_uses ? ` / ${r.max_uses}` : ''}` }, { label: 'Active', render: (r) => yes(r.active) }]} />} />
          <Route path="nav" element={<Crud resource="nav" title="Navigation" onChange={loadSite} hint="Links in the top menu. Use /page paths for site pages."
            blank={{ label: '', url: '/', order: 0, visible: true }}
            fields={[{ key: 'label', label: 'Label', required: true }, { key: 'url', label: 'Link', required: true }, { key: 'order', label: 'Order', type: 'number' }, { key: 'visible', label: 'Visible', type: 'checkbox' }]}
            columns={[{ label: 'Label', key: 'label' }, { label: 'Link', key: 'url' }, { label: 'Order', key: 'order' }, { label: 'Visible', render: (r) => yes(r.visible) }]} />} />
          <Route path="footer" element={<Crud resource="footer" title="Footer links" onChange={loadSite} hint="The footer shows the column named Quick Links. Categories are listed automatically; text, social links and contact details are in Settings."
            blank={{ column: 'Help', label: '', url: '/', order: 0, visible: true }}
            fields={[{ key: 'column', label: 'Column', required: true }, { key: 'label', label: 'Label', required: true }, { key: 'url', label: 'Link', required: true },
              { key: 'order', label: 'Order', type: 'number' }, { key: 'visible', label: 'Visible', type: 'checkbox' }]}
            columns={[{ label: 'Column', key: 'column' }, { label: 'Label', key: 'label' }, { label: 'Link', key: 'url' }, { label: 'Visible', render: (r) => yes(r.visible) }]} />} />
          <Route path="testimonials" element={<Crud resource="testimonials" title="Testimonials" onChange={loadSite}
            hint="Customer reviews arrive hidden: press Approve to publish one. Their words cannot be edited. Only publish real reviews as real; untick 'Sample' only for those."
            blank={{ name: '', role: '', quote: '', rating: 5, photo_url: '', product: null, is_sample: false, visible: true, order: 0 }}
            fields={[{ key: 'name', label: 'Name', required: true }, { key: 'role', label: 'City or role' }, { key: 'rating', label: 'Rating (1–5)', type: 'number', min: 1 },
              { key: 'order', label: 'Order', type: 'number' }, { key: 'is_sample', label: 'Sample (shows a label)', type: 'checkbox' }, { key: 'visible', label: 'Visible', type: 'checkbox' },
              { key: 'product', label: 'Product reviewed', type: 'fk', resource: 'products' }, { key: 'photo_url', label: 'Photo (optional)', type: 'image' }, { key: 'quote', label: 'Review', type: 'textarea' }]}
            columns={[{ label: 'Name', key: 'name' }, { label: 'Rating', key: 'rating' },
              { label: 'Product', render: (r, o) => o.product?.find((x) => x.id === r.product)?.name || '—' },
              { label: 'Review', render: (r) => r.quote.slice(0, 80) },
              { label: 'Type', render: (r) => (r.verified ? 'Verified buyer' : r.is_sample ? 'Sample' : 'Added by admin') },
              { label: 'On the site', render: (r) => (r.visible ? 'Shown' : 'Hidden') },
              { label: 'Approve / hide', toggle: 'visible', on: 'Hide', off: 'Approve' }]} />} />
          <Route path="blog" element={<Crud resource="posts" title="Blog posts"
            blank={{ title: '', slug: '', excerpt: '', body: '', cover_url: '', cover_source: '', author: 'NESTIQUE Studio', is_sample: false, published: true, published_at: new Date().toISOString() }}
            fields={[{ key: 'title', label: 'Title', required: true }, { key: 'slug', label: 'Slug', help: 'optional' }, { key: 'author', label: 'Author' },
              { key: 'published_at', label: 'Publish date', type: 'datetime' }, { key: 'published', label: 'Published', type: 'checkbox' }, { key: 'is_sample', label: 'Sample', type: 'checkbox' },
              { key: 'excerpt', label: 'Short summary', type: 'textarea', rows: 2 }, { key: 'body', label: 'Article', type: 'textarea', rows: 12, help: 'blank line = new paragraph, ## = heading' },
              { key: 'cover_url', label: 'Cover image', type: 'image' }, { key: 'cover_source', label: 'Image source' }]}
            columns={[{ label: 'Title', key: 'title' }, { label: 'Date', render: (r) => new Date(r.published_at).toLocaleDateString('en-IN') }, { label: 'Published', render: (r) => yes(r.published) }]} />} />
          <Route path="knowledge" element={<Crud resource="knowledge" title="AI knowledge base"
            hint="The assistant answers policy questions only from these articles. Replace the sample text with your real policies."
            blank={{ title: '', content: '', tags: '', is_sample: false, active: true }}
            fields={[{ key: 'title', label: 'Title', required: true }, { key: 'tags', label: 'Keywords', help: 'words customers might use' },
              { key: 'active', label: 'Active', type: 'checkbox' }, { key: 'is_sample', label: 'Sample', type: 'checkbox' }, { key: 'content', label: 'Content', type: 'textarea', rows: 8 }]}
            columns={[{ label: 'Title', key: 'title' }, { label: 'Keywords', key: 'tags' }, { label: 'Sample', render: (r) => yes(r.is_sample) }, { label: 'Active', render: (r) => yes(r.active) }]} />} />
          <Route path="newsletter" element={<Crud resource="newsletter" title="Subscribers" canAdd={false}
            hint="Emails collected by the “Stay inspired” form in the footer. Untick Active to stop sending to someone."
            extra={<a className="btn small ghost" href="/api/admin/newsletter-export" download>Export CSV</a>}
            blank={{}} fields={[{ key: 'active', label: 'Active', type: 'checkbox' }]}
            columns={[{ label: 'Email', key: 'email' }, { label: 'Subscribed', render: (r) => new Date(r.created).toLocaleString('en-IN') }, { label: 'Active', render: (r) => yes(r.active) }]} />} />
          <Route path="messages" element={<Crud resource="messages" title="Messages" canAdd={false}
            blank={{}} fields={[{ key: 'handled', label: 'Handled', type: 'checkbox' }, { key: 'message', label: 'Message', type: 'textarea' }]}
            columns={[{ label: 'From', render: (r) => `${r.name} <${r.email}>` }, { label: 'Subject', key: 'subject' },
              { label: 'Message', render: (r) => r.message.slice(0, 80) }, { label: 'Date', render: (r) => new Date(r.created).toLocaleString('en-IN') }, { label: 'Handled', render: (r) => yes(r.handled) }]} />} />
        </Routes>
        </ErrorBoundary>
      </div>
    </section>
  )
}
