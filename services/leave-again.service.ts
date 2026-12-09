import "server-only";
import { prisma } from "@/lib/prisma";

export function getMyRejectedRequest(employeeId: string, id: string) {
  return prisma.leaveRequest.findFirst({
    where: { id, employeeId, status: "REJECTED" },
    select: { leaveTypeId: true, startDate: true, endDate: true, reason: true },
  });
}
