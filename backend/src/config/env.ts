import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const parseOrigins = (raw: string | undefined): string[] => {
  const source = raw || 'http://localhost:5173';
  return source
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

const resolvedJwtSecret = (() => {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
    return process.env.JWT_SECRET.trim();
  }
  if (process.env.NODE_ENV === 'production') {
    console.warn('[Config] WARNING: JWT_SECRET not set in production; using ephemeral per-boot secret.');
  }
  return crypto.randomBytes(32).toString('hex');
})();

export const env = {
  port: Number(process.env.PORT || 5000),
  host: '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrls: parseOrigins(process.env.FRONTEND_URL),
  databaseUrl: process.env.DATABASE_URL?.trim() || '',
  useMysql: (process.env.USE_MYSQL || 'false').toLowerCase() === 'true',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    name: process.env.DB_NAME || 'bpl_season_10',
  },
  jwtSecret: resolvedJwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  registrationYear: Number(process.env.REGISTRATION_YEAR || 2027),
  preventDuplicateMobile: (process.env.PREVENT_DUPLICATE_MOBILE || 'true').toLowerCase() === 'true',
  adminAuth: {
    name: process.env.ADMIN_NAME || process.env.ADMIN_SEED_NAME || 'BPL Super Admin',
    email: (process.env.ADMIN_EMAIL || process.env.ADMIN_SEED_EMAIL || '').trim(),
    password: process.env.ADMIN_PASSWORD || process.env.ADMIN_SEED_PASSWORD || '',
  },
  seedAdmin: {
    name: process.env.ADMIN_SEED_NAME || 'BPL Super Admin',
    email: process.env.ADMIN_SEED_EMAIL || process.env.ADMIN_EMAIL || 'admin@bplseason10.com',
    password: process.env.ADMIN_SEED_PASSWORD || process.env.ADMIN_PASSWORD || '',
  },
};
