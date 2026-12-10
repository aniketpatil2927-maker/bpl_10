import fs from 'fs';
import app from './app';
import { testDatabaseConnection } from './config/database';
import { env } from './config/env';

async function bootstrap() {
  try {
    fs.mkdirSync(env.storageDir, { recursive: true });
    await testDatabaseConnection();
    console.log('[DB] MySQL connection verified.');

    app.listen(env.port, () => {
      console.log(`[Server] BPL Season 10 API running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('[Startup Error]', err);
    process.exit(1);
  }
}

bootstrap();
