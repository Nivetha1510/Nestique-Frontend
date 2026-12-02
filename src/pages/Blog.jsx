import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { Img } from '../components/ui'
import { PostCard, RichBody } from '../components/Sections'

export function Blog() {
  const [posts, setPosts] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { document.title = 'Journal – NESTIQUE'; api('/blog').then(setPosts).catch((e) => setError(e.message)) }, [])
  return (
    <section className="page">
      <p className="kicker">The journal</p>
      <h1 className="h2">Ideas for <em>every room</em></h1>
      {error && <p className="warn">{error}</p>}
      {!posts ? <div className="loader" /> : posts.length ? <div className="posts">{posts.map((p) => <PostCard key={p.slug} p={p} />)}</div> : <p>No articles yet.</p>}
    </section>
  )
}

export function BlogPost() {
  const { slug } = useParams()
  const [p, setP] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api(`/blog/${slug}`).then((d) => { setP(d); document.title = `${d.title} – NESTIQUE` }).catch((e) => setError(e.message)) }, [slug])
  if (error) return <section className="page center"><p>{error}</p><Link to="/blog">Back to journal</Link></section>
  if (!p) return <section className="page center"><div className="loader" /></section>
  return (
    <article className="page article">
      <Link to="/blog" className="link">← Journal</Link>
      <p className="kicker">{new Date(p.published_at).toLocaleDateString('en-IN', { dateStyle: 'long' })} · {p.author}{p.is_sample && ' · Sample article'}</p>
      <h1 className="h2">{p.title}</h1>
      <Img src={p.cover_url} alt={p.title} className="article-cover" label="Journal" />
      <div className="prose"><RichBody text={p.body} /></div>
    </article>
  )
}
