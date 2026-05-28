import { FileSpreadsheet, FileText } from 'lucide-react'

export default function ExportButtons({ onExcel, onPDF }) {
  return (
    <div className="export-group">
      <button className="export-btn" onClick={onExcel} title="Exportar a Excel">
        <FileSpreadsheet size={14} /> Excel
      </button>
      <button className="export-btn" onClick={onPDF} title="Exportar a PDF">
        <FileText size={14} /> PDF
      </button>
    </div>
  )
}
