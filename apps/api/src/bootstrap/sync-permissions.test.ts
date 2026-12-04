import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { after, before, beforeEach, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createPrismaClient, type PrismaClient } from "@azul/database";
import {
  ROLE_KEYS,
  ROLE_NAMES,
  ROLE_PERMISSIONS,
  type RoleKey,
} from "../modules/core/permissions.js";
import {
  createEmbeddedCluster,
  destroyEmbeddedCluster,
  type EmbeddedCluster,
} from "../testing/embedded-postgres-cluster.test.js";
import {
  SYNC_FAILED,
  SYNC_INVALID_ARGS,
  executePermissionSync,
  formatPermissionSync,
  parsePermissionSyncArgs,
} from "./sync-execute.js";
import { syncRolePermissions } from "./sync-permissions.js";

const databaseName = "azul_permission_sync_test";

function repoRoot(): string {
  let current = path.dirname(fileURLToPath(import.meta.url));
  for (let depth = 0; depth < 8; depth += 1) {
    if (existsSync(path.join(current, "prisma.config.ts"))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }
  throw new Error("No se encontró la raíz del repositorio.");
}

function sqlStatements(source: string): string[] {
  return source
    .split(/;\s*(?:\r?\n|$)/)
    .map((part) => part.trim())
    .filter((part) =>
      part.split(/\r?\n/).some((line) => {
        const trimmed = line.trim();
        return trimmed !== "" && !trimmed.startsWith("--");
      }),
    );
}

async function applyMigrations(prisma: PrismaClient): Promise<void> {
  const migrationsDir = path.join(
    repoRoot(),
    "packages",
    "database",
    "prisma",
    "migrations",
  );
  const directories = readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  for (const directory of directories) {
    const sql = readFileSync(
      path.join(migrationsDir, directory, "migration.sql"),
      "utf8",
    );
    for (const statement of sqlStatements(sql)) {
      await prisma.$executeRawUnsafe(statement);
    }
  }
}

test("argumentos inválidos no abren la base", async () => {
  let opened = false;
  const stderr: string[] = [];
  const duplicate = await executePermissionSync(["--confirm", "--confirm"], {
    openDatabase() {
      opened = true;
      throw new Error("database was touched");
    },
    stderr(message) {
      stderr.push(message);
    },
  });
  const unknown = await executePermissionSync(["--apply"], {
    openDatabase() {
      opened = true;
      throw new Error("database was touched");
    },
    stderr(message) {
      stderr.push(message);
    },
  });
  assert.equal(duplicate, 1);
  assert.equal(unknown, 1);
  assert.equal(opened, false);
  assert.equal(stderr.join(""), `${SYNC_INVALID_ARGS}\n${SYNC_INVALID_ARGS}\n`);
  assert.equal(parsePermissionSyncArgs([]).ok, true);
  assert.equal(parsePermissionSyncArgs(["--confirm"]).ok, true);
});

test("un fallo de conexión no revela la URL", async () => {
  const secret = "postgresql://secret:secret@127.0.0.1:1/secret";
  const stderr: string[] = [];
  const code = await executePermissionSync(["--confirm"], {
    openDatabase() {
      throw new Error(secret);
    },
    stderr(message) {
      stderr.push(message);
    },
  });
  const missing = await executePermissionSync([], {
    openDatabase() {
      throw new Error("Falta DATABASE_URL.");
    },
    stderr(message) {
      stderr.push(message);
    },
  });
  assert.equal(code, 1);
  assert.equal(missing, 1);
  assert.equal(stderr[0], `${SYNC_FAILED}\n`);
  assert.equal(stderr[1], "Falta DATABASE_URL.\n");
  assert.equal(stderr.join("").includes(secret), false);
  assert.equal(stderr.join("").includes("postgresql://"), false);
});

test("el reporte no incluye identificadores internos", () => {
  const companyId = "company-id-must-stay-hidden";
  const roleId = "role-id-must-stay-hidden";
  const output = formatPermissionSync({
    applied: false,
    companies: 1,
    gaps: [
      {
        companySlug: "example-services",
        roleKey: "OWNER",
        permissionKeys: ["properties.read", "properties.write"],
      },
    ],
  });
  assert.equal(output.includes(companyId), false);
  assert.equal(output.includes(roleId), false);
  assert.equal(output.includes("postgresql://"), false);
  assert.equal(output.includes("Company: example-services"), true);
  assert.equal(output.includes("OWNER: properties.read, properties.write"), true);
  assert.equal(output.includes("Missing permissions: 2"), true);
  assert.equal(output.includes("No changes were written."), true);
  assert.equal(output.includes("Re-run with --confirm to apply."), true);
});

describe("sincronización de permisos contra PostgreSQL aislado", {
  concurrency: false,
  timeout: 120_000,
}, () => {
  let cluster: EmbeddedCluster | undefined;
  let connectionString = "";
  let prisma: PrismaClient | undefined;

  before(async () => {
    cluster = await createEmbeddedCluster({
      databaseName,
      dataDirPrefix: "azul-permission-sync-pg-",
    });
    connectionString = cluster.connectionString;
    prisma = createPrismaClient(connectionString);
    await applyMigrations(prisma);
  });

  beforeEach(async () => {
    await prisma?.$executeRawUnsafe(
      'TRUNCATE TABLE "Membership", "RolePermission", "Role", "PasswordHistory", "User", "Company", "CompanySetting", "CancellationPolicy", "CancellationPolicyTier" CASCADE',
    );
  });

  after(async () => {
    await prisma?.$disconnect();
    await destroyEmbeddedCluster(cluster);
  });

  function requirePrisma(): PrismaClient {
    if (!prisma) {
      throw new Error("PostgreSQL de prueba no está listo.");
    }
    return prisma;
  }

  async function seedCompany(
    slug: string,
    roles: ReadonlyArray<{ key: string; permissions: readonly string[] }>,
  ): Promise<{ companyId: string; roles: Map<string, string> }> {
    const db = requirePrisma();
    const company = await db.company.create({
      data: {
        legalName: slug,
        tradeName: slug,
        slug,
        phone: "5550100",
        email: `${slug}@example.com`,
        country: "US",
        region: "FL",
        currency: "USD",
        timezone: "America/New_York",
        locale: "es",
        primaryColor: "#123456",
      },
      select: { id: true },
    });
    const roleIds = new Map<string, string>();
    for (const role of roles) {
      const roleKey = role.key as RoleKey;
      const created = await db.role.create({
        data: {
          companyId: company.id,
          key: role.key,
          name: ROLE_NAMES[roleKey] ?? role.key,
        },
        select: { id: true },
      });
      roleIds.set(role.key, created.id);
      if (role.permissions.length > 0) {
        await db.rolePermission.createMany({
          data: role.permissions.map((permissionKey) => ({
            companyId: company.id,
            roleId: created.id,
            permissionKey,
          })),
        });
      }
    }
    return { companyId: company.id, roles: roleIds };
  }

  async function permissionRows(roleId: string): Promise<
    Array<{
      id: string;
      companyId: string;
      roleId: string;
      permissionKey: string;
      createdAt: number;
    }>
  > {
    const rows = await requirePrisma().rolePermission.findMany({
      where: { roleId },
      orderBy: { permissionKey: "asc" },
    });
    return rows.map((row) => ({
      id: row.id,
      companyId: row.companyId,
      roleId: row.roleId,
      permissionKey: row.permissionKey,
      createdAt: row.createdAt.getTime(),
    }));
  }

  function catalogRoles(except: readonly string[] = []): Array<{
    key: RoleKey;
    permissions: string[];
  }> {
    return ROLE_KEYS.map((key) => ({
      key,
      permissions: ROLE_PERMISSIONS[key].filter(
        (permission) => !except.includes(permission),
      ),
    }));
  }

  test("una empresa existente recibe los permisos faltantes de cada rol", async () => {
    const seeded = await seedCompany(
      "example-services",
      catalogRoles(["properties.read", "properties.write"]),
    );
    const before = await requirePrisma().rolePermission.count();
    const stdout: string[] = [];
    const code = await executePermissionSync(["--confirm"], {
      openDatabase: () => createPrismaClient(connectionString),
      stdout(message) {
        stdout.push(message);
      },
    });
    const db = requirePrisma();
    assert.equal(code, 0);
    assert.equal(await db.company.count(), 1);
    assert.equal(await db.user.count(), 0);
    assert.equal(await db.role.count(), ROLE_KEYS.length);
    assert.equal(await db.rolePermission.count(), before + 6);
    assert.equal(stdout.join("").includes("Inserted permissions: 6"), true);
    assert.equal(stdout.join("").includes(seeded.companyId), false);
    for (const key of ROLE_KEYS) {
      const roleId = seeded.roles.get(key);
      if (roleId === undefined) {
        throw new Error(`Falta el rol ${key}.`);
      }
      const actual = (await permissionRows(roleId))
        .map((row) => row.permissionKey)
        .sort();
      assert.deepEqual(actual, [...ROLE_PERMISSIONS[key]].sort());
    }
  });

  test("los permisos existentes no se eliminan ni se modifican", async () => {
    const seeded = await seedCompany("example-services", catalogRoles());
    const ownerId = seeded.roles.get("OWNER");
    if (ownerId === undefined) {
      throw new Error("Falta OWNER.");
    }
    const before = await permissionRows(ownerId);
    assert.equal(before.length, ROLE_PERMISSIONS.OWNER.length);
    const code = await executePermissionSync(["--confirm"], {
      openDatabase: () => createPrismaClient(connectionString),
      stdout() {
        return undefined;
      },
    });
    assert.equal(code, 0);
    assert.deepEqual(await permissionRows(ownerId), before);
    assert.equal(
      await requirePrisma().rolePermission.count(),
      ROLE_PERMISSIONS.OWNER.length +
        ROLE_PERMISSIONS.ADMIN.length +
        ROLE_PERMISSIONS.COORDINATOR.length,
    );
  });

  test("una segunda ejecución no crea duplicados", async () => {
    await seedCompany(
      "example-services",
      catalogRoles(["properties.read", "properties.write"]),
    );
    const first = await syncRolePermissions(requirePrisma(), { confirm: true });
    const afterFirst = await requirePrisma().rolePermission.findMany({
      select: { id: true, roleId: true, permissionKey: true },
      orderBy: [{ roleId: "asc" }, { permissionKey: "asc" }],
    });
    const second = await syncRolePermissions(requirePrisma(), { confirm: true });
    const afterSecond = await requirePrisma().rolePermission.findMany({
      select: { id: true, roleId: true, permissionKey: true },
      orderBy: [{ roleId: "asc" }, { permissionKey: "asc" }],
    });
    assert.equal(first.gaps.reduce((sum, gap) => sum + gap.permissionKeys.length, 0), 6);
    assert.deepEqual(second.gaps, []);
    assert.equal(second.applied, true);
    assert.deepEqual(afterSecond, afterFirst);
  });

  test("la constraint roleId y permissionKey rechaza un duplicado", async () => {
    const seeded = await seedCompany("example-services", [
      { key: "OWNER", permissions: ["clients.read"] },
    ]);
    const ownerId = seeded.roles.get("OWNER");
    if (ownerId === undefined) {
      throw new Error("Falta OWNER.");
    }
    await syncRolePermissions(requirePrisma(), { confirm: true });
    const count = await requirePrisma().rolePermission.count();
    await assert.rejects(
      () =>
        requirePrisma().rolePermission.create({
          data: {
            companyId: seeded.companyId,
            roleId: ownerId,
            permissionKey: "clients.read",
          },
        }),
      (error: unknown) =>
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002",
    );
    assert.equal(await requirePrisma().rolePermission.count(), count);
    const keys = (await permissionRows(ownerId)).map((row) => row.permissionKey);
    assert.equal(new Set(keys).size, keys.length);
  });

  test("una empresa con permisos parciales recibe únicamente los faltantes", async () => {
    const db = requirePrisma();
    const partial = await seedCompany("partial-services", [
      { key: "OWNER", permissions: ["clients.read", "legacy.keep"] },
      { key: "CUSTOM", permissions: ["legacy.keep"] },
    ]);
    const complete = await seedCompany("complete-services", catalogRoles());
    const ownerId = partial.roles.get("OWNER");
    const customId = partial.roles.get("CUSTOM");
    const completeOwnerId = complete.roles.get("OWNER");
    if (
      ownerId === undefined ||
      customId === undefined ||
      completeOwnerId === undefined
    ) {
      throw new Error("Faltan roles de la prueba parcial.");
    }
    const legacyBefore = await permissionRows(ownerId);
    const customBefore = await permissionRows(customId);
    const completeBefore = await permissionRows(completeOwnerId);
    const companiesBefore = await db.company.count();
    const rolesBefore = await db.role.count();
    const usersBefore = await db.user.count();
    const result = await syncRolePermissions(db, { confirm: true });
    const ownerAfter = await permissionRows(ownerId);
    const inserted = ownerAfter.filter(
      (row) => !legacyBefore.some((existing) => existing.id === row.id),
    );
    assert.deepEqual(
      result.gaps.map((gap) => ({
        companySlug: gap.companySlug,
        roleKey: gap.roleKey,
        permissionKeys: gap.permissionKeys,
      })),
      [
        {
          companySlug: "partial-services",
          roleKey: "OWNER",
          permissionKeys: ROLE_PERMISSIONS.OWNER.filter(
            (permission) => permission !== "clients.read",
          ),
        },
      ],
    );
    assert.equal(inserted.length, ROLE_PERMISSIONS.OWNER.length - 1);
    assert.deepEqual(
      ownerAfter.map((row) => row.permissionKey).sort(),
      [...ROLE_PERMISSIONS.OWNER, "legacy.keep"].sort(),
    );
    for (const existing of legacyBefore) {
      assert.deepEqual(
        ownerAfter.find((row) => row.id === existing.id),
        existing,
      );
    }
    assert.deepEqual(await permissionRows(customId), customBefore);
    assert.deepEqual(await permissionRows(completeOwnerId), completeBefore);
    assert.equal(await db.company.count(), companiesBefore);
    assert.equal(await db.role.count(), rolesBefore);
    assert.equal(await db.user.count(), usersBefore);
    assert.deepEqual(
      (
        await db.role.findMany({
          where: { companyId: partial.companyId },
          select: { key: true },
          orderBy: { key: "asc" },
        })
      ).map((role) => role.key),
      ["CUSTOM", "OWNER"],
    );
  });

  test("un error durante la sincronización no deja cambios parciales", async () => {
    await seedCompany(
      "example-services",
      catalogRoles(["properties.read", "properties.write"]),
    );
    const before = await requirePrisma().rolePermission.findMany({
      select: { id: true, permissionKey: true, roleId: true },
      orderBy: [{ roleId: "asc" }, { permissionKey: "asc" }],
    });
    await assert.rejects(
      () =>
        syncRolePermissions(requirePrisma(), {
          confirm: true,
          beforeCommit: () => Promise.reject(new Error("forced-sync-failure")),
        }),
      (error: unknown) =>
        error instanceof Error && error.message === "forced-sync-failure",
    );
    const after = await requirePrisma().rolePermission.findMany({
      select: { id: true, permissionKey: true, roleId: true },
      orderBy: [{ roleId: "asc" }, { permissionKey: "asc" }],
    });
    assert.deepEqual(after, before);
    assert.equal(
      after.some((row) => row.permissionKey.startsWith("properties.")),
      false,
    );
  });

  test("sin --confirm informa el plan y no escribe", async () => {
    await seedCompany(
      "example-services",
      catalogRoles(["properties.read", "properties.write"]),
    );
    const before = await requirePrisma().rolePermission.count();
    const stdout: string[] = [];
    const code = await executePermissionSync([], {
      openDatabase: () => createPrismaClient(connectionString),
      stdout(message) {
        stdout.push(message);
      },
    });
    const output = stdout.join("");
    assert.equal(code, 0);
    assert.equal(await requirePrisma().rolePermission.count(), before);
    assert.equal(output.startsWith("Role permission sync plan.\n"), true);
    assert.equal(output.includes("Company: example-services"), true);
    assert.equal(
      output.includes("  OWNER: properties.read, properties.write"),
      true,
    );
    assert.equal(
      output.includes("  ADMIN: properties.read, properties.write"),
      true,
    );
    assert.equal(
      output.includes("  COORDINATOR: properties.read, properties.write"),
      true,
    );
    assert.equal(output.includes("WORKER"), false);
    assert.equal(output.includes("CLIENT"), false);
    assert.equal(output.includes("Missing permissions: 6"), true);
    assert.equal(output.includes("No changes were written."), true);
    assert.equal(output.includes("Re-run with --confirm to apply."), true);
  });
});
