import { Client } from "pg";
import prepareDatabase from "../tests/setup";

export default async function setup() {
  await prepareDatabase();
  // Repeated test runs would otherwise hit the sign-up limit.
  const client = new Client({ connectionString: process.env.TEST_DATABASE_URL });
  await client.connect();
  await client.query("delete from rate_limit");
  await client.end();
}
