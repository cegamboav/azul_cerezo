import { INVALID_REQUEST } from "../auth/messages.js";
import { readClientId } from "../clients/input.js";
import { AppError } from "../core/app-error.js";

const QUOTE_REQUEST_SOURCES = ["PUBLIC_FORM", "INTERNAL"] as const;

export type QuoteRequestSourceName = (typeof QUOTE_REQUEST_SOURCES)[number];

export interface NewQuoteRequestInput {
  leadId: string | null;
  clientId: string | null;
  propertyId: string | null;
  requiresAssessment: boolean;
  source: QuoteRequestSourceName;
  clientInput: unknown;
}

export function readNewQuoteRequest(body: unknown): NewQuoteRequestInput {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new AppError(400, INVALID_REQUEST);
  }
  const record = body as Record<string, unknown>;
  const leadId = optionalId(record.leadId);
  const clientId = optionalId(record.clientId);
  const propertyId = optionalId(record.propertyId);
  if (leadId === null && clientId === null) {
    throw new AppError(400, INVALID_REQUEST);
  }
  if (propertyId !== null && clientId === null) {
    throw new AppError(400, INVALID_REQUEST);
  }
  return {
    leadId,
    clientId,
    propertyId,
    requiresAssessment: readRequiresAssessment(record.requiresAssessment),
    source: readSource(record.source),
    clientInput: readClientInput(record.clientInput),
  };
}

function optionalId(value: unknown): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  return readClientId(value);
}

function readRequiresAssessment(value: unknown): boolean {
  if (value === undefined) {
    return false;
  }
  if (typeof value !== "boolean") {
    throw new AppError(400, INVALID_REQUEST);
  }
  return value;
}

function readSource(value: unknown): QuoteRequestSourceName {
  const source = QUOTE_REQUEST_SOURCES.find((item) => item === value);
  if (source === undefined) {
    throw new AppError(400, INVALID_REQUEST);
  }
  return source;
}

function readClientInput(value: unknown): unknown {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new AppError(400, INVALID_REQUEST);
  }
  return JSON.parse(JSON.stringify(value));
}
