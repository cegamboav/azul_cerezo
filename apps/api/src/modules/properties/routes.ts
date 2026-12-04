import { Router } from "express";
import type { RequestHandler } from "express";
import { UNAUTHORIZED } from "../auth/messages.js";
import { CLIENT_NOT_FOUND, readClientId } from "../clients/input.js";
import { AppError } from "../core/app-error.js";
import { requireAuth } from "../../middlewares/require-auth.js";
import { requirePermission } from "../../middlewares/require-permission.js";
import { readNewProperty } from "./input.js";

const propertyFields = {
  id: true,
  clientId: true,
  label: true,
  accessNotes: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  address: {
    select: {
      line1: true,
      line2: true,
      city: true,
      stateRegion: true,
      postalCode: true,
      country: true,
    },
  },
} as const;

interface PropertyRow {
  id: string;
  clientId: string;
  label: string;
  accessNotes: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  address: {
    line1: string;
    line2: string | null;
    city: string;
    stateRegion: string;
    postalCode: string;
    country: string;
  };
}

function toProperty(row: PropertyRow) {
  return {
    id: row.id,
    clientId: row.clientId,
    name: row.label,
    addressLine1: row.address.line1,
    addressLine2: row.address.line2,
    city: row.address.city,
    state: row.address.stateRegion,
    postalCode: row.address.postalCode,
    country: row.address.country,
    notes: row.accessNotes,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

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

function optionalClientFilter(value: unknown): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  return readClientId(value);
}

export const propertiesRouter = Router();

propertiesRouter.get(
  "/properties",
  authorize,
  requirePermission("properties.read"),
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
      const clientId = optionalClientFilter(req.query.clientId);
      const properties = await prisma.property.findMany({
        where: {
          companyId: auth.companyId,
          ...(clientId === undefined ? {} : { clientId }),
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: propertyFields,
      });
      res.status(200).json(properties.map((property) => toProperty(property)));
    })().catch(next);
  },
);

propertiesRouter.get(
  "/properties/:id",
  authorize,
  requirePermission("properties.read"),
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
      const property = await prisma.property.findFirst({
        where: { id, companyId: auth.companyId },
        select: propertyFields,
      });
      if (!property) {
        throw new AppError(404, CLIENT_NOT_FOUND);
      }
      res.status(200).json(toProperty(property));
    })().catch(next);
  },
);

propertiesRouter.post(
  "/properties",
  authorize,
  requirePermission("properties.write"),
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
      const input = readNewProperty(req.body);
      const property = await prisma.$transaction(async (tx) => {
        const client = await tx.client.findFirst({
          where: { id: input.clientId, companyId: auth.companyId },
          select: { id: true },
        });
        if (!client) {
          throw new AppError(404, CLIENT_NOT_FOUND);
        }
        const address = await tx.address.create({
          data: {
            companyId: auth.companyId,
            line1: input.addressLine1,
            line2: input.addressLine2,
            city: input.city,
            stateRegion: input.state,
            postalCode: input.postalCode,
            country: input.country,
          },
          select: { id: true },
        });
        return tx.property.create({
          data: {
            companyId: auth.companyId,
            clientId: input.clientId,
            addressId: address.id,
            label: input.name,
            accessNotes: input.notes,
            isActive: true,
          },
          select: propertyFields,
        });
      });
      res.status(201).json(toProperty(property));
    })().catch(next);
  },
);
