import type { ReportTable } from "./type";

export type ReportRowTone =
  | "present"
  | "onLeave"
  | "shortLeave"
  | "halfDay"
  | "holiday"
  | "weeklyOff";

const TONE_BY_STATUS: Record<string, ReportRowTone> = {
  Present: "present",
  "On leave": "onLeave",
  "Short leave": "shortLeave",
  "Half day": "halfDay",
  Holiday: "holiday",
  "Weekly off": "weeklyOff",
};

export const REPORT_ROW_CLASS: Record<ReportRowTone, string> = {
  present: "bg-green-100",
  onLeave: "bg-blue-100",
  shortLeave: "bg-yellow-100",
  halfDay: "bg-pink-100",
  // Pompadour is a dusty plum; a light tint keeps the row readable.
  holiday: "bg-pompadour/10",
  weeklyOff: "bg-gray-100",
};

export const REPORT_LEGEND: {
  label: string;
  tone: ReportRowTone;
  dotClass: string;
}[] = [
  { label: "On Leave", tone: "onLeave", dotClass: "bg-blue-200" },
  { label: "Short Leave", tone: "shortLeave", dotClass: "bg-yellow-200" },
  { label: "Present", tone: "present", dotClass: "bg-green-200" },
  { label: "Half Day", tone: "halfDay", dotClass: "bg-pink-200" },
  { label: "Holiday", tone: "holiday", dotClass: "bg-pompadour/30" },
  { label: "Weekly Off", tone: "weeklyOff", dotClass: "bg-gray-200" },
];

/**
 * Read the row's Status column instead of searching every cell, so a name or
 * remark containing "leave" cannot colour the wrong row.
 */
export function reportRowTone(
  table: Pick<ReportTable, "column">,
  row: readonly string[],
): ReportRowTone | null {
  const statusIndex = table.column.findIndex((c) => c.label === "Status");
  if (statusIndex < 0) return null;

  const status = row[statusIndex]?.trim();
  return status ? (TONE_BY_STATUS[status] ?? null) : null;
}

export function reportRowClass(
  table: Pick<ReportTable, "column">,
  row: readonly string[],
): string {
  const tone = reportRowTone(table, row);
  return tone ? REPORT_ROW_CLASS[tone] : "";
}
