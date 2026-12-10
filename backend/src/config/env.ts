import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const requireEnv = (key: string, fallback?: string): string => {
  const val = process.env[key] ?? fallback;
  if (val === undefined || val === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return val;
};

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  db: {
    host: requireEnv('DB_HOST', 'localhost'),
    port: Number(process.env.DB_PORT || 3306),
    user: requireEnv('DB_USER', 'root'),
    password: process.env.DB_PASSWORD ?? '',
    name: requireEnv('DB_NAME', 'bpl_season_10'),
  },
  jwtSecret: requireEnv('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  registrationYear: Number(process.env.REGISTRATION_YEAR || 2027),
  preventDuplicateMobile: (process.env.PREVENT_DUPLICATE_MOBILE || 'true').toLowerCase() === 'true',
  seedAdmin: {
    name: process.env.ADMIN_SEED_NAME || 'BPL Super Admin',
    email: process.env.ADMIN_SEED_EMAIL || 'admin@bplseason10.com',
    password: process.env.ADMIN_SEED_PASSWORD || 'Admin@BPL10!',
  },
  storageDir: path.resolve(process.cwd(), 'storage', 'documents'),
};
