import express from 'express'
import cookieParser from 'cookie-parser'
import { fileURLToPath } from 'node:url'
import { login, logout, me, requireAuth } from './auth.js'
import { HttpError } from './validate.js'
import { seed } from './seed.js'
import materiales from './routes/materiales.js'
import productos from './routes/productos.js'
import costosFijos from './routes/costosFijos.js'

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '100kb' }))
app.use(cookieParser())

app.post('/api/auth/google', login)
app.post('/api/auth/logout', logout)

app.use('/api', requireAuth)
app.get('/api/auth/me', me)
app.use('/api/materiales', materiales)
app.use('/api/productos', productos)
app.use('/api/costos-fijos', costosFijos)
app.post('/api/reset', async (req, res) => {
  await seed()
  res.status(204).end()
})

app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }))

// En producción el mismo servidor entrega la app compilada (npm run build en la raíz)
if (process.env.NODE_ENV === 'production') {
  const dist = fileURLToPath(new URL('../../dist', import.meta.url))
  app.use(express.static(dist))
  app.get('/{*path}', (req, res) => res.sendFile('index.html', { root: dist }))
}

app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, ...err.extra })
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido' })
  console.error(err)
  res.status(500).json({ error: 'Error interno del servidor' })
})

const port = Number(process.env.PORT || 3001)
app.listen(port, () => console.log(`API en http://localhost:${port}`))
