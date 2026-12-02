import type { PrismaClient } from "@azul/database";
import type { AuthContext } from "../modules/auth/context.js";
import type { AuthRepository } from "../modules/auth/types.js";

declare global {
  namespace Express {
    interface Locals {
      prisma?: PrismaClient;
      authRepository?: AuthRepository;
      jwtSecret?: string;
      authNow?: () => Date;
    }
  }
}

declare module "express-serve-static-core" {
  interface Request {
    auth?: AuthContext;
  }
}
