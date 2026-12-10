import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';
import { getPool } from '../config/database';
import { env } from '../config/env';
import { seedDefaultSettings } from '../services/settingsService';

async function runSeed() {
  const seedCandidates = [
    path.resolve(process.cwd(), 'src', 'db', 'seed', '001_seed_data.sql'),
    path.resolve(__dirname, '..', 'db', 'seed', '001_seed_data.sql'),
  ];
  const seedSqlPath = seedCandidates.find((p) => fs.existsSync(p));
  if (!seedSqlPath) {
    throw new Error('Seed SQL file not found.');
  }

  const sql = fs.readFileSync(seedSqlPath, 'utf8');
  const sslConfig = env.db.ssl ? { rejectUnauthorized: false } : undefined;

  const conn = env.db.url
    ? await mysql.createConnection({
        uri: env.db.url,
        multipleStatements: true,
        charset: 'utf8mb4',
        ...(sslConfig ? { ssl: sslConfig } : {}),
      })
    : await mysql.createConnection({
        host: env.db.host,
        port: env.db.port,
        user: env.db.user,
        password: env.db.password,
        database: env.db.name,
        multipleStatements: true,
        charset: 'utf8mb4',
        ...(sslConfig ? { ssl: sslConfig } : {}),
      });

  try {
    await conn.query(sql);
    console.log('[Seed] Default BPL teams & sequence seeded.');
  } finally {
    await conn.end();
  }

  await seedDefaultSettings();
  console.log('[Seed] Default BPL Season 10 settings ensured.');

  if (!env.seedAdmin.password) {
    console.warn('[Seed] ADMIN_PASSWORD / ADMIN_SEED_PASSWORD not set; skipping admin user seed.');
  } else {
    const passwordHash = await bcrypt.hash(env.seedAdmin.password, 12);
    await getPool().query(
      `INSERT INTO admin_users (name, email, password_hash, role, status, is_active)
       VALUES (?, ?, ?, 'super_admin', 'active', TRUE)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         status = 'active',
         is_active = TRUE`,
      [env.seedAdmin.name, env.seedAdmin.email.toLowerCase(), passwordHash]
    );
    console.log(`[Seed] Admin user ensured: ${env.seedAdmin.email}`);
  }

  await getPool().end();
}

runSeed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Seed Failed]', err);
    process.exit(1);
  });
