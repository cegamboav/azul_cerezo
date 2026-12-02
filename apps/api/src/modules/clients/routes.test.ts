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
import { UNAUTHORIZED } from "../auth/messages.js";
import type { UserRecord } from "../auth/types.js";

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

async function listen(permissions: readonly string[]) {
  const queries: ClientQuery[] = [];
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
