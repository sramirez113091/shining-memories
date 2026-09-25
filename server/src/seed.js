import { pathToFileURL } from 'node:url'
import { pool } from './db.js'
import { MATERIALES, PRODUCTOS_HEREDADOS, COSTOS_FIJOS } from './seed-data.js'

// Borra todo y carga los datos iniciales en una sola transacción:
// si algo falla, la base queda como estaba.
export async function seed() {
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    await conn.query('DELETE FROM productos')
    await conn.query('DELETE FROM materiales')
    await conn.query('INSERT INTO materiales (tipo, nombre, precio) VALUES ?',
      [MATERIALES.map(m => [m.tipo, m.nombre, m.precio])])
    await conn.query('INSERT INTO productos (nombre, tipo, cv_manual, cf_manual) VALUES ?',
      [PRODUCTOS_HEREDADOS.map(p => [p.nombre, p.tipo, p.cv_manual, p.cf_manual])])
    const cf = { id: 1, ...COSTOS_FIJOS }
    await conn.query('INSERT INTO costos_fijos SET ? ON DUPLICATE KEY UPDATE ?', [cf, cf])
    await conn.commit()
  } catch (err) {
    await conn.rollback()
    throw err
  } finally {
    conn.release()
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await seed()
  console.log('Datos iniciales cargados')
  await pool.end()
}
