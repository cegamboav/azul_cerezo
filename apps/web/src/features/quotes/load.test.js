import assert from "node:assert/strict";
import test from "node:test";
import { ApiError } from "../../lib/api-client.js";
import { loadQuoteRequestCatalog, loadQuoteRequestDetail } from "./load.js";

test("el listado consulta las solicitudes reales y no depende de un resultado void", async () => {
  const calls = [];
  const catalog = await loadQuoteRequestCatalog(async (path) => {
    calls.push(path);
    if (path === "/quote-requests") {
      return [{ id: "req-1", number: 4, clientId: "client-1", propertyId: null }];
    }
    if (path === "/clients") {
      return [{ id: "client-1", displayName: "Ana" }];
    }
    throw new ApiError("Failed to deserialize column of type 'void'.", 500);
  });
  assert.deepEqual(calls, ["/quote-requests", "/clients", "/properties"]);
  assert.equal(catalog.requests[0].number, 4);
  assert.equal(catalog.clients.status, "ready");
  assert.equal(catalog.properties.status, "unavailable");
});

test("el detalle consulta la solicitud, el cliente y la propiedad por id", async () => {
  const calls = [];
  const detail = await loadQuoteRequestDetail(async (path) => {
    calls.push(path);
    if (path === "/quote-requests/req-4") {
      return {
        id: "req-4",
        number: 4,
        clientId: "client-1",
        propertyId: "property-1",
        clientInput: { rooms: 3 },
        operationalScope: {},
      };
    }
    if (path === "/clients/client-1") {
      return { id: "client-1", displayName: "Ana", number: 8 };
    }
    if (path === "/properties/property-1") {
      return { id: "property-1", name: "Casa", addressLine1: "100 Ocean Dr" };
    }
    throw new Error(path);
  }, "req-4");
  assert.deepEqual(calls, [
    "/quote-requests/req-4",
    "/clients/client-1",
    "/properties/property-1",
  ]);
  assert.equal(detail.client.value.displayName, "Ana");
  assert.equal(detail.client.value.email, undefined);
  assert.equal(detail.property.value.name, "Casa");
});

test("sin propiedad no consulta un recurso inexistente", async () => {
  const calls = [];
  const detail = await loadQuoteRequestDetail(async (path) => {
    calls.push(path);
    return { id: "req-1", number: 1, clientId: null, propertyId: null };
  }, "req-1");
  assert.deepEqual(calls, ["/quote-requests/req-1"]);
  assert.equal(detail.client.status, "absent");
  assert.equal(detail.property.status, "absent");
});
