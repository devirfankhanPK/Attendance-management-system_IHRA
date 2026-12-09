import type { ReportTable } from "./type";

export function parseColumnList(
  value: string | null | undefined,
  columnCount: number,
): number[] | null {
  if (value === null || value === undefined || value.trim() === "") return null;
  const picked = new Set<number>();
  for (const part of value.split(",")) {
    const n = Number(part.trim());
    if (Number.isInteger(n) && n >= 0 && n < columnCount) picked.add(n);
  }
  return [...picked].sort((a, b) => a - b);
}

export function selectColumns(
  table: ReportTable,
  indexes: number[],
): ReportTable {
  const pick = (row: string[]) => indexes.map((i) => row[i] ?? "");
  return {
    ...table,
    column: indexes.map((i) => table.column[i]),
    rows: table.rows.map(pick),
    totals: table.totals ? pick(table.totals) : undefined,
  };
}
