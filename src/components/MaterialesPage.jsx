import { useState } from 'react'
import { Plus, Edit3, Trash2, Save } from 'lucide-react'
import { fmt } from '../utils'
import Modal from './Modal'
import SearchBar from './SearchBar'

export default function MaterialesPage({ porTipo, onSave, onDelete }) {
  const [tab, setTab] = useState('cera')
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')

  const tabs = [
    { key: 'cera', label: 'Ceras', singular: 'Cera', nombreLabel: 'Nombre de la cera', precioLabel: 'Precio por gramo (COP)' },
    { key: 'fragancia', label: 'Fragancias', singular: 'Fragancia', nombreLabel: 'Nombre de la fragancia', precioLabel: 'Precio por gramo (COP)' },
    { key: 'envase', label: 'Envases', singular: 'Envase', nombreLabel: 'Nombre del envase', precioLabel: 'Precio del envase (COP)' },
    { key: 'molde', label: 'Moldes', singular: 'Molde', nombreLabel: 'Nombre del molde', precioLabel: 'Valor por vela (COP)' },
  ]

  const current = tabs.find(t => t.key === tab)
  const items = porTipo[tab]
  const fields = [{ key: 'nombre', label: current.nombreLabel, type: 'text' }, { key: 'precio', label: current.precioLabel, type: 'number' }]

  const filteredItems = search.trim()
    ? items.filter(item => item.nombre.toLowerCase().includes(search.toLowerCase()))
    : items

  const openNew = () => setEditing({ tipo: tab, nombre: '', precio: 0 })
  const openEdit = (item) => setEditing({ ...item })

  const handleSave = async () => {
    if (!editing.nombre || !editing.nombre.trim()) return
    const ok = await onSave(editing, `${current.singular} "${editing.nombre}" ${editing.id ? 'actualizada' : 'creada'}`)
    if (ok) setEditing(null)
  }

  const handleDelete = (id) => {
    if (confirm('¿Eliminar este elemento?')) onDelete(id)
  }

  return (
    <div>
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
            <h3>Materiales</h3>
            <div className="filter-row" style={{ marginLeft: 12 }}>
              {tabs.map(t => (
                <button key={t.key} className={`filter-btn ${tab === t.key ? 'active' : ''}`} onClick={() => { setTab(t.key); setSearch('') }}>
                  {t.label} ({porTipo[t.key].length})
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <SearchBar value={search} onChange={setSearch} placeholder={`Buscar ${current.label.toLowerCase()}...`} />
            <button className="btn btn-primary btn-sm" onClick={openNew}>
              <Plus size={16} /> Nueva {current.singular}
            </button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr>
              <th>#</th>
              <th>Nombre</th>
              <th className="num">{current.precioLabel}</th>
              <th style={{ width: 90, textAlign: 'center' }}>Acciones</th>
            </tr></thead>
            <tbody>
              {filteredItems.length === 0 && (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                  {search ? `Sin resultados para "${search}"` : `No hay ${current.label.toLowerCase()}`}
                </td></tr>
              )}
              {filteredItems.map((item, i) => (
                <tr key={item.id}>
                  <td style={{ color: 'var(--text-muted)', fontSize: '.78rem' }}>{i + 1}</td>
                  <td><b>{item.nombre}</b></td>
                  <td className="num money">{fmt(item.precio)}</td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                      <button className="btn-icon" onClick={() => openEdit(item)}><Edit3 size={15} /></button>
                      <button className="btn-icon danger" onClick={() => handleDelete(item.id)}><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <Modal
          title={!editing.id ? `Nueva ${current.singular}` : `Editar ${current.singular}: ${editing.nombre || ''}`}
          onClose={() => setEditing(null)}
          footer={<>
            <button className="btn btn-secondary" onClick={() => setEditing(null)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleSave}><Save size={16} /> {!editing.id ? `Guardar` : 'Actualizar'}</button>
          </>}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {fields.map(f => (
              <div className="form-group" key={f.key}>
                <label>{f.label}</label>
                <input className="form-input" type={f.type} value={editing[f.key]}
                  onChange={e => setEditing({ ...editing, [f.key]: f.type === 'number' ? +e.target.value || 0 : e.target.value })} />
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  )
}
