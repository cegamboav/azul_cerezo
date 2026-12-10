import assert from "node:assert/strict";
import test from "node:test";
import type { Server } from "node:http";
import type { PrismaClient } from "@azul/database";
import { createApp } from "../../app.js";
import type { AppConfig } from "../../config/env.js";
import { INVALID_REQUEST, UNAUTHORIZED } from "../auth/messages.js";
import { CLIENT_NOT_FOUND } from "../clients/input.js";
import { signToken } from "../auth/jwt.js";
import { MemoryAuthRepository } from "../auth/memory-repository.js";
import { hashPassword } from "../auth/password.js";
import type { UserRecord } from "../auth/types.js";

const rounds = 4;
const secret = "f".repeat(32);
const changedAt = new Date("2026-12-01T00:00:00.000Z");
const clientAId = "ca0client0000000000000001";
const clientOtherId = "cc0client0000000000000003";
const clientBId = "cb0client0000000000000002";
const leadAId = "cl0lead000000000000000001";
const leadBId = "cb0lead000000000000000002";
const missingLeadId = "cm0lead000000000000000009";
const propertyAId = "cjld2cjxh0000qzrmn831i7rn";
const propertyOtherId = "ckq1x2y3z4a5b6c7d8e9f0ghi";
const propertyBId = "clh0a1b2c3d4e5f6g7h8i9j0k";
const missingPropertyId = "cm0n1o2p3q4r5s6t7u8v9w0xy";
const requestAId = "cq0req0000000000000000001";
const requestA2Id = "cq0req0000000000000000002";
const requestBId = "cq0req0000000000000000003";
const missingRequestId = "cq0req0000000000000000009";

interface StoredRequest {
  id: string;
  companyId: string;
  number: number;
  leadId: string | null;
  clientId: string | null;
  propertyId: string | null;
  requiresAssessment: boolean;
  status: string;
  source: string;
  clientInput: unknown;
  operationalScope: unknown;
  createdAt: Date;
  updatedAt: Date;
}

interface RelationRow {
  id: string;
  companyId: string;
  clientId?: string;
}

interface QuoteRequestWrite {
  companyId?: string;
  number?: number;
  leadId?: string | null;
  clientId?: string | null;
  propertyId?: string | null;
  requiresAssessment?: boolean;
  status?: string;
  source?: string;
  clientInput?: unknown;
  operationalScope?: unknown;
}

const leads: RelationRow[] = [
  { id: leadAId, companyId: "company-a" },
  { id: leadBId, companyId: "company-b" },
];

const clients: RelationRow[] = [
  { id: clientAId, companyId: "company-a" },
  { id: clientOtherId, companyId: "company-a" },
  { id: clientBId, companyId: "company-b" },
];

const properties: RelationRow[] = [
  { id: propertyAId, companyId: "company-a", clientId: clientAId },
  { id: propertyOtherId, companyId: "company-a", clientId: clientOtherId },
  { id: propertyBId, companyId: "company-b", clientId: clientBId },
];

const clientInput = {
  nombre: "Ana Pérez",
  telefono: "5550100",
  mensaje: "Limpieza inicial",
  habitaciones: 3,
};

function config(): AppConfig {
  return {
    nodeEnv: "test",
    port: 0,
    corsOrigin: "http://localhost:5173",
    databaseUrl: "postgresql://user:secret@127.0.0.1:5432/azul_cerezo",
    jwtSecret: secret,
  };
}

async function user(permissions: readonly string[]): Promise<UserRecord> {
  return {
    id: "user-1",
    email: "ana@example.com",
    passwordHash: await hashPassword("valid-password", rounds),
    isActive: true,
    passwordChangedAt: changedAt,
    mustChangePassword: false,
    memberships: [
      {
        id: "membership-1",
        companyId: "company-a",
        isActive: true,
        roleId: "role-1",
        roleKey: "COORDINATOR",
        permissions: [...permissions],
      },
    ],
  };
}

function accessToken(): string {
  return signToken(
    {
      userId: "user-1",
      companyId: "company-a",
      passwordChangedAt: changedAt.toISOString(),
      purpose: "access",
    },
    secret,
  );
}

function passwordChangeToken(): string {
  return signToken(
    {
      userId: "user-1",
      companyId: "company-a",
      passwordChangedAt: changedAt.toISOString(),
      purpose: "password_change",
    },
    secret,
  );
}

function visible(input: StoredRequest) {
  return {
    id: input.id,
    number: input.number,
    leadId: input.leadId,
    clientId: input.clientId,
    propertyId: input.propertyId,
    requiresAssessment: input.requiresAssessment,
    status: input.status,
    source: input.source,
    clientInput: input.clientInput,
    operationalScope: input.operationalScope,
    createdAt: input.createdAt.toISOString(),
    updatedAt: input.updatedAt.toISOString(),
  };
}

const requestA: StoredRequest = {
  id: requestAId,
  companyId: "company-a",
  number: 2,
  leadId: leadAId,
  clientId: null,
  propertyId: null,
  requiresAssessment: false,
  status: "RECEIVED",
  source: "INTERNAL",
  clientInput,
  operationalScope: {},
  createdAt: new Date("2026-03-02T00:00:00.000Z"),
  updatedAt: new Date("2026-03-02T00:00:00.000Z"),
};

const requestA2: StoredRequest = {
  ...requestA,
  id: requestA2Id,
  number: 1,
  clientId: clientAId,
  leadId: null,
  propertyId: propertyAId,
  createdAt: new Date("2026-03-01T00:00:00.000Z"),
};

const requestB: StoredRequest = {
  ...requestA,
  id: requestBId,
  companyId: "company-b",
  number: 1,
  leadId: leadBId,
  clientInput: { nombre: "Otra empresa" },
};

function leadBody() {
  return {
    leadId: leadAId,
    source: "INTERNAL",
    clientInput,
  };
}

function findRelation(rows: RelationRow[], where?: { id?: string; companyId?: string }) {
  return (
    rows.find((item) => {
      if (where?.id !== undefined && item.id !== where.id) {
        return false;
      }
      if (where?.companyId !== undefined && item.companyId !== where.companyId) {
        return false;
      }
      return true;
    }) ?? null
  );
}

async function listen(permissions: readonly string[], seed: StoredRequest[] = []) {
  const store = [...seed];
  const writes: QuoteRequestWrite[] = [];
  const locks: Array<{ namespace?: unknown; companyId?: unknown }> = [];
  let queryRawCalls = 0;
  const aggregates: Array<{ companyId?: string }> = [];
  const leadLookups: Array<{ id?: string; companyId?: string }> = [];
  const clientLookups: Array<{ id?: string; companyId?: string }> = [];
  const propertyLookups: Array<{ id?: string; companyId?: string }> = [];
  const quoteLookups: Array<Record<string, unknown>> = [];
  const prisma = {
    $queryRawUnsafe: async () => {
      queryRawCalls += 1;
      throw new Error("Failed to deserialize column of type 'void'.");
    },
    $executeRawUnsafe: async (
      _query: string,
      namespace: unknown,
      companyId: unknown,
    ) => {
      locks.push({ namespace, companyId });
      return 0;
    },
    lead: {
      findFirst: async (args: { where?: { id?: string; companyId?: string } }) => {
        leadLookups.push(args.where ?? {});
        const match = findRelation(leads, args.where);
        if (!match) {
          return null;
        }
        if (args.where?.companyId === undefined && match.companyId !== "company-a") {
          return { id: match.id };
        }
        return args.where?.companyId === match.companyId ? { id: match.id } : null;
      },
    },
    client: {
      findFirst: async (args: { where?: { id?: string; companyId?: string } }) => {
        clientLookups.push(args.where ?? {});
        const match = findRelation(clients, args.where);
        if (!match) {
          return null;
        }
        if (args.where?.companyId === undefined && match.companyId !== "company-a") {
          return { id: match.id };
        }
        return args.where?.companyId === match.companyId ? { id: match.id } : null;
      },
    },
    property: {
      findFirst: async (args: { where?: { id?: string; companyId?: string } }) => {
        propertyLookups.push(args.where ?? {});
        const match = findRelation(properties, args.where);
        if (!match) {
          return null;
        }
        if (args.where?.companyId === undefined && match.companyId !== "company-a") {
          return { id: match.id, clientId: match.clientId };
        }
        return args.where?.companyId === match.companyId
          ? { id: match.id, clientId: match.clientId }
          : null;
      },
    },
    quoteRequest: {
      aggregate: async (args: { where?: { companyId?: string } }) => {
        aggregates.push(args.where ?? {});
        const numbers = store
          .filter(
            (item) =>
              args.where?.companyId === undefined ||
              item.companyId === args.where.companyId,
          )
          .map((item) => item.number);
        return {
          _max: { number: numbers.length === 0 ? null : Math.max(...numbers) },
        };
      },
      findMany: async (args: {
        where?: { companyId?: string };
        orderBy?: { number?: "asc" | "desc" };
      }) => {
        quoteLookups.push(args);
        const matches = store.filter(
          (item) =>
            args.where?.companyId === undefined ||
            item.companyId === args.where.companyId,
        );
        const ordered =
          args.orderBy?.number === "asc"
            ? [...matches].sort((left, right) => left.number - right.number)
            : matches;
        return ordered.map(visibleRow);
      },
      findFirst: async (args: { where?: { id?: string; companyId?: string } }) => {
        quoteLookups.push(args);
        const match = store.find((item) => {
          if (args.where?.id !== undefined && item.id !== args.where.id) {
            return false;
          }
          if (
            args.where?.companyId !== undefined &&
            item.companyId !== args.where.companyId
          ) {
            return false;
          }
          return true;
        });
        return match ? visibleRow(match) : null;
      },
      create: async (args: { data: QuoteRequestWrite; select?: object }) => {
        writes.push(args.data);
        quoteLookups.push({ select: args.select });
        const created = new Date("2026-04-01T00:00:00.000Z");
        const saved: StoredRequest = {
          id:
            writes.length === 1
              ? "cq0created000000000000001"
              : "cq0created000000000000002",
          companyId: args.data.companyId ?? "",
          number: args.data.number ?? 0,
          leadId: args.data.leadId ?? null,
          clientId: args.data.clientId ?? null,
          propertyId: args.data.propertyId ?? null,
          requiresAssessment: args.data.requiresAssessment ?? true,
          status: args.data.status ?? "",
          source: args.data.source ?? "",
          clientInput: args.data.clientInput,
          operationalScope: args.data.operationalScope,
          createdAt: created,
          updatedAt: created,
        };
        store.push(saved);
        return visibleRow(saved);
      },
    },
    $transaction: async <T>(callback: (tx: unknown) => Promise<T>) => callback(prisma),
  } as unknown as PrismaClient;
  const repository = new MemoryAuthRepository([await user(permissions)]);
  const app = createApp({
    config: config(),
    prisma,
    authRepository: repository,
    bcryptRounds: rounds,
    now: () => changedAt,
  });
  const server = await new Promise<Server>((resolve) => {
    const started = app.listen(0, "127.0.0.1", () => resolve(started));
  });
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  return {
    base: `http://127.0.0.1:${port}`,
    writes,
    locks,
    queryRawCalls: () => queryRawCalls,
    aggregates,
    leadLookups,
    clientLookups,
    propertyLookups,
    quoteLookups,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

function visibleRow(input: StoredRequest) {
  return {
    id: input.id,
    number: input.number,
    leadId: input.leadId,
    clientId: input.clientId,
    propertyId: input.propertyId,
    requiresAssessment: input.requiresAssessment,
    status: input.status,
    source: input.source,
    clientInput: input.clientInput,
    operationalScope: input.operationalScope,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
  };
}

async function requestJson(
  base: string,
  path: string,
  method: "GET" | "POST",
  token?: string,
  extra: { headers?: Record<string, string>; body?: unknown } = {},
) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(extra.body === undefined ? {} : { "content-type": "application/json" }),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...extra.headers,
    },
    body: extra.body === undefined ? undefined : JSON.stringify(extra.body),
  });
  return {
    status: response.status,
    body: (await response.json()) as unknown,
  };
}

test("POST /quote-requests sin autenticación es rechazado", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", undefined, {
      body: leadBody(),
    });
    assert.equal(response.status, 401);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.writes.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests rechaza un token password_change", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(
      server.base,
      "/quote-requests",
      "POST",
      passwordChangeToken(),
      { body: leadBody() },
    );
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.writes.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests responde 403 sin quotes.write", async () => {
  const server = await listen(["quotes.read"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: leadBody(),
    });
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.writes.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests crea una solicitud de lead", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: leadBody(),
    });
    assert.equal(response.status, 201);
    assert.deepEqual(
      response.body,
      visible({
        id: "cq0created000000000000001",
        companyId: "company-a",
        number: 1,
        leadId: leadAId,
        clientId: null,
        propertyId: null,
        requiresAssessment: false,
        status: "RECEIVED",
        source: "INTERNAL",
        clientInput,
        operationalScope: {},
        createdAt: new Date("2026-04-01T00:00:00.000Z"),
        updatedAt: new Date("2026-04-01T00:00:00.000Z"),
      }),
    );
    assert.equal(JSON.stringify(response.body).includes("companyId"), false);
    assert.deepEqual(server.writes[0], {
      companyId: "company-a",
      number: 1,
      leadId: leadAId,
      clientId: null,
      propertyId: null,
      requiresAssessment: false,
      status: "RECEIVED",
      source: "INTERNAL",
      clientInput,
      operationalScope: {},
    });
    assert.equal(server.queryRawCalls(), 0);
    assert.deepEqual(server.locks[0], {
      namespace: "azul-quote-request-number",
      companyId: "company-a",
    });
    assert.deepEqual(server.aggregates[0], { companyId: "company-a" });
    assert.deepEqual(server.leadLookups[0], { id: leadAId, companyId: "company-a" });
  } finally {
    await server.close();
  }
});

test("POST /quote-requests crea una solicitud de cliente", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: {
        clientId: clientAId,
        source: "PUBLIC_FORM",
        clientInput,
        requiresAssessment: true,
      },
    });
    assert.equal(response.status, 201);
    const body = response.body as { status: string; requiresAssessment: boolean; leadId: null };
    assert.equal(body.status, "RECEIVED");
    assert.equal(body.requiresAssessment, true);
    assert.equal(body.leadId, null);
    assert.equal(server.writes[0]?.clientId, clientAId);
    assert.equal(server.writes[0]?.leadId, null);
    assert.equal(server.writes[0]?.source, "PUBLIC_FORM");
    assert.deepEqual(server.clientLookups[0], { id: clientAId, companyId: "company-a" });
  } finally {
    await server.close();
  }
});

test("POST /quote-requests crea una solicitud con cliente y propiedad", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: {
        clientId: clientAId,
        propertyId: propertyAId,
        source: "INTERNAL",
        clientInput,
      },
    });
    assert.equal(response.status, 201);
    assert.equal(server.writes[0]?.clientId, clientAId);
    assert.equal(server.writes[0]?.propertyId, propertyAId);
    assert.equal(server.writes[0]?.companyId, "company-a");
    assert.deepEqual(server.propertyLookups[0], {
      id: propertyAId,
      companyId: "company-a",
    });
  } finally {
    await server.close();
  }
});

test("POST /quote-requests permite lead y cliente a la vez", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: {
        leadId: leadAId,
        clientId: clientAId,
        source: "INTERNAL",
        clientInput,
      },
    });
    assert.equal(response.status, 201);
    assert.equal(server.writes[0]?.leadId, leadAId);
    assert.equal(server.writes[0]?.clientId, clientAId);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests genera el número siguiente del tenant", async () => {
  const server = await listen(["quotes.write"], [requestA]);
  try {
    const first = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: leadBody(),
    });
    const second = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: leadBody(),
    });
    assert.equal(first.status, 201);
    assert.equal(second.status, 201);
    assert.equal(server.writes[0]?.number, 3);
    assert.equal(server.writes[1]?.number, 4);
    assert.equal((first.body as { number: number }).number, 3);
    assert.equal((second.body as { number: number }).number, 4);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests ignora companyId en body, query y header", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(
      server.base,
      "/quote-requests?companyId=empresa-falsa",
      "POST",
      accessToken(),
      {
        headers: { "x-company-id": "empresa-falsa" },
        body: { ...leadBody(), companyId: "empresa-falsa" },
      },
    );
    assert.equal(response.status, 201);
    assert.equal(server.writes[0]?.companyId, "company-a");
    assert.equal(server.locks[0]?.companyId, "company-a");
    assert.equal(server.aggregates[0]?.companyId, "company-a");
    assert.equal(server.leadLookups[0]?.companyId, "company-a");
    assert.equal(JSON.stringify(response.body).includes("empresa-falsa"), false);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests responde 404 si el lead no existe", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: { ...leadBody(), leadId: missingLeadId },
    });
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { message: CLIENT_NOT_FOUND } });
    assert.equal(server.writes.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests responde 404 si el lead es de otro tenant", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: { ...leadBody(), leadId: leadBId },
    });
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { message: CLIENT_NOT_FOUND } });
    assert.equal(server.writes.length, 0);
    assert.deepEqual(server.leadLookups[0], { id: leadBId, companyId: "company-a" });
    assert.equal(JSON.stringify(response.body).includes(leadBId), false);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests responde 404 si el cliente no existe", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: {
        clientId: missingRequestId,
        source: "INTERNAL",
        clientInput,
      },
    });
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { message: CLIENT_NOT_FOUND } });
    assert.equal(server.writes.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests responde 404 si el cliente es de otro tenant", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: {
        clientId: clientBId,
        source: "INTERNAL",
        clientInput,
      },
    });
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { message: CLIENT_NOT_FOUND } });
    assert.equal(server.writes.length, 0);
    assert.deepEqual(server.clientLookups[0], { id: clientBId, companyId: "company-a" });
    assert.equal(JSON.stringify(response.body).includes("Otra empresa"), false);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests responde 404 si la propiedad no existe", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: {
        clientId: clientAId,
        propertyId: missingPropertyId,
        source: "INTERNAL",
        clientInput,
      },
    });
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { message: CLIENT_NOT_FOUND } });
    assert.equal(server.writes.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests responde 404 si la propiedad es de otro tenant", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: {
        clientId: clientAId,
        propertyId: propertyBId,
        source: "INTERNAL",
        clientInput,
      },
    });
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { message: CLIENT_NOT_FOUND } });
    assert.equal(server.writes.length, 0);
    assert.deepEqual(server.propertyLookups[0], {
      id: propertyBId,
      companyId: "company-a",
    });
  } finally {
    await server.close();
  }
});

test("POST /quote-requests rechaza una propiedad de otro cliente", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: {
        clientId: clientAId,
        propertyId: propertyOtherId,
        source: "INTERNAL",
        clientInput,
      },
    });
    assert.equal(response.status, 400);
    assert.deepEqual(response.body, { error: { message: INVALID_REQUEST } });
    assert.equal(server.writes.length, 0);
    assert.equal(JSON.stringify(response.body).includes(clientOtherId), false);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests rechaza una propiedad sin cliente", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: {
        leadId: leadAId,
        propertyId: propertyAId,
        source: "INTERNAL",
        clientInput,
      },
    });
    assert.equal(response.status, 400);
    assert.deepEqual(response.body, { error: { message: INVALID_REQUEST } });
    assert.equal(server.leadLookups.length, 0);
    assert.equal(server.propertyLookups.length, 0);
    assert.equal(server.writes.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests rechaza lead y cliente vacíos", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: { source: "INTERNAL", clientInput },
    });
    assert.equal(response.status, 400);
    assert.deepEqual(response.body, { error: { message: INVALID_REQUEST } });
    assert.equal(server.writes.length, 0);
    assert.equal(server.locks.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests rechaza clientInput inválido", async () => {
  const server = await listen(["quotes.write"]);
  try {
    for (const value of [null, [], "texto", 4]) {
      const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
        body: { ...leadBody(), clientInput: value },
      });
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: { message: INVALID_REQUEST } });
    }
    assert.equal(server.writes.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests rechaza un source inválido", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: { ...leadBody(), source: "WHATSAPP" },
    });
    assert.equal(response.status, 400);
    assert.deepEqual(response.body, { error: { message: INVALID_REQUEST } });
    assert.equal(server.writes.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests rechaza requiresAssessment inválido", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: { ...leadBody(), requiresAssessment: "false" },
    });
    assert.equal(response.status, 400);
    assert.deepEqual(response.body, { error: { message: INVALID_REQUEST } });
    assert.equal(server.writes.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /quote-requests ignora campos administrados por el servidor", async () => {
  const server = await listen(["quotes.write"]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "POST", accessToken(), {
      body: {
        ...leadBody(),
        id: requestBId,
        number: 99,
        status: "CANCELLED",
        operationalScope: { sqft: 1200 },
        createdAt: "2020-01-01T00:00:00.000Z",
        updatedAt: "2020-01-01T00:00:00.000Z",
        companyId: "empresa-falsa",
      },
    });
    assert.equal(response.status, 201);
    const body = response.body as {
      id: string;
      number: number;
      status: string;
      operationalScope: unknown;
    };
    assert.equal(body.id, "cq0created000000000000001");
    assert.equal(body.number, 1);
    assert.equal(body.status, "RECEIVED");
    assert.deepEqual(body.operationalScope, {});
    assert.equal(server.writes[0]?.status, "RECEIVED");
    assert.deepEqual(server.writes[0]?.operationalScope, {});
    assert.equal(server.writes[0]?.number, 1);
    assert.equal(server.writes[0]?.companyId, "company-a");
  } finally {
    await server.close();
  }
});

test("GET /quote-requests sin autenticación es rechazado", async () => {
  const server = await listen(["quotes.read"], [requestA]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "GET");
    assert.equal(response.status, 401);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
  } finally {
    await server.close();
  }
});

test("GET /quote-requests rechaza un token password_change", async () => {
  const server = await listen(["quotes.read"], [requestA]);
  try {
    const response = await requestJson(
      server.base,
      "/quote-requests",
      "GET",
      passwordChangeToken(),
    );
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
  } finally {
    await server.close();
  }
});

test("GET /quote-requests responde 403 sin quotes.read", async () => {
  const server = await listen(["quotes.write"], [requestA]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "GET", accessToken());
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.quoteLookups.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /quote-requests devuelve solo el tenant y ordena por number", async () => {
  const server = await listen(["quotes.read"], [requestA, requestB, requestA2]);
  try {
    const response = await requestJson(server.base, "/quote-requests", "GET", accessToken());
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, [visible(requestA2), visible(requestA)]);
    assert.equal(JSON.stringify(response.body).includes("Otra empresa"), false);
    assert.deepEqual(server.quoteLookups[0], {
      where: { companyId: "company-a" },
      orderBy: { number: "asc" },
      select: {
        id: true,
        number: true,
        leadId: true,
        clientId: true,
        propertyId: true,
        requiresAssessment: true,
        status: true,
        source: true,
        clientInput: true,
        operationalScope: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  } finally {
    await server.close();
  }
});

test("GET /quote-requests ignora companyId en el query y el header", async () => {
  const server = await listen(["quotes.read"], [requestA, requestB]);
  try {
    const response = await requestJson(
      server.base,
      "/quote-requests?companyId=empresa-falsa",
      "GET",
      accessToken(),
      { headers: { "x-company-id": "empresa-falsa" } },
    );
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, [visible(requestA)]);
    const lookup = server.quoteLookups[0] as { where?: { companyId?: string } };
    assert.equal(lookup.where?.companyId, "company-a");
  } finally {
    await server.close();
  }
});

test("GET /quote-requests/:id sin autenticación es rechazado", async () => {
  const server = await listen(["quotes.read"], [requestA]);
  try {
    const response = await requestJson(server.base, `/quote-requests/${requestAId}`, "GET");
    assert.equal(response.status, 401);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
  } finally {
    await server.close();
  }
});

test("GET /quote-requests/:id rechaza un token password_change", async () => {
  const server = await listen(["quotes.read"], [requestA]);
  try {
    const response = await requestJson(
      server.base,
      `/quote-requests/${requestAId}`,
      "GET",
      passwordChangeToken(),
    );
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
  } finally {
    await server.close();
  }
});

test("GET /quote-requests/:id responde 403 sin quotes.read", async () => {
  const server = await listen(["quotes.write"], [requestA]);
  try {
    const response = await requestJson(
      server.base,
      `/quote-requests/${requestAId}`,
      "GET",
      accessToken(),
    );
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.quoteLookups.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /quote-requests/:id devuelve la solicitud del tenant", async () => {
  const server = await listen(["quotes.read"], [requestA, requestB]);
  try {
    const response = await requestJson(
      server.base,
      `/quote-requests/${requestAId}`,
      "GET",
      accessToken(),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, visible(requestA));
  } finally {
    await server.close();
  }
});

test("GET /quote-requests/:id rechaza un id inválido sin consultar", async () => {
  const server = await listen(["quotes.read"], [requestA]);
  try {
    for (const id of ["solicitud", requestAId.toUpperCase(), "c123"]) {
      const response = await requestJson(
        server.base,
        `/quote-requests/${id}`,
        "GET",
        accessToken(),
      );
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: { message: INVALID_REQUEST } });
    }
    assert.equal(server.quoteLookups.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /quote-requests/:id responde 404 si no existe", async () => {
  const server = await listen(["quotes.read"], [requestA]);
  try {
    const response = await requestJson(
      server.base,
      `/quote-requests/${missingRequestId}`,
      "GET",
      accessToken(),
    );
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { message: CLIENT_NOT_FOUND } });
  } finally {
    await server.close();
  }
});

test("GET /quote-requests/:id responde 404 si pertenece a otro tenant", async () => {
  const server = await listen(["quotes.read"], [requestA, requestB]);
  try {
    const response = await requestJson(
      server.base,
      `/quote-requests/${requestBId}`,
      "GET",
      accessToken(),
    );
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { message: CLIENT_NOT_FOUND } });
    assert.equal(JSON.stringify(response.body).includes("Otra empresa"), false);
    assert.equal(JSON.stringify(response.body).includes(requestBId), false);
  } finally {
    await server.close();
  }
});

test("GET /quote-requests/:id ignora companyId en el query y el header", async () => {
  const server = await listen(["quotes.read"], [requestA, requestB]);
  try {
    const response = await requestJson(
      server.base,
      `/quote-requests/${requestAId}?companyId=empresa-falsa`,
      "GET",
      accessToken(),
      { headers: { "x-company-id": "empresa-falsa" } },
    );
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, visible(requestA));
    const lookup = server.quoteLookups[0] as { where?: { companyId?: string } };
    assert.equal(lookup.where?.companyId, "company-a");
  } finally {
    await server.close();
  }
});
