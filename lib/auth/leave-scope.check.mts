import assert from "node:assert/strict";
import { employeeWhereFor, resolveLeaveScope as scope } from "./data-scope.ts";

const base = { permissions: [] as string[], departmentId: "d1" };

assert.deepEqual(scope({ ...base, permissions: ["leaves:request"], level: "DD" }), {
  kind: "DEPARTMENT",
  departmentId: "d1",
  departmentIds: ["d1"],
});

assert.deepEqual(
  scope({ ...base, level: "DD", chargeDepartmentIds: ["d2", "d1"] }),
  { kind: "DEPARTMENT", departmentId: "d1", departmentIds: ["d1", "d2"] },
);

assert.deepEqual(scope({ ...base, permissions: ["leaves:manage"], level: "STAFF" }), { kind: "ALL" });
assert.deepEqual(scope({ ...base, permissions: ["leaves:view"], level: "STAFF" }), { kind: "ALL" });
assert.deepEqual(scope({ ...base, permissions: ["leaves:manage"], level: "DD" }), { kind: "ALL" });

assert.deepEqual(scope({ ...base, level: "CEO" }), { kind: "ALL" });
assert.deepEqual(scope({ ...base, level: "CHAIRMAN" }), { kind: "ALL" });

assert.equal(
  scope({ ...base, permissions: ["attendance:view", "attendance:import"], level: "STAFF" }),
  null,
);
assert.equal(scope({ ...base, level: "STAFF" }), null);
assert.equal(scope({ permissions: [], level: "DD", departmentId: null }), null);

const dd = scope({ ...base, level: "DD", chargeDepartmentIds: ["d2"] })!;
assert.deepEqual(employeeWhereFor(dd, "d9"), { departmentId: { in: ["d1", "d2"] } });
assert.deepEqual(employeeWhereFor(dd, "d2"), { departmentId: "d2" });

console.log("leave scope: all checks passed");
