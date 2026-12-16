export async function reportFile(title, columns, records, format) {
  const rows = records.map((r) => Object.keys(columns).map((k) => r[k] ?? ""));
  const headers = Object.values(columns);
  if (format === "xlsx") {
    const { default: Excel } = await import("exceljs");
    const book = new Excel.Workbook();
    const sheet = book.addWorksheet(title, {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    sheet.addRow(headers);
    sheet.addRows(rows);
    sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF374698" },
    };
    sheet.columns.forEach((col) => {
      col.width = 28;
    });
    return new Blob([await book.xlsx.writeBuffer()], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
  }
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(16).text("Capacitación institucional / " + title, 14, 16);
  autoTable(doc, {
    head: [headers],
    body: rows,
    startY: 23,
    styles: { fontSize: 8, overflow: "linebreak" },
    headStyles: { fillColor: [55, 70, 152] },
    showHead: "everyPage",
  });
  return doc.output("blob");
}
