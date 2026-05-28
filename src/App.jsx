import { useState, useEffect, useRef } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { auth, ALLOWED_EMAILS, COLLECTIONS } from './firebase'
import { DEFAULT_PRODUCTOS, DEFAULT_CERAS, DEFAULT_FRAGANCIAS, DEFAULT_ENVASES, DEFAULT_MOLDES, DEFAULT_CF } from './data/defaults'
import { fbLoadCollection, fbLoadSettings, fbSaveItem, fbDeleteItem, fbSaveSettings, fbResetAll } from './hooks/useFirestore'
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
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u && ALLOWED_EMAILS.includes(u.email.toLowerCase())) {
        setUser(u)
      } else {
        setUser(null)
      }
      setAuthLoading(false)
    })
    return () => unsub()
  }, [])

  const handleLogout = () => { signOut(auth); setUser(null) }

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

  return <MainApp user={user} onLogout={handleLogout} />
}

function MainApp({ user, onLogout }) {
  const { theme, toggle: toggleTheme } = useTheme()
  const [productos, setProductos] = useState(DEFAULT_PRODUCTOS)
  const [ceras, setCeras] = useState(DEFAULT_CERAS)
  const [fragancias, setFragancias] = useState(DEFAULT_FRAGANCIAS)
  const [envases, setEnvases] = useState(DEFAULT_ENVASES)
  const [moldes, setMoldes] = useState(DEFAULT_MOLDES)
  const [costosFijos, setCostosFijos] = useState(DEFAULT_CF)
  const [page, setPage] = useState('productos')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [editingProduct, setEditingProduct] = useState(null)
  const [loading, setLoading] = useState(true)

  const initialLoadDone = useRef(false)

  useEffect(() => {
    async function loadAll() {
      setLoading(true)
      try {
        const [p, c, f, e, m, cf] = await Promise.all([
          fbLoadCollection(COLLECTIONS.productos, DEFAULT_PRODUCTOS),
          fbLoadCollection(COLLECTIONS.ceras, DEFAULT_CERAS),
          fbLoadCollection(COLLECTIONS.fragancias, DEFAULT_FRAGANCIAS),
          fbLoadCollection(COLLECTIONS.envases, DEFAULT_ENVASES),
          fbLoadCollection(COLLECTIONS.moldes, DEFAULT_MOLDES),
          fbLoadSettings(DEFAULT_CF),
        ])
        setProductos(p); setCeras(c); setFragancias(f); setEnvases(e); setMoldes(m); setCostosFijos(cf)
      } catch (err) {
        console.error('Error cargando datos:', err)
      }
      setLoading(false)
      initialLoadDone.current = true
    }
    loadAll()
  }, [])

  const showToast = (message, type = 'success') => setToast({ message, type })
  const nav = (p) => { setPage(p); setSidebarOpen(false) }
  const editProductInCalc = (product) => { setEditingProduct(product); setPage('calculadora'); setSidebarOpen(false) }

  const makeUpdater = (setter, collection) => (updater) => {
    setter(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      if (initialLoadDone.current) {
        const nextIds = new Set(next.map(i => i.id))
        next.forEach(i => fbSaveItem(collection, i))
        prev.filter(i => !nextIds.has(i.id)).forEach(i => fbDeleteItem(collection, i.id))
      }
      return next
    })
  }

  const updateProductos = makeUpdater(setProductos, COLLECTIONS.productos)
  const updateCeras = makeUpdater(setCeras, COLLECTIONS.ceras)
  const updateFragancias = makeUpdater(setFragancias, COLLECTIONS.fragancias)
  const updateEnvases = makeUpdater(setEnvases, COLLECTIONS.envases)
  const updateMoldes = makeUpdater(setMoldes, COLLECTIONS.moldes)

  const updateCostosFijos = (updater) => {
    setCostosFijos(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      if (initialLoadDone.current) fbSaveSettings(next)
      return next
    })
  }

  const resetData = () => {
    if (confirm('Restaurar todos los datos a los valores originales? Se perderan los cambios.')) {
      fbResetAll().then(() => {
        DEFAULT_PRODUCTOS.forEach(p => fbSaveItem(COLLECTIONS.productos, p))
        DEFAULT_CERAS.forEach(i => fbSaveItem(COLLECTIONS.ceras, i))
        DEFAULT_FRAGANCIAS.forEach(i => fbSaveItem(COLLECTIONS.fragancias, i))
        DEFAULT_ENVASES.forEach(i => fbSaveItem(COLLECTIONS.envases, i))
        DEFAULT_MOLDES.forEach(i => fbSaveItem(COLLECTIONS.moldes, i))
        fbSaveSettings(DEFAULT_CF)
      })
      setProductos(DEFAULT_PRODUCTOS); setCeras(DEFAULT_CERAS)
      setFragancias(DEFAULT_FRAGANCIAS); setEnvases(DEFAULT_ENVASES)
      setMoldes(DEFAULT_MOLDES); setCostosFijos(DEFAULT_CF)
      showToast('Datos restaurados', 'success')
    }
  }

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
            {user.photoURL && <img src={user.photoURL} style={{ width: 28, height: 28, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.2)' }} alt="" />}
            <span style={{ fontSize: '.75rem', opacity: .7, flex: 1 }}>{user.displayName || user.email}</span>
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
          {!loading && page === 'dashboard' && <DashboardPage productos={productos} costosFijos={costosFijos} />}
          {!loading && page === 'productos' && <ProductosPage productos={productos} setProductos={updateProductos} showToast={showToast} onNavigate={nav} onEditProduct={editProductInCalc} />}
          {!loading && page === 'calculadora' && <CalculadoraPage ceras={ceras} fragancias={fragancias} envases={envases} moldes={moldes} costosFijos={costosFijos} setProductos={updateProductos} showToast={showToast} editingProduct={editingProduct} onClearEditing={() => setEditingProduct(null)} />}
          {!loading && page === 'materiales' && <MaterialesPage ceras={ceras} setCeras={updateCeras} fragancias={fragancias} setFragancias={updateFragancias} envases={envases} setEnvases={updateEnvases} moldes={moldes} setMoldes={updateMoldes} showToast={showToast} />}
          {!loading && page === 'costosfijos' && <CostosFijosPage costosFijos={costosFijos} setCostosFijos={updateCostosFijos} />}
          {!loading && page === 'comparador' && <ComparadorPage productos={productos} showToast={showToast} />}
        </div>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      {sidebarOpen && <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', backdropFilter: 'blur(2px)', zIndex: 99 }} onClick={() => setSidebarOpen(false)} />}
    </>
  )
}

export default App
