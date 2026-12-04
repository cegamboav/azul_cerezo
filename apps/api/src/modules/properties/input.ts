import { INVALID_REQUEST } from "../auth/messages.js";
import { readClientId } from "../clients/input.js";
import { AppError } from "../core/app-error.js";

export interface NewPropertyInput {
  clientId: string;
  name: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  notes: string | null;
}

export function readNewProperty(body: unknown): NewPropertyInput {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new AppError(400, INVALID_REQUEST);
  }
  const record = body as Record<string, unknown>;
  return {
    clientId: readClientId(record.clientId),
    name: requiredText(record.name),
    addressLine1: requiredText(record.addressLine1),
    addressLine2: optionalText(record.addressLine2),
    city: requiredText(record.city),
    state: requiredText(record.state),
    postalCode: requiredText(record.postalCode),
    country: requiredText(record.country),
    notes: optionalText(record.notes),
  };
}

function requiredText(value: unknown): string {
  if (typeof value !== "string") {
    throw new AppError(400, INVALID_REQUEST);
  }
  const text = value.trim();
  if (text === "") {
    throw new AppError(400, INVALID_REQUEST);
  }
  return text;
}

function optionalText(value: unknown): string | null {
  if (value === undefined) {
    return null;
  }
  if (typeof value !== "string") {
    throw new AppError(400, INVALID_REQUEST);
  }
  const text = value.trim();
  return text === "" ? null : text;
}
