import { loadEnvConfig } from "@next/env";
import { sql } from "drizzle-orm";
import { getDb } from "../lib/db/index";

loadEnvConfig(process.cwd());
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is missing. Add your Neon PostgreSQL connection string to .env.local.");
  process.exitCode = 1;
} else {
  try {
    const result = await getDb().execute(sql`select current_database() as database, current_user as user`);
    console.log("Neon/PostgreSQL connection successful.");
    console.log(`Connected database: ${String(result.rows[0]?.database ?? "unknown")}`);
    await getDb().execute(sql`select id from users limit 0`);
    await getDb().execute(sql`select id from applicants limit 0`);
    await getDb().execute(sql`select id from jobs limit 0`);
    await getDb().execute(sql`select id from screenings limit 0`);
    await getDb().execute(sql`select id from app_settings limit 0`);
    console.log("Application tables are present. Database setup is ready.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : "PostgreSQL check failed.");
    console.error("If the connection worked but a table is missing, run: npm run db:push");
    process.exitCode = 1;
  }
}
