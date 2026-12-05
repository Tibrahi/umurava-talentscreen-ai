import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

nextEnv.loadEnvConfig(process.cwd());

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is missing. Add your Neon PostgreSQL connection string to .env.local.");
  process.exit(1);
}

try {
  const query = neon(url);
  const [connection] = await query`select current_database() as database, current_user as user`;
  console.log("Neon/PostgreSQL connection successful.");
  console.log(`Connected database: ${String(connection?.database ?? "unknown")}`);

  const requiredTables = ["users", "applicants", "jobs", "screenings", "app_settings"];
  const rows = await query`select table_name from information_schema.tables where table_schema = 'public'`;
  const availableTables = new Set(rows.map((row) => row.table_name));
  const missingTables = requiredTables.filter((table) => !availableTables.has(table));
  if (missingTables.length) {
    throw new Error(`Missing application tables: ${missingTables.join(", ")}`);
  }

  console.log("Application tables are present. Database setup is ready.");
} catch (error) {
  console.error(error instanceof Error ? error.message : "PostgreSQL check failed.");
  console.error("If the connection worked but a table is missing, run: npm run db:push");
  process.exitCode = 1;
}
