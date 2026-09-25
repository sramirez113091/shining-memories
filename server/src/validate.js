export class HttpError extends Error {
  constructor(status, message, extra) {
    super(message)
    this.status = status
    this.extra = extra
  }
}

export function text(value, field, max = 120) {
  const s = typeof value === 'string' ? value.trim() : ''
  if (!s) throw new HttpError(400, `"${field}" es obligatorio`)
  if (s.length > max) throw new HttpError(400, `"${field}" no puede superar ${max} caracteres`)
  return s
}

export function num(value, field, { min = 0, max = 1e10 } = {}) {
  const n = Number(value)
  if (!Number.isFinite(n) || n < min || n > max) {
    throw new HttpError(400, `"${field}" debe ser un número entre ${min} y ${max}`)
  }
  return n
}

export function oneOf(value, field, options) {
  if (!options.includes(value)) throw new HttpError(400, `"${field}" debe ser uno de: ${options.join(', ')}`)
  return value
}

export function id(value) {
  const n = Number(value)
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, 'Id inválido')
  return n
}

// UPDATE con bloqueo optimista: solo aplica si nadie cambió la fila desde que el cliente la leyó.
// Si otro usuario la modificó, responde 409 con la versión actual para que el cliente se ponga al día.
export async function versionedUpdate(conn, table, rowId, version, fields, selectCurrent) {
  const cols = Object.keys(fields)
  const [result] = await conn.query(
    `UPDATE ${table} SET ${cols.map(c => `${c} = ?`).join(', ')}, version = version + 1 WHERE id = ? AND version = ?`,
    [...cols.map(c => fields[c]), rowId, version],
  )
  const current = await selectCurrent(rowId)
  if (result.affectedRows === 0) {
    if (!current) throw new HttpError(404, 'El registro ya no existe (otro usuario lo eliminó)')
    throw new HttpError(409, 'Otro usuario modificó este registro. Se cargó la versión más reciente.', { current })
  }
  return current
}
