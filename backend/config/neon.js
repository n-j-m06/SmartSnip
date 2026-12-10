
import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing from backend .env");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

pool.on("error", (error) => {
  console.error("Unexpected Neon database error:", error.message);
});

export async function testNeonConnection() {
  const client = await pool.connect();

  try {
    const result = await client.query(
      "SELECT NOW() AS current_time, version() AS database_version"
    );

    console.log("Neon PostgreSQL connected successfully!");
    console.log("Database time:", result.rows[0].current_time);
    console.log("PostgreSQL version:", result.rows[0].database_version);
  } finally {
    client.release();
  }
}

export default pool;
