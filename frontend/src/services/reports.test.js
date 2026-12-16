import { expect, it } from "vitest";
import { reportFile } from "./reports";
import Excel from "exceljs";
const headers = { nombre: "Nombre", capacidad: "Vacantes" };
const rows = [{ nombre: "=1+1", capacidad: 20 }];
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
