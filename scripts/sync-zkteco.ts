import "dotenv/config";
import { createHash } from "node:crypto";
import { ZKTecoClient } from "@graphland/zkteco";
import { prisma } from "../lib/prisma";
import { processDevicePunches } from "../services/device-attendance.service";
import {
  recordSyncFailure,
  recordSyncSuccess,
} from "../services/sync-status.service";
import {
  parseDeviceTimeMode,
  toOfficeClock,
} from "../lib/attendance/office-clock";

const DEVICE_ID = process.env.ZK_DEVICE_ID ?? "uface800-main";
const DEVICE_IP = process.env.ZK_DEVICE_IP;
const DEVICE_PORT = Number(process.env.ZK_DEVICE_PORT ?? 4370);
const COMM_KEY = Number(process.env.ZK_COMM_KEY ?? 0);
const POLL_INTERVAL_MS = Number(process.env.ZK_POLL_INTERVAL_MS ?? 60_000);
const TIME_MODE = parseDeviceTimeMode(process.env.ZK_TIME_MODE);

if (!DEVICE_IP) {
  throw new Error("Missing ZK_DEVICE_IP in .env");
}

type DeviceRecord = {
  userSn?: number;
  deviceUserId: string;
  recordTime: Date;
  punch?: number;
  punchLabel?: string;
  status?: number;
  statusLabel?: string;
  [key: string]: unknown;
};

function normalizeRecord(record: DeviceRecord) {
  const deviceUserId = String(record.deviceUserId ?? "").trim();
  const rawRecordTime = new Date(record.recordTime);

  if (!deviceUserId || Number.isNaN(rawRecordTime.getTime())) {
    console.warn("Skipping invalid device record:", record);
    return null;
  }

  const originalRecordTime = rawRecordTime.toISOString();

  const punchedAt = toOfficeClock(rawRecordTime, TIME_MODE);

  const sourceKey = createHash("sha256")
    .update(
      JSON.stringify([
        DEVICE_ID,
        record.userSn ?? null,
        deviceUserId,
        originalRecordTime,
        record.punch ?? null,
        record.status ?? null,
      ]),
    )
    .digest("hex");

  return {
    deviceId: DEVICE_ID,
    deviceUserId,
    punchedAt,
    punchState: record.punch ?? null,
    verifyMode: record.status ?? null,
    sourceKey,
    rawData: JSON.parse(JSON.stringify(record)),
  };
}

async function syncOnce() {
  const client = new ZKTecoClient({
    ip: DEVICE_IP!,
    port: DEVICE_PORT,
    timeout: 10_000,
    commKey: COMM_KEY,
  });

  let connected = false;

  try {
    console.log(
      `[${new Date().toISOString()}] Connecting to ${DEVICE_IP}:${DEVICE_PORT}`,
    );

    await client.connect();
    connected = true;

    const info = await client.getInfo();
    console.log("Device information:", info);

    const records = (await client.getAttendances()) as DeviceRecord[];
    console.log(`Retrieved ${records.length} attendance records.`);

    if (!timeChecked && records.length > 0) {
      const last = records[records.length - 1];
      const raw = new Date(last.recordTime);
      console.log(
        `Time check (latest punch of user ${last.deviceUserId}): ` +
          `library gave ${raw.toString()} = ${raw.toISOString()}; ` +
          `saved as office time ${toOfficeClock(raw, TIME_MODE).toISOString()} ` +
          `(mode "${TIME_MODE}"). The saved time should equal the time shown on the device.`,
      );
      timeChecked = true;
    }

    let inserted = 0;
    let invalid = 0;

    for (let i = 0; i < records.length; i += 500) {
      const normalized = records.slice(i, i + 500).map(normalizeRecord);

      invalid += normalized.filter((record) => record === null).length;

      const validRecords = normalized.filter(
        (record): record is NonNullable<typeof record> => record !== null,
      );

      if (!validRecords.length) continue;

      const result = await prisma.devicePunch.createMany({
        data: validRecords,
        skipDuplicates: true,
      });

      inserted += result.count;
    }

    console.log(
      `Sync finished: retrieved=${records.length}, ` +
        `inserted=${inserted}, invalid=${invalid}`,
    );

    await processDevicePunches(attendanceInitialized ? { sinceDays: 2 } : {});
    attendanceInitialized = true;

    await recordSyncSuccess(
      DEVICE_ID,
      records.length,
      inserted,
      Math.round(POLL_INTERVAL_MS / 1000),
    );
  } finally {
    if (connected) {
      await client.disconnect();
    }
  }
}

let stopping = false;
let running = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let attendanceInitialized = false;
let timeChecked = false;

async function poll() {
  if (stopping || running) return;

  running = true;

  try {
    await syncOnce();
  } catch (error) {
    console.error("uFace800 sync failed:", error);
    try {
      await recordSyncFailure(
        DEVICE_ID,
        error instanceof Error ? error.message : String(error),
        Math.round(POLL_INTERVAL_MS / 1000),
      );
    } catch (heartbeatError) {
      console.error("Could not record sync failure:", heartbeatError);
    }
  } finally {
    running = false;
  }

  if (!stopping) {
    timer = setTimeout(() => void poll(), POLL_INTERVAL_MS);
  }
}

async function shutdown() {
  if (stopping) return;
  stopping = true;

  if (timer) clearTimeout(timer);

  console.log("Stopping synchronization worker...");

  while (running) {
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  await prisma.$disconnect();
  console.log("Worker stopped.");
}

process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());

console.log("Starting uFace800 attendance synchronization...");
void poll();
