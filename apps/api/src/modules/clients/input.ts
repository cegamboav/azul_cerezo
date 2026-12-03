import { INVALID_REQUEST } from "../auth/messages.js";
import { AppError } from "../core/app-error.js";

export const CLIENT_NUMBER_TAKEN = "Ya existe un cliente con ese número.";
export const CLIENT_NOT_FOUND = "Recurso no encontrado.";

const CLIENT_ID = /^c[0-9a-z]{24}$/;

const MAX_CLIENT_NUMBER = 2_147_483_647;

export interface NewClientInput {
  number: number;
  displayName: string;
  notes: string | null;
}

export function readClientId(value: unknown): string {
  if (typeof value !== "string" || !CLIENT_ID.test(value)) {
    throw new AppError(400, INVALID_REQUEST);
  }
  return value;
}

export function readNewClient(body: unknown): NewClientInput {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new AppError(400, INVALID_REQUEST);
  }
  const record = body as Record<string, unknown>;
  if (!isClientNumber(record.number)) {
    throw new AppError(400, INVALID_REQUEST);
  }
  if (typeof record.displayName !== "string") {
    throw new AppError(400, INVALID_REQUEST);
  }
  const displayName = record.displayName.trim();
  if (displayName === "") {
    throw new AppError(400, INVALID_REQUEST);
  }
  if (record.notes !== undefined && typeof record.notes !== "string") {
    throw new AppError(400, INVALID_REQUEST);
  }
  const notes =
    typeof record.notes === "string" && record.notes.trim() !== ""
      ? record.notes.trim()
      : null;
  return {
    number: record.number,
    displayName,
    notes,
  };
}

function isClientNumber(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 1 &&
    value <= MAX_CLIENT_NUMBER
  );
}
