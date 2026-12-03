-- Holidays were sometimes added after the day had already been imported or
-- synced. Those attendance rows kept ABSENT / INCOMPLETE / WEEKEND, so reports
-- continued to show everyone as absent on a holiday. Bring existing holidays
-- in line with the calendar; manual HR corrections are left untouched.
UPDATE "Attendance" AS a
SET "status" = 'HOLIDAY',
    "remarks" = 'Holiday: ' || h."title",
    "updatedAt" = CURRENT_TIMESTAMP
FROM "Holiday" AS h
WHERE a."date" = h."date"
  AND a."isManual" = false
  AND a."status" IN ('ABSENT', 'INCOMPLETE', 'WEEKEND');
