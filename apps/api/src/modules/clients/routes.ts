import { Router } from "express";
import type { RequestHandler } from "express";
import { requireAuth } from "../../middlewares/require-auth.js";
import { requirePermission } from "../../middlewares/require-permission.js";
import { UNAUTHORIZED } from "../auth/messages.js";
import { AppError } from "../core/app-error.js";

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
