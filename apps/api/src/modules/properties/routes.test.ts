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
const clientBId = "cb0client0000000000000002";
const propertyAId = "cjld2cjxh0000qzrmn831i7rn";
const propertyA2Id = "ckq1x2y3z4a5b6c7d8e9f0ghi";
const propertyBId = "clh0a1b2c3d4e5f6g7h8i9j0k";
const missingPropertyId = "cm0n1o2p3q4r5s6t7u8v9w0xy";

interface StoredProperty {
  id: string;
  companyId: string;
  clientId: string;
  name: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  notes: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface AddressWrite {
  companyId?: string;
  line1?: string;
  line2?: string | null;
  city?: string;
  stateRegion?: string;
  postalCode?: string;
  country?: string;
}

interface PropertyWrite {
  companyId?: string;
  clientId?: string;
  addressId?: string;
  label?: string;
  accessNotes?: string | null;
  isActive?: boolean;
  id?: string;
  createdAt?: string;
  updatedAt?: string;
}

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

function row(input: StoredProperty) {
  return {
    id: input.id,
    clientId: input.clientId,
    label: input.name,
    accessNotes: input.notes,
    isActive: input.isActive,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
    address: {
      line1: input.addressLine1,
      line2: input.addressLine2,
      city: input.city,
      stateRegion: input.state,
      postalCode: input.postalCode,
      country: input.country,
    },
  };
}

function resource(input: StoredProperty) {
  return {
    id: input.id,
    clientId: input.clientId,
    name: input.name,
    addressLine1: input.addressLine1,
    addressLine2: input.addressLine2,
    city: input.city,
    state: input.state,
    postalCode: input.postalCode,
    country: input.country,
    notes: input.notes,
    isActive: input.isActive,
    createdAt: input.createdAt.toISOString(),
    updatedAt: input.updatedAt.toISOString(),
  };
}

const houseA: StoredProperty = {
  id: propertyAId,
  companyId: "company-a",
  clientId: clientAId,
  name: "Casa principal",
  addressLine1: "123 Main Street",
  addressLine2: "Unit 4",
  city: "Miami",
  state: "FL",
  postalCode: "33101",
  country: "USA",
  notes: "Puerta lateral",
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

const condoA: StoredProperty = {
  ...houseA,
  id: propertyA2Id,
  name: "Apartamento",
  addressLine1: "9 Ocean Drive",
  addressLine2: null,
  notes: null,
  createdAt: new Date("2026-02-01T00:00:00.000Z"),
  updatedAt: new Date("2026-02-01T00:00:00.000Z"),
};

const houseB: StoredProperty = {
  ...houseA,
  id: propertyBId,
  companyId: "company-b",
  clientId: clientBId,
  name: "Casa ajena",
  createdAt: new Date("2026-01-15T00:00:00.000Z"),
  updatedAt: new Date("2026-01-15T00:00:00.000Z"),
};

const validBody = {
  clientId: clientAId,
  name: "Casa principal",
  addressLine1: "123 Main Street",
  addressLine2: "Unit 4",
  city: "Miami",
  state: "FL",
  postalCode: "33101",
  country: "USA",
  notes: "Puerta lateral",
};

async function listen(permissions: readonly string[], seed: StoredProperty[] = []) {
  const store = [...seed];
  const addresses: AddressWrite[] = [];
  const properties: PropertyWrite[] = [];
  const clientLookups: Array<{ id?: string; companyId?: string }> = [];
  const propertyLookups: Array<Record<string, unknown>> = [];
  const prisma = {
    client: {
      findFirst: async (args: { where?: { id?: string; companyId?: string } }) => {
        clientLookups.push(args.where ?? {});
        const id = args.where?.id;
        const companyId = args.where?.companyId;
        if (companyId === "company-a" && id === clientAId) {
          return { id: clientAId };
        }
        if (companyId === undefined && id === clientBId) {
          return { id: clientBId };
        }
        return null;
      },
    },
    address: {
      create: async (args: { data: AddressWrite }) => {
        addresses.push(args.data);
        return { id: `addr-${addresses.length}` };
      },
    },
    property: {
      findMany: async (args: {
        where?: { companyId?: string; clientId?: string };
        orderBy?: unknown;
        select?: unknown;
      }) => {
        propertyLookups.push(args);
        return store
          .filter((item) => {
            if (args.where?.companyId !== undefined && item.companyId !== args.where.companyId) {
              return false;
            }
            if (args.where?.clientId !== undefined && item.clientId !== args.where.clientId) {
              return false;
            }
            return true;
          })
          .sort((left, right) => {
            const byDate = left.createdAt.getTime() - right.createdAt.getTime();
            return byDate === 0 ? left.id.localeCompare(right.id) : byDate;
          })
          .map(row);
      },
      findFirst: async (args: { where?: { id?: string; companyId?: string }; select?: unknown }) => {
        propertyLookups.push(args);
        const match = store.find((item) => {
          if (args.where?.id !== undefined && item.id !== args.where.id) {
            return false;
          }
          if (args.where?.companyId !== undefined && item.companyId !== args.where.companyId) {
            return false;
          }
          return true;
        });
        return match ? row(match) : null;
      },
      create: async (args: { data: PropertyWrite; select?: unknown }) => {
        properties.push(args.data);
        propertyLookups.push({ select: args.select });
        const created = new Date("2026-04-01T00:00:00.000Z");
        const saved: StoredProperty = {
          id: properties.length === 1 ? "cd0created000000000000001" : "cd0created000000000000002",
          companyId: args.data.companyId ?? "",
          clientId: args.data.clientId ?? "",
          name: args.data.label ?? "",
          addressLine1: addresses.at(-1)?.line1 ?? "",
          addressLine2: addresses.at(-1)?.line2 ?? null,
          city: addresses.at(-1)?.city ?? "",
          state: addresses.at(-1)?.stateRegion ?? "",
          postalCode: addresses.at(-1)?.postalCode ?? "",
          country: addresses.at(-1)?.country ?? "",
          notes: args.data.accessNotes ?? null,
          isActive: args.data.isActive ?? false,
          createdAt: created,
          updatedAt: created,
        };
        store.push(saved);
        return row(saved);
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
    addresses,
    properties,
    clientLookups,
    propertyLookups,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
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

test("POST /properties sin autenticación es rechazado", async () => {
  const server = await listen(["properties.write"]);
  try {
    const response = await requestJson(server.base, "/properties", "POST", undefined, {
      body: validBody,
    });
    assert.equal(response.status, 401);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.properties.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /properties rechaza un token password_change", async () => {
  const server = await listen(["properties.write"]);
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
    const response = await requestJson(server.base, "/properties", "POST", token, {
      body: validBody,
    });
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.properties.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /properties responde 403 sin properties.write", async () => {
  const server = await listen(["properties.read"]);
  try {
    const response = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: validBody,
    });
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: { message: UNAUTHORIZED } });
    assert.equal(server.properties.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /properties rechaza un body inválido", async () => {
  const server = await listen(["properties.write"]);
  try {
    const response = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: [],
    });
    assert.equal(response.status, 400);
    assert.deepEqual(response.body, { error: { message: INVALID_REQUEST } });
    assert.equal(server.properties.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /properties rechaza name vacío", async () => {
  const server = await listen(["properties.write"]);
  try {
    const response = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: { ...validBody, name: "   " },
    });
    assert.equal(response.status, 400);
    assert.equal(server.properties.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /properties rechaza addressLine1 vacío", async () => {
  const server = await listen(["properties.write"]);
  try {
    const response = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: { ...validBody, addressLine1: "" },
    });
    assert.equal(response.status, 400);
    assert.equal(server.properties.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /properties rechaza city vacío", async () => {
  const server = await listen(["properties.write"]);
  try {
    const response = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: { ...validBody, city: "" },
    });
    assert.equal(response.status, 400);
    assert.equal(server.properties.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /properties rechaza state vacío", async () => {
  const server = await listen(["properties.write"]);
  try {
    const response = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: { ...validBody, state: "" },
    });
    assert.equal(response.status, 400);
    assert.equal(server.properties.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /properties rechaza postalCode vacío", async () => {
  const server = await listen(["properties.write"]);
  try {
    const empty = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: { ...validBody, postalCode: "" },
    });
    const numeric = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: { ...validBody, postalCode: 33101 },
    });
    assert.equal(empty.status, 400);
    assert.equal(numeric.status, 400);
    assert.equal(server.properties.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /properties rechaza country vacío", async () => {
  const server = await listen(["properties.write"]);
  try {
    const response = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: { ...validBody, country: "" },
    });
    assert.equal(response.status, 400);
    assert.equal(server.properties.length, 0);
  } finally {
    await server.close();
  }
});

test("POST /properties responde 404 si el cliente no existe", async () => {
  const server = await listen(["properties.write"]);
  try {
    const response = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: { ...validBody, clientId: missingPropertyId },
    });
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { message: CLIENT_NOT_FOUND } });
    assert.equal(server.properties.length, 0);
    assert.deepEqual(server.clientLookups[0], {
      id: missingPropertyId,
      companyId: "company-a",
    });
  } finally {
    await server.close();
  }
});

