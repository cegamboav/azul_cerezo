export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function apiBaseUrl(override) {
  if (typeof override === "string" && override.trim() !== "") {
    return override.replace(/\/$/, "");
  }
  const configured = import.meta.env?.VITE_API_URL;
  if (typeof configured === "string" && configured.trim() !== "") {
    return configured.replace(/\/$/, "");
  }
  return "http://localhost:3001";
}

export async function apiRequest(path, options = {}) {
  const headers = { Accept: "application/json" };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (typeof options.token === "string" && options.token !== "") {
    headers.Authorization = `Bearer ${options.token}`;
  }

  let response;
  try {
    response = await fetch(`${apiBaseUrl(options.baseUrl)}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError("No se pudo conectar con el servidor.", 0);
  }

  const payload = await readPayload(response);
  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      typeof payload.error?.message === "string"
        ? payload.error.message
        : "No se pudo completar la solicitud.";
    throw new ApiError(message, response.status);
  }
  return payload;
}

async function readPayload(response) {
  const text = await response.text();
  if (text.trim() === "") {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
