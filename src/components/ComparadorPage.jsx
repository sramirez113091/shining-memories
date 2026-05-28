import { useState, useMemo } from 'react'
import { fmt } from '../utils'
import SearchBar from './SearchBar'
import ExportButtons from './ExportButtons'
import { exportToExcel, exportToPDF } from '../hooks/useExport'

export default function ComparadorPage({ productos, showToast }) {
  const [util, setUtil] = useState(0.4)
  const [search, setSearch] = useState('')
  const pcts = [0.3, 0.4, 0.5, 0.6, 0.8]

  const data = useMemo(() => {
    let list = productos.map(p => {
      const cdv = p.cv + p.cf
      const pv = cdv / (1 - util)
      return { ...p, cdv, pv, ganancia: pv - cdv }
    })
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(d => d.nombre.toLowerCase().includes(q))
    }
    return list
  }, [productos, util, search])

  const cdvVelas = data.filter(d => d.tipo === 'vela').map(d => d.cdv)
  const cdvBouq = data.filter(d => d.tipo === 'bouquet').map(d => d.cdv)
  const maxV = Math.max(...cdvVelas), minV = Math.min(...cdvVelas)
  const maxB = Math.max(...cdvBouq), minB = Math.min(...cdvBouq)

  const handleExportExcel = () => {
    const rows = data.map(d => ({
      Producto: d.nombre, Tipo: d.tipo === 'vela' ? 'Vela' : 'Bouquet',
      'Costo Variable': Math.round(d.cv), 'Costo Fijo': Math.round(d.cf),
      'Costo de Venta': Math.round(d.cdv), [`Utilidad ${Math.round(util * 100)}%`]: Math.round(d.pv),
      Ganancia: Math.round(d.ganancia),
    }))
    exportToExcel(rows, `Comparador_${Math.round(util * 100)}pct`)
    showToast('Excel descargado', 'success')
  }

  const handleExportPDF = () => {
    const cols = ['Producto', 'Tipo', 'C. Variable', 'C. Fijo', 'C. Venta', `Utilidad ${Math.round(util * 100)}%`, 'Ganancia']
    const rows = data.map(d => [d.nombre, d.tipo === 'vela' ? 'Vela' : 'Bouquet', fmt(d.cv), fmt(d.cf), fmt(d.cdv), fmt(d.pv), fmt(d.ganancia)])
    exportToPDF(cols, rows, `Comparador de Precios — Utilidad ${Math.round(util * 100)}%`, `Comparador_${Math.round(util * 100)}pct`)
    showToast('PDF descargado', 'success')
  }

  return (
    <div>
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
          <h3>Comparador de Precios de Venta</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <SearchBar value={search} onChange={setSearch} placeholder="Buscar..." />
            <ExportButtons onExcel={handleExportExcel} onPDF={handleExportPDF} />
          </div>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 20 }}>
            <span style={{ fontSize: '.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Utilidad:</span>
            <div className="filter-row">
              {pcts.map(p => (
                <button key={p} className={`filter-btn ${util === p ? 'active' : ''}`} onClick={() => setUtil(p)}>{Math.round(p * 100)}%</button>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label style={{ fontSize: '.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Personalizado:</label>
              <input className="form-input" type="number" min="5" max="90" value={Math.round(util * 100)} onChange={e => setUtil((+e.target.value || 40) / 100)} style={{ width: 80 }} />
              <span style={{ fontSize: '.82rem' }}>%</span>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead><tr>
                <th>Producto</th><th>Tipo</th>
                <th className="num">Costo Variable</th><th className="num">Costo Fijo</th>
                <th className="num">Costo de Venta</th><th className="num">Utilidad</th>
                <th className="num">Precio de Venta</th><th className="num">Ganancia</th>
              </tr></thead>
              <tbody>
                {data.map(d => {
                  const isMax = (d.tipo === 'vela' && d.cdv === maxV) || (d.tipo === 'bouquet' && d.cdv === maxB)
                  const isMin = (d.tipo === 'vela' && d.cdv === minV) || (d.tipo === 'bouquet' && d.cdv === minB)
                  return (
                    <tr key={d.id} style={{ background: isMax ? 'rgba(74,124,89,0.08)' : isMin ? 'rgba(212,167,106,0.08)' : undefined }}>
                      <td><b>{d.nombre}</b></td>
                      <td><span className={`badge badge-${d.tipo === 'vela' ? 'vela' : 'bouquet'}`}>{d.tipo === 'vela' ? 'Vela' : 'Bouquet'}</span></td>
                      <td className="num">{fmt(d.cv)}</td>
                      <td className="num">{fmt(d.cf)}</td>
                      <td className="num money">{fmt(d.cdv)}</td>
                      <td className="num text-brown" style={{ fontWeight: 600 }}>{Math.round(util * 100)}%</td>
                      <td className="num text-green" style={{ fontWeight: 700, fontSize: '.95rem' }}>{fmt(d.pv)}</td>
                      <td className="num text-green">{fmt(d.ganancia)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="text-muted mt-1">Verde = mayor precio en la categoria / Naranja = menor precio</p>
        </div>
      </div>
    </div>
  )
}
