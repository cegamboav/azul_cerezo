import { ApiError } from "../../lib/api-client.js";

export async function loadQuoteRequestCatalog(request) {
  const requests = await request("/quote-requests");
  if (!Array.isArray(requests)) {
    throw new ApiError("No se pudo completar la solicitud.", 500);
  }
  const [clients, properties] = await Promise.all([
    loadCollection(request, "/clients"),
    loadCollection(request, "/properties"),
  ]);
  return { requests, clients, properties };
}

export async function loadQuoteRequestDetail(request, id) {
  const quoteRequest = await request(`/quote-requests/${encodeURIComponent(id)}`);
  const [client, property] = await Promise.all([
    loadOptional(request, quoteRequest?.clientId, "/clients/"),
    loadOptional(request, quoteRequest?.propertyId, "/properties/"),
  ]);
  return { quoteRequest, client, property };
}

async function loadCollection(request, path) {
  try {
    const value = await request(path);
    if (!Array.isArray(value)) {
      return { status: "unavailable" };
    }
    return { status: "ready", value };
  } catch {
    return { status: "unavailable" };
  }
}

async function loadOptional(request, id, prefix) {
  if (typeof id !== "string" || id === "") {
    return { status: "absent" };
  }
  try {
    return { status: "ready", value: await request(`${prefix}${encodeURIComponent(id)}`) };
  } catch {
    return { status: "unavailable" };
  }
}
