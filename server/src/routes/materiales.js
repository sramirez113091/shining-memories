import { Router } from 'express'
import { pool } from '../db.js'
import { HttpError, text, num, oneOf, id, versionedUpdate } from '../validate.js'

export const TIPOS_MATERIAL = ['cera', 'fragancia', 'envase', 'molde']
const COLS = 'id, tipo, nombre, precio, version'

const router = Router()

async function findOne(rowId) {
  const [rows] = await pool.query(`SELECT ${COLS} FROM materiales WHERE id = ?`, [rowId])
  return rows[0] || null
}

router.get('/', async (req, res) => {
  const [rows] = await pool.query(`SELECT ${COLS} FROM materiales ORDER BY tipo, id`)
  res.json(rows)
})

router.post('/', async (req, res) => {
  const tipo = oneOf(req.body.tipo, 'tipo', TIPOS_MATERIAL)
  const nombre = text(req.body.nombre, 'nombre')
  const precio = num(req.body.precio, 'precio')
  const [result] = await pool.query('INSERT INTO materiales (tipo, nombre, precio) VALUES (?, ?, ?)', [tipo, nombre, precio])
  res.status(201).json(await findOne(result.insertId))
})

router.put('/:id', async (req, res) => {
  const rowId = id(req.params.id)
  const fields = { nombre: text(req.body.nombre, 'nombre'), precio: num(req.body.precio, 'precio') }
  res.json(await versionedUpdate(pool, 'materiales', rowId, num(req.body.version, 'version'), fields, findOne))
})

router.delete('/:id', async (req, res) => {
  const rowId = id(req.params.id)
  try {
    await pool.query('DELETE FROM materiales WHERE id = ?', [rowId])
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      const [rows] = await pool.query(
        'SELECT nombre FROM productos WHERE ? IN (cera_id, fragancia_id, envase_id, molde_id) ORDER BY nombre',
        [rowId],
      )
      throw new HttpError(409, `No se puede eliminar: lo usan ${rows.length} producto(s): ${rows.map(r => r.nombre).join(', ')}`)
    }
    throw err
  }
  res.status(204).end()
})

export default router
