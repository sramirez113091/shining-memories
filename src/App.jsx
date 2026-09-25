import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { api } from './api'
import { costosProducto } from './utils'
import { useTheme } from './hooks/useTheme'
import {
  LayoutDashboard, Package, Calculator, Layers, Settings, BarChart3,
  Menu, RotateCcw, Sun, Moon, LogOut
} from 'lucide-react'

import LoginPage from './components/LoginPage'
import Toast from './components/Toast'
import DashboardPage from './components/DashboardPage'
import ProductosPage from './components/ProductosPage'
import CalculadoraPage from './components/CalculadoraPage'
import MaterialesPage from './components/MaterialesPage'
import CostosFijosPage from './components/CostosFijosPage'
import ComparadorPage from './components/ComparadorPage'

function App() {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => {
    api.get('/auth/me')
      .then(({ user }) => setUser(user))
      .catch(() => setUser(null))
      .finally(() => setAuthLoading(false))
  }, [])

  const handleLogout = async () => {
    await api.post('/auth/logout').catch(() => {})
    window.google?.accounts.id.disableAutoSelect()
    setUser(null)
  }

  if (authLoading) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(135deg, #1a1410 0%, #3D2B1F 30%, #5C3A1E 60%, #7A5230 100%)',
      }}>
        <div style={{ color: '#fff', fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 24, height: 24, border: '3px solid rgba(255,255,255,.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          Cargando...
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  if (!user) return <LoginPage onLogin={setUser} />

  return <MainApp user={user} onLogout={handleLogout} onSessionExpired={() => setUser(null)} />
}

function MainApp({ user, onLogout, onSessionExpired }) {
  const { theme, toggle: toggleTheme } = useTheme()
  const [materiales, setMateriales] = useState([])
  const [productos, setProductos] = useState([])
  const [costosFijos, setCostosFijos] = useState(null)
  const [page, setPage] = useState('productos')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [editingProduct, setEditingProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)

  // Guardado diferido de costos fijos: se envía 600 ms después de la última tecla
  const cfSaveTimer = useRef(null)

  const reload = useCallback(async () => {
    const [m, p, cf] = await Promise.all([api.get('/materiales'), api.get('/productos'), api.get('/costos-fijos')])
    setMateriales(m)
    setProductos(p)
    if (!cfSaveTimer.current) setCostosFijos(cf)
  }, [])

  const loadAll = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      await reload()
    } catch (err) {
      if (err.status === 401) return onSessionExpired()
      setLoadError(err.message)
    }
    setLoading(false)
  }, [reload, onSessionExpired])

  useEffect(() => { loadAll() }, [])

  // Trae los cambios del otro usuario al volver a la pestaña
  useEffect(() => {
    const onFocus = () => { reload().catch(() => {}) }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [reload])

  const showToast = (message, type = 'success') => setToast({ message, type })
  const closeToast = useCallback(() => setToast(null), [])
  const nav = (p) => { setPage(p); setSidebarOpen(false) }
  const editProductInCalc = (product) => { setEditingProduct(product); setPage('calculadora'); setSidebarOpen(false) }

  // Ejecuta una escritura en el servidor. Devuelve true si se guardó.
  // En un conflicto (409) o registro borrado (404) recarga los datos del servidor.
  const mutate = async (fn, okMessage) => {
    try {
      await fn()
      if (okMessage) showToast(okMessage, 'success')
      return true
    } catch (err) {
      if (err.status === 401) { onSessionExpired(); return false }
      showToast(err.message, 'error')
      if (err.status === 409 || err.status === 404) reload().catch(() => {})
      return false
    }
  }

  const upsert = (list, row) => list.some(i => i.id === row.id) ? list.map(i => i.id === row.id ? row : i) : [...list, row]

  const saveMaterial = (item, okMessage) => mutate(async () => {
    const body = { tipo: item.tipo, nombre: item.nombre, precio: item.precio, version: item.version }
    const saved = item.id ? await api.put(`/materiales/${item.id}`, body) : await api.post('/materiales', body)
    setMateriales(prev => upsert(prev, saved))
  }, okMessage)

  const deleteMaterial = (id) => mutate(async () => {
    await api.del(`/materiales/${id}`)
    setMateriales(prev => prev.filter(i => i.id !== id))
  }, 'Eliminado')

  const saveProducto = (producto, okMessage) => mutate(async () => {
    const saved = producto.id ? await api.put(`/productos/${producto.id}`, producto) : await api.post('/productos', producto)
    setProductos(prev => upsert(prev, saved))
  }, okMessage)

  const deleteProducto = (id) => mutate(async () => {
    await api.del(`/productos/${id}`)
    setProductos(prev => prev.filter(p => p.id !== id))
  }, 'Producto eliminado')

  const latestCf = useRef(costosFijos)
  latestCf.current = costosFijos
  const updateCostosFijos = (updater) => {
    const next = typeof updater === 'function' ? updater(latestCf.current) : updater
    latestCf.current = next
    setCostosFijos(next)
    clearTimeout(cfSaveTimer.current)
    cfSaveTimer.current = setTimeout(() => {
      cfSaveTimer.current = null
      mutate(() => api.put('/costos-fijos', next))
    }, 600)
  }

  const resetData = async () => {
    if (!confirm('¿Restaurar todos los datos a los valores originales? Se perderán los cambios.')) return
    await mutate(async () => {
      await api.post('/reset')
      await reload()
    }, 'Datos restaurados')
  }

  const materialesById = useMemo(() => new Map(materiales.map(m => [m.id, m])), [materiales])
  const porTipo = useMemo(() => {
    const out = { cera: [], fragancia: [], envase: [], molde: [] }
    materiales.forEach(m => out[m.tipo]?.push(m))
    return out
  }, [materiales])

  // Los costos se calculan siempre con los precios actuales de materiales y costos fijos
  const productosConCosto = useMemo(() => (
    costosFijos ? productos.map(p => ({ ...p, ...costosProducto(p, materialesById, costosFijos) })) : []
  ), [productos, materialesById, costosFijos])

  const pages = {
    dashboard: { title: 'Dashboard', icon: LayoutDashboard },
    productos: { title: 'Mis Productos', icon: Package },
    calculadora: { title: 'Calculadora', icon: Calculator },
    materiales: { title: 'Materiales', icon: Layers },
    costosfijos: { title: 'Costos Fijos', icon: Settings },
    comparador: { title: 'Comparador', icon: BarChart3 },
  }

  const navSections = [
    { label: 'Principal', items: ['productos', 'calculadora'] },
    { label: 'Configuracion', items: ['materiales', 'costosfijos'] },
    { label: 'Analisis', items: ['dashboard', 'comparador'] },
  ]

  return (
    <>
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <h1>🕯️ Shining Memories</h1>
          <p>Detalles que perfuman</p>
        </div>
        <nav className="sidebar-nav">
          {navSections.map(section => (
            <div key={section.label}>
              <div className="nav-section">{section.label}</div>
              {section.items.map(key => {
                const pg = pages[key]
                const Icon = pg.icon
                return (
                  <button key={key} className={`nav-item ${page === key ? 'active' : ''}`} onClick={() => nav(key)}>
                    <Icon size={20} /> {pg.title}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {user.picture && <img src={user.picture} style={{ width: 28, height: 28, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.2)' }} alt="" />}
            <span style={{ fontSize: '.75rem', opacity: .7, flex: 1 }}>{user.name || user.email}</span>
          </div>
          <button onClick={onLogout} style={{
            background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)',
            color: 'rgba(255,255,255,0.6)', padding: '8px 14px', borderRadius: 8,
            fontSize: '.75rem', cursor: 'pointer', fontFamily: 'inherit', transition: 'all .2s',
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <LogOut size={14} /> Cerrar sesion
          </button>
        </div>
      </aside>

      <div className="main-content">
        <div className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="mobile-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <Menu size={24} />
            </button>
            <h2>{pages[page]?.title}</h2>
          </div>
          <div className="topbar-actions">
            <button className="theme-toggle" onClick={toggleTheme} title={theme === 'light' ? 'Modo oscuro' : 'Modo claro'}>
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button className="btn btn-secondary btn-sm" onClick={resetData} title="Restaurar datos originales">
              <RotateCcw size={14} /> Restaurar
            </button>
          </div>
        </div>
        <div className="page-content">
          {loading && (
            <div style={{ textAlign: 'center', padding: 80 }}>
              <div style={{ width: 36, height: 36, border: '3px solid var(--border-color)', borderTopColor: 'var(--amber)', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Cargando datos...</div>
              <p className="text-muted mt-1">Conectando con la base de datos</p>
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
          )}
          {!loading && loadError && (
            <div style={{ textAlign: 'center', padding: 80 }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-secondary)' }}>No se pudieron cargar los datos</div>
              <p className="text-muted mt-1 mb-2">{loadError}</p>
              <button className="btn btn-primary" onClick={loadAll}>Reintentar</button>
            </div>
          )}
          {!loading && !loadError && costosFijos && <>
            {page === 'dashboard' && <DashboardPage productos={productosConCosto} costosFijos={costosFijos} />}
            {page === 'productos' && <ProductosPage productos={productosConCosto} onDelete={deleteProducto} showToast={showToast} onNavigate={nav} onEditProduct={editProductInCalc} />}
            {page === 'calculadora' && <CalculadoraPage ceras={porTipo.cera} fragancias={porTipo.fragancia} envases={porTipo.envase} moldes={porTipo.molde} materialesById={materialesById} costosFijos={costosFijos} onSave={saveProducto} showToast={showToast} editingProduct={editingProduct} onClearEditing={() => setEditingProduct(null)} />}
            {page === 'materiales' && <MaterialesPage porTipo={porTipo} onSave={saveMaterial} onDelete={deleteMaterial} />}
            {page === 'costosfijos' && <CostosFijosPage costosFijos={costosFijos} setCostosFijos={updateCostosFijos} />}
            {page === 'comparador' && <ComparadorPage productos={productosConCosto} showToast={showToast} />}
          </>}
        </div>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={closeToast} />}
      {sidebarOpen && <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', backdropFilter: 'blur(2px)', zIndex: 99 }} onClick={() => setSidebarOpen(false)} />}
    </>
  )
}

export default App
