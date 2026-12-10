import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';
import { env } from '../config/env';
import { getPool } from '../config/database';
import { seedDefaultSettings } from '../services/settingsService';

async function runSeed() {
  const seedSqlPath = path.resolve(
    process.cwd(),
    '..',
    'database',
    'seed',
    '001_seed_data.sql'
  );

  if (!fs.existsSync(seedSqlPath)) {
    throw new Error(`Seed SQL file not found: ${seedSqlPath}`);
  }

  const sql = fs.readFileSync(seedSqlPath, 'utf8');
  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
    charset: 'utf8mb4',
  });

  try {
    await conn.query(sql);
    console.log('[Seed] Teams & sequence seeded.');
  } finally {
    await conn.end();
  }

  // Seed default app settings
  await seedDefaultSettings();
  console.log('[Seed] Default BPL Season 10 settings seeded.');

  // Seed default development admin user using bcrypt
  const passwordHash = await bcrypt.hash(env.seedAdmin.password, 12);
  await getPool().query(
    `INSERT INTO admin_users (name, email, password_hash, role, status)
     VALUES (?, ?, ?, 'super_admin', 'active')
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       status = 'active'`,
    [env.seedAdmin.name, env.seedAdmin.email.toLowerCase(), passwordHash]
  );

  console.log(`[Seed] Admin user ensured: ${env.seedAdmin.email}`);
  await getPool().end();
}

runSeed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Seed Failed]', err);
    process.exit(1);
  });
