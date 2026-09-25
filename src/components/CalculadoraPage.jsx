import { useState, useEffect, useMemo } from 'react'
import { Save, RotateCcw } from 'lucide-react'
import { fmt, calcularReceta, DECORACION } from '../utils'

const emptyForm = {
  nombre: '', tipo: 'vela', cera_id: '', fragancia_id: '', envase_id: '', molde_id: '',
  peso: 100, esencia: 8, vph: 5,
  colorante: 100, pabilo: 300, sticker: 500, tarjeta: 500, cinta: 300, otros: 0,
}

export default function CalculadoraPage({ ceras, fragancias, envases, moldes, materialesById, costosFijos, onSave, showToast, editingProduct, onClearEditing }) {
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState(null)
  const [customUtil, setCustomUtil] = useState(50)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!editingProduct) return
    const p = editingProduct
    if (p.heredado) {
      setForm({ ...emptyForm, nombre: p.nombre, tipo: p.tipo })
    } else {
      const f = { nombre: p.nombre, tipo: p.tipo, peso: p.peso, esencia: p.esencia, vph: p.vph }
      ;['cera_id', 'fragancia_id', 'envase_id', 'molde_id'].forEach(k => { f[k] = String(p[k]) })
      DECORACION.forEach(k => { f[k] = p[k] })
      setForm(f)
    }
    setEditing(p)
  }, [editingProduct])

  const receta = {
    ...form,
    cera_id: +form.cera_id, fragancia_id: +form.fragancia_id, envase_id: +form.envase_id, molde_id: +form.molde_id,
  }
  const result = useMemo(() => calcularReceta(receta, materialesById, costosFijos), [form, materialesById, costosFijos])

  const upd = (key, val) => setForm(prev => ({ ...prev, [key]: val }))

  const guardar = async () => {
    if (!result) { showToast('Completa todos los campos primero', 'error'); return }
    const nombre = form.nombre.trim() || 'Nuevo Producto'
    const producto = { ...receta, nombre, id: editing?.id, version: editing?.version }
    setSaving(true)
    const ok = await onSave(producto, editing ? `"${nombre}" actualizado` : `"${nombre}" guardado en el catálogo`)
    setSaving(false)
    if (ok) limpiar()
  }

  const limpiar = () => {
    setForm(emptyForm)
    setEditing(null)
    if (onClearEditing) onClearEditing()
  }

  return (
    <div>
      <div className="card mb-3">
        <div className="card-header">
          <h3>{editing ? <>Editando: <span className="text-flame">{form.nombre}</span></> : 'Calculadora de Nuevo Producto'}</h3>
          {editing && <button className="btn btn-secondary btn-sm" onClick={limpiar}>Cancelar Edicion</button>}
        </div>
        <div className="card-body">
          <p className="text-muted mb-2">
            {editing ? 'Modifica los materiales y datos del producto. Los costos se recalculan automaticamente.' : 'Selecciona los materiales, peso y tasa de produccion para calcular costos y precios.'}
          </p>
          {editing?.heredado && (
            <div style={{ background: 'rgba(255,183,77,0.1)', border: '1.5px solid #FFB74D', borderRadius: 10, padding: '12px 16px', marginBottom: 16, fontSize: '.84rem', color: '#E65100' }}>
              Este producto no tiene receta: su costo se ingresó a mano y no cambia con los precios. Selecciona los materiales para que se calcule automáticamente.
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
              <select className="form-select" value={form.cera_id} onChange={e => upd('cera_id', e.target.value)}>
                <option value="">— Selecciona —</option>
                {ceras.map(c => <option key={c.id} value={c.id}>{c.nombre} / {fmt(c.precio)}/g</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Fragancia / Aroma</label>
              <select className="form-select" value={form.fragancia_id} onChange={e => upd('fragancia_id', e.target.value)}>
                <option value="">— Selecciona —</option>
                {fragancias.map(f => <option key={f.id} value={f.id}>{f.nombre} / {fmt(f.precio)}/g</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Envase / Empaque</label>
              <select className="form-select" value={form.envase_id} onChange={e => upd('envase_id', e.target.value)}>
                <option value="">— Selecciona —</option>
                {envases.map(e => <option key={e.id} value={e.id}>{e.nombre}{e.precio > 0 ? ' / ' + fmt(e.precio) : ' / Gratis'}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Molde</label>
              <select className="form-select" value={form.molde_id} onChange={e => upd('molde_id', e.target.value)}>
                <option value="">— Selecciona —</option>
                {moldes.map(m => <option key={m.id} value={m.id}>{m.nombre}{m.precio > 0 ? ' / ' + fmt(m.precio) + '/u' : ''}</option>)}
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
            <button className="btn btn-primary" onClick={guardar} disabled={saving}>
              <Save size={16} /> {editing ? 'Actualizar Producto' : 'Guardar Producto'}
            </button>
            <button className="btn btn-secondary" onClick={limpiar}>
              <RotateCcw size={16} /> {editing ? 'Cancelar' : 'Limpiar'}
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
