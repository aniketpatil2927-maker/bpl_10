import mysql, { Pool, PoolOptions } from 'mysql2/promise';
import { env } from './env';

function buildPoolOptions(): PoolOptions {
  if (env.db.url) {
    return {
      uri: env.db.url,
      charset: 'utf8mb4',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      ...(env.db.ssl ? { ssl: { rejectUnauthorized: false } } : {}),
    };
  }

  return {
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.name,
    charset: 'utf8mb4',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    timezone: '+05:30',
    ...(env.db.ssl ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}

const pool: Pool = mysql.createPool(buildPoolOptions());

export function getPool(): Pool {
  return pool;
}

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

export async function testDatabaseConnection(): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.ping();
  } finally {
    conn.release();
  }
}

export default pool;
