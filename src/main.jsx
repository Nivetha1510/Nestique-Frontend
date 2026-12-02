import { lazy, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/500-italic.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/600.css'
import './styles.css'
import { StoreProvider, useStore } from './store'
import { Footer, Nav } from './components/Layout'
import { Toast } from './components/ui'
import Agent from './components/Agent'
import ErrorBoundary from './components/ErrorBoundary'
import Page from './pages/Page'
import Shop from './pages/Shop'
import Product from './pages/Product'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import { Blog, BlogPost } from './pages/Blog'
import { Forgot, Login, Reset } from './pages/Auth'
import { Account, OrderView, Track } from './pages/Account'

const AdminApp = lazy(() => import('./admin/AdminApp'))

// "instant" overrides the smooth scrolling set in the stylesheet
const toTop = () => window.scrollTo({ top: 0, behavior: 'instant' })

function NotFound() {
  return <section className="page center"><h1 className="h2">Page not <em>found.</em></h1><Link className="btn" to="/">Go home</Link></section>
}

function App() {
  const { error, site } = useStore()
  const location = useLocation()
  const admin = location.pathname.startsWith('/admin')
  // inside the admin panel the page does not fade, so scroll up straight away
  useEffect(() => { if (admin) toTop() }, [admin, location.pathname])
  if (error && !site) return <section className="page center"><h2>Could not load the store</h2><p>{error}</p><button className="btn" onClick={() => window.location.reload()}>Try again</button></section>
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <ErrorBoundary quiet><Nav /></ErrorBoundary>
      {/* scroll up only after the old page has faded out, so it never jumps while visible */}
      <AnimatePresence mode="wait" onExitComplete={toTop}>
        {/* opacity only: a transform here would break the sticky 3D scroll sections */}
        <motion.main id="main" key={admin ? 'admin' : location.pathname} initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.45, ease: 'easeOut' } }}
          exit={{ opacity: 0, transition: { duration: 0.22, ease: 'easeIn' } }}>
          <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={<section className="page center"><div className="loader" /></section>}>
            <Routes location={location}>
              <Route path="/" element={<Page slug="home" />} />
              <Route path="/about" element={<Page slug="about" />} />
              <Route path="/contact" element={<Page slug="contact" />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/product/:slug" element={<Product />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:slug" element={<BlogPost />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<Forgot />} />
              <Route path="/reset-password/:uid/:token" element={<Reset />} />
              <Route path="/account" element={<Account />} />
              <Route path="/account/orders/:number" element={<OrderView />} />
              <Route path="/track" element={<Track />} />
              <Route path="/admin/*" element={<AdminApp />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          </ErrorBoundary>
        </motion.main>
      </AnimatePresence>
      {!admin && <ErrorBoundary quiet><Footer /></ErrorBoundary>}
      {!admin && <ErrorBoundary quiet><Agent /></ErrorBoundary>}
      <Toast />
    </>
  )
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <MotionConfig reducedMotion="user">
      <StoreProvider><App /></StoreProvider>
    </MotionConfig>
  </BrowserRouter>,
)
