import mysql, { Pool } from 'mysql2/promise';
import { env } from './env';

let poolInstance: Pool | null = null;
let databaseConnected = false;

export function hasDatabaseConfiguration(): boolean {
  return Boolean(env.databaseUrl || env.useMysql);
}

export function isDatabaseActive(): boolean {
  return databaseConnected && poolInstance !== null;
}

export function getPool(): Pool {
  if (!poolInstance) {
    if (env.databaseUrl) {
      poolInstance = mysql.createPool({
        uri: env.databaseUrl,
        charset: 'utf8mb4',
        waitForConnections: true,
        connectionLimit: 15,
        queueLimit: 0,
      });
    } else {
      poolInstance = mysql.createPool({
        host: env.db.host,
        port: env.db.port,
        user: env.db.user,
        password: env.db.password,
        database: env.db.name,
        charset: 'utf8mb4',
        waitForConnections: true,
        connectionLimit: 15,
        queueLimit: 0,
        timezone: '+05:30',
      });
    }
  }
  return poolInstance;
}

/**
 * Compatibility export for direct pool access.
 */
export const pool = {
  getConnection: () => getPool().getConnection(),
  end: () => (poolInstance ? poolInstance.end() : Promise.resolve()),
};

export async function initializeDatabase(): Promise<boolean> {
  if (!hasDatabaseConfiguration()) {
    databaseConnected = false;
    console.log('Database not configured - using temporary mock data');
    return false;
  }

  try {
    const conn = await getPool().getConnection();
    try {
      await conn.ping();
      databaseConnected = true;
      console.log('[DB] MySQL connection verified.');
      return true;
    } finally {
      conn.release();
    }
  } catch (err) {
    databaseConnected = false;
    console.warn('[DB] MySQL connection unavailable - falling back to temporary mock data.');
    if (env.nodeEnv !== 'production') {
      console.warn('[DB Detail]', err instanceof Error ? err.message : String(err));
    }
    return false;
  }
}
