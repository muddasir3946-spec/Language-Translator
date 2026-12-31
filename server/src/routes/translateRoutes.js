import { Router } from 'express';
import { env } from '../config/env.js';
import { translateRateLimiter } from '../middleware/rateLimiter.js';
import { validateTranslateRequest } from '../middleware/validateTranslate.js';
import { getLanguages, translateText } from '../services/translationService.js';

const router = Router();

// GET /api/health — Backend status check (MyMemory needs no API key or billing)
router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    provider: 'mymemory',
    configured: true,
    quotaTier: env.myMemoryEmail ? 'extended-free' : 'anonymous-free',
    timestamp: new Date().toISOString(),
  });
});

// GET /api/languages — Supported languages for dropdown selection
router.get('/languages', (_req, res) => {
  const result = getLanguages();

  return res.status(200).json({
    success: true,
    source: result.source,
    languages: result.languages,
  });
});

// POST /api/translate — Validates input and translates using MyMemory Translation API
router.post(
  '/translate',
  translateRateLimiter,
  validateTranslateRequest,
  async (req, res, next) => {
    try {
      const result = await translateText(req.validatedTranslate);

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }
);

export default router;
