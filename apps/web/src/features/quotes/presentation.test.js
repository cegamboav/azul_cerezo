import assert from "node:assert/strict";
import test from "node:test";
import {
  clientInputEntries,
  dashboardMetrics,
  filterQuoteRequests,
  formatRequestNumber,
  isOperationalScopeEmpty,
  presentQuoteRequests,
  propertyAddressLines,
  recentQuoteRequests,
  scopeEntries,
  statusLabel,
} from "./presentation.js";

const requests = [
  {
    id: "a",
    number: 1,
    status: "RECEIVED",
    clientId: null,
    propertyId: null,
    createdAt: "2026-12-01T15:00:00.000Z",
    clientInput: { nombre: "Ana", rooms: 3, frequency: "WEEKLY", mensaje: "Inicial" },
  },
  {
    id: "b",
    number: 2,
    status: "QUOTED",
    clientId: "client-1",
    propertyId: "property-1",
    createdAt: "2026-12-04T15:00:00.000Z",
    clientInput: { baths: 2 },
  },
];

test("traduce los estados sin cambiar el valor original", () => {
  assert.equal(statusLabel("RECEIVED"), "Recibida");
  assert.equal(statusLabel("WAITING_ASSESSMENT"), "Evaluación pendiente");
  assert.equal(statusLabel("READY_TO_QUOTE"), "Lista para cotizar");
  assert.equal(statusLabel("QUOTED"), "Cotizada");
  assert.equal(statusLabel("CLOSED"), "Cerrada");
  assert.equal(statusLabel("CANCELLED"), "Cancelada");
  assert.equal(requests[0].status, "RECEIVED");
});

test("usa un texto amigable cuando no hay cliente o propiedad", () => {
  const [withoutRelations, withRelations] = presentQuoteRequests(
    requests,
    [{ id: "client-1", displayName: "Casa Azul" }],
    [{ id: "property-1", name: "Residencia Palma" }],
  );
  assert.equal(withoutRelations.clientLabel, "Sin cliente");
  assert.equal(withoutRelations.propertyLabel, "Sin propiedad");
  assert.equal(withRelations.clientLabel, "Casa Azul");
  assert.equal(withRelations.propertyLabel, "Residencia Palma");
  assert.equal(requests[0].clientLabel, undefined);
});

test("no inventa el nombre si el catálogo no lo trae", () => {
  const [row] = presentQuoteRequests(
    [requests[1]],
    [],
    [],
  );
  assert.equal(row.clientLabel, "Cliente no disponible");
  assert.equal(row.propertyLabel, "Propiedad no disponible");
});

test("etiqueta la información del cliente y no muta el objeto", () => {
  const input = { rooms: 2, baths: 1, pets: true, children: false, frequency: "BIWEEKLY", mensaje: "Hola" };
  const snapshot = JSON.stringify(input);
  const entries = clientInputEntries(input);
  assert.deepEqual(
    entries.map((entry) => [entry.label, entry.value]),
    [
      ["Habitaciones", "2"],
      ["Baños", "1"],
      ["Mascotas", "Sí"],
      ["Niños", "No"],
      ["Frecuencia", "Quincenal"],
      ["Mensaje", "Hola"],
    ],
  );
  assert.equal(JSON.stringify(input), snapshot);
  assert.deepEqual(
    clientInputEntries({ frequency: "ONE_TIME" }).map((entry) => entry.value),
    ["Una vez"],
  );
  assert.equal(clientInputEntries({ frequency: "MONTHLY" })[0].value, "Mensual");
});

test("describe el alcance solo con las claves presentes", () => {
  assert.equal(isOperationalScopeEmpty({}), true);
  assert.equal(isOperationalScopeEmpty(null), true);
  assert.deepEqual(
    scopeEntries({ sqft: 1800, doubleOven: false }).map((entry) => entry.label),
    ["Pies cuadrados", "Horno doble"],
  );
});

test("filtra en memoria por texto y estado", () => {
  const presented = presentQuoteRequests(
    requests,
    [{ id: "client-1", displayName: "Casa Azul" }],
    [{ id: "property-1", name: "Residencia Palma" }],
  );
  assert.equal(filterQuoteRequests(presented, "ana", "ALL").length, 1);
  assert.equal(filterQuoteRequests(presented, "", "QUOTED")[0].id, "b");
  assert.equal(filterQuoteRequests(presented, "palma", "RECEIVED").length, 0);
});

test("ordena las recientes por fecha y no inventa métricas futuras", () => {
  const recent = recentQuoteRequests(requests, 1);
  assert.equal(recent[0].number, 2);
  const metrics = dashboardMetrics({
    requests,
    clients: { status: "unavailable" },
  });
  assert.equal(metrics.find((item) => item.id === "requests").value, "2");
  assert.equal(metrics.find((item) => item.id === "clients").value, "—");
  assert.equal(metrics.find((item) => item.id === "quotes").hint, "Próximamente");
  assert.equal(metrics.find((item) => item.id === "visits").value, "—");
  assert.equal(formatRequestNumber(4), "#4");
});

test("compone la dirección con los campos que devuelve la propiedad", () => {
  assert.deepEqual(
    propertyAddressLines({
      addressLine1: "100 Ocean Dr",
      addressLine2: null,
      city: "Miami",
      state: "FL",
      postalCode: "33139",
      country: "US",
    }),
    ["100 Ocean Dr", "Miami, FL 33139", "US"],
  );
});
