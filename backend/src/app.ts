import cors from 'cors';
import express, { Request, Response } from 'express';
import helmet from 'helmet';
import { checkDatabaseHealth } from './config/database';
import { env } from './config/env';
import { AppError, errorHandler } from './middleware/errorHandler';
import adminRoutes from './routes/adminRoutes';
import auctionRoutes from './routes/auction.routes';
import publicRoutes from './routes/publicRoutes';
import { logger } from './utils/logger';

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalized = origin.replace(/\/+$/, '');
      if (env.frontendUrls.includes(normalized)) {
        callback(null, true);
        return;
      }
      callback(new AppError('Not allowed by CORS', 403, 'CORS_FORBIDDEN'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logger.info('API request', {
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs: Date.now() - start,
    });
  });
  next();
});

const healthHandler = async (_req: Request, res: Response) => {
  const dbOk = await checkDatabaseHealth();
  if (dbOk) {
    res.status(200).json({
      status: 'ok',
      database: 'connected',
    });
    return;
  }

  res.status(503).json({
    status: 'error',
    database: 'disconnected',
  });
};

app.get('/', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'BPL Season 10 API',
    health: '/api/health',
  });
});

app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

app.use('/api/admin', adminRoutes);
app.use('/api/auction', auctionRoutes);
app.use('/api', publicRoutes);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint not found.' });
});

app.use(errorHandler);

export default app;
