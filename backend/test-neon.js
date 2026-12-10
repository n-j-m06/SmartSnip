
import pool, { testNeonConnection } from "./config/neon.js";

async function main() {
  try {
    await testNeonConnection();
  } catch (error) {
    console.error("Neon connection failed:");
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
