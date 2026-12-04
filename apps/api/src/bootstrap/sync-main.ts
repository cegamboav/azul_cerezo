import { createPrismaClient } from "@azul/database";
import { loadEnvFiles, readDatabaseUrl } from "../config/env.js";
import { executePermissionSync } from "./sync-execute.js";

loadEnvFiles();

const code = await executePermissionSync(process.argv.slice(2), {
  openDatabase() {
    return createPrismaClient(readDatabaseUrl(process.env.DATABASE_URL));
  },
  stdout(message) {
    process.stdout.write(message);
  },
  stderr(message) {
    process.stderr.write(message);
  },
});

process.exitCode = code;
