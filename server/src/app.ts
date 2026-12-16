import mongoose from 'mongoose';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { getDbMode } from './config/db';
import { getAiConfigStatus } from './services/aiService';
import { errorHandler } from './middleware/errorHandler';

import authRoutes from './routes/authRoutes';
import { adminRouter, userAdminRouter } from './routes/adminRoutes';
import complaintRoutes from './routes/complaintRoutes';
import clientRoutes from './routes/clientRoutes';
import caseRoutes from './routes/caseRoutes';
import documentRoutes from './routes/documentRoutes';
import evidenceRoutes from './routes/evidenceRoutes';
import aiRoutes from './routes/aiRoutes';
import courtroomRoutes from './routes/courtroomRoutes';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = env.frontendUrl
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalized = origin.replace(/\/+$/, '');
        if (allowedOrigins.includes(normalized) || allowedOrigins.includes('*')) {
          callback(null, true);
        } else {
          callback(new Error(`CORS blocked for origin: ${origin}`));
        }
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', limiter);

  app.get('/api/v1/health', (_req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    res.status(dbConnected ? 200 : 503).json({
      success: dbConnected,
      service: 'VERITAX AI Backend',
      database: {
        connected: dbConnected,
        mode: getDbMode(),
      },
      ai: getAiConfigStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', userAdminRouter);
  app.use('/api/v1/admin', adminRouter);
  app.use('/api/v1/complaints', complaintRoutes);
  app.use('/api/v1/clients', clientRoutes);
  app.use('/api/v1/cases', caseRoutes);
  app.use('/api/v1/documents', documentRoutes);
  app.use('/api/v1/evidence', evidenceRoutes);
  app.use('/api/v1/ai', aiRoutes);
  app.use('/api/v1/courtroom', courtroomRoutes);

  app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'API endpoint not found.' });
  });

  app.use(errorHandler);

  return app;
}
