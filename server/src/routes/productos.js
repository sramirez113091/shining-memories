import { Router } from 'express'
import { pool } from '../db.js'
import { HttpError, text, num, oneOf, id, versionedUpdate } from '../validate.js'

const DECO = ['colorante', 'pabilo', 'sticker', 'tarjeta', 'cinta', 'otros']
const COLS = `id, nombre, tipo, cera_id, fragancia_id, envase_id, molde_id, peso, esencia, vph,
  ${DECO.join(', ')}, cv_manual, cf_manual, version`

const router = Router()

async function findOne(rowId) {
  const [rows] = await pool.query(`SELECT ${COLS} FROM productos WHERE id = ?`, [rowId])
  return rows[0] || null
}

// Valida la receta completa. Guardar desde la calculadora siempre reemplaza
// los costos manuales heredados, porque desde ahí el costo se calcula.
async function parseProducto(body) {
  const fields = {
    nombre: text(body.nombre, 'nombre'),
    tipo: oneOf(body.tipo, 'tipo', ['vela', 'bouquet']),
    cera_id: id(body.cera_id),
    fragancia_id: id(body.fragancia_id),
    envase_id: id(body.envase_id),
    molde_id: id(body.molde_id),
    peso: num(body.peso, 'peso', { min: 0, max: 100000 }),
    esencia: num(body.esencia, 'esencia', { min: 0, max: 100 }),
    vph: num(body.vph, 'vph', { min: 0.01, max: 10000 }),
    cv_manual: null,
    cf_manual: null,
  }
  DECO.forEach(k => { fields[k] = num(body[k] ?? 0, k) })

  const expected = { cera_id: 'cera', fragancia_id: 'fragancia', envase_id: 'envase', molde_id: 'molde' }
  const ids = Object.keys(expected).map(k => fields[k])
  const [rows] = await pool.query('SELECT id, tipo FROM materiales WHERE id IN (?)', [ids])
  const tipoById = new Map(rows.map(r => [r.id, r.tipo]))
  for (const [key, tipo] of Object.entries(expected)) {
    if (tipoById.get(fields[key]) !== tipo) {
      throw new HttpError(400, `El material seleccionado como ${tipo} no existe o no es de ese tipo`)
    }
  }
  return fields
}

router.get('/', async (req, res) => {
  const [rows] = await pool.query(`SELECT ${COLS} FROM productos ORDER BY id`)
  res.json(rows)
})

router.post('/', async (req, res) => {
  const fields = await parseProducto(req.body)
  const [result] = await pool.query('INSERT INTO productos SET ?', [fields])
  res.status(201).json(await findOne(result.insertId))
})

router.put('/:id', async (req, res) => {
  const rowId = id(req.params.id)
  const fields = await parseProducto(req.body)
  res.json(await versionedUpdate(pool, 'productos', rowId, num(req.body.version, 'version'), fields, findOne))
})

router.delete('/:id', async (req, res) => {
  await pool.query('DELETE FROM productos WHERE id = ?', [id(req.params.id)])
  res.status(204).end()
})

export default router
