export const QUOTE_REQUEST_STATUS_LABELS = {
  RECEIVED: "Recibida",
  WAITING_ASSESSMENT: "Evaluación pendiente",
  READY_TO_QUOTE: "Lista para cotizar",
  QUOTED: "Cotizada",
  CLOSED: "Cerrada",
  CANCELLED: "Cancelada",
};

const STATUS_TONES = {
  RECEIVED: "received",
  WAITING_ASSESSMENT: "waiting",
  READY_TO_QUOTE: "ready",
  QUOTED: "quoted",
  CLOSED: "closed",
  CANCELLED: "cancelled",
};

const FREQUENCY_LABELS = {
  ONE_TIME: "Una vez",
  WEEKLY: "Semanal",
  BIWEEKLY: "Quincenal",
  MONTHLY: "Mensual",
};

const SOURCE_LABELS = {
  PUBLIC_FORM: "Formulario público",
  INTERNAL: "Captura interna",
};

const CLIENT_INPUT_LABELS = {
  rooms: "Habitaciones",
  habitaciones: "Habitaciones",
  bedrooms: "Habitaciones",
  baths: "Baños",
  banos: "Baños",
  baños: "Baños",
  bathrooms: "Baños",
  pets: "Mascotas",
  mascotas: "Mascotas",
  children: "Niños",
  ninos: "Niños",
  niños: "Niños",
  frequency: "Frecuencia",
  frecuencia: "Frecuencia",
  address: "Dirección",
  direccion: "Dirección",
  dirección: "Dirección",
  message: "Mensaje",
  mensaje: "Mensaje",
  nombre: "Nombre",
  name: "Nombre",
  telefono: "Teléfono",
  phone: "Teléfono",
  email: "Email",
  correo: "Email",
};

const INPUT_ORDER = [
  "nombre",
  "name",
  "email",
  "correo",
  "telefono",
  "phone",
  "rooms",
  "habitaciones",
  "bedrooms",
  "baths",
  "banos",
  "baños",
  "bathrooms",
  "pets",
  "mascotas",
  "children",
  "ninos",
  "niños",
  "frequency",
  "frecuencia",
  "address",
  "direccion",
  "dirección",
  "message",
  "mensaje",
];

const SCOPE_LABELS = {
  sqft: "Pies cuadrados",
  squareFeet: "Pies cuadrados",
  condition: "Condición",
  areas: "Áreas",
  kitchens: "Cocinas",
  appliances: "Electrodomésticos",
  doubleOven: "Horno doble",
  refrigerator: "Refrigerador",
  cabinets: "Gabinetes",
  objects: "Objetos",
  lamps: "Lámparas",
  fans: "Ventiladores",
  accessibleWindows: "Ventanas accesibles",
  underFurniture: "Trabajo debajo de muebles",
  extras: "Extras",
  notes: "Notas",
};

export function statusLabel(status) {
  if (typeof status !== "string" || status === "") {
    return "Sin estado";
  }
  return QUOTE_REQUEST_STATUS_LABELS[status] ?? status;
}

export function statusTone(status) {
  return STATUS_TONES[status] ?? "neutral";
}

export function sourceLabel(source) {
  if (typeof source !== "string" || source === "") {
    return null;
  }
  return SOURCE_LABELS[source] ?? source;
}

export function formatRequestNumber(number) {
  return typeof number === "number" && Number.isFinite(number) ? `#${number}` : "—";
}

export function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function clientInputEntries(value) {
  return describeEntries(value, CLIENT_INPUT_LABELS, INPUT_ORDER);
}

export function scopeEntries(value) {
  return describeEntries(value, SCOPE_LABELS, Object.keys(SCOPE_LABELS));
}

export function isOperationalScopeEmpty(value) {
  return !isPlainObject(value) || Object.keys(value).length === 0;
}

export function indexById(rows) {
  const map = new Map();
  if (!Array.isArray(rows)) {
    return map;
  }
  for (const row of rows) {
    if (isPlainObject(row) && typeof row.id === "string") {
      map.set(row.id, row);
    }
  }
  return map;
}

export function clientLabel(request, clientsById) {
  if (!isPlainObject(request) || request.clientId == null || request.clientId === "") {
    return "Sin cliente";
  }
  const client = clientsById.get(request.clientId);
  if (!isPlainObject(client) || !filled(client.displayName)) {
    return "Cliente no disponible";
  }
  return client.displayName.trim();
}

export function propertyLabel(request, propertiesById) {
  if (!isPlainObject(request) || request.propertyId == null || request.propertyId === "") {
    return "Sin propiedad";
  }
  const property = propertiesById.get(request.propertyId);
  const name = isPlainObject(property) ? property.name ?? property.label : undefined;
  if (!filled(name)) {
    return "Propiedad no disponible";
  }
  return name.trim();
}

