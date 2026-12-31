// Empty by default so Vite's dev proxy handles /api -> http://localhost:5000.
// For production deployment on separate hosts, set VITE_API_BASE_URL in client/.env.
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

function createApiError(message, { isNetworkError = false } = {}) {
  const error = new Error(message);
  error.isNetworkError = isNetworkError;
  return error;
}

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function extractErrorMessage(payload, fallbackMessage) {
  if (!payload?.error) return fallbackMessage;

  if (Array.isArray(payload.error.details) && payload.error.details.length > 0) {
    return payload.error.details.map((d) => d.message).join(' ');
  }

  return payload.error.message || fallbackMessage;
}

function isProxyOfflineResponse(response, payload) {
  return payload === null && [500, 502, 503, 504].includes(response.status);
}

/**
 * Checks whether the Express backend is reachable and ready.
 */
export async function fetchHealth() {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/health`);
  } catch {
    throw createApiError('Backend server is unreachable.', {
      isNetworkError: true,
    });
  }

  const payload = await parseJsonSafe(response);

  if (!response.ok || !payload?.success) {
    throw createApiError('Backend server is unreachable.', {
      isNetworkError: true,
    });
  }

  return {
    status: payload.status,
    provider: payload.provider,
    configured: Boolean(payload.configured),
  };
}

/**
 * Loads supported languages from the Express backend.
 */
export async function fetchLanguages() {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}/api/languages`);
  } catch {
    throw createApiError(
      'Cannot connect to the backend server. Make sure the Express server is running on port 5000.',
      { isNetworkError: true }
    );
  }

  const payload = await parseJsonSafe(response);

  if (isProxyOfflineResponse(response, payload)) {
    throw createApiError(
      'Cannot connect to the backend server. Make sure the Express server is running on port 5000.',
      { isNetworkError: true }
    );
  }

  if (!response.ok || !payload?.success) {
    throw createApiError(
      extractErrorMessage(payload, 'Failed to load supported languages.')
    );
  }

  return {
    languages: payload.languages ?? [],
    source: payload.source,
  };
}

/**
 * Sends a translation request to POST /api/translate on the Express backend.
 * The backend calls the free MyMemory Translation API.
 */
export async function translateText({ text, sourceLanguage, targetLanguage }) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}/api/translate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        sourceLanguage,
        targetLanguage,
      }),
    });
  } catch {
    throw createApiError(
      'Unable to reach the backend server. Please verify the Express server is running on port 5000.',
      { isNetworkError: true }
    );
  }

  const payload = await parseJsonSafe(response);

  if (isProxyOfflineResponse(response, payload)) {
    throw createApiError(
      'Unable to reach the backend server. Please verify the Express server is running on port 5000.',
      { isNetworkError: true }
    );
  }

  if (!response.ok || !payload?.success) {
    throw createApiError(
      extractErrorMessage(
        payload,
        'Translation failed due to a server error. Please try again.'
      )
    );
  }

  return payload.data;
}