test("POST /properties responde 404 si el cliente es de otro tenant", async () => {
  const server = await listen(["properties.write"]);
  try {
    const response = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: { ...validBody, clientId: clientBId },
    });
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { message: CLIENT_NOT_FOUND } });
    assert.equal(server.properties.length, 0);
    assert.equal(server.addresses.length, 0);
    assert.deepEqual(server.clientLookups[0], { id: clientBId, companyId: "company-a" });
  } finally {
    await server.close();
  }
});

test("POST /properties crea la propiedad del tenant", async () => {
  const server = await listen(["properties.write"]);
  try {
    const response = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: validBody,
    });
    assert.equal(response.status, 201);
    assert.deepEqual(response.body, resource({
      ...houseA,
      id: "cd0created000000000000001",
      createdAt: new Date("2026-04-01T00:00:00.000Z"),
      updatedAt: new Date("2026-04-01T00:00:00.000Z"),
    }));
    assert.equal(server.addresses[0]?.companyId, "company-a");
    assert.deepEqual(server.properties[0], {
      companyId: "company-a",
      clientId: clientAId,
      addressId: "addr-1",
      label: "Casa principal",
      accessNotes: "Puerta lateral",
      isActive: true,
    });
  } finally {
    await server.close();
  }
});

test("POST /properties ignora un companyId malicioso", async () => {
  const server = await listen(["properties.write"]);
  try {
    const response = await requestJson(
      server.base,
      "/properties?companyId=empresa-falsa",
      "POST",
      accessToken(),
      {
        headers: { "x-company-id": "empresa-falsa" },
        body: { ...validBody, companyId: "empresa-falsa" },
      },
    );
    assert.equal(response.status, 201);
    assert.equal(server.addresses[0]?.companyId, "company-a");
    assert.equal(server.properties[0]?.companyId, "company-a");
    assert.equal(JSON.stringify(response.body).includes("empresa-falsa"), false);
  } finally {
    await server.close();
  }
});

