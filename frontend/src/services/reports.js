export function formatReportDate(val) {
  if (val == null || val === "") return "—";
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return new Date(s + "T12:00:00").toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function safeCellValue(val) {
  if (val == null) return "";
  if (typeof val === "number") return Number.isFinite(val) ? val : "";
  if (typeof val === "boolean") return val ? "Sí" : "No";
  if (typeof val === "object") return String(val);
  return String(val);
}

function sanitizeSheetName(title) {
  const cleaned = String(title || "Reporte")
    .replace(/[:\\/?*[\]]/g, " ")
    .trim();
  return (cleaned || "Reporte").slice(0, 31);
}

export async function reportFile(
  title,
  columns,
  records,
  format,
  options = {},
) {
  const keys = Object.keys(columns);
  const headers = Object.values(columns);
  const rows = records.map((r) => keys.map((k) => safeCellValue(r?.[k])));
  const totalsRow = options.totals
    ? keys.map((k) => safeCellValue(options.totals[k]))
    : null;
  const generatedAt = new Date().toLocaleString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  if (format === "xlsx") {
    const { default: Excel } = await import("exceljs");
    const book = new Excel.Workbook();
    book.creator = "Capacitación Institucional";
    book.created = new Date();
    const sheet = book.addWorksheet(sanitizeSheetName(title), {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    sheet.addRow(headers);
    for (const row of rows) {
      const added = sheet.addRow(row);
      added.eachCell((cell) => {
        if (typeof cell.value === "string") {
          // Ensure ExcelJS keeps literal text cells (never formula objects).
          cell.value = String(cell.value);
        }
      });
    }
    sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1D1D1F" },
    };
    if (totalsRow) {
      const totalExcelRow = sheet.addRow(totalsRow);
      totalExcelRow.font = { bold: true, color: { argb: "FF1D1D1F" } };
      totalExcelRow.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFEFEFF4" },
      };
    }
    sheet.columns.forEach((col, i) => {
      const maxLen = Math.max(
        String(headers[i] || "").length,
        ...rows.map((r) => String(r[i] ?? "").length),
        totalsRow ? String(totalsRow[i] ?? "").length : 0,
      );
      col.width = Math.min(44, Math.max(14, maxLen + 4));
    });
    if (options.subtitle) {
      const meta = book.addWorksheet("Resumen");
      meta.addRow(["Reporte", String(title || "Reporte")]);
      meta.addRow(["Detalle / Filtros", String(options.subtitle)]);
      meta.addRow(["Registros", rows.length]);
      meta.addRow(["Generado (es-PE)", generatedAt]);
      meta.getColumn(1).width = 22;
      meta.getColumn(2).width = 54;
      meta.eachRow((row) => {
        row.getCell(1).font = { bold: true };
      });
    }
    return new Blob([await book.xlsx.writeBuffer()], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
  }

  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(15).text("Capacitación Institucional — " + title, 14, 15);
  doc
    .setFontSize(9)
    .setTextColor(90)
    .text(
      (options.subtitle ? options.subtitle + "  |  " : "") +
        "Registros: " +
        rows.length +
        "  |  Generado: " +
        generatedAt,
      14,
      21,
    );
  doc.setTextColor(29, 29, 31);
  autoTable(doc, {
    head: [headers],
    body: rows,
    foot: totalsRow ? [totalsRow] : undefined,
    startY: 26,
    styles: { fontSize: 8, overflow: "linebreak" },
    headStyles: { fillColor: [29, 29, 31], textColor: [255, 255, 255] },
    footStyles: {
      fillColor: [239, 239, 244],
      textColor: [29, 29, 31],
      fontStyle: "bold",
    },
    showHead: "everyPage",
    showFoot: "lastPage",
  });
  return doc.output("blob");
}
