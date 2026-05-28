export const fmt = (n) => {
  if (typeof n !== 'number' || !isFinite(n)) return '—'
  return '$' + Math.round(n).toLocaleString('es-CO')
}

export const fmtNum = (n) => {
  if (typeof n !== 'number' || !isFinite(n)) return '—'
  return Math.round(n).toLocaleString('es-CO')
}

export function nextId(arr) {
  return arr.length > 0 ? Math.max(...arr.map(i => i.id)) + 1 : 1
}

export function getCostoHora(cf) {
  const total = cf.transporte + cf.arriendo + cf.servicios + cf.salario + cf.publicidad + cf.otros
  const horasMes = cf.dias * cf.horas
  return total / horasMes
}

export function getDeprHora(cf) {
  const dep = (v) => (v / 24 * 0.1 / 60)
  return (dep(cf.cameo) + dep(cf.impresora) + dep(cf.utensilios)) * 2
}
