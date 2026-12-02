import { useEffect, useState } from 'react'
import { api } from '../api'
import Sections from '../components/Sections'
import { useStore } from '../store'

export default function Page({ slug }) {
  const [page, setPage] = useState(null)
  const [error, setError] = useState('')
  const { site } = useStore()
  useEffect(() => {
    setPage(null)
    api(`/pages/${slug}`).then(setPage).catch((e) => setError(e.message))
  }, [slug])
  useEffect(() => {
    if (page && site) document.title = slug === 'home' ? `${site.settings?.brand ?? ''} – ${site.settings?.tagline ?? ''}` : `${page.title} – ${site.settings?.brand ?? ''}`
  }, [page, site, slug])
  if (error) return <section className="page center"><p>{error}</p></section>
  if (!page) return <section className="page center"><div className="loader" /></section>
  return <Sections sections={page.sections ?? []} />
}
