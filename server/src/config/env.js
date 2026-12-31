import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

// Always load server/.env relative to this file, regardless of working directory
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const rawPort = Number.parseInt(process.env.PORT ?? '5000', 10);
const port = Number.isNaN(rawPort) || rawPort <= 0 ? 5000 : rawPort;
const myMemoryEmail = (process.env.MYMEMORY_EMAIL ?? '').trim();

export const env = {
  port,
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  myMemoryBaseUrl: 'https://api.mymemory.translated.net/get',
  // Optional email passed as `de` parameter to raise free daily quota (never exposed to client)
  myMemoryEmail,
};
