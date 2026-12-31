import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import translateRoutes from './routes/translateRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

// Allow requests only from the configured frontend origin
app.use(
  cors({
    origin: env.clientOrigin,
    methods: ['GET', 'POST', 'OPTIONS'],
  })
);

// Parse incoming JSON request bodies safely
app.use(express.json({ limit: '100kb' }));

// Mount API routes under /api
app.use('/api', translateRoutes);

// 404 handler for unknown routes
app.use(notFoundHandler);

// Centralized error handler
app.use(errorHandler);

export default app;
