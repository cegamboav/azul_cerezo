import type { PrismaClient } from "@azul/database";
import {
  syncRolePermissions,
  type PermissionSyncResult,
} from "./sync-permissions.js";

const SAFE_MESSAGES = new Set([
  "Falta DATABASE_URL.",
  "DATABASE_URL debe usar PostgreSQL.",
]);

export const SYNC_INVALID_ARGS = "Permission sync arguments are invalid.";

export const SYNC_FAILED = "Permission sync failed.";

export type SyncParseResult =
  | { ok: true; confirm: boolean }
  | { ok: false; message: string };

export interface PermissionSyncIO {
  openDatabase?: () => PrismaClient;
  stdout?: (message: string) => void;
  stderr?: (message: string) => void;
}

export function parsePermissionSyncArgs(
  argv: readonly string[],
): SyncParseResult {
  let confirm = false;
  for (const token of argv) {
    if (token !== "--confirm") {
      return { ok: false, message: SYNC_INVALID_ARGS };
    }
    if (confirm) {
      return { ok: false, message: SYNC_INVALID_ARGS };
    }
    confirm = true;
  }
  return { ok: true, confirm };
}

export function formatPermissionSync(result: PermissionSyncResult): string {
  const missing = result.gaps.reduce(
    (sum, gap) => sum + gap.permissionKeys.length,
    0,
  );
  if (missing === 0) {
    return [
      "Role permissions are already synchronized.",
      `Companies checked: ${result.companies}`,
      result.applied ? "Inserted permissions: 0" : "Missing permissions: 0",
      ...(result.applied ? [] : ["No changes were written."]),
      "",
    ].join("\n");
  }
  const lines = [
    result.applied
      ? "Role permissions synchronized."
      : "Role permission sync plan.",
    "",
  ];
  let currentSlug = "";
  for (const gap of result.gaps) {
    if (gap.companySlug !== currentSlug) {
      if (currentSlug !== "") {
        lines.push("");
      }
      currentSlug = gap.companySlug;
      lines.push(`Company: ${displayText(gap.companySlug)}`);
    }
    lines.push(`  ${gap.roleKey}: ${gap.permissionKeys.map(displayText).join(", ")}`);
  }
  lines.push("");
  lines.push(
    result.applied
      ? `Inserted permissions: ${missing}`
      : `Missing permissions: ${missing}`,
  );
  if (!result.applied) {
    lines.push("No changes were written.");
    lines.push("Re-run with --confirm to apply.");
  }
  lines.push("");
  return lines.join("\n");
}

export async function executePermissionSync(
  argv: readonly string[],
  io: PermissionSyncIO = {},
): Promise<number> {
  const parsed = parsePermissionSyncArgs(argv);
  if (!parsed.ok) {
    io.stderr?.(`${parsed.message}\n`);
    return 1;
  }
  if (!io.openDatabase) {
    io.stderr?.(`${SYNC_FAILED}\n`);
    return 1;
  }

  let prisma: PrismaClient;
  try {
    prisma = io.openDatabase();
  } catch (error) {
    io.stderr?.(`${publicFailure(error)}\n`);
    return 1;
  }

  try {
    const result = await syncRolePermissions(prisma, {
      confirm: parsed.confirm,
    });
    io.stdout?.(formatPermissionSync(result));
    return 0;
  } catch (error) {
    io.stderr?.(`${publicFailure(error)}\n`);
    return 1;
  } finally {
    await prisma.$disconnect();
  }
}

function displayText(value: string): string {
  return value.replace(/[\r\n]/g, "");
}

function publicFailure(error: unknown): string {
  if (error instanceof Error && SAFE_MESSAGES.has(error.message)) {
    return error.message;
  }
  return SYNC_FAILED;
}
