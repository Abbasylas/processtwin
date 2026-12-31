import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

/** Creates the test database if needed and brings its tables up to date. */
export default async function setup() {
  const target = process.env.TEST_DATABASE_URL;
  if (!target) throw new Error("Set TEST_DATABASE_URL to run database tests.");
  const name = new URL(target).pathname.slice(1);
  if (!/^\w+_test$/.test(name))
    throw new Error("The test database name must end in _test.");

  const admin = new Client({ connectionString: process.env.DATABASE_URL });
  await admin.connect();
  const { rowCount } = await admin.query(
    "select 1 from pg_database where datname = $1",
    [name],
  );
  if (!rowCount) await admin.query(`create database "${name}"`);
  await admin.end();

  const client = new Client({ connectionString: target });
  await client.connect();
  await migrate(drizzle(client), { migrationsFolder: "db/migrations" });
  await client.end();
}
