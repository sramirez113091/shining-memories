export function exportToExcel(data, filename) {
  import('xlsx').then(XLSX => {
    const ws = XLSX.utils.json_to_sheet(data)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Datos')
    XLSX.writeFile(wb, `${filename}.xlsx`)
  })
}

export function exportToPDF(columns, rows, title, filename) {
  Promise.all([import('jspdf'), import('jspdf-autotable')]).then(([jsPDFModule]) => {
    const jsPDF = jsPDFModule.default
    const d = new jsPDF('l', 'mm', 'a4')
    d.setFontSize(16)
    d.setTextColor(92, 58, 30)
    d.text(title, 14, 20)
    d.setFontSize(9)
    d.setTextColor(150)
    d.text('Shining Memories — Detalles que perfuman', 14, 27)
    d.text(new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' }), 14, 32)

    d.autoTable({
      startY: 38,
      head: [columns],
      body: rows,
      styles: { fontSize: 8, cellPadding: 3, font: 'helvetica' },
      headStyles: { fillColor: [122, 82, 48], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [255, 248, 240] },
      margin: { left: 14, right: 14 },
    })

    d.save(`${filename}.pdf`)
  })
}