test("POST /properties permite varias propiedades del mismo cliente", async () => {
  const server = await listen(["properties.write"]);
  try {
    const first = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: validBody,
    });
    const second = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: { ...validBody, name: "Apartamento", addressLine2: "", notes: "" },
    });
    assert.equal(first.status, 201);
    assert.equal(second.status, 201);
    assert.equal(server.properties.length, 2);
    assert.equal(server.properties[0]?.clientId, clientAId);
    assert.equal(server.properties[1]?.clientId, clientAId);
    assert.equal(server.properties[1]?.label, "Apartamento");
    assert.equal(server.addresses[1]?.line2, null);
    assert.equal(server.properties[1]?.accessNotes, null);
  } finally {
    await server.close();
  }
});

test("POST /properties ignora campos desconocidos", async () => {
  const server = await listen(["properties.write"]);
  try {
    const response = await requestJson(server.base, "/properties", "POST", accessToken(), {
      body: {
        ...validBody,
        id: "id-falso",
        isActive: false,
        createdAt: "2000-01-01T00:00:00.000Z",
        updatedAt: "2000-01-02T00:00:00.000Z",
        bedrooms: 4,
      },
    });
    assert.equal(response.status, 201);
    assert.equal(server.properties[0]?.isActive, true);
    assert.equal(server.properties[0]?.id, undefined);
    assert.equal((response.body as { id: string }).id, "cd0created000000000000001");
    assert.equal((response.body as { isActive: boolean }).isActive, true);
  } finally {
    await server.close();
  }
});

