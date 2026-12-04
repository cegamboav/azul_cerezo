import { Router } from "express";
import { clientsRouter } from "../clients/index.js";
import { propertiesRouter } from "../properties/index.js";
import { healthRouter } from "./health.js";

export { AppError } from "./app-error.js";

export const coreRouter = Router();

coreRouter.use(healthRouter);
coreRouter.use(clientsRouter);
coreRouter.use(propertiesRouter);
