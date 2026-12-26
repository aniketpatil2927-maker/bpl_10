import fs from 'fs';
import path from 'path';
import mysql, { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env';

async function columnExists(
  conn: mysql.Connection,
  dbName: string,
  table: string,
  column: string
): Promise<boolean> {
  const [rows] = await conn.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [dbName, table, column]
  );
  return Number(rows[0]?.cnt || 0) > 0;
}

async function ensureColumn(
  conn: mysql.Connection,
  dbName: string,
  table: string,
  column: string,
  definitionSql: string
) {
  if (!(await columnExists(conn, dbName, table, column))) {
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

    // Safe idempotent upgrades for existing databases (migrating from owner -> player registration)
    await ensureColumn(conn, dbName, 'teams', 'is_active', 'BOOLEAN NOT NULL DEFAULT TRUE AFTER status');
    await ensureColumn(conn, dbName, 'admin_users', 'is_active', 'BOOLEAN NOT NULL DEFAULT TRUE AFTER status');
    await conn.query(
      `ALTER TABLE admin_users MODIFY COLUMN role ENUM('super_admin', 'admin', 'team_owner') NOT NULL DEFAULT 'admin'`
    );
    await ensureColumn(conn, dbName, 'admin_users', 'team_id', 'INT UNSIGNED NULL DEFAULT NULL AFTER role');
    await ensureColumn(conn, dbName, 'registrations', 'whatsapp_number', 'VARCHAR(20) NULL DEFAULT NULL AFTER mobile');

    // Make legacy owner-registration columns nullable if they exist from Phase 1
    if (await columnExists(conn, dbName, 'registrations', 'owner_name')) {
      await conn.query(`ALTER TABLE registrations MODIFY COLUMN owner_name VARCHAR(160) NULL DEFAULT NULL`);
    }
    if (await columnExists(conn, dbName, 'registrations', 'team_id')) {
      await conn.query(`ALTER TABLE registrations MODIFY COLUMN team_id INT UNSIGNED NULL DEFAULT NULL`);
    }
    if (await columnExists(conn, dbName, 'registrations', 'team_name')) {
      await conn.query(`ALTER TABLE registrations MODIFY COLUMN team_name VARCHAR(120) NULL DEFAULT NULL`);
    }

    // Add Player Registration columns safely
    await ensureColumn(conn, dbName, 'registrations', 'player_name', "VARCHAR(160) NOT NULL DEFAULT '' AFTER registration_no");
    await ensureColumn(conn, dbName, 'registrations', 'alternate_mobile', 'VARCHAR(20) NULL DEFAULT NULL AFTER whatsapp_number');
    await ensureColumn(
      conn,
      dbName,
      'registrations',
      'player_role',
      "ENUM('batsman', 'bowler', 'all_rounder', 'wk') NOT NULL DEFAULT 'batsman' AFTER alternate_mobile"
    );
    await ensureColumn(conn, dbName, 'registrations', 'jersey_name', "VARCHAR(60) NOT NULL DEFAULT '' AFTER player_role");
    await ensureColumn(conn, dbName, 'registrations', 'jersey_number', "VARCHAR(10) NOT NULL DEFAULT '' AFTER jersey_name");
    await ensureColumn(conn, dbName, 'registrations', 'jersey_size', "VARCHAR(20) NOT NULL DEFAULT '38' AFTER jersey_number");
    await ensureColumn(conn, dbName, 'registrations', 'jersey_size_other', 'VARCHAR(30) NULL DEFAULT NULL AFTER jersey_size');
    await ensureColumn(conn, dbName, 'registrations', 'track_pant_size', "VARCHAR(20) NOT NULL DEFAULT '32' AFTER jersey_size_other");
    await ensureColumn(conn, dbName, 'registrations', 'bpl_experience', "VARCHAR(160) NOT NULL DEFAULT 'नाही' AFTER track_pant_size");
    await ensureColumn(
      conn,
      dbName,
      'registrations',
      'availability',
      "ENUM('feb_28', 'mar_1', 'both') NOT NULL DEFAULT 'both' AFTER bpl_experience"
    );
    await ensureColumn(conn, dbName, 'registrations', 'photo_data', 'MEDIUMTEXT NULL AFTER availability');
    await ensureColumn(conn, dbName, 'registrations', 'assigned_team_id', 'INT UNSIGNED NULL DEFAULT NULL AFTER status');
    await ensureColumn(conn, dbName, 'registrations', 'assigned_team_name', 'VARCHAR(120) NULL DEFAULT NULL AFTER assigned_team_id');
    await ensureColumn(conn, dbName, 'registrations', 'fee_paid', 'TINYINT(1) NOT NULL DEFAULT 0 AFTER assigned_team_name');
    await ensureColumn(conn, dbName, 'registrations', 'deposit_paid', 'TINYINT(1) NOT NULL DEFAULT 0 AFTER fee_paid');
    await ensureColumn(conn, dbName, 'registrations', 'kit_issued', 'TINYINT(1) NOT NULL DEFAULT 0 AFTER deposit_paid');

    await ensureIndex(conn, dbName, 'registrations', 'idx_registrations_role', 'player_role');
    await ensureIndex(conn, dbName, 'registrations', 'idx_registrations_availability', 'availability');
    await ensureIndex(conn, dbName, 'registrations', 'idx_registrations_assigned_team', 'assigned_team_id');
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
