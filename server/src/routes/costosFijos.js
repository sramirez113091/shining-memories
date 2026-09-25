import { Router } from 'express'
import { pool } from '../db.js'
import { num } from '../validate.js'

export const CF_FIELDS = ['transporte', 'arriendo', 'servicios', 'salario', 'publicidad', 'otros', 'cameo', 'impresora', 'utensilios', 'dias', 'horas']
const LIMITS = { dias: { min: 1, max: 31 }, horas: { min: 1, max: 24 } }

const router = Router()

async function load() {
  const [rows] = await pool.query(`SELECT ${CF_FIELDS.join(', ')} FROM costos_fijos WHERE id = 1`)
  return rows[0] || null
}

router.get('/', async (req, res) => {
  res.json(await load())
})

router.put('/', async (req, res) => {
  const fields = { id: 1 }
  CF_FIELDS.forEach(k => { fields[k] = num(req.body[k], k, LIMITS[k]) })
  await pool.query('INSERT INTO costos_fijos SET ? ON DUPLICATE KEY UPDATE ?', [fields, fields])
  res.json(await load())
})

export default router
