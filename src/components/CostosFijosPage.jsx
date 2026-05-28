import { fmt, getCostoHora, getDeprHora } from '../utils'

export default function CostosFijosPage({ costosFijos, setCostosFijos }) {
  const upd = (key, val) => setCostosFijos(prev => ({ ...prev, [key]: +val || 0 }))
  const totalMes = costosFijos.transporte + costosFijos.arriendo + costosFijos.servicios + costosFijos.salario + costosFijos.publicidad + costosFijos.otros
  const horasMes = costosFijos.dias * costosFijos.horas
  const costoHora = totalMes / horasMes
  const deprHora = getDeprHora(costosFijos)

  return (
    <div>
      <div className="card mb-3">
        <div className="card-header"><h3>Costos Fijos Mensuales</h3></div>
        <div className="card-body">
          <p className="text-muted mb-2">Modifica los valores para que se recalculen automaticamente todas las calculadoras.</p>
          <div className="cf-grid">
            <div className="cf-card">
              <h4>Gastos Operativos / Mes</h4>
              {[['transporte', 'Transporte'], ['arriendo', 'Arriendo'], ['servicios', 'Servicios'], ['salario', 'Salario'], ['publicidad', 'Publicidad'], ['otros', 'Otros']].map(([k, l]) => (
                <div className="cf-row" key={k}><label>{l}</label><input type="number" value={costosFijos[k]} onChange={e => upd(k, e.target.value)} /></div>
              ))}
              <div className="cf-total"><span>Total mensual</span><span>{fmt(totalMes)}</span></div>
            </div>
            <div className="cf-card">
              <h4>Depreciacion Herramientas</h4>
              {[['cameo', 'CAMEO (precio)'], ['impresora', 'Impresora (precio)'], ['utensilios', 'Utensilios cera (precio)']].map(([k, l]) => (
                <div className="cf-row" key={k}><label>{l}</label><input type="number" value={costosFijos[k]} onChange={e => upd(k, e.target.value)} /></div>
              ))}
              <p className="text-muted mt-1">Depreciacion a 24 meses al 10% del valor mensual.</p>
              <div className="cf-total"><span>Deprec. total/hora</span><span>{fmt(deprHora)}</span></div>
            </div>
            <div className="cf-card">
              <h4>Jornada de Trabajo</h4>
              <div className="cf-row"><label>Dias trabajados/mes</label><input type="number" value={costosFijos.dias} onChange={e => upd('dias', e.target.value)} /></div>
              <div className="cf-row"><label>Horas trabajadas/dia</label><input type="number" value={costosFijos.horas} onChange={e => upd('horas', e.target.value)} /></div>
              <div className="cf-total" style={{ flexDirection: 'column', gap: 6, alignItems: 'stretch' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Horas/mes</span><span>{horasMes}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Costo fijo/hora</span><span>{fmt(costoHora)}</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h3>Impacto en Precios segun Tasa de Produccion</h3></div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead><tr>
                <th>Tasa de produccion</th>
                <th className="num">Mano de Obra / u</th>
                <th className="num">Deprec. Herram. / u</th>
                <th className="num">Costo Fijo / unidad</th>
              </tr></thead>
              <tbody>
                {[1, 2, 3, 5, 10].map(vph => (
                  <tr key={vph}>
                    <td>{vph} vela{vph > 1 ? 's' : ''}/hora</td>
                    <td className="num">{fmt(costoHora / vph)}</td>
                    <td className="num">{fmt(deprHora)}</td>
                    <td className="num money">{fmt(costoHora / vph + deprHora)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
