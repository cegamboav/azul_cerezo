import assert from "node:assert/strict";
import test from "node:test";
import { ApiError, apiRequest } from "./api-client.js";

test("apiRequest envía el bearer y devuelve el JSON", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "http://localhost:3001/quote-requests");
    assert.equal(init.method, "GET");
    assert.equal(init.headers.Authorization, "Bearer token-1");
    return new Response(JSON.stringify([{ id: "req-1", number: 1 }]), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };
  try {
    const rows = await apiRequest("/quote-requests", {
      token: "token-1",
      baseUrl: "http://localhost:3001",
    });
    assert.equal(rows[0].number, 1);
  } finally {
    globalThis.fetch = original;
  }
});

test("apiRequest conserva el mensaje de error del API", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: { message: "No autorizado." } }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  try {
    await assert.rejects(
      () => apiRequest("/quote-requests/cq0req0000000000000000001", { token: "token-1" }),
      (error) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.status, 401);
        assert.equal(error.message, "No autorizado.");
        return true;
      },
    );
  } finally {
    globalThis.fetch = original;
  }
});

test("apiRequest informa cuando no hay conexión", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error("network");
  };
  try {
    await assert.rejects(
      () => apiRequest("/auth/login", { method: "POST", body: { email: "a@b.co", password: "x" } }),
      (error) => {
        assert.equal(error.message, "No se pudo conectar con el servidor.");
        assert.equal(error.status, 0);
        return true;
      },
    );
  } finally {
    globalThis.fetch = original;
  }
});
