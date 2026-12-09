import type { ReportTable } from "./type";

const cell = (v: string) => `"${(v ?? "").replace(/"/g, '""')}"`;

export function renderReportCsv(table: ReportTable): string {
  const lines = [
    [table.title],
    [table.subtitle],
    [],
    table.column.map((c) => c.label),
    ...table.rows,
    ...(table.totals ? [table.totals] : []),
    [],
    ...(table.notes ?? []).map((n) => [n]),
  ];
  return (
    "\uFEFF" + lines.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n"
  );
}
import {
  getApproverIdentity,
  hasPermission,
  type AuthUser,
} from "@/lib/auth/authorization";
import { PERMISSIONS } from "@/lib/auth/permissions";

export function canExportReports(user: AuthUser): boolean {
  if (hasPermission(user, PERMISSIONS.REPORTS_EXPORT)) return true;
  return (getApproverIdentity(user)?.level ?? "STAFF") !== "STAFF";
}
