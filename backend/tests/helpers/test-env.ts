import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "dotenv";

const envPath = fileURLToPath(
  new URL("../../.env.test", import.meta.url)
);

const testEnv = parse(
  readFileSync(envPath, "utf8")
);

const databaseUrl = testEnv.DATABASE_URL;
const jwtSecret = testEnv.JWT_SECRET;

if (testEnv.NODE_ENV !== "test") {
  throw new Error(
    "Integration tests require NODE_ENV=test"
  );
}

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is missing from .env.test"
  );
}

if (!jwtSecret || jwtSecret.length < 64) {
  throw new Error(
    "A valid test JWT_SECRET is required"
  );
}

const url = new URL(databaseUrl);

if (
  url.protocol !== "postgresql:" ||
  url.hostname !== "localhost" ||
  url.pathname !== "/bloodlink_test" ||
  url.username !== "bloodlink_test_user"
) {
  throw new Error(
    "Unsafe database configuration. " +
    "Integration tests require the local bloodlink_test database."
  );
}

// Override any inherited development environment.
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = databaseUrl;
process.env.JWT_SECRET = jwtSecret;