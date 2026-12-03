import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";
import type { Server } from "node:http";
import type { PrismaClient } from "@azul/database";
import { createApp } from "../../app.js";
import type { AppConfig } from "../../config/env.js";
import { MemoryAuthRepository } from "../auth/memory-repository.js";
import { hashPassword } from "../auth/password.js";
import { signToken } from "../auth/jwt.js";
import { INVALID_REQUEST, UNAUTHORIZED } from "../auth/messages.js";
import type { UserRecord } from "../auth/types.js";
import { CLIENT_NOT_FOUND, CLIENT_NUMBER_TAKEN } from "./input.js";

const rounds = 4;
const secret = "f".repeat(32);
const changedAt = new Date("2026-12-01T00:00:00.000Z");

interface ListedClient {
  id: string;
  number: number;
  displayName: string;
  notes: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  companyId: string;
}

interface ClientQuery {
  where?: { companyId?: string };
  select?: Record<string, boolean>;
}

interface ClientLookup {
  where?: { id?: string; companyId?: string };
  select?: Record<string, boolean>;
}

const tenantClientId = "cjld2cjxh0000qzrmn831i7rn";
const otherClientId = "ckq1x2y3z4a5b6c7d8e9f0ghi";
const missingClientId = "clh0a1b2c3d4e5f6g7h8i9j0k";

interface CreatedClient {
  companyId?: string;
  number?: number;
  displayName?: string;
  notes?: string | null;
  isActive?: boolean;
  id?: string;
  createdAt?: string;
  updatedAt?: string;
  sourceLeadId?: string;
}

const companyA: ListedClient = {
  id: "client-a",
  number: 1,
  displayName: "Cliente sintético A",
  notes: null,
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
  companyId: "company-a",
};

const companyB: ListedClient = {
  id: "client-b",
  number: 7,
  displayName: "Cliente sintético B",
  notes: "otra empresa",
  isActive: true,
  createdAt: new Date("2026-02-01T00:00:00.000Z"),
  updatedAt: new Date("2026-02-02T00:00:00.000Z"),
  companyId: "company-b",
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

function clientsOf(companyId: string): ListedClient[] {
  if (companyId === "company-a") {
    return [companyA];
  }
  if (companyId === "company-b") {
    return [companyB];
  }
  return [];
}

async function listen(
  permissions: readonly string[],
  taken: ReadonlyArray<{ companyId: string; number: number }> = [],
) {
  const queries: ClientQuery[] = [];
  const lookups: ClientLookup[] = [];
  const created: CreatedClient[] = [];
  const numbers = new Map<string, Set<number>>();
  for (const row of taken) {
    const current = numbers.get(row.companyId) ?? new Set<number>();
    current.add(row.number);
    numbers.set(row.companyId, current);
  }
  const prisma = {
    client: {
      findMany: async (args: ClientQuery) => {
        queries.push(args);
        return clientsOf(args.where?.companyId ?? "").map((client) => ({
          id: client.id,
          number: client.number,
          displayName: client.displayName,
          notes: client.notes,
          isActive: client.isActive,
          createdAt: client.createdAt,
          updatedAt: client.updatedAt,
        }));
      },
      findFirst: async (args: ClientLookup) => {
        lookups.push(args);
        const id = args.where?.id;
        const companyId = args.where?.companyId;
        const tenant = {
          id: tenantClientId,
          number: 1,
          displayName: "Cliente sintético A",
          notes: null,
          isActive: true,
          createdAt: new Date("2026-01-01T00:00:00.000Z"),
          updatedAt: new Date("2026-01-02T00:00:00.000Z"),
        };
        const other = {
          id: otherClientId,
          number: 7,
          displayName: "Cliente sintético B",
          notes: "otra empresa",
          isActive: true,
          createdAt: new Date("2026-02-01T00:00:00.000Z"),
          updatedAt: new Date("2026-02-02T00:00:00.000Z"),
        };
        if (companyId === "company-a" && id === tenantClientId) {
          return tenant;
        }
        if (companyId === "company-b" && id === otherClientId) {
          return other;
        }
        if (companyId === undefined && id === otherClientId) {
          return other;
        }
        return null;
      },
      create: async (args: { data: CreatedClient; select?: Record<string, boolean> }) => {
        created.push(args.data);
        queries.push({ select: args.select });
        const companyId = args.data.companyId ?? "";
        const number = args.data.number ?? 0;
        const current = numbers.get(companyId) ?? new Set<number>();
        if (current.has(number)) {
          const error = new Error("Unique constraint failed");
          Object.assign(error, { code: "P2002" });
          throw error;
        }
        current.add(number);
        numbers.set(companyId, current);
        return {
          id: "created-client",
          number,
          displayName: args.data.displayName,
          notes: args.data.notes ?? null,
          isActive: args.data.isActive,
          createdAt: new Date("2026-03-01T00:00:00.000Z"),
          updatedAt: new Date("2026-03-01T00:00:00.000Z"),
        };
      },
    },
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
    queries,
    lookups,
    created,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

async function getClients(base: string, token?: string) {
  const response = await fetch(`${base}/clients`, {
    method: "GET",
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
  });
  return {
    status: response.status,
    body: (await response.json()) as unknown,
  };
}

async function getClient(
  base: string,
  id: string,
  token?: string,
  extra: { path?: string; headers?: Record<string, string> } = {},
) {
  const response = await fetch(`${base}${extra.path ?? `/clients/${id}`}`, {
    method: "GET",
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...extra.headers,
    },
  });
  return {
    status: response.status,
    body: (await response.json()) as unknown,
  };
}

async function postClient(
  base: string,
  body: unknown,
  token?: string,
  extra: { path?: string; headers?: Record<string, string> } = {},
) {
  const response = await fetch(`${base}${extra.path ?? "/clients"}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...extra.headers,
    },
    body: JSON.stringify(body),
  });
  return {
    status: response.status,
    body: (await response.json()) as unknown,
  };
}

const validBody = {
  number: 1,
  displayName: "Cliente de Prueba",
  notes: "Notas opcionales",
};

test("GET /clients sin autenticación es rechazado", async () => {
  const server = await listen(["clients.read"]);
  try {
    const response = await getClients(server.base);
    assert.equal(response.status, 401);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.queries.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /clients rechaza un token password_change", async () => {
  const server = await listen(["clients.read"]);
  try {
    const token = signToken(
      {
        userId: "user-1",
        companyId: "company-a",
        passwordChangedAt: changedAt.toISOString(),
        purpose: "password_change",
      },
      secret,
    );
    const response = await getClients(server.base, token);
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.queries.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /clients permite el acceso con clients.read", async () => {
  const server = await listen(["clients.read"]);
  try {
    const response = await getClients(server.base, accessToken());
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, [
      {
        id: "client-a",
        number: 1,
        displayName: "Cliente sintético A",
        notes: null,
        isActive: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-02T00:00:00.000Z",
      },
    ]);
  } finally {
    await server.close();
  }
});

test("GET /clients responde 403 sin clients.read", async () => {
  const server = await listen(["quotes.read"]);
  try {
    const response = await getClients(server.base, accessToken());
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.queries.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /clients consulta el companyId de la sesión", async () => {
  const server = await listen(["clients.read"]);
  try {
    const response = await getClients(server.base, accessToken());
    assert.equal(response.status, 200);
    assert.equal(server.queries.length, 1);
    assert.deepEqual(server.queries[0]?.where, { companyId: "company-a" });
    assert.deepEqual(server.queries[0]?.select, {
      id: true,
      number: true,
      displayName: true,
      notes: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    });
  } finally {
    await server.close();
  }
});

test("GET /clients ignora un companyId enviado por el cliente", async () => {
  const server = await listen(["clients.read"]);
  try {
    const response = await new Promise<{ status: number; body: unknown }>((resolve, reject) => {
      const payload = JSON.stringify({ companyId: "company-b" });
      const url = new URL(server.base);
      const req = http.request(
        {
          hostname: url.hostname,
          port: url.port,
          path: "/clients?companyId=company-b",
          method: "GET",
          headers: {
            authorization: `Bearer ${accessToken()}`,
            "content-type": "application/json",
            "content-length": Buffer.byteLength(payload),
            "x-company-id": "company-b",
          },
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on("data", (chunk: Buffer) => chunks.push(chunk));
          res.on("end", () => {
            resolve({
              status: res.statusCode ?? 0,
              body: JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown,
            });
          });
        },
      );
      req.on("error", reject);
      req.write(payload);
      req.end();
    });
    assert.equal(response.status, 200);
    assert.equal(server.queries.length, 1);
    assert.deepEqual(server.queries[0]?.where, { companyId: "company-a" });
    assert.deepEqual(response.body, [
      {
        id: "client-a",
        number: 1,
        displayName: "Cliente sintético A",
        notes: null,
        isActive: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-02T00:00:00.000Z",
      },
    ]);
  } finally {
    await server.close();
  }
});

const createdClient = {
  id: "created-client",
  number: 1,
  displayName: "Cliente de Prueba",
  notes: "Notas opcionales",
  isActive: true,
  createdAt: "2026-03-01T00:00:00.000Z",
  updatedAt: "2026-03-01T00:00:00.000Z",
};

test("POST /clients sin autenticación es rechazado", async () => {
  const server = await listen(["clients.write"]);
  try {
    const response = await postClient(server.base, validBody);
    assert.equal(response.status, 401);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.created.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /clients rechaza un token password_change", async () => {
  const server = await listen(["clients.write"]);
  try {
    const token = signToken(
      {
        userId: "user-1",
        companyId: "company-a",
        passwordChangedAt: changedAt.toISOString(),
        purpose: "password_change",
      },
      secret,
    );
    const response = await postClient(server.base, validBody, token);
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.created.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /clients responde 403 sin clients.write", async () => {
  const server = await listen(["clients.read"]);
  try {
    const response = await postClient(server.base, validBody, accessToken());
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.created.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /clients crea el cliente con clients.write", async () => {
  const server = await listen(["clients.write"]);
  try {
    const response = await postClient(server.base, validBody, accessToken());
    assert.equal(response.status, 201);
    assert.deepEqual(response.body, createdClient);
    assert.deepEqual(server.created[0], {
      companyId: "company-a",
      number: 1,
      displayName: "Cliente de Prueba",
      notes: "Notas opcionales",
      isActive: true,
    });
  } finally {
    await server.close();
  }
});

test("POST /clients persiste el companyId del JWT", async () => {
  const server = await listen(["clients.write"]);
  try {
    const response = await postClient(server.base, validBody, accessToken());
    assert.equal(response.status, 201);
    assert.equal(server.created[0]?.companyId, "company-a");
  } finally {
    await server.close();
  }
});

test("POST /clients ignora companyId en el body", async () => {
  const server = await listen(["clients.write"]);
  try {
    const response = await postClient(
      server.base,
      { ...validBody, companyId: "empresa-falsa" },
      accessToken(),
    );
    assert.equal(response.status, 201);
    assert.equal(server.created[0]?.companyId, "company-a");
    assert.equal("companyId" in (response.body as object), false);
  } finally {
    await server.close();
  }
});

test("POST /clients ignora companyId en el query", async () => {
  const server = await listen(["clients.write"]);
  try {
    const response = await postClient(server.base, validBody, accessToken(), {
      path: "/clients?companyId=empresa-falsa",
    });
    assert.equal(response.status, 201);
    assert.equal(server.created[0]?.companyId, "company-a");
  } finally {
    await server.close();
  }
});

test("POST /clients ignora el header X-Company-Id", async () => {
  const server = await listen(["clients.write"]);
  try {
    const response = await postClient(server.base, validBody, accessToken(), {
      headers: { "x-company-id": "empresa-falsa" },
    });
    assert.equal(response.status, 201);
    assert.equal(server.created[0]?.companyId, "company-a");
  } finally {
    await server.close();
  }
});

test("POST /clients responde 409 si el número ya existe en la empresa", async () => {
  const server = await listen(["clients.write"], [{ companyId: "company-a", number: 1 }]);
  try {
    const response = await postClient(server.base, validBody, accessToken());
    assert.equal(response.status, 409);
    assert.deepEqual(response.body, { error: { message: CLIENT_NUMBER_TAKEN } });
  } finally {
    await server.close();
  }
});

test("POST /clients permite el mismo número en otra empresa", async () => {
  const server = await listen(["clients.write"], [{ companyId: "company-b", number: 1 }]);
  try {
    const response = await postClient(server.base, validBody, accessToken());
    assert.equal(response.status, 201);
    assert.equal(server.created[0]?.companyId, "company-a");
    assert.equal(server.created[0]?.number, 1);
  } finally {
    await server.close();
  }
});

test("POST /clients rechaza un number vacío o inválido", async () => {
  const server = await listen(["clients.write"]);
  try {
    for (const number of ["", "CLI-001", "1", 0, -1, 1.5, null]) {
      const response = await postClient(
        server.base,
        { ...validBody, number },
        accessToken(),
      );
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: { message: INVALID_REQUEST } });
    }
    assert.equal(server.created.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /clients rechaza un displayName vacío o inválido", async () => {
  const server = await listen(["clients.write"]);
  try {
    for (const displayName of ["", "   ", 12, null]) {
      const response = await postClient(
        server.base,
        { ...validBody, displayName },
        accessToken(),
      );
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: { message: INVALID_REQUEST } });
    }
    assert.equal(server.created.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /clients rechaza notes con un tipo inválido", async () => {
  const server = await listen(["clients.write"]);
  try {
    for (const notes of [12, null, true]) {
      const response = await postClient(
        server.base,
        { ...validBody, notes },
        accessToken(),
      );
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: { message: INVALID_REQUEST } });
    }
    assert.equal(server.created.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /clients no deja que id, createdAt ni updatedAt controlen la entidad", async () => {
  const server = await listen(["clients.write"]);
  try {
    const response = await postClient(
      server.base,
      {
        ...validBody,
        id: "id-del-cliente",
        createdAt: "2000-01-01T00:00:00.000Z",
        updatedAt: "2000-01-02T00:00:00.000Z",
        isActive: false,
        sourceLeadId: "lead-falso",
      },
      accessToken(),
    );
    assert.equal(response.status, 201);
    assert.deepEqual(server.created[0], {
      companyId: "company-a",
      number: 1,
      displayName: "Cliente de Prueba",
      notes: "Notas opcionales",
      isActive: true,
    });
    assert.deepEqual(response.body, createdClient);
  } finally {
    await server.close();
  }
});

const tenantClient = {
  id: tenantClientId,
  number: 1,
  displayName: "Cliente sintético A",
  notes: null,
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const clientSelect = {
  id: true,
  number: true,
  displayName: true,
  notes: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

test("GET /clients/:id sin autenticación es rechazado", async () => {
  const server = await listen(["clients.read"]);
  try {
    const response = await getClient(server.base, tenantClientId);
    assert.equal(response.status, 401);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.lookups.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /clients/:id rechaza un token password_change", async () => {
  const server = await listen(["clients.read"]);
  try {
    const token = signToken(
      {
        userId: "user-1",
        companyId: "company-a",
        passwordChangedAt: changedAt.toISOString(),
        purpose: "password_change",
      },
      secret,
    );
    const response = await getClient(server.base, tenantClientId, token);
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.lookups.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /clients/:id responde 403 sin clients.read", async () => {
  const server = await listen(["quotes.read"]);
  try {
    const response = await getClient(server.base, tenantClientId, accessToken());
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.lookups.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /clients/:id devuelve el cliente del tenant autenticado", async () => {
  const server = await listen(["clients.read"]);
  try {
    const response = await getClient(server.base, tenantClientId, accessToken());
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, tenantClient);
    assert.deepEqual(server.lookups[0], {
      where: { id: tenantClientId, companyId: "company-a" },
      select: clientSelect,
    });
  } finally {
    await server.close();
  }
});

test("GET /clients/:id responde 404 si el cliente no existe", async () => {
  const server = await listen(["clients.read"]);
  try {
    const response = await getClient(server.base, missingClientId, accessToken());
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { message: CLIENT_NOT_FOUND } });
    assert.deepEqual(server.lookups[0]?.where, {
      id: missingClientId,
      companyId: "company-a",
    });
  } finally {
    await server.close();
  }
});

test("GET /clients/:id responde 404 si el cliente es de otro tenant", async () => {
  const server = await listen(["clients.read"]);
  try {
    const response = await getClient(server.base, otherClientId, accessToken());
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { message: CLIENT_NOT_FOUND } });
    assert.equal(JSON.stringify(response.body).includes("Cliente sintético B"), false);
    assert.equal(JSON.stringify(response.body).includes(otherClientId), false);
    assert.deepEqual(server.lookups[0]?.where, {
      id: otherClientId,
      companyId: "company-a",
    });
  } finally {
    await server.close();
  }
});

test("GET /clients/:id usa el companyId del JWT", async () => {
  const server = await listen(["clients.read"]);
  try {
    const response = await getClient(server.base, tenantClientId, accessToken());
    assert.equal(response.status, 200);
    assert.equal(server.lookups[0]?.where?.companyId, "company-a");
    assert.equal(server.lookups[0]?.where?.id, tenantClientId);
  } finally {
    await server.close();
  }
});

test("GET /clients/:id ignora companyId en el query", async () => {
  const server = await listen(["clients.read"]);
  try {
    const response = await getClient(server.base, tenantClientId, accessToken(), {
      path: `/clients/${tenantClientId}?companyId=empresa-falsa`,
    });
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, tenantClient);
    assert.equal(server.lookups[0]?.where?.companyId, "company-a");
  } finally {
    await server.close();
  }
});

test("GET /clients/:id ignora el header X-Company-Id", async () => {
  const server = await listen(["clients.read"]);
  try {
    const response = await getClient(server.base, tenantClientId, accessToken(), {
      headers: { "x-company-id": "empresa-falsa" },
    });
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, tenantClient);
    assert.equal(server.lookups[0]?.where?.companyId, "company-a");
  } finally {
    await server.close();
  }
});

test("GET /clients/:id rechaza un id inválido", async () => {
  const server = await listen(["clients.read"]);
  try {
    for (const id of [
      "client-a",
      "CLI-001",
      "CJLD2CJXH0000QZRMN831I7RN",
      "c123",
      "ajld2cjxh0000qzrmn831i7rn",
    ]) {
      const response = await getClient(server.base, encodeURIComponent(id), accessToken());
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: { message: INVALID_REQUEST } });
    }
    assert.equal(server.lookups.length, 0);
  } finally {
    await server.close();
  }
});
