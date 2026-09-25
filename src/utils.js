export const fmt = (n) => {
  if (typeof n !== 'number' || !isFinite(n)) return '—'
  return '$' + Math.round(n).toLocaleString('es-CO')
}

export const fmtNum = (n) => {
  if (typeof n !== 'number' || !isFinite(n)) return '—'
  return Math.round(n).toLocaleString('es-CO')
}

export function getCostoHora(cf) {
  const total = cf.transporte + cf.arriendo + cf.servicios + cf.salario + cf.publicidad + cf.otros
  const horasMes = cf.dias * cf.horas
  return horasMes > 0 ? total / horasMes : NaN
}

export function getDeprHora(cf) {
  const dep = (v) => (v / 24 * 0.1 / 60)
  return (dep(cf.cameo) + dep(cf.impresora) + dep(cf.utensilios)) * 2
}

export const DECORACION = ['colorante', 'pabilo', 'sticker', 'tarjeta', 'cinta', 'otros']

// Desglose de costos de una receta con los precios actuales.
// Devuelve null si falta algún material (p. ej. producto heredado sin receta).
export function calcularReceta(receta, materialesById, cf) {
  const cera = materialesById.get(receta.cera_id)
  const frag = materialesById.get(receta.fragancia_id)
  const envase = materialesById.get(receta.envase_id)
  const molde = materialesById.get(receta.molde_id)
  if (!cera || !frag || !envase || !molde) return null
  const cCera = cera.precio * receta.peso
  const cAroma = frag.precio * (receta.peso * (receta.esencia / 100))
  const cEnvase = envase.precio
  const cDeco = DECORACION.reduce((s, k) => s + (receta[k] || 0), 0)
  const cMolde = molde.precio
  const cv = cCera + cAroma + cEnvase + cDeco + cMolde
  const depr = getDeprHora(cf)
  const mo = receta.vph > 0 ? getCostoHora(cf) / receta.vph : NaN
  const cfTotal = depr + mo
  return { cCera, cAroma, cEnvase, cDeco, cMolde, cv, depr, mo, cf: cfTotal, cdv: cv + cfTotal }
}

// Costos vigentes de un producto guardado. Los heredados (sin receta) usan su costo manual.
export function costosProducto(p, materialesById, cf) {
  if (p.cera_id == null) return { cv: p.cv_manual ?? 0, cf: p.cf_manual ?? 0, heredado: true }
  const r = calcularReceta(p, materialesById, cf)
  return r ? { cv: r.cv, cf: r.cf, heredado: false } : { cv: NaN, cf: NaN, heredado: false }
}
