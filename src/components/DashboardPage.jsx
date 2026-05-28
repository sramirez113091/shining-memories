import ChartCanvas from './ChartCanvas'
import { fmt, getCostoHora } from '../utils'

export default function DashboardPage({ productos, costosFijos }) {
  const velas = productos.filter(p => p.tipo === 'vela')
  const bouquets = productos.filter(p => p.tipo === 'bouquet')
  const avgCdV = productos.reduce((s, p) => s + p.cv + p.cf, 0) / (productos.length || 1)
  const avgPV50 = productos.reduce((s, p) => s + (p.cv + p.cf) / (1 - 0.5), 0) / (productos.length || 1)

  const barData = {
    labels: productos.map(p => p.nombre.length > 14 ? p.nombre.substring(0, 14) + '...' : p.nombre),
    datasets: [
      { label: 'Costo Variable', data: productos.map(p => Math.round(p.cv)), backgroundColor: 'rgba(212,167,106,.7)', borderRadius: 6 },
      { label: 'Costo Fijo', data: productos.map(p => Math.round(p.cf)), backgroundColor: 'rgba(122,82,48,.7)', borderRadius: 6 },
    ],
  }

  const barOptions = {
    scales: {
      x: { stacked: true, ticks: { font: { size: 10 }, maxRotation: 45, minRotation: 45 } },
      y: { stacked: true, ticks: { callback: v => '$' + Math.round(v).toLocaleString('es-CO') } },
    },
    plugins: { legend: { position: 'top' } },
  }

  const pieData = {
    labels: ['Velas en Molde', 'Bouquets'],
    datasets: [{
      data: [velas.length, bouquets.length],
      backgroundColor: ['#E65100', '#4A7C59'],
      borderWidth: 3,
      borderColor: 'rgba(255,255,255,0.8)',
    }],
  }

  const ranked = [...productos].map(p => {
    const cdv = p.cv + p.cf
    const pv = cdv / (1 - 0.5)
    return { ...p, cdv, pv, ganancia: pv - cdv }
  }).sort((a, b) => b.ganancia - a.ganancia).slice(0, 5)

  const topBarData = {
    labels: ranked.map(p => p.nombre.length > 16 ? p.nombre.substring(0, 16) + '...' : p.nombre),
    datasets: [{
      label: 'Ganancia al 50%',
      data: ranked.map(p => Math.round(p.ganancia)),
      backgroundColor: 'rgba(74,124,89,.7)',
      borderRadius: 6,
    }],
  }

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Productos</div>
          <div className="stat-value">{productos.length}</div>
          <div className="stat-sub">{velas.length} velas / {bouquets.length} bouquets</div>
        </div>
        <div className="stat-card green">
          <div className="stat-label">Precio Venta Prom. (50%)</div>
          <div className="stat-value">{fmt(avgPV50)}</div>
          <div className="stat-sub">Utilidad del 50%</div>
        </div>
        <div className="stat-card flame">
          <div className="stat-label">Costo Venta Promedio</div>
          <div className="stat-value">{fmt(avgCdV)}</div>
          <div className="stat-sub">Variables + Fijos</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-label">Costo Fijo / Hora</div>
          <div className="stat-value">{fmt(getCostoHora(costosFijos))}</div>
          <div className="stat-sub">{costosFijos.dias}d x {costosFijos.horas}h = {costosFijos.dias * costosFijos.horas}h/mes</div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <div className="card-header"><h3>Costos por Producto (Apilados)</h3></div>
          <div className="card-body">
            <ChartCanvas type="bar" data={barData} options={barOptions} height={320} />
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3>Distribucion por Tipo</h3></div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <ChartCanvas type="doughnut" data={pieData} options={{ cutout: '65%' }} height={240} />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h3>Top 5 — Mayor Ganancia (Utilidad 50%)</h3></div>
        <div className="card-body">
          <ChartCanvas type="bar" data={topBarData} options={{
            indexAxis: 'y',
            scales: { x: { ticks: { callback: v => '$' + Math.round(v).toLocaleString('es-CO') } } },
            plugins: { legend: { display: false } },
          }} height={220} />
        </div>
      </div>
    </div>
  )
}
