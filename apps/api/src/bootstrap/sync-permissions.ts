import type { PrismaClient } from "@azul/database";
import {
  ROLE_KEYS,
  ROLE_PERMISSIONS,
  type RoleKey,
} from "../modules/core/permissions.js";

const SYNC_LOCK =
  "SELECT pg_advisory_xact_lock(hashtext('azul-role-permission-sync')::bigint)";

export interface PermissionGap {
  companySlug: string;
  roleKey: RoleKey;
  permissionKeys: string[];
}

export interface PermissionSyncResult {
  applied: boolean;
  companies: number;
  gaps: PermissionGap[];
}

interface PlannedGap extends PermissionGap {
  companyId: string;
  roleId: string;
}

interface PermissionPlan {
  companies: number;
  gaps: PlannedGap[];
}

type PermissionSyncDb = Pick<PrismaClient, "company" | "rolePermission">;

export interface SyncRolePermissionsOptions {
  confirm: boolean;
  beforeCommit?: () => Promise<void>;
}

function isRoleKey(value: string): value is RoleKey {
  return (ROLE_KEYS as readonly string[]).includes(value);
}

export async function syncRolePermissions(
  prisma: PrismaClient,
  options: SyncRolePermissionsOptions,
): Promise<PermissionSyncResult> {
  if (!options.confirm) {
    const plan = await readPlan(prisma);
    return { applied: false, companies: plan.companies, gaps: plan.gaps };
  }

  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(SYNC_LOCK);
    const plan = await readPlan(tx);
    for (const gap of plan.gaps) {
      const created = await tx.rolePermission.createMany({
        data: gap.permissionKeys.map((permissionKey) => ({
          companyId: gap.companyId,
          roleId: gap.roleId,
          permissionKey,
        })),
      });
      if (created.count !== gap.permissionKeys.length) {
        throw new Error("Permission sync failed.");
      }
    }
    if (options.beforeCommit) {
      await options.beforeCommit();
    }
    return { applied: true, companies: plan.companies, gaps: plan.gaps };
  });
}

async function readPlan(db: PermissionSyncDb): Promise<PermissionPlan> {
  const companies = await db.company.findMany({
    orderBy: { slug: "asc" },
    select: {
      id: true,
      slug: true,
      roles: {
        select: {
          id: true,
          key: true,
          permissions: { select: { permissionKey: true } },
        },
      },
    },
  });
  const gaps: PlannedGap[] = [];
  for (const company of companies) {
    const roles = [...company.roles].sort(
      (left, right) => roleOrder(left.key) - roleOrder(right.key),
    );
    for (const role of roles) {
      if (!isRoleKey(role.key)) {
        continue;
      }
      const present = new Set(
        role.permissions.map((permission) => permission.permissionKey),
      );
      const missing = ROLE_PERMISSIONS[role.key].filter(
        (permissionKey) => !present.has(permissionKey),
      );
      if (missing.length === 0) {
        continue;
      }
      gaps.push({
        companyId: company.id,
        companySlug: company.slug,
        roleId: role.id,
        roleKey: role.key,
        permissionKeys: [...missing],
      });
    }
  }
  return { companies: companies.length, gaps };
}

function roleOrder(roleKey: string): number {
  const index = (ROLE_KEYS as readonly string[]).indexOf(roleKey);
  return index === -1 ? ROLE_KEYS.length : index;
}
