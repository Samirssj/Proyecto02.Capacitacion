import { describe, expect, it } from "vitest";
import Excel from "exceljs";
import { formatReportDate, reportFile, safeCellValue } from "./reports";

const headers = { nombre: "Nombre", capacidad: "Vacantes" };
const rows = [{ nombre: "=1+1", capacidad: 20 }];

describe("Motor de exportación RF07 (Excel y PDF)", () => {
  it("genera un libro legible con números y texto sin fórmulas", async () => {
    const file = await reportFile("Cursos", headers, rows, "xlsx");
    const book = new Excel.Workbook();
    await book.xlsx.load(await file.arrayBuffer());
    const sheet = book.getWorksheet("Cursos");
    expect(sheet.getCell("A2").value).toBe("=1+1");
    expect(sheet.getCell("B2").value).toBe(20);
  });

  it("genera un PDF con cabecera y cierre", async () => {
    const file = await reportFile("Cursos", headers, rows, "pdf");
    const data = await file.text();
    expect(data.startsWith("%PDF-")).toBe(true);
    expect(data.trim().endsWith("%%EOF")).toBe(true);
  });

  it("formatea fechas en es-PE y maneja valores nulos de forma segura", () => {
    expect(formatReportDate("2026-08-15")).toBe("15/08/2026");
    expect(formatReportDate(null)).toBe("—");
    expect(formatReportDate("")).toBe("—");
    expect(safeCellValue(null)).toBe("");
    expect(safeCellValue(undefined)).toBe("");
    expect(safeCellValue(42)).toBe(42);
    expect(safeCellValue("+SUM(A1:A5)")).toBe("+SUM(A1:A5)");
  });

  it("exporta los 5 reportes obligatorios RF07 a Excel (.xlsx) y PDF (.pdf) con totales y metadatos", async () => {
    const suite = [
      {
        title: "1. General de participantes inscritos",
        columns: {
          nombres: "Nombres",
          apellidos: "Apellidos",
          correo: "Correo",
          institucion: "Institución",
          cursos_activos: "Cursos activos",
          ultima_inscripcion: "Última inscripción",
        },
        records: [
          {
            nombres: "Ana",
            apellidos: "Quispe",
            correo: "ana@example.edu.pe",
            institucion: null,
            cursos_activos: 2,
            ultima_inscripcion: formatReportDate("2026-06-10"),
          },
        ],
        totals: { nombres: "TOTALES", apellidos: "1 participantes", cursos_activos: 2 },
      },
      {
        title: "2. Participantes por curso",
        columns: {
          codigo: "Constancia",
          curso_codigo: "Código",
          curso_nombre: "Curso",
          nombres: "Nombres",
          estado: "Estado",
        },
        records: [
          {
            codigo: "CONST-001",
            curso_codigo: "CAP-001",
            curso_nombre: "Arquitectura Web",
            nombres: "Ana",
            estado: "ACTIVA",
          },
        ],
        totals: { codigo: "TOTALES", curso_codigo: "1 registros", estado: "1 activas / 0 anuladas" },
      },
      {
        title: "3. Inscripciones por rango de fechas",
        columns: {
          codigo: "Constancia",
          curso_codigo: "Código",
          nombres: "Nombres",
          estado: "Estado",
          fecha: "Fecha",
        },
        records: [
          {
            codigo: "CONST-001",
            curso_codigo: "CAP-001",
            nombres: "Ana",
            estado: "ACTIVA",
            fecha: formatReportDate("2026-06-10"),
          },
        ],
        totals: { codigo: "TOTALES", curso_codigo: "1 inscripciones", estado: "1 activas" },
      },
      {
        title: "4. Cursos con mayor número de participantes",
        columns: {
          codigo: "Código",
          nombre: "Curso",
          capacidad: "Capacidad",
          inscritos: "Inscritos",
          disponibles: "Disponibles",
          ocupacion_pct: "Ocupación (%)",
        },
        records: [
          {
            codigo: "CAP-001",
            nombre: "Arquitectura Web",
            capacidad: 30,
            inscritos: 24,
            disponibles: 6,
            ocupacion_pct: 80,
          },
        ],
        totals: {
          codigo: "TOTALES",
          nombre: "1 cursos",
          capacidad: 30,
          inscritos: 24,
          disponibles: 6,
          ocupacion_pct: 80,
        },
      },
      {
        title: "5. Vacantes disponibles",
        columns: {
          codigo: "Código",
          nombre: "Curso",
          inicio: "Inicio",
          capacidad: "Capacidad",
          ocupadas: "Ocupadas",
          disponibles: "Disponibles",
        },
        records: [
          {
            codigo: "CAP-001",
            nombre: "Arquitectura Web",
            inicio: formatReportDate("2026-09-01"),
            capacidad: 30,
            ocupadas: 10,
            disponibles: 20,
          },
        ],
        totals: {
          codigo: "TOTALES",
          nombre: "1 cursos",
          capacidad: 30,
          ocupadas: 10,
          disponibles: 20,
        },
      },
    ];

    for (const rep of suite) {
      const xlsx = await reportFile(rep.title, rep.columns, rep.records, "xlsx", {
        subtitle: "Prueba automatizada RF07",
        totals: rep.totals,
      });
      const book = new Excel.Workbook();
      await book.xlsx.load(await xlsx.arrayBuffer());
      expect(book.worksheets.length).toBe(2);
      const dataSheet = book.worksheets[0];
      expect(dataSheet.rowCount).toBe(3); // header + 1 row + totals row
      expect(dataSheet.getRow(3).getCell(1).value).toBe("TOTALES");
      expect(book.getWorksheet("Resumen").getCell("B2").value).toBe(
        "Prueba automatizada RF07",
      );

      const pdf = await reportFile(rep.title, rep.columns, rep.records, "pdf", {
        subtitle: "Prueba automatizada RF07",
        totals: rep.totals,
      });
      const rawPdf = await pdf.text();
      expect(rawPdf.startsWith("%PDF-")).toBe(true);
      expect(rawPdf.trim().endsWith("%%EOF")).toBe(true);
    }
  });
});
