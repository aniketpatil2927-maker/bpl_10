import fs from 'fs';
import path from 'path';
import mysql, { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env';

async function ensureColumn(
  conn: mysql.Connection,
  dbName: string,
  table: string,
  column: string,
  definitionSql: string
) {
  const [rows] = await conn.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [dbName, table, column]
  );
  if (Number(rows[0]?.cnt || 0) === 0) {
    await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definitionSql}`);
    console.log(`[Migrate] Added column ${table}.${column}`);
  }
}

async function ensureIndex(
  conn: mysql.Connection,
  dbName: string,
  table: string,
  indexName: string,
  columnsSql: string
) {
  const [rows] = await conn.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?`,
    [dbName, table, indexName]
  );
  if (Number(rows[0]?.cnt || 0) === 0) {
    await conn.query(`ALTER TABLE \`${table}\` ADD INDEX \`${indexName}\` (${columnsSql})`);
    console.log(`[Migrate] Added index ${indexName} on ${table}`);
  }
}

async function createConnectionForMigration(): Promise<{
  conn: mysql.Connection;
  dbName: string;
}> {
  const sslConfig = env.db.ssl ? { rejectUnauthorized: false } : undefined;

  if (env.db.url) {
    const conn = await mysql.createConnection({
      uri: env.db.url,
      multipleStatements: true,
      charset: 'utf8mb4',
      ...(sslConfig ? { ssl: sslConfig } : {}),
    });
    const [dbRows] = await conn.query<RowDataPacket[]>('SELECT DATABASE() AS db');
    return { conn, dbName: String(dbRows[0]?.db || env.db.name) };
  }

  try {
    const conn = await mysql.createConnection({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      database: env.db.name,
      multipleStatements: true,
      charset: 'utf8mb4',
      ...(sslConfig ? { ssl: sslConfig } : {}),
    });
    return { conn, dbName: env.db.name };
  } catch (err: unknown) {
    const mysqlErr = err as { code?: string };
    if (mysqlErr?.code === 'ER_BAD_DB_ERROR') {
      const rootConn = await mysql.createConnection({
        host: env.db.host,
        port: env.db.port,
        user: env.db.user,
        password: env.db.password,
        multipleStatements: true,
        charset: 'utf8mb4',
        ...(sslConfig ? { ssl: sslConfig } : {}),
      });
      await rootConn.query(
        `CREATE DATABASE IF NOT EXISTS \`${env.db.name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      await rootConn.changeUser({ database: env.db.name });
      return { conn: rootConn, dbName: env.db.name };
    }
    throw err;
  }
}

async function runMigrations() {
  const migrationsDirCandidates = [
    path.resolve(process.cwd(), 'src', 'db', 'migrations'),
    path.resolve(__dirname, '..', 'db', 'migrations'),
  ];
  const migrationsDir = migrationsDirCandidates.find((p) => fs.existsSync(p));
  if (!migrationsDir) {
    throw new Error('Migrations directory not found.');
  }

  const { conn, dbName } = await createConnectionForMigration();

  try {
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await conn.query(sql);
      console.log(`[Migrate] Executed ${file}`);
    }

    // Safe idempotent column & index upgrades for existing databases
    await ensureColumn(conn, dbName, 'teams', 'is_active', 'BOOLEAN NOT NULL DEFAULT TRUE AFTER status');
    await ensureColumn(conn, dbName, 'admin_users', 'is_active', 'BOOLEAN NOT NULL DEFAULT TRUE AFTER status');
    await ensureColumn(
      conn,
      dbName,
      'registrations',
      'whatsapp_number',
      'VARCHAR(20) NULL DEFAULT NULL AFTER mobile'
    );
    await ensureIndex(conn, dbName, 'registrations', 'idx_registrations_created_at', 'created_at');

    console.log(`[Migrate] All migrations verified on database '${dbName}'.`);
  } finally {
    await conn.end();
  }
}

runMigrations()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Migrate Failed]', err);
    process.exit(1);
  });
