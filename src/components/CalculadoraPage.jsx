import { useState, useEffect } from 'react'
import { Save, RotateCcw } from 'lucide-react'
import { fmt, getCostoHora, getDeprHora, nextId } from '../utils'

export default function CalculadoraPage({ ceras, fragancias, envases, moldes, costosFijos, setProductos, showToast, editingProduct, onClearEditing }) {
  const emptyForm = {
    nombre: '', tipo: 'vela', ceraIdx: '', fragIdx: '', envIdx: '', moldeIdx: '',
    peso: 100, esencia: 8, vph: 5,
    colorante: 100, pabilo: 300, sticker: 500, tarjeta: 500, cinta: 300, otros: 0,
  }

  const findIdx = (arr, id) => { const i = arr.findIndex(x => x.id === id); return i >= 0 ? String(i) : '' }

  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState(null)
  const [result, setResult] = useState(null)
  const [customUtil, setCustomUtil] = useState(50)

  useEffect(() => {
    if (editingProduct) {
      const calc = editingProduct.calc
      if (calc) {
        setForm({
          nombre: editingProduct.nombre || '', tipo: editingProduct.tipo || 'vela',
          ceraIdx: findIdx(ceras, calc.ceraId), fragIdx: findIdx(fragancias, calc.fragId),
          envIdx: findIdx(envases, calc.envId), moldeIdx: findIdx(moldes, calc.moldeId),
          peso: calc.peso || 100, esencia: calc.esencia || 8, vph: calc.vph || 5,
          colorante: calc.colorante || 0, pabilo: calc.pabilo || 0, sticker: calc.sticker || 0,
          tarjeta: calc.tarjeta || 0, cinta: calc.cinta || 0, otros: calc.otros || 0,
        })
      } else {
        setForm({ ...emptyForm, nombre: editingProduct.nombre || '', tipo: editingProduct.tipo || 'vela' })
      }
      setEditId(editingProduct.id)
    }
  }, [editingProduct])

  const calcular = () => {
    const { ceraIdx, fragIdx, envIdx, moldeIdx, peso, esencia, vph } = form
    if (ceraIdx === '' || fragIdx === '' || envIdx === '' || moldeIdx === '') return null
    const cera = ceras[+ceraIdx], frag = fragancias[+fragIdx], envase = envases[+envIdx], molde = moldes[+moldeIdx]
    if (!cera || !frag || !envase || !molde) return null
    const cCera = cera.precio_gramo * peso
    const cAroma = frag.precio_gramo * (peso * (esencia / 100))
    const cEnvase = envase.precio
    const cDeco = form.colorante + form.pabilo + form.sticker + form.tarjeta + form.cinta + form.otros
    const cMolde = molde.valor
    const cv = cCera + cAroma + cEnvase + cDeco + cMolde
    const depr = getDeprHora(costosFijos)
    const mo = getCostoHora(costosFijos) / vph
    const cf = depr + mo
    const cdv = cv + cf
    return { cCera, cAroma, cEnvase, cDeco, cMolde, cv, depr, mo, cf, cdv }
  }

  useEffect(() => { setResult(calcular()) }, [form, ceras, fragancias, envases, moldes, costosFijos])

  const upd = (key, val) => setForm(prev => ({ ...prev, [key]: val }))

  const buildCalcData = () => ({
    ceraId: form.ceraIdx !== '' ? ceras[+form.ceraIdx]?.id : null,
    fragId: form.fragIdx !== '' ? fragancias[+form.fragIdx]?.id : null,
    envId: form.envIdx !== '' ? envases[+form.envIdx]?.id : null,
    moldeId: form.moldeIdx !== '' ? moldes[+form.moldeIdx]?.id : null,
    peso: form.peso, esencia: form.esencia, vph: form.vph,
    colorante: form.colorante, pabilo: form.pabilo, sticker: form.sticker,
    tarjeta: form.tarjeta, cinta: form.cinta, otros: form.otros,
  })

  const guardar = () => {
    if (!result) { showToast('Completa todos los campos primero', 'error'); return }
    const nombre = form.nombre.trim() || 'Nuevo Producto'
    const tipo = form.tipo
    const calc = buildCalcData()
    if (editId) {
      setProductos(prev => prev.map(p => p.id === editId ? { ...p, nombre, tipo, cv: result.cv, cf: result.cf, calc } : p))
      showToast(`"${nombre}" actualizado`, 'success')
      setEditId(null)
      if (onClearEditing) onClearEditing()
    } else {
      setProductos(prev => [...prev, { id: nextId(prev), nombre, tipo, cv: result.cv, cf: result.cf, calc }])
      showToast(`"${nombre}" guardado en el catalogo`, 'success')
    }
  }

  const limpiar = () => {
    setForm(emptyForm)
    setEditId(null)
    if (onClearEditing) onClearEditing()
  }

  return (
    <div>
      <div className="card mb-3">
        <div className="card-header">
          <h3>{editId ? <>Editando: <span className="text-flame">{form.nombre}</span></> : 'Calculadora de Nuevo Producto'}</h3>
          {editId && <button className="btn btn-secondary btn-sm" onClick={limpiar}>Cancelar Edicion</button>}
        </div>
        <div className="card-body">
          <p className="text-muted mb-2">
            {editId ? 'Modifica los materiales y datos del producto. Los costos se recalculan automaticamente.' : 'Selecciona los materiales, peso y tasa de produccion para calcular costos y precios.'}
          </p>
          {editId && editingProduct && !editingProduct.calc && (
            <div style={{ background: 'rgba(255,183,77,0.1)', border: '1.5px solid #FFB74D', borderRadius: 10, padding: '12px 16px', marginBottom: 16, fontSize: '.84rem', color: '#E65100' }}>
              Este producto fue creado antes de esta version. Selecciona todos los materiales para recalcular sus costos.
            </div>
          )}
          <div className="form-grid" style={{ gap: 16 }}>
            <div className="form-group" style={{ gridColumn: '1/-1' }}>
              <label>Nombre del producto</label>
              <input className="form-input" value={form.nombre} onChange={e => upd('nombre', e.target.value)} placeholder="Ej: Vela Tulipan Lavanda" />
            </div>
            <div className="form-group">
              <label>Tipo de producto</label>
              <select className="form-select" value={form.tipo} onChange={e => upd('tipo', e.target.value)}>
                <option value="vela">Vela en Molde</option>
                <option value="bouquet">Bouquet</option>
              </select>
            </div>
            <div className="form-group">
              <label>Tipo de Cera</label>
              <select className="form-select" value={form.ceraIdx} onChange={e => upd('ceraIdx', e.target.value)}>
                <option value="">— Selecciona —</option>
                {ceras.map((c, i) => <option key={c.id} value={i}>{c.nombre} / {fmt(c.precio_gramo)}/g</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Fragancia / Aroma</label>
              <select className="form-select" value={form.fragIdx} onChange={e => upd('fragIdx', e.target.value)}>
                <option value="">— Selecciona —</option>
                {fragancias.map((f, i) => <option key={f.id} value={i}>{f.nombre} / {fmt(f.precio_gramo)}/g</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Envase / Empaque</label>
              <select className="form-select" value={form.envIdx} onChange={e => upd('envIdx', e.target.value)}>
                <option value="">— Selecciona —</option>
                {envases.map((e, i) => <option key={e.id} value={i}>{e.nombre}{e.precio > 0 ? ' / ' + fmt(e.precio) : ' / Gratis'}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Molde</label>
              <select className="form-select" value={form.moldeIdx} onChange={e => upd('moldeIdx', e.target.value)}>
                <option value="">— Selecciona —</option>
                {moldes.map((m, i) => <option key={m.id} value={i}>{m.nombre}{m.valor > 0 ? ' / ' + fmt(m.valor) + '/u' : ''}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Peso de cera (gramos)</label>
              <input className="form-input" type="number" value={form.peso} onChange={e => upd('peso', +e.target.value || 0)} />
            </div>
            <div className="form-group">
              <label>% Esencia</label>
              <input className="form-input" type="number" value={form.esencia} min="1" max="20" onChange={e => upd('esencia', +e.target.value || 0)} />
            </div>
            <div className="form-group">
              <label>Velas producidas / hora</label>
              <input className="form-input" type="number" value={form.vph} min="1" onChange={e => upd('vph', +e.target.value || 1)} />
            </div>
          </div>

          <div className="card mt-2" style={{ background: 'var(--bg-card)', boxShadow: 'none', border: '1px solid var(--border-color)' }}>
            <div className="card-header"><h3 style={{ fontSize: '.88rem' }}>Decoracion (por unidad)</h3></div>
            <div className="card-body">
              <div className="form-grid" style={{ gap: 12 }}>
                {[['colorante', 'Colorante'], ['pabilo', 'Pabilo'], ['sticker', 'Sticker/Etiqueta'], ['tarjeta', 'Tarjeta'], ['cinta', 'Cinta'], ['otros', 'Otros']].map(([key, label]) => (
                  <div className="form-group" key={key}>
                    <label>{label}</label>
                    <input className="form-input" type="number" value={form[key]} onChange={e => upd(key, +e.target.value || 0)} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-2" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={guardar}>
              <Save size={16} /> {editId ? 'Actualizar Producto' : 'Guardar Producto'}
            </button>
            <button className="btn btn-secondary" onClick={limpiar}>
              <RotateCcw size={16} /> {editId ? 'Cancelar' : 'Limpiar'}
            </button>
          </div>
        </div>
      </div>

      {result && (
        <div className="card">
          <div className="card-header">
            <h3>Resultado: <span className="text-flame">{form.nombre || 'Mi Vela'}</span></h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
              <div>
                <div style={{ fontSize: '.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '.5px' }}>Costos Variables</div>
                <div className="result-row"><span>Cera</span><span style={{ fontWeight: 600 }}>{fmt(result.cCera)}</span></div>
                <div className="result-row"><span>Aroma</span><span style={{ fontWeight: 600 }}>{fmt(result.cAroma)}</span></div>
                <div className="result-row"><span>Envase</span><span style={{ fontWeight: 600 }}>{fmt(result.cEnvase)}</span></div>
                <div className="result-row"><span>Decoracion</span><span style={{ fontWeight: 600 }}>{fmt(result.cDeco)}</span></div>
                <div className="result-row"><span>Molde (dep.)</span><span style={{ fontWeight: 600 }}>{fmt(result.cMolde)}</span></div>
                <div className="result-row total"><span><b>Total Variables</b></span><span className="text-flame" style={{ fontWeight: 800 }}>{fmt(result.cv)}</span></div>
              </div>
              <div>
                <div style={{ fontSize: '.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '.5px' }}>Costos Fijos</div>
                <div className="result-row"><span>Deprec. Herramientas</span><span style={{ fontWeight: 600 }}>{fmt(result.depr)}</span></div>
                <div className="result-row"><span>Mano de Obra</span><span style={{ fontWeight: 600 }}>{fmt(result.mo)}</span></div>
                <div className="result-row total"><span><b>Total Fijos</b></span><span style={{ fontWeight: 800 }}>{fmt(result.cf)}</span></div>
                <div className="result-box mt-2" style={{ padding: 16, textAlign: 'center' }}>
                  <div style={{ fontSize: '.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>COSTO DE VENTA</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--flame)' }}>{fmt(result.cdv)}</div>
                </div>
              </div>
            </div>

            <hr style={{ margin: '24px 0', borderColor: 'var(--border-color)' }} />
            <div style={{ fontSize: '.88rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 16 }}>Precios de Venta Sugeridos</div>
            <div className="price-grid">
              {[{ pct: 30, lbl: 'Penetracion' }, { pct: 40, lbl: 'Costo Producir' }, { pct: 50, lbl: 'Valor' }, { pct: 60, lbl: 'Rentable' }].map(p => (
                <div className="price-card" key={p.pct}>
                  <div className="pct">Utilidad {p.pct}%</div>
                  <div className="pval">{fmt(result.cdv / (1 - p.pct / 100))}</div>
                  <div className="plbl">{p.lbl} / Ganancia: {fmt(result.cdv / (1 - p.pct / 100) - result.cdv)}</div>
                </div>
              ))}
            </div>

            <div className="mt-2" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <label style={{ fontSize: '.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>% Personalizado:</label>
              <input type="range" min="10" max="90" value={customUtil} onChange={e => setCustomUtil(+e.target.value)} style={{ flex: 1, minWidth: 120 }} />
              <span style={{ fontWeight: 700, color: 'var(--green)', minWidth: 36 }}>{customUtil}%</span>
              <span style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--green)' }}>{fmt(result.cdv / (1 - customUtil / 100))}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
