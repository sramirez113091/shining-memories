import { useState, useEffect, useRef } from 'react'
import { api } from '../api'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = resolve
    script.onerror = () => reject(new Error('No se pudo cargar el inicio de sesión de Google'))
    document.head.appendChild(script)
  })
}

export default function LoginPage({ onLogin }) {
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const buttonRef = useRef(null)

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) {
      setError('Falta VITE_GOOGLE_CLIENT_ID en el archivo .env')
      return
    }
    let cancelled = false
    loadGoogleScript().then(() => {
      if (cancelled) return
      window.google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleCredential })
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'es', width: 320,
      })
    }).catch(e => setError(e.message))
    return () => { cancelled = true }
  }, [])

  // Google entrega un ID token; el servidor lo verifica, revisa la lista de correos y abre la sesión
  async function handleCredential({ credential }) {
    setLoading(true)
    setError(null)
    try {
      const { user } = await api.post('/auth/google', { credential })
      onLogin(user)
    } catch (e) {
      setError(e.message)
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', width: '100%', flex: 1,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #1a1410 0%, #3D2B1F 30%, #5C3A1E 60%, #7A5230 100%)',
      padding: 20,
    }}>
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.15,
        backgroundImage: 'radial-gradient(circle at 30% 20%, rgba(212,167,106,0.4) 0%, transparent 50%), radial-gradient(circle at 70% 80%, rgba(193,68,14,0.3) 0%, transparent 50%)',
      }} />
      <div style={{
        background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(20px)',
        borderRadius: 24, padding: '56px 44px', textAlign: 'center',
        maxWidth: 420, width: '100%',
        boxShadow: '0 24px 64px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,0.8)',
        border: '1px solid rgba(255,255,255,0.3)',
        position: 'relative',
      }}>
        <div style={{ fontSize: '3rem', marginBottom: 12, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))' }}>🕯️</div>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#3D2B1F', marginBottom: 4, letterSpacing: '-0.5px' }}>Shining Memories</h1>
        <p style={{ fontSize: '.85rem', color: '#aaa', marginBottom: 36, fontWeight: 500 }}>Detalles que perfuman</p>

        <div ref={buttonRef} style={{ display: 'flex', justifyContent: 'center', minHeight: 44, opacity: loading ? 0.6 : 1, pointerEvents: loading ? 'none' : 'auto' }} />
        {loading && <p style={{ fontSize: '.82rem', color: '#888', marginTop: 12 }}>Conectando...</p>}

        {error && (
          <div style={{
            marginTop: 20, padding: '14px 18px', borderRadius: 12,
            background: 'rgba(155,35,53,0.06)', color: '#9B2335', fontSize: '.82rem',
            fontWeight: 500, textAlign: 'left', border: '1px solid rgba(155,35,53,0.15)',
          }}>
            {error}
          </div>
        )}

        <p style={{ fontSize: '.72rem', color: '#ccc', marginTop: 36, fontWeight: 500 }}>
          Solo personal autorizado de Shining Memories
        </p>
      </div>
    </div>
  )
}
