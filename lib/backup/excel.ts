import { columnsOf, sheetNameOf, toCellValue } from "@/lib/backup/formats";
import type { BackupData } from "@/lib/backup/types";

/** Excel workbook with one sheet per table (exceljs loaded on demand). */
export async function buildExcelBackup(data: BackupData): Promise<Blob> {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SWD Guideline";
  workbook.created = new Date();

  for (const { source, rows } of data) {
    const sheet = workbook.addWorksheet(sheetNameOf(source));
    const columns = columnsOf(rows);
    sheet.columns = columns.map((key) => ({
      header: key,
      key,
      width: Math.min(60, Math.max(12, key.length + 2)),
    }));
    for (const row of rows) {
      sheet.addRow(
        Object.fromEntries(columns.map((c) => [c, toCellValue(row[c])])),
      );
    }
    sheet.getRow(1).font = { bold: true };
    sheet.views = [{ state: "frozen", ySplit: 1 }];
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
