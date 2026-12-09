
export type EmptyDayInput = {
  dayType: "WORKING" | "WEEKEND" | "HOLIDAY";
  onLeave: boolean;
  isFuture: boolean;
  isToday: boolean;
  shiftOver: boolean;
  dayHasRecords: boolean;
};

export type EmptyDayStatus =
  | "WEEKEND"
  | "HOLIDAY"
  | "ON_LEAVE"
  | "NOT_IN"
  | "ABSENT"
  | "NO_RECORD";

export function statusWithoutRecord(i: EmptyDayInput): EmptyDayStatus {
  if (i.dayType === "WEEKEND") return "WEEKEND";
  if (i.dayType === "HOLIDAY") return "HOLIDAY";
  if (i.onLeave) return "ON_LEAVE";
  if (i.isFuture) return "NO_RECORD";
  if (i.isToday && !i.shiftOver) return "NOT_IN";
  return i.dayHasRecords ? "ABSENT" : "NO_RECORD";
}

export function emptyDayNote(status: EmptyDayStatus): string | null {
  switch (status) {
    case "NOT_IN":
      return "No punch yet today";
    case "ABSENT":
      return "No punch recorded";
    case "ON_LEAVE":
      return "Approved leave";
    default:
      return null;
  }
}
