import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import routes from './routes/index.js';
import { errorHandler, notFound } from './middleware/errors.js';

export function createApp() {
  const app = express();
  const origins = (process.env.FRONTEND_URL || 'http://localhost:5173,http://localhost:8080').split(',').map((origin) => origin.trim());
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: origins, credentials: false }));
  app.use(express.json({ limit: '64kb' }));
  app.use(pinoHttp({ redact: ['req.headers.authorization', 'req.headers.cookie', 'req.body.password', 'req.body.current_password', 'req.body.new_password'] }));
  app.get('/api/health', async (req, res, next) => {
    try { await import('./config/db.js').then(({ pool }) => pool.query('SELECT 1')); res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() }); }
    catch (error) { next(error); }
  });
  app.use('/api', routes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
