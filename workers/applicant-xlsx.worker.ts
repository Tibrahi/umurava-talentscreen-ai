import * as XLSX from "xlsx";

type Message = { type: "preview"; buffer: ArrayBuffer } | { type: "start" | "continue" };

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<Message>) => void) | null;
  postMessage: (message: unknown) => void;
};
let worksheet: XLSX.WorkSheet | null = null;
let header: string[] = [];
let nextRow = 1;
let endRow = 0;
let startColumn = 0;
let endColumn = 0;
let waiting = false;

function readBatch(start: number, end: number): Record<string, string>[] {
  if (!worksheet) return [];
  const values = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    raw: false,
    blankrows: false,
    range: { s: { r: start, c: startColumn }, e: { r: end, c: endColumn } },
  });
  return values.map((cells) => Object.fromEntries(header.map((name, index) => [name, String(cells[index] ?? "")])));
}

scope.onmessage = (event: MessageEvent<Message>) => {
  try {
    if (event.data.type === "preview") {
      const workbook = XLSX.read(event.data.buffer, { type: "array", cellDates: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) throw new Error("The workbook has no readable worksheet.");
      worksheet = sheet;
      const bounds = XLSX.utils.decode_range(sheet["!ref"] ?? "A1:A1");
      startColumn = bounds.s.c;
      endColumn = bounds.e.c;
      endRow = bounds.e.r;
      const headerRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1, raw: false, blankrows: false,
        range: { s: { r: bounds.s.r, c: bounds.s.c }, e: { r: bounds.s.r, c: bounds.e.c } },
      });
      header = (headerRows[0] ?? []).map((cell, index) => String(cell ?? `column_${index + 1}`).trim() || `column_${index + 1}`);
      nextRow = bounds.s.r + 1;
      const preview = readBatch(nextRow, Math.min(endRow, nextRow + 49));
      nextRow = Math.min(endRow + 1, nextRow + 50);
      scope.postMessage({ type: "preview", rows: preview });
    } else if (event.data.type === "start" && !waiting) {
      if (!worksheet) throw new Error("The spreadsheet is no longer available. Upload it again.");
      if (nextRow > endRow) scope.postMessage({ type: "done" });
      else {
        const rows = readBatch(nextRow, Math.min(endRow, nextRow + 499));
        nextRow = Math.min(endRow + 1, nextRow + 500);
        waiting = true;
        scope.postMessage({ type: "batch", rows });
      }
    } else if (event.data.type === "continue" && waiting) {
      waiting = false;
      if (nextRow > endRow) scope.postMessage({ type: "done" });
      else {
        const rows = readBatch(nextRow, Math.min(endRow, nextRow + 499));
        nextRow = Math.min(endRow + 1, nextRow + 500);
        waiting = true;
        scope.postMessage({ type: "batch", rows });
      }
    }
  } catch (error) {
    scope.postMessage({ type: "error", error: error instanceof Error ? error.message : "Unable to read this spreadsheet." });
  }
};
