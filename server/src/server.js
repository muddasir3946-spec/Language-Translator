import app from './app.js';
import { env } from './config/env.js';

const server = app.listen(env.port, () => {
  console.log(`Server running at http://localhost:${env.port}`);
  console.log(`Environment: ${env.nodeEnv}`);
  console.log(`Allowed CORS origin: ${env.clientOrigin}`);
  console.log('Translation provider: MyMemory Translation API (free, no API key required)');
  console.log(
    `Quota mode: ${
      env.myMemoryEmail
        ? 'Extended free tier (contact email configured)'
        : 'Anonymous free tier (~5,000 chars/day)'
    }`
  );
});

// Graceful shutdown
function shutdown(signal) {
  console.log(`\nReceived ${signal}. Closing server...`);
  server.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
