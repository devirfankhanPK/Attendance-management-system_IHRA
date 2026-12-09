import {
  evaluateDay,
  withoutEarlyLeaveRule,
  type DayResult,
  type DayType,
  type RuleConfig,
} from "./attendance-rules";

export type LiveDayInput = {
  dayType: DayType;
  punches: number[];
  isToday: boolean;
  nowMinutes: number;
};

export function evaluateLiveDay(
  input: LiveDayInput,
  cfg: RuleConfig,
): { result: DayResult; note: string | null } {
  const shiftRunning =
    input.isToday &&
    input.dayType === "WORKING" &&
    input.nowMinutes < cfg.shiftEnd;

  const relaxed = withoutEarlyLeaveRule(cfg);
  const full = evaluateDay(
    { dayType: input.dayType, punches: input.punches },
    cfg,
  );
  const result = shiftRunning
    ? evaluateDay({ dayType: input.dayType, punches: input.punches }, relaxed)
    : full;
  const earlyRuleWaiting =
    shiftRunning && full.earlyLeaveStatus !== null
      ? "Early-leave rule is applied after the shift ends"
      : null;

  const stillInOffice =
    input.isToday &&
    input.dayType === "WORKING" &&
    input.nowMinutes < cfg.shiftEnd &&
    result.status === "INCOMPLETE" &&
    result.accepted.length === 1;
  if (!stillInOffice) return { result, note: earlyRuleWaiting };

  const arrival = result.accepted[0];
  const probe = evaluateDay(
    {
      dayType: input.dayType,
      punches: [...input.punches, Math.max(input.nowMinutes, arrival + cfg.duplicatePunchMinutes)],
    },
    relaxed,
  );
  if (probe.status === "ABSENT" || probe.status === "INCOMPLETE") {
    return { result, note: null };
  }

  return {
    result: {
      ...probe,
      checkOut: null,
      workingMinutes: 0,
      earlyLeaveMinutes: 0,
      overtimeMinutes: 0,
      accepted: result.accepted,
      remarks: result.remarks,
    },
    note: "Checked in, not checked out yet",
  };
}
