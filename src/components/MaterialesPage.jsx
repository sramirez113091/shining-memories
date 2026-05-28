import { useState } from 'react'
import { Plus, Edit3, Trash2, Save } from 'lucide-react'
import { fmt, nextId } from '../utils'
import Modal from './Modal'
import SearchBar from './SearchBar'

export default function MaterialesPage({ ceras, setCeras, fragancias, setFragancias, envases, setEnvases, moldes, setMoldes, showToast }) {
  const [tab, setTab] = useState('ceras')
  const [editing, setEditing] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')

  const tabs = [
    { key: 'ceras', label: 'Ceras', singular: 'Cera', items: ceras, setItems: setCeras, fields: [{ key: 'nombre', label: 'Nombre de la cera', type: 'text' }, { key: 'precio_gramo', label: 'Precio por gramo (COP)', type: 'number' }] },
    { key: 'fragancias', label: 'Fragancias', singular: 'Fragancia', items: fragancias, setItems: setFragancias, fields: [{ key: 'nombre', label: 'Nombre de la fragancia', type: 'text' }, { key: 'precio_gramo', label: 'Precio por gramo (COP)', type: 'number' }] },
    { key: 'envases', label: 'Envases', singular: 'Envase', items: envases, setItems: setEnvases, fields: [{ key: 'nombre', label: 'Nombre del envase', type: 'text' }, { key: 'precio', label: 'Precio del envase (COP)', type: 'number' }] },
    { key: 'moldes', label: 'Moldes', singular: 'Molde', items: moldes, setItems: setMoldes, fields: [{ key: 'nombre', label: 'Nombre del molde', type: 'text' }, { key: 'valor', label: 'Valor por vela (COP)', type: 'number' }] },
  ]

  const current = tabs.find(t => t.key === tab)
  const valueKey = current.fields[1].key

  const filteredItems = search.trim()
    ? current.items.filter(item => item.nombre.toLowerCase().includes(search.toLowerCase()))
    : current.items

  const openNew = () => {
    const obj = { id: 0 }
    current.fields.forEach(f => obj[f.key] = f.type === 'number' ? 0 : '')
    setEditing(obj)
    setShowModal(true)
  }

  const openEdit = (item) => { setEditing({ ...item }); setShowModal(true) }

  const handleSave = () => {
    if (!editing.nombre || !editing.nombre.trim()) return
    if (editing.id === 0) {
      current.setItems(prev => [...prev, { ...editing, id: nextId(prev) }])
      showToast(`${current.singular} "${editing.nombre}" creada`, 'success')
    } else {
      current.setItems(prev => prev.map(i => i.id === editing.id ? editing : i))
      showToast(`${current.singular} "${editing.nombre}" actualizada`, 'success')
    }
    setShowModal(false)
  }

  const handleDelete = (id) => {
    if (confirm('Eliminar este elemento?')) {
      current.setItems(prev => prev.filter(i => i.id !== id))
      showToast('Eliminado', 'success')
    }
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
                  {t.label} ({t.items.length})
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
              <th className="num">{current.fields[1].label}</th>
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
                  <td className="num money">{fmt(item[valueKey])}</td>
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

      {showModal && editing && (
        <Modal
          title={editing.id === 0 ? `Nueva ${current.singular}` : `Editar ${current.singular}: ${editing.nombre || ''}`}
          onClose={() => setShowModal(false)}
          footer={<>
            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleSave}><Save size={16} /> {editing.id === 0 ? `Guardar` : 'Actualizar'}</button>
          </>}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {current.fields.map(f => (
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
