import mysql from "mysql2/promise";

const configuredLimit = Number.parseInt(process.env.DB_CONNECTION_LIMIT || "5", 10);
const connectionLimit = Number.isFinite(configuredLimit) && configuredLimit > 0
  ? Math.min(configuredLimit, 10)
  : 5;

const pool = globalThis.__matrimonyMysqlPool || mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit,
  maxIdle: Math.min(2, connectionLimit),
  idleTimeout: 60_000,
  queueLimit: 50,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
});

// Next.js development hot reload can re-evaluate this module. Keep one pool
// on the process global so stale module instances do not each open new pools.
globalThis.__matrimonyMysqlPool = pool;

export default pool;