test("GET /properties sin autenticación es rechazado", async () => {
  const server = await listen(["properties.read"], [houseA, houseB]);
  try {
    const response = await requestJson(server.base, "/properties", "GET");
    assert.equal(response.status, 401);
    assert.equal(server.propertyLookups.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /properties rechaza un token password_change", async () => {
  const server = await listen(["properties.read"], [houseA]);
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
    const response = await requestJson(server.base, "/properties", "GET", token);
    assert.equal(response.status, 403);
    assert.equal(server.propertyLookups.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /properties responde 403 sin properties.read", async () => {
  const server = await listen(["properties.write"], [houseA]);
  try {
    const response = await requestJson(server.base, "/properties", "GET", accessToken());
    assert.equal(response.status, 403);
    assert.equal(server.propertyLookups.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /properties devuelve solo las propiedades del tenant", async () => {
  const server = await listen(["properties.read"], [condoA, houseB, houseA]);
  try {
    const response = await requestJson(server.base, "/properties", "GET", accessToken());
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, [resource(houseA), resource(condoA)]);
    assert.deepEqual(server.propertyLookups[0], {
      where: { companyId: "company-a" },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        clientId: true,
        label: true,
        accessNotes: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        address: {
          select: {
            line1: true,
            line2: true,
            city: true,
            stateRegion: true,
            postalCode: true,
            country: true,
          },
        },
      },
    });
  } finally {
    await server.close();
  }
});

test("GET /properties ignora companyId en el query", async () => {
  const server = await listen(["properties.read"], [houseA, houseB]);
  try {
    const response = await requestJson(
      server.base,
      "/properties?companyId=empresa-falsa",
      "GET",
      accessToken(),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, [resource(houseA)]);
    const lookup = server.propertyLookups[0] as { where?: { companyId?: string } };
    assert.equal(lookup.where?.companyId, "company-a");
  } finally {
    await server.close();
  }
});

test("GET /properties ignora el header X-Company-Id", async () => {
  const server = await listen(["properties.read"], [houseA, houseB]);
  try {
    const response = await requestJson(server.base, "/properties", "GET", accessToken(), {
      headers: { "x-company-id": "empresa-falsa" },
    });
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, [resource(houseA)]);
  } finally {
    await server.close();
  }
});

test("GET /properties filtra por clientId dentro del tenant", async () => {
  const server = await listen(["properties.read"], [houseA, condoA, houseB]);
  try {
    const response = await requestJson(
      server.base,
      `/properties?clientId=${clientAId}`,
      "GET",
      accessToken(),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, [resource(houseA), resource(condoA)]);
    const lookup = server.propertyLookups[0] as {
      where?: { companyId?: string; clientId?: string };
    };
    assert.deepEqual(lookup.where, { companyId: "company-a", clientId: clientAId });
  } finally {
    await server.close();
  }
});

test("GET /properties no devuelve datos de un clientId de otro tenant", async () => {
  const server = await listen(["properties.read"], [houseA, houseB]);
  try {
    const response = await requestJson(
      server.base,
      `/properties?clientId=${clientBId}`,
      "GET",
      accessToken(),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, []);
    assert.equal(JSON.stringify(response.body).includes("Casa ajena"), false);
  } finally {
    await server.close();
  }
});

test("GET /properties/:id sin autenticación es rechazado", async () => {
  const server = await listen(["properties.read"], [houseA]);
  try {
    const response = await requestJson(server.base, `/properties/${propertyAId}`, "GET");
    assert.equal(response.status, 401);
    assert.equal(server.propertyLookups.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /properties/:id rechaza un token password_change", async () => {
  const server = await listen(["properties.read"], [houseA]);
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
    const response = await requestJson(server.base, `/properties/${propertyAId}`, "GET", token);
    assert.equal(response.status, 403);
    assert.equal(server.propertyLookups.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /properties/:id responde 403 sin properties.read", async () => {
  const server = await listen(["clients.read"], [houseA]);
  try {
    const response = await requestJson(
      server.base,
      `/properties/${propertyAId}`,
      "GET",
      accessToken(),
    );
    assert.equal(response.status, 403);
    assert.equal(server.propertyLookups.length, 0);
  } finally {
    await server.close();
  }
});

test("GET /properties/:id devuelve la propiedad del tenant", async () => {
  const server = await listen(["properties.read"], [houseA, houseB]);
  try {
    const response = await requestJson(
      server.base,
      `/properties/${propertyAId}`,
      "GET",
      accessToken(),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, resource(houseA));
    const lookup = server.propertyLookups[0] as { where?: { id?: string; companyId?: string } };
    assert.deepEqual(lookup.where, { id: propertyAId, companyId: "company-a" });
  } finally {
    await server.close();
  }
});

test("GET /properties/:id responde 404 si no existe", async () => {
  const server = await listen(["properties.read"], [houseA]);
  try {
    const response = await requestJson(
      server.base,
      `/properties/${missingPropertyId}`,
      "GET",
      accessToken(),
    );
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { message: CLIENT_NOT_FOUND } });
  } finally {
    await server.close();
  }
});

test("GET /properties/:id responde 404 si pertenece a otro tenant", async () => {
  const server = await listen(["properties.read"], [houseA, houseB]);
  try {
    const response = await requestJson(
      server.base,
      `/properties/${propertyBId}`,
      "GET",
      accessToken(),
    );
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { message: CLIENT_NOT_FOUND } });
    assert.equal(JSON.stringify(response.body).includes("Casa ajena"), false);
    assert.equal(JSON.stringify(response.body).includes(propertyBId), false);
  } finally {
    await server.close();
  }
});

test("GET /properties/:id ignora companyId en el query", async () => {
  const server = await listen(["properties.read"], [houseA, houseB]);
  try {
    const response = await requestJson(
      server.base,
      `/properties/${propertyAId}?companyId=empresa-falsa`,
      "GET",
      accessToken(),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, resource(houseA));
  } finally {
    await server.close();
  }
});

test("GET /properties/:id ignora el header X-Company-Id", async () => {
  const server = await listen(["properties.read"], [houseA]);
  try {
    const response = await requestJson(
      server.base,
      `/properties/${propertyAId}`,
      "GET",
      accessToken(),
      { headers: { "x-company-id": "empresa-falsa" } },
    );
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, resource(houseA));
  } finally {
    await server.close();
  }
});

test("GET /properties/:id rechaza un id inválido sin consultar", async () => {
  const server = await listen(["properties.read"], [houseA, houseB]);
  try {
    for (const id of ["casa", "CJLD2CJXH0000QZRMN831I7RN", "c123"]) {
      const response = await requestJson(
        server.base,
        `/properties/${encodeURIComponent(id)}`,
        "GET",
        accessToken(),
      );
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: { message: INVALID_REQUEST } });
    }
    assert.equal(server.propertyLookups.length, 0);
  } finally {
    await server.close();
  }
});
