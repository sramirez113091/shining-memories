import { OAuth2Client } from 'google-auth-library'
import jwt from 'jsonwebtoken'

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID
const SESSION_SECRET = process.env.SESSION_SECRET
const COOKIE = 'sm_session'
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

if (!GOOGLE_CLIENT_ID || !SESSION_SECRET) {
  throw new Error('Faltan GOOGLE_CLIENT_ID o SESSION_SECRET en .env')
}

// La lista de correos vive solo en el servidor (.env), no en el bundle del navegador
const allowedEmails = (process.env.ALLOWED_EMAILS || '')
  .split(',').map(e => e.trim().toLowerCase()).filter(Boolean)

const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID)

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: MAX_AGE_MS,
}

export async function login(req, res) {
  const { credential } = req.body || {}
  if (!credential) return res.status(400).json({ error: 'Falta la credencial de Google' })

  let payload
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID })
    payload = ticket.getPayload()
  } catch {
    return res.status(401).json({ error: 'Credencial de Google inválida' })
  }

  const email = (payload.email || '').toLowerCase()
  if (!payload.email_verified || !allowedEmails.includes(email)) {
    return res.status(403).json({ error: 'Esta cuenta no está autorizada. Solo pueden acceder los administradores de Shining Memories.' })
  }

  const user = { email, name: payload.name || email, picture: payload.picture || null }
  const token = jwt.sign(user, SESSION_SECRET, { expiresIn: MAX_AGE_MS / 1000 })
  res.cookie(COOKIE, token, cookieOptions)
  res.json({ user })
}

export function logout(req, res) {
  res.clearCookie(COOKIE, { ...cookieOptions, maxAge: undefined })
  res.status(204).end()
}

export function me(req, res) {
  res.json({ user: req.user })
}

export function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE]
  if (!token) return res.status(401).json({ error: 'No autenticado' })
  try {
    const { email, name, picture } = jwt.verify(token, SESSION_SECRET)
    // Revalida contra la lista actual: quitar a alguien de ALLOWED_EMAILS le corta el acceso
    if (!allowedEmails.includes(email)) return res.status(403).json({ error: 'Cuenta no autorizada' })
    req.user = { email, name, picture }
    next()
  } catch {
    res.status(401).json({ error: 'Sesión expirada' })
  }
}
