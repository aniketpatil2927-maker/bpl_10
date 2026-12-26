import http from 'http';
import app from './app';
import { testDatabaseConnection } from './config/database';
import { env } from './config/env';
import { initAuctionSocket } from './socket/auction.socket';
import { logger } from './utils/logger';

async function bootstrap() {
  try {
    await testDatabaseConnection();
    logger.info('MySQL database connection verified', {
      host: env.db.host,
      port: env.db.port,
      database: env.db.name,
    });
  } catch (err) {
    logger.error('Initial MySQL connection check failed', err);
  }

  const httpServer = http.createServer(app);
  initAuctionSocket(httpServer);

  httpServer.listen(env.port, env.host, () => {
    logger.info('Server started', {
      port: env.port,
      host: env.host,
      mode: env.nodeEnv,
    });
    console.log(`Server running on port ${env.port}`);
  });
}

bootstrap();