export function presentQuoteRequests(requests, clients, properties) {
  const clientsById = indexById(clients);
  const propertiesById = indexById(properties);
  return requests.map((request) => ({
    ...request,
    clientLabel: clientLabel(request, clientsById),
    propertyLabel: propertyLabel(request, propertiesById),
  }));
}

export function filterQuoteRequests(rows, query, status) {
  const needle = query.trim().toLowerCase();
  return rows.filter((row) => {
    if (status && status !== "ALL" && row.status !== status) {
      return false;
    }
    if (needle === "") {
      return true;
    }
    const haystack = [
      String(row.number ?? ""),
      statusLabel(row.status),
      row.clientLabel ?? "",
      row.propertyLabel ?? "",
      ...searchableValues(row.clientInput),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}

export function recentQuoteRequests(rows, limit = 5) {
  return [...rows]
    .sort((left, right) => {
      const leftTime = Date.parse(left.createdAt ?? "");
      const rightTime = Date.parse(right.createdAt ?? "");
      const safeLeft = Number.isNaN(leftTime) ? 0 : leftTime;
      const safeRight = Number.isNaN(rightTime) ? 0 : rightTime;
      return safeRight - safeLeft || (right.number ?? 0) - (left.number ?? 0);
    })
    .slice(0, limit);
}

export function propertyAddressLines(property) {
  if (!isPlainObject(property)) {
    return [];
  }
  const cityLine = [property.city, property.state].filter(filled).join(", ");
  const cityPostal = [cityLine, property.postalCode].filter(filled).join(" ");
  return [property.addressLine1, property.addressLine2, cityPostal, property.country].filter(
    filled,
  );
}

export function dashboardMetrics(catalog) {
  const clientMetric =
    catalog.clients.status === "ready" && Array.isArray(catalog.clients.value)
      ? { value: String(catalog.clients.value.length), hint: "Registrados" }
      : { value: "—", hint: "No disponible" };
  return [
    {
      id: "requests",
      label: "Solicitudes",
      value: String(catalog.requests.length),
      hint: "Recibidas",
      href: "/quote-requests",
    },
    {
      id: "clients",
      label: "Clientes",
      value: clientMetric.value,
      hint: clientMetric.hint,
    },
    {
      id: "quotes",
      label: "Cotizaciones",
      value: "—",
      hint: "Próximamente",
    },
    {
      id: "visits",
      label: "Visitas",
      value: "—",
      hint: "Próximamente",
    },
  ];
}

function describeEntries(value, labels, order) {
  if (!isPlainObject(value)) {
    return [];
  }
  const keys = Object.keys(value);
  const ordered = [
    ...order.filter((key) => Object.prototype.hasOwnProperty.call(value, key)),
    ...keys.filter((key) => !order.includes(key)).sort((left, right) => left.localeCompare(right, "es")),
  ];
  return ordered.map((key) => ({
    key,
    label: labels[key] ?? humanizeKey(key),
    value: formatFieldValue(key, value[key]),
  }));
}

function formatFieldValue(key, value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  if ((key === "frequency" || key === "frecuencia") && typeof value === "string") {
    return FREQUENCY_LABELS[value] ?? value;
  }
  if (typeof value === "boolean") {
    return value ? "Sí" : "No";
  }
  if (typeof value === "number") {
    return String(value);
  }
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value)) {
    const parts = value
      .map((item) => formatFieldValue("", item))
      .filter((item) => item !== "—");
    return parts.length > 0 ? parts.join(", ") : "—";
  }
  if (isPlainObject(value)) {
    return formatNested(value);
  }
  return "—";
}

function formatNested(value) {
  const line1 = firstString(value, ["line1", "addressLine1", "direccion", "dirección", "address"]);
  const line2 = firstString(value, ["line2", "addressLine2"]);
  const city = firstString(value, ["city", "ciudad"]);
  const state = firstString(value, ["state", "stateRegion", "estado"]);
  const postal = firstString(value, ["postalCode", "zip"]);
  const country = firstString(value, ["country", "pais", "país"]);
  const locality = [city, state].filter(Boolean).join(", ");
  const lines = [line1, line2, [locality, postal].filter(Boolean).join(" "), country].filter(Boolean);
  if (lines.length > 0) {
    return lines.join("\n");
  }
  const strings = Object.values(value).filter((item) => filled(item));
  return strings.length > 0 ? strings.join(", ") : "—";
}

function firstString(record, keys) {
  for (const key of keys) {
    if (filled(record[key])) {
      return record[key].trim();
    }
  }
  return "";
}

function searchableValues(value) {
  if (typeof value === "string" || typeof value === "number") {
    return [String(value)];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item) => searchableValues(item));
  }
  if (!isPlainObject(value)) {
    return [];
  }
  return Object.values(value).flatMap((item) => searchableValues(item));
}

function humanizeKey(key) {
  const spaced = key
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim();
  if (spaced === "") {
    return key;
  }
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function filled(value) {
  return typeof value === "string" && value.trim() !== "";
}
