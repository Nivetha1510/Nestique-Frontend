import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ProductCard, Skeleton } from '../components/ui'
import { useStore } from '../store'

export default function Shop() {
  const { products, categories } = useStore()
  const [params, setParams] = useSearchParams()
  const cat = params.get('category') || ''
  const q = params.get('q') || ''
  const sort = params.get('sort') || 'featured'
  const set = (k, v) => { const n = new URLSearchParams(params); v ? n.set(k, v) : n.delete(k); setParams(n, { replace: true }) }
  const list = useMemo(() => {
    const words = q.toLowerCase()
    const out = (products ?? []).filter((p) => (!cat || p.category_slug === cat) &&
      (!words || `${p.name} ${p.category} ${p.room} ${p.description}`.toLowerCase().includes(words)))
    if (sort === 'low') out.sort((a, b) => a.sale_price - b.sale_price)
    if (sort === 'high') out.sort((a, b) => b.sale_price - a.sale_price)
    if (sort === 'featured') out.sort((a, b) => b.featured - a.featured)
    return out
  }, [products, cat, q, sort])
  return (
    <section className="page">
      <p className="kicker">The collection</p>
      <h1 className="h2">Shop <em>{(categories ?? []).find((c) => c.slug === cat)?.name || 'everything'}</em></h1>
      <div className="filters">
        <button className={!cat ? 'on' : ''} onClick={() => set('category', '')}>All</button>
        {(categories ?? []).map((c) => <button key={c.slug} className={c.slug === cat ? 'on' : ''} onClick={() => set('category', c.slug)}>{c.name}</button>)}
        <input type="search" value={q} onChange={(e) => set('q', e.target.value)} placeholder="Search" aria-label="Search products" />
        <select value={sort} onChange={(e) => set('sort', e.target.value)} aria-label="Sort">
          <option value="featured">Featured first</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option>
        </select>
      </div>
      {!products.length ? <Skeleton count={8} /> : list.length ? <div className="grid">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        : <p className="muted">No products match. Try another search.</p>}
    </section>
  )
}
