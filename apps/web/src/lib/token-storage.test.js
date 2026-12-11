import assert from "node:assert/strict";
import test from "node:test";
import { createSessionStore } from "./token-storage.js";

function memory() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

test("guarda y lee una sesión de acceso", () => {
  const store = createSessionStore(memory());
  const session = store.write({
    token: "token-1",
    purpose: "access",
    email: " ana@azul.test ",
    expiresIn: 3600,
  });
  assert.equal(session.email, "ana@azul.test");
  assert.equal(session.purpose, "access");
  assert.equal(store.read()?.token, "token-1");
});

test("elimina una sesión vencida al leerla", () => {
  const storage = memory();
  storage.setItem(
    "azul.session",
    JSON.stringify({
      token: "token-1",
      purpose: "access",
      email: "ana@azul.test",
      expiresAt: Date.now() - 1000,
    }),
  );
  const store = createSessionStore(storage);
  assert.equal(store.read(), null);
  assert.equal(storage.getItem("azul.session"), null);
});

test("rechaza un propósito desconocido", () => {
  const store = createSessionStore(memory());
  assert.throws(() =>
    store.write({
      token: "token-1",
      purpose: "refresh",
      email: "ana@azul.test",
      expiresIn: 60,
    }),
  );
});
