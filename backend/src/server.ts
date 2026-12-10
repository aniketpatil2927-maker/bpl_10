import app from './app';
import { initializeDatabase } from './config/database';
import { env } from './config/env';
import { logger } from './utils/logger';

async function bootstrap() {
  try {
    await initializeDatabase();

    app.listen(env.port, env.host, () => {
      logger.info('Server started', {
        port: env.port,
        host: env.host,
        mode: env.nodeEnv,
      });
      console.log(`Server running on port ${env.port}`);
    });
  } catch (err) {
    logger.error('Server failed to start', err);
    process.exit(1);
  }
}

bootstrap();
