import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

// MyMemory enforces a strict 500-byte UTF-8 limit per single request
export const MAX_TEXT_BYTES = 500;
export const MAX_TEXT_LENGTH = 500;

// MyMemory has no language-list endpoint; these ISO codes were verified against its API.
const SUPPORTED_LANGUAGES = [
  { code: 'af', name: 'Afrikaans' },
  { code: 'sq', name: 'Albanian' },
  { code: 'am', name: 'Amharic' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hy', name: 'Armenian' },
  { code: 'az', name: 'Azerbaijani' },
  { code: 'eu', name: 'Basque' },
  { code: 'be', name: 'Belarusian' },
  { code: 'bn', name: 'Bengali' },
  { code: 'bs', name: 'Bosnian' },
  { code: 'bg', name: 'Bulgarian' },
  { code: 'ca', name: 'Catalan' },
  { code: 'zh-CN', name: 'Chinese (Simplified)' },
  { code: 'zh-TW', name: 'Chinese (Traditional)' },
  { code: 'co', name: 'Corsican' },
  { code: 'hr', name: 'Croatian' },
  { code: 'cs', name: 'Czech' },
  { code: 'da', name: 'Danish' },
  { code: 'nl', name: 'Dutch' },
  { code: 'en', name: 'English' },
  { code: 'eo', name: 'Esperanto' },
  { code: 'et', name: 'Estonian' },
  { code: 'tl', name: 'Filipino' },
  { code: 'fi', name: 'Finnish' },
  { code: 'fr', name: 'French' },
  { code: 'fy', name: 'Frisian' },
  { code: 'gl', name: 'Galician' },
  { code: 'ka', name: 'Georgian' },
  { code: 'de', name: 'German' },
  { code: 'el', name: 'Greek' },
  { code: 'gu', name: 'Gujarati' },
  { code: 'ht', name: 'Haitian Creole' },
  { code: 'ha', name: 'Hausa' },
  { code: 'he', name: 'Hebrew' },
  { code: 'hi', name: 'Hindi' },
  { code: 'hu', name: 'Hungarian' },
  { code: 'is', name: 'Icelandic' },
  { code: 'ig', name: 'Igbo' },
  { code: 'id', name: 'Indonesian' },
  { code: 'ga', name: 'Irish' },
  { code: 'it', name: 'Italian' },
  { code: 'ja', name: 'Japanese' },
  { code: 'kn', name: 'Kannada' },
  { code: 'kk', name: 'Kazakh' },
  { code: 'km', name: 'Khmer' },
  { code: 'rw', name: 'Kinyarwanda' },
  { code: 'ko', name: 'Korean' },
  { code: 'ku', name: 'Kurdish' },
  { code: 'ky', name: 'Kyrgyz' },
  { code: 'lo', name: 'Lao' },
  { code: 'la', name: 'Latin' },
  { code: 'lv', name: 'Latvian' },
  { code: 'lt', name: 'Lithuanian' },
  { code: 'lb', name: 'Luxembourgish' },
  { code: 'mk', name: 'Macedonian' },
  { code: 'mg', name: 'Malagasy' },
  { code: 'ms', name: 'Malay' },
  { code: 'ml', name: 'Malayalam' },
  { code: 'mt', name: 'Maltese' },
  { code: 'mi', name: 'Maori' },
  { code: 'mr', name: 'Marathi' },
  { code: 'mn', name: 'Mongolian' },
  { code: 'my', name: 'Myanmar (Burmese)' },
  { code: 'ne', name: 'Nepali' },
  { code: 'no', name: 'Norwegian' },
  { code: 'or', name: 'Odia' },
  { code: 'ps', name: 'Pashto' },
  { code: 'fa', name: 'Persian' },
  { code: 'pl', name: 'Polish' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'pa', name: 'Punjabi' },
  { code: 'ro', name: 'Romanian' },
  { code: 'ru', name: 'Russian' },
  { code: 'sm', name: 'Samoan' },
  { code: 'gd', name: 'Scottish Gaelic' },
  { code: 'sr', name: 'Serbian' },
  { code: 'st', name: 'Sesotho' },
  { code: 'sn', name: 'Shona' },
  { code: 'sd', name: 'Sindhi' },
  { code: 'si', name: 'Sinhala' },
  { code: 'sk', name: 'Slovak' },
  { code: 'sl', name: 'Slovenian' },
  { code: 'so', name: 'Somali' },
  { code: 'es', name: 'Spanish' },
  { code: 'su', name: 'Sundanese' },
  { code: 'sw', name: 'Swahili' },
  { code: 'sv', name: 'Swedish' },
  { code: 'tg', name: 'Tajik' },
  { code: 'ta', name: 'Tamil' },
  { code: 'tt', name: 'Tatar' },
  { code: 'te', name: 'Telugu' },
  { code: 'th', name: 'Thai' },
  { code: 'tr', name: 'Turkish' },
  { code: 'tk', name: 'Turkmen' },
  { code: 'uk', name: 'Ukrainian' },
  { code: 'ur', name: 'Urdu' },
  { code: 'ug', name: 'Uyghur' },
  { code: 'uz', name: 'Uzbek' },
  { code: 'vi', name: 'Vietnamese' },
  { code: 'cy', name: 'Welsh' },
  { code: 'xh', name: 'Xhosa' },
  { code: 'yi', name: 'Yiddish' },
  { code: 'yo', name: 'Yoruba' },
  { code: 'zu', name: 'Zulu' },
  { code: 'aa', name: 'Afar' },
  { code: 'ak', name: 'Akan' },
  { code: 'an', name: 'Aragonese' },
  { code: 'as', name: 'Assamese' },
  { code: 'ay', name: 'Aymara' },
  { code: 'bm', name: 'Bambara' },
  { code: 'ba', name: 'Bashkir' },
  { code: 'bh', name: 'Bihari' },
  { code: 'bi', name: 'Bislama' },
  { code: 'br', name: 'Breton' },
  { code: 'ch', name: 'Chamorro' },
  { code: 'ce', name: 'Chechen' },
  { code: 'ny', name: 'Chichewa' },
  { code: 'zh', name: 'Chinese' },
  { code: 'cv', name: 'Chuvash' },
  { code: 'kw', name: 'Cornish' },
  { code: 'dv', name: 'Divehi' },
  { code: 'dz', name: 'Dzongkha' },
  { code: 'ee', name: 'Ewe' },
  { code: 'fo', name: 'Faroese' },
  { code: 'fj', name: 'Fijian' },
  { code: 'ff', name: 'Fula' },
  { code: 'gn', name: 'Guarani' },
  { code: 'io', name: 'Ido' },
  { code: 'ia', name: 'Interlingua' },
  { code: 'ie', name: 'Interlingue' },
  { code: 'iu', name: 'Inuktitut' },
  { code: 'kl', name: 'Kalaallisut' },
  { code: 'kr', name: 'Kanuri' },
  { code: 'ks', name: 'Kashmiri' },
  { code: 'ki', name: 'Kikuyu' },
  { code: 'kg', name: 'Kongo' },
  { code: 'li', name: 'Limburgish' },
  { code: 'ln', name: 'Lingala' },
  { code: 'gv', name: 'Manx' },
  { code: 'mh', name: 'Marshallese' },
  { code: 'nd', name: 'North Ndebele' },
  { code: 'se', name: 'Northern Sami' },
  { code: 'nb', name: 'Norwegian Bokmål' },
  { code: 'nn', name: 'Norwegian Nynorsk' },
  { code: 'oc', name: 'Occitan' },
  { code: 'oj', name: 'Ojibwa' },
  { code: 'om', name: 'Oromo' },
  { code: 'os', name: 'Ossetic' },
  { code: 'pi', name: 'Pali' },
  { code: 'qu', name: 'Quechua' },
  { code: 'rn', name: 'Rundi' },
  { code: 'sg', name: 'Sango' },
  { code: 'sa', name: 'Sanskrit' },
  { code: 'sc', name: 'Sardinian' },
  { code: 'ii', name: 'Sichuan Yi' },
  { code: 'nr', name: 'South Ndebele' },
  { code: 'ss', name: 'Swati' },
  { code: 'ty', name: 'Tahitian' },
  { code: 'bo', name: 'Tibetan' },
  { code: 'ti', name: 'Tigrinya' },
  { code: 'to', name: 'Tongan' },
  { code: 'ts', name: 'Tsonga' },
  { code: 'tn', name: 'Tswana' },
  { code: 'tw', name: 'Twi' },
  { code: 've', name: 'Venda' },
  { code: 'vo', name: 'Volapük' },
  { code: 'wa', name: 'Walloon' },
  { code: 'wo', name: 'Wolof' },
];

const REQUEST_TIMEOUT_MS = 15000; // 15 seconds

export function getLanguages() {
  return {
    languages: [...SUPPORTED_LANGUAGES].sort((a, b) =>
      a.name.localeCompare(b.name)
    ),
    source: 'mymemory-supported-list',
  };
}

function isQuotaWarning(text) {
  return (
    typeof text === 'string' &&
    text.toUpperCase().includes('MYMEMORY WARNING') &&
    text.toUpperCase().includes('FREE TRANSLATIONS')
  );
}

/**
 * Translates text using the free MyMemory Translation API:
 * https://api.mymemory.translated.net/get?q=<text>&langpair=<source>|<target>
 *
 * No API key or billing is required for anonymous usage.
 */
export async function translateText({ text, sourceLanguage, targetLanguage }) {
  // Avoid unnecessary API calls (and save daily quota) when source and target match
  if (
    sourceLanguage !== 'auto' &&
    sourceLanguage.toLowerCase() === targetLanguage.toLowerCase()
  ) {
    return {
      translatedText: text,
      sourceLanguage,
      targetLanguage,
      detectedSourceLanguage: null,
      provider: 'mymemory',
    };
  }

  // MyMemory expects "autodetect" instead of "auto" in langpair
  const apiSource = sourceLanguage === 'auto' ? 'autodetect' : sourceLanguage;
  const langpair = `${apiSource}|${targetLanguage}`;

  const url = new URL(env.myMemoryBaseUrl);
  url.searchParams.set('q', text);
  url.searchParams.set('langpair', langpair);

  // Optional contact email raises anonymous daily quota from ~5,000 to ~50,000 chars/day
  if (env.myMemoryEmail) {
    url.searchParams.set('de', env.myMemoryEmail);
  }

  let response;

  try {
    response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw new AppError(
        'Translation request timed out while waiting for MyMemory API. Please try again.',
        504,
        'MYMEMORY_TIMEOUT'
      );
    }

    throw new AppError(
      'Unable to reach MyMemory Translation API. Check your internet connection and try again.',
      502,
      'MYMEMORY_NETWORK_ERROR'
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new AppError(
      'Received an invalid response from MyMemory Translation API.',
      502,
      'MYMEMORY_INVALID_RESPONSE'
    );
  }

  const responseStatus = Number(payload?.responseStatus);
  const translatedText = payload?.responseData?.translatedText;
  const responseDetails = payload?.responseDetails;
  const quotaFinished = Boolean(payload?.quotaFinished);

  // Handle HTTP-level rate limit or MyMemory quota exhaustion
  if (
    response.status === 429 ||
    responseStatus === 429 ||
    quotaFinished ||
    isQuotaWarning(translatedText)
  ) {
    throw new AppError(
      'MyMemory daily free translation quota has been reached. Please try again later (or add an optional MYMEMORY_EMAIL in server/.env to raise the daily limit).',
      429,
      'QUOTA_EXCEEDED'
    );
  }

  if (!response.ok) {
    throw new AppError(
      responseDetails || 'MyMemory Translation API returned an error.',
      response.status >= 500 ? 502 : response.status,
      'MYMEMORY_API_ERROR'
    );
  }

  if (responseStatus && responseStatus !== 200) {
    const isInvalidLang =
      typeof responseDetails === 'string' &&
      /invalid\s+(source\s+|target\s+)?language/i.test(responseDetails);

    throw new AppError(
      responseDetails ||
        translatedText ||
        'MyMemory Translation API could not translate this request.',
      isInvalidLang || responseStatus === 400 ? 400 : 502,
      isInvalidLang ? 'INVALID_LANGUAGE_PAIR' : 'MYMEMORY_API_ERROR'
    );
  }

  if (typeof translatedText !== 'string' || translatedText.length === 0) {
    throw new AppError(
      'MyMemory Translation API returned an empty translation.',
      502,
      'MYMEMORY_EMPTY_RESPONSE'
    );
  }

  const rawDetected = payload?.responseData?.detectedLanguage;
  let detectedSourceLanguage = null;

  if (sourceLanguage === 'auto' && typeof rawDetected === 'string' && rawDetected) {
    const lowerRaw = rawDetected.toLowerCase();
    const baseCode = lowerRaw.split('-')[0];
    const matchedLang = SUPPORTED_LANGUAGES.find(
      (lang) =>
        lang.code.toLowerCase() === lowerRaw ||
        lang.code.toLowerCase().split('-')[0] === baseCode
    );
    detectedSourceLanguage = matchedLang ? matchedLang.code : baseCode;
  }

  return {
    translatedText,
    sourceLanguage: detectedSourceLanguage ?? sourceLanguage,
    targetLanguage,
    detectedSourceLanguage,
    provider: 'mymemory',
  };
}
