import { Router } from "express";
import type { RequestHandler } from "express";
import { INVALID_REQUEST, UNAUTHORIZED } from "../auth/messages.js";
import { CLIENT_NOT_FOUND, readClientId } from "../clients/input.js";
import { AppError } from "../core/app-error.js";
import { requireAuth } from "../../middlewares/require-auth.js";
import { requirePermission } from "../../middlewares/require-permission.js";
import { readNewQuoteRequest } from "./input.js";

const MAX_QUOTE_REQUEST_NUMBER = 2_147_483_647;
const NUMBER_LOCK_NAMESPACE = "azul-quote-request-number";

const quoteRequestFields = {
  id: true,
  number: true,
  leadId: true,
  clientId: true,
  propertyId: true,
  requiresAssessment: true,
  status: true,
  source: true,
  clientInput: true,
  operationalScope: true,
  createdAt: true,
  updatedAt: true,
} as const;

const authorize: RequestHandler = (req, res, next) => {
  const secret = req.app.locals.jwtSecret;
  const repository = req.app.locals.authRepository;
  if (!secret || !repository) {
    next(new Error("Falta la configuración de autenticación."));
    return;
  }
  requireAuth({
    secret,
    repository,
    now: req.app.locals.authNow,
  })(req, res, next);
};

export const quoteRequestsRouter = Router();

quoteRequestsRouter.get(
  "/quote-requests",
  authorize,
  requirePermission("quotes.read"),
  (req, res, next) => {
    void (async () => {
      const auth = req.auth;
      const prisma = req.app.locals.prisma;
      if (!auth) {
        throw new AppError(401, UNAUTHORIZED);
      }
      if (!prisma) {
        throw new Error("Falta la conexión de base de datos.");
      }
      const quoteRequests = await prisma.quoteRequest.findMany({
        where: { companyId: auth.companyId },
        orderBy: { number: "asc" },
        select: quoteRequestFields,
      });
      res.status(200).json(quoteRequests);
    })().catch(next);
  },
);

quoteRequestsRouter.get(
  "/quote-requests/:id",
  authorize,
  requirePermission("quotes.read"),
  (req, res, next) => {
    void (async () => {
      const auth = req.auth;
      const prisma = req.app.locals.prisma;
      if (!auth) {
        throw new AppError(401, UNAUTHORIZED);
      }
      if (!prisma) {
        throw new Error("Falta la conexión de base de datos.");
      }
      const id = readClientId(req.params.id);
      const quoteRequest = await prisma.quoteRequest.findFirst({
        where: { id, companyId: auth.companyId },
        select: quoteRequestFields,
      });
      if (!quoteRequest) {
        throw new AppError(404, CLIENT_NOT_FOUND);
      }
      res.status(200).json(quoteRequest);
    })().catch(next);
  },
);

quoteRequestsRouter.post(
  "/quote-requests",
  authorize,
  requirePermission("quotes.write"),
  (req, res, next) => {
    void (async () => {
      const auth = req.auth;
      const prisma = req.app.locals.prisma;
      if (!auth) {
        throw new AppError(401, UNAUTHORIZED);
      }
      if (!prisma) {
        throw new Error("Falta la conexión de base de datos.");
      }
      const input = readNewQuoteRequest(req.body);
      const quoteRequest = await prisma.$transaction(async (tx) => {
        if (input.leadId !== null) {
          const lead = await tx.lead.findFirst({
            where: { id: input.leadId, companyId: auth.companyId },
            select: { id: true },
          });
          if (!lead) {
            throw new AppError(404, CLIENT_NOT_FOUND);
          }
        }
        if (input.clientId !== null) {
          const client = await tx.client.findFirst({
            where: { id: input.clientId, companyId: auth.companyId },
            select: { id: true },
          });
          if (!client) {
            throw new AppError(404, CLIENT_NOT_FOUND);
          }
        }
        if (input.propertyId !== null && input.clientId !== null) {
          const property = await tx.property.findFirst({
            where: { id: input.propertyId, companyId: auth.companyId },
            select: { id: true, clientId: true },
          });
          if (!property) {
            throw new AppError(404, CLIENT_NOT_FOUND);
          }
          if (property.clientId !== input.clientId) {
            throw new AppError(400, INVALID_REQUEST);
          }
        }
        const number = await nextNumber(tx, auth.companyId);
        return tx.quoteRequest.create({
          data: {
            companyId: auth.companyId,
            number,
            leadId: input.leadId,
            clientId: input.clientId,
            propertyId: input.propertyId,
            requiresAssessment: input.requiresAssessment,
            status: "RECEIVED",
            source: input.source,
            clientInput: input.clientInput as object,
            operationalScope: {},
          },
          select: quoteRequestFields,
        });
      });
      res.status(201).json(quoteRequest);
    })().catch(next);
  },
);

async function nextNumber(
  tx: {
    $executeRawUnsafe: (query: string, ...values: unknown[]) => Promise<unknown>;
    quoteRequest: {
      aggregate: (args: {
        where: { companyId: string };
        _max: { number: true };
      }) => Promise<{ _max: { number: number | null } }>;
    };
  },
  companyId: string,
): Promise<number> {
  await tx.$executeRawUnsafe(
    "SELECT pg_advisory_xact_lock(hashtext($1::text), hashtext($2::text))",
    NUMBER_LOCK_NAMESPACE,
    companyId,
  );
  const highest = await tx.quoteRequest.aggregate({
    where: { companyId },
    _max: { number: true },
  });
  const number = (highest._max.number ?? 0) + 1;
  if (number > MAX_QUOTE_REQUEST_NUMBER) {
    throw new Error("No se pudo asignar el número de la solicitud.");
  }
  return number;
}
