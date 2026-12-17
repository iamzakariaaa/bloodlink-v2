import "../helpers/test-env.js";

import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  connectTestDatabase,
  disconnectTestDatabase,
} from "../helpers/test-database.js";

const backendDirectory = fileURLToPath(
  new URL("../../", import.meta.url)
);

const prismaCli = fileURLToPath(
  new URL(
    "../../node_modules/prisma/build/index.js",
    import.meta.url
  )
);

await connectTestDatabase();
await disconnectTestDatabase();

console.log(
  "Applying migrations to bloodlink_test..."
);

const result = spawnSync(
  process.execPath,
  [
    prismaCli,
    "migrate",
    "deploy",
    "--config",
    "prisma7.config.ts",
  ],
  {
    cwd: backendDirectory,
    env: { ...process.env },
    stdio: "inherit",
  }
);

if (result.error) {
  throw result.error;
}

if (result.status !== 0) {
  throw new Error(
    "Test database migration failed"
  );
}

console.log(
  "Test database migrations completed successfully."
);