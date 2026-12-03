import { Router } from "express";
import type { RequestHandler } from "express";
import { requireAuth } from "../../middlewares/require-auth.js";
import { requirePermission } from "../../middlewares/require-permission.js";
import { UNAUTHORIZED } from "../auth/messages.js";
import { AppError } from "../core/app-error.js";
import { CLIENT_NOT_FOUND, CLIENT_NUMBER_TAKEN, readClientId, readNewClient } from "./input.js";

const clientFields = {
  id: true,
  number: true,
  displayName: true,
  notes: true,
  isActive: true,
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

export const clientsRouter = Router();

clientsRouter.get(
  "/clients",
  authorize,
  requirePermission("clients.read"),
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
      const clients = await prisma.client.findMany({
        where: { companyId: auth.companyId },
        select: clientFields,
      });
      res.status(200).json(clients);
    })().catch(next);
  },
);

clientsRouter.get(
  "/clients/:id",
  authorize,
  requirePermission("clients.read"),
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
      const client = await prisma.client.findFirst({
        where: { id, companyId: auth.companyId },
        select: clientFields,
      });
      if (!client) {
        throw new AppError(404, CLIENT_NOT_FOUND);
      }
      res.status(200).json(client);
    })().catch(next);
  },
);

clientsRouter.post(
  "/clients",
  authorize,
  requirePermission("clients.write"),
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
      const input = readNewClient(req.body);
      try {
        const client = await prisma.client.create({
          data: {
            companyId: auth.companyId,
            number: input.number,
            displayName: input.displayName,
            notes: input.notes,
            isActive: true,
          },
          select: clientFields,
        });
        res.status(201).json(client);
      } catch (error) {
        if (isUniqueConflict(error)) {
          throw new AppError(409, CLIENT_NUMBER_TAKEN);
        }
        throw error;
      }
    })().catch(next);
  },
);

function isUniqueConflict(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}
