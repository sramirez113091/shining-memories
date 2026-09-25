import { useState, useMemo } from 'react'
import { Edit3, Trash2, Calculator } from 'lucide-react'
import { fmt } from '../utils'
import SearchBar from './SearchBar'
import ExportButtons from './ExportButtons'
import { exportToExcel, exportToPDF } from '../hooks/useExport'

export default function ProductosPage({ productos, onDelete, showToast, onNavigate, onEditProduct }) {
  const [filter, setFilter] = useState('todos')
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    let list = filter === 'todos' ? productos : productos.filter(p => p.tipo === filter)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(p => p.nombre.toLowerCase().includes(q))
    }
    return list
  }, [productos, filter, search])

  const handleDelete = (id) => {
    if (confirm('¿Eliminar este producto?')) onDelete(id)
  }

  const handleExportExcel = () => {
    const data = filtered.map(p => ({
      Producto: p.nombre,
      Tipo: p.tipo === 'vela' ? 'Vela' : 'Bouquet',
      'Costo Variable': Math.round(p.cv),
      'Costo Fijo': Math.round(p.cf),
      'Costo de Venta': Math.round(p.cv + p.cf),
      'Precio 30%': Math.round((p.cv + p.cf) / (1 - 0.3)),
      'Precio 40%': Math.round((p.cv + p.cf) / (1 - 0.4)),
      'Precio 50%': Math.round((p.cv + p.cf) / (1 - 0.5)),
    }))
    exportToExcel(data, 'Productos_ShiningMemories')
    showToast('Excel descargado', 'success')
  }

  const handleExportPDF = () => {
    const cols = ['Producto', 'Tipo', 'C. Variable', 'C. Fijo', 'C. Venta', 'Precio 30%', 'Precio 40%', 'Precio 50%']
    const rows = filtered.map(p => {
      const cdv = p.cv + p.cf
      return [p.nombre, p.tipo === 'vela' ? 'Vela' : 'Bouquet', fmt(p.cv), fmt(p.cf), fmt(cdv), fmt(cdv / 0.7), fmt(cdv / 0.6), fmt(cdv / 0.5)]
    })
    exportToPDF(cols, rows, 'Catalogo de Productos', 'Productos_ShiningMemories')
    showToast('PDF descargado', 'success')
  }

  return (
    <div>
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 200 }}>
            <h3>Catalogo de Productos</h3>
            <div className="filter-row" style={{ marginLeft: 12 }}>
              {['todos', 'vela', 'bouquet'].map(f => (
                <button key={f} className={`filter-btn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
                  {f === 'todos' ? 'Todos' : f === 'vela' ? 'Velas' : 'Bouquets'}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <SearchBar value={search} onChange={setSearch} placeholder="Buscar producto..." />
            <ExportButtons onExcel={handleExportExcel} onPDF={handleExportPDF} />
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate('calculadora')}>
              <Calculator size={16} /> Crear Nuevo
            </button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Producto</th>
                <th>Tipo</th>
                <th className="num">Costo Variable</th>
                <th className="num">Costo Fijo</th>
                <th className="num">Costo de Venta</th>
                <th className="num">Precio 30%</th>
                <th className="num">Precio 40%</th>
                <th className="num">Precio 50%</th>
                <th style={{ width: 90, textAlign: 'center' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={10} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                  {search ? `Sin resultados para "${search}"` : 'No hay productos'}
                </td></tr>
              )}
              {filtered.map((p, i) => {
                const cdv = p.cv + p.cf
                return (
                  <tr key={p.id}>
                    <td style={{ color: 'var(--text-muted)', fontSize: '.78rem' }}>{i + 1}</td>
                    <td>
                      <b>{p.nombre}</b>
                      {p.heredado && <div className="text-muted" style={{ fontSize: '.72rem' }} title="Costo ingresado a mano: no se actualiza con los precios. Edítalo para asignarle materiales.">Sin receta · costo manual</div>}
                    </td>
                    <td><span className={`badge badge-${p.tipo === 'vela' ? 'vela' : 'bouquet'}`}>{p.tipo === 'vela' ? 'Vela' : 'Bouquet'}</span></td>
                    <td className="num">{fmt(p.cv)}</td>
                    <td className="num">{fmt(p.cf)}</td>
                    <td className="num money">{fmt(cdv)}</td>
                    <td className="num">{fmt(cdv / (1 - 0.3))}</td>
                    <td className="num">{fmt(cdv / (1 - 0.4))}</td>
                    <td className="num" style={{ color: 'var(--green)', fontWeight: 700 }}>{fmt(cdv / (1 - 0.5))}</td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        <button className="btn-icon" onClick={() => onEditProduct(p)} title="Editar"><Edit3 size={15} /></button>
                        <button className="btn-icon danger" onClick={() => handleDelete(p.id)} title="Eliminar"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
