import { AppError } from '../utils/appError.js';
import { MAX_TEXT_BYTES } from '../services/translationService.js';

// Matches standard ISO/BCP-47 language codes accepted by MyMemory (e.g., "en", "ur", "es", "zh-CN")
const LANGUAGE_CODE_REGEX = /^[a-z]{2,3}(-[a-z0-9]{2,4})?$/i;

export function validateTranslateRequest(req, _res, next) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return next(
      new AppError(
        'Request body must be a valid JSON object containing text, sourceLanguage, and targetLanguage.',
        400,
        'INVALID_BODY'
      )
    );
  }

  const { text, sourceLanguage = 'auto', targetLanguage } = req.body;
  const details = [];

  // Validate text (MyMemory limits each query to 500 UTF-8 bytes)
  if (typeof text !== 'string') {
    details.push({
      field: 'text',
      message: 'text is required and must be a string.',
    });
  } else if (text.trim().length === 0) {
    details.push({
      field: 'text',
      message: 'text cannot be empty or whitespace only.',
    });
  } else if (Buffer.byteLength(text.trim(), 'utf8') > MAX_TEXT_BYTES) {
    details.push({
      field: 'text',
      message: `Text is too long for MyMemory API (maximum ${MAX_TEXT_BYTES} bytes per request). Please shorten your text and try again.`,
    });
  }

  // Validate sourceLanguage (optional, defaults to 'auto')
  const normalizedSource =
    typeof sourceLanguage === 'string' ? sourceLanguage.trim() : '';

  if (
    !normalizedSource ||
    (normalizedSource.toLowerCase() !== 'auto' &&
      !LANGUAGE_CODE_REGEX.test(normalizedSource))
  ) {
    details.push({
      field: 'sourceLanguage',
      message:
        'sourceLanguage must be "auto" or a valid language code (e.g., "en", "ur", "es", "zh-CN").',
    });
  }

  // Validate targetLanguage (required, cannot be 'auto')
  const normalizedTarget =
    typeof targetLanguage === 'string' ? targetLanguage.trim() : '';

  if (!normalizedTarget) {
    details.push({
      field: 'targetLanguage',
      message: 'targetLanguage is required and must be a string.',
    });
  } else if (normalizedTarget.toLowerCase() === 'auto') {
    details.push({
      field: 'targetLanguage',
      message:
        'targetLanguage cannot be "auto". Please choose a specific language.',
    });
  } else if (!LANGUAGE_CODE_REGEX.test(normalizedTarget)) {
    details.push({
      field: 'targetLanguage',
      message: `Invalid targetLanguage code "${targetLanguage}". Use a valid language code (e.g., "ur", "es", "fr", "zh-CN").`,
    });
  }

  if (details.length > 0) {
    return next(
      new AppError(
        'Validation failed. Please check your request fields.',
        400,
        'VALIDATION_ERROR',
        details
      )
    );
  }

  req.validatedTranslate = {
    text: text.trim(),
    sourceLanguage:
      normalizedSource.toLowerCase() === 'auto' ? 'auto' : normalizedSource,
    targetLanguage: normalizedTarget,
  };

  return next();
}
