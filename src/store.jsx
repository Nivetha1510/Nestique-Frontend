import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from './api'

const Store = createContext(null)
export const useStore = () => useContext(Store)

export function StoreProvider({ children }) {
  const [site, setSite] = useState(null)
  const [user, setUser] = useState(undefined)
  const [cart, setCart] = useState(null)
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [offers, setOffers] = useState([])
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)

  const notify = useCallback((text, kind = 'ok') => {
    setToast({ text, kind, id: Date.now() })
    setTimeout(() => setToast(null), 3200)
  }, [])
  const loadSite = useCallback(() => api('/site').then(setSite), [])
  const loadUser = useCallback(() => api('/auth/me').then((d) => setUser(d.user)), [])
  const loadCart = useCallback(() => api('/cart/').then(setCart), [])
  const loadCatalog = useCallback(() => Promise.all([
    api('/products').then(setProducts), api('/categories').then(setCategories), api('/offers').then(setOffers),
  ]), [])

  useEffect(() => {
    api('/auth/csrf')
      .then(() => Promise.all([loadSite(), loadUser(), loadCart(), loadCatalog()]))
      .catch((e) => setError(e.message))
  }, [loadSite, loadUser, loadCart, loadCatalog])

  const addToCart = useCallback(async (product_id, color, qty = 1) => {
    try {
      setCart(await api('/cart/items', { method: 'POST', body: { product_id, color, qty } }))
      notify('Added to your cart')
      return true
    } catch (e) {
      notify(e.message, 'error')
      return false
    }
  }, [notify])

  return (
    <Store.Provider value={{
      site, user, cart, products, categories, offers, error, toast,
      setUser, setCart, notify, addToCart, loadSite, loadUser, loadCart, loadCatalog,
    }}>
      {children}
    </Store.Provider>
  )
}
