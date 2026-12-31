import { useCallback, useEffect, useRef, useState } from 'react';

// Maps short language codes to standard BCP-47 speech tags
const SPEECH_LANG_MAP = {
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  it: 'it-IT',
  pt: 'pt-PT',
  ar: 'ar-SA',
  ur: 'ur-PK',
  hi: 'hi-IN',
  ja: 'ja-JP',
  zh: 'zh-CN',
  'zh-cn': 'zh-CN',
  'zh-sg': 'zh-SG',
  'zh-hans': 'zh-CN',
  'zh-tw': 'zh-TW',
  'zh-hk': 'zh-HK',
  'zh-hant': 'zh-TW',
  ko: 'ko-KR',
  ru: 'ru-RU',
  tr: 'tr-TR',
  nl: 'nl-NL',
  pl: 'pl-PL',
  sv: 'sv-SE',
  fa: 'fa-IR',
  bn: 'bn-BD',
  pa: 'pa-PK',
};

const FRIENDLY_ERROR_MESSAGES = {
  'not-allowed':
    'Audio playback was blocked by your browser. Click Listen again to allow speech.',
  'voice-unavailable':
    'No matching voice is available on your device for this language.',
  'language-unavailable':
    'Your browser does not have a voice installed for this language.',
  'synthesis-unavailable':
    'Text-to-speech synthesis is currently unavailable in this browser.',
  'synthesis-failed':
    'Speech playback failed. Please try again or try another browser.',
  'audio-busy':
    'Audio output is currently busy. Please stop other audio and try again.',
  network:
    'A network error interrupted speech playback. Please check your connection.',
};

const VOICE_LOAD_WAIT_MS = 600;
const START_WATCHDOG_MS = 4000;

/**
 * Normalizes voice/language tags (e.g., "ur_PK" -> "ur-pk", "ES" -> "es").
 */
function normalizeTag(tag) {
  return String(tag ?? '')
    .trim()
    .replace(/_/g, '-')
    .toLowerCase();
}

export function toSpeechLangCode(langCode) {
  if (!langCode || langCode === 'auto') return 'en-US';
  const normalized = normalizeTag(langCode);
  if (SPEECH_LANG_MAP[normalized]) return SPEECH_LANG_MAP[normalized];

  if (normalized.includes('-')) {
    const [base, region] = normalized.split('-');
    return region ? `${base}-${region.toUpperCase()}` : base;
  }

  return normalized;
}

function getChineseGroup(normalizedTag) {
  if (
    normalizedTag === 'zh-tw' ||
    normalizedTag === 'zh-hk' ||
    normalizedTag === 'zh-mo' ||
    normalizedTag.startsWith('zh-hant')
  ) {
    return 'hant';
  }
  if (normalizedTag === 'zh' || normalizedTag.startsWith('zh-')) {
    return 'hans';
  }
  return null;
}

/**
 * Strictly matches a browser voice to the requested language.
 * Returns null if no voice matches — NEVER falls back to an unrelated language.
 */
export function pickBestVoice(voices, langCode) {
  if (!Array.isArray(voices) || voices.length === 0 || !langCode) return null;

  const speechLang = toSpeechLangCode(langCode);
  const target = normalizeTag(speechLang);
  const baseCode = target.split('-')[0];

  // 1. Exact locale match (e.g., "es-es", "ur-pk", "en-us", "zh-cn")
  const exactMatches = voices.filter((v) => normalizeTag(v.lang) === target);
  if (exactMatches.length > 0) {
    return exactMatches.find((v) => v.default) || exactMatches[0];
  }

  // 2. Special script matching for Chinese (Simplified vs Traditional)
  const targetZhGroup = getChineseGroup(target);
  if (targetZhGroup) {
    const sameScript = voices.filter(
      (v) => getChineseGroup(normalizeTag(v.lang)) === targetZhGroup
    );
    if (sameScript.length > 0) {
      return sameScript.find((v) => v.default) || sameScript[0];
    }
    const anyZh = voices.filter((v) => normalizeTag(v.lang).startsWith('zh'));
    if (anyZh.length > 0) return anyZh[0];
    return null;
  }

  // 3. Same base language with any region (e.g., "es-mx" / "es-us" for "es-es", "ur-in" for "ur-pk")
  const sameLanguage = voices.filter((v) => {
    const voiceTag = normalizeTag(v.lang);
    return voiceTag === baseCode || voiceTag.startsWith(`${baseCode}-`);
  });

  if (sameLanguage.length > 0) {
    return sameLanguage.find((v) => v.default) || sameLanguage[0];
  }

  return null;
}

/**
 * Builds a concise, human-readable summary of distinct installed voice languages
 * (never suggesting the language that just failed).
 */
function formatInstalledLanguages(voices) {
  if (!Array.isArray(voices) || voices.length === 0) return '';

  const seen = new Set();
  const labels = [];
  let displayNames = null;

  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
      displayNames = new Intl.DisplayNames(['en'], { type: 'language' });
    }
  } catch {
    displayNames = null;
  }

  for (const voice of voices) {
    const tag = toSpeechLangCode(voice.lang);
    const key = normalizeTag(tag);
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const base = key.split('-')[0];
    let friendly = tag;
    if (displayNames) {
      try {
        const name = displayNames.of(base);
        if (name && name.toLowerCase() !== base) {
          friendly = `${name} (${tag})`;
        }
      } catch {
        friendly = tag;
      }
    }
    labels.push(friendly);
  }

  if (labels.length === 0) return '';
  if (labels.length <= 5) return labels.join(', ');
  return `${labels.slice(0, 5).join(', ')} (+${labels.length - 5} more)`;
}

function buildMissingVoiceMessage(displayName, speechLang, availableVoices) {
  if (!availableVoices || availableVoices.length === 0) {
    return `No speech voices are currently available in your browser for ${displayName} (${speechLang}). Playback was skipped to avoid using the wrong language. Please wait a moment and try again, or install a ${displayName} voice pack in your system settings.`;
  }

  const installedSummary = formatInstalledLanguages(availableVoices);
  const installedNote = installedSummary
    ? ` Available on this device: ${installedSummary}.`
    : '';

  return `No voice is installed for ${displayName} (${speechLang}). Playback was skipped so the wrong language is not read aloud.${installedNote} Install a ${displayName} voice pack in your system settings or try Chrome/Edge for more voices.`;
}

function getSpeechErrorMessage(errorCode) {
  return (
    FRIENDLY_ERROR_MESSAGES[errorCode] ||
    'Could not play audio for this text on your device.'
  );
}

/**
 * Reusable hook wrapping the browser's built-in Web Speech API (window.speechSynthesis).
 * Detects all browser voices, refreshes on `voiceschanged`, strictly matches voices
 * to the selected language (never silently falling back to a wrong language), and
 * provides reliable Play / Stop controls.
 */
export function useSpeech() {
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window;

  const [voices, setVoices] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [speechError, setSpeechError] = useState('');

  const voicesRef = useRef([]);
  const activeIdRef = useRef(null);
  const utteranceRef = useRef(null); // Prevents Chrome from GC-ing active utterance
  const speakTimerRef = useRef(null);
  const voiceWaitTimerRef = useRef(null);
  const startWatchdogRef = useRef(null);
  const generationRef = useRef(0);

  const clearTimers = useCallback(() => {
    if (speakTimerRef.current) {
      clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    if (voiceWaitTimerRef.current) {
      clearTimeout(voiceWaitTimerRef.current);
      voiceWaitTimerRef.current = null;
    }
    if (startWatchdogRef.current) {
      clearTimeout(startWatchdogRef.current);
      startWatchdogRef.current = null;
    }
  }, []);

  const refreshVoices = useCallback(() => {
    if (!isSupported) return [];
    try {
      const list = window.speechSynthesis.getVoices();
      const safeList = Array.isArray(list) ? list : [];
      voicesRef.current = safeList;
      setVoices(safeList);
      return safeList;
    } catch {
      return voicesRef.current;
    }
  }, [isSupported]);

  useEffect(() => {
    if (!isSupported) return undefined;

    const synth = window.speechSynthesis;
    const handleVoicesChanged = () => {
      refreshVoices();
    };

    refreshVoices();

    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', handleVoicesChanged);
    } else {
      synth.onvoiceschanged = handleVoicesChanged;
    }

    return () => {
      clearTimers();
      if (typeof synth.removeEventListener === 'function') {
        synth.removeEventListener('voiceschanged', handleVoicesChanged);
      } else if (synth.onvoiceschanged === handleVoicesChanged) {
        synth.onvoiceschanged = null;
      }
      utteranceRef.current = null;
      synth.cancel();
    };
  }, [clearTimers, isSupported, refreshVoices]);

  const stop = useCallback(() => {
    generationRef.current += 1;
    clearTimers();
    utteranceRef.current = null;
    activeIdRef.current = null;
    setActiveId(null);

    if (!isSupported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors from browsers in transitional states
    }
  }, [clearTimers, isSupported]);

  const hasVoiceForLanguage = useCallback(
    (langCode) => {
      if (!isSupported || !langCode || langCode === 'auto') return false;
      const list = voices.length > 0 ? voices : voicesRef.current;
      return Boolean(pickBestVoice(list, langCode));
    },
    [isSupported, voices]
  );

  const speakWithVoice = useCallback(
    (id, text, matchedVoice, myGeneration) => {
      if (myGeneration !== generationRef.current) return;

      const synth = window.speechSynthesis;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang;
      utterance.rate = 0.95;
      utterance.pitch = 1;
      utterance.volume = 1;

      let didStart = false;

      utterance.onstart = () => {
        if (myGeneration !== generationRef.current) return;
        didStart = true;
        if (startWatchdogRef.current) {
          clearTimeout(startWatchdogRef.current);
          startWatchdogRef.current = null;
        }
        activeIdRef.current = id;
        setActiveId(id);
      };

      utterance.onend = () => {
        if (myGeneration !== generationRef.current) return;
        clearTimers();
        utteranceRef.current = null;
        activeIdRef.current = null;
        setActiveId(null);
      };

      utterance.onerror = (event) => {
        if (myGeneration !== generationRef.current) return;
        clearTimers();
        utteranceRef.current = null;
        activeIdRef.current = null;
        setActiveId(null);

        if (event.error !== 'canceled' && event.error !== 'interrupted') {
          setSpeechError(getSpeechErrorMessage(event.error));
        }
      };

      // Keep reference alive so Chrome does not garbage-collect the utterance mid-speech
      utteranceRef.current = utterance;
      activeIdRef.current = id;
      setActiveId(id);

      try {
        if (synth.paused) {
          synth.resume();
        }
        synth.speak(utterance);

        // Watchdog: reset button if browser neither starts speaking nor fires an error
        startWatchdogRef.current = setTimeout(() => {
          if (
            myGeneration === generationRef.current &&
            !didStart &&
            !synth.speaking &&
            !synth.pending
          ) {
            utteranceRef.current = null;
            activeIdRef.current = null;
            setActiveId(null);
            setSpeechError(
              'Speech playback did not start. Make sure your browser audio is enabled and try clicking Listen again.'
            );
          }
        }, START_WATCHDOG_MS);
      } catch {
        clearTimers();
        utteranceRef.current = null;
        activeIdRef.current = null;
        setActiveId(null);
        setSpeechError('Unable to start text-to-speech playback.');
      }
    },
    [clearTimers]
  );

  const speak = useCallback(
    (id, text, langCode, languageLabel) => {
      const cleaned = (text ?? '').trim();
      setSpeechError('');

      if (!isSupported) {
        setSpeechError(
          'Text-to-speech is not supported in this browser. Please try Chrome, Edge, or Safari.'
        );
        return;
      }

      if (!cleaned) {
        setSpeechError('There is no text to read aloud.');
        return;
      }

      // Toggle off if the same Listen / Stop button is already active
      if (activeIdRef.current === id) {
        stop();
        return;
      }

      const synth = window.speechSynthesis;
      const speechLang = toSpeechLangCode(langCode);
      const displayName = languageLabel || speechLang;
      const myGeneration = ++generationRef.current;

      clearTimers();
      utteranceRef.current = null;

      const proceedWithVoices = (availableVoices) => {
        if (myGeneration !== generationRef.current) return;

        const matchedVoice = pickBestVoice(availableVoices, langCode);

        // Strictly refuse to speak if no voice matches the target language
        if (!matchedVoice) {
          activeIdRef.current = null;
          setActiveId(null);
          setSpeechError(
            buildMissingVoiceMessage(displayName, speechLang, availableVoices)
          );
          return;
        }

        // Chrome/Edge workaround: wait a tick after cancel() before speak()
        if (synth.speaking || synth.pending) {
          try {
            synth.cancel();
          } catch {
            // Ignore
          }
          speakTimerRef.current = setTimeout(() => {
            speakWithVoice(id, cleaned, matchedVoice, myGeneration);
          }, 60);
        } else {
          speakWithVoice(id, cleaned, matchedVoice, myGeneration);
        }
      };

      const freshVoices = refreshVoices();

      // Some browsers load voices asynchronously right after page load.
      // Wait briefly before giving up rather than speaking with an unknown default voice.
      if (freshVoices.length === 0) {
        activeIdRef.current = id;
        setActiveId(id);

        voiceWaitTimerRef.current = setTimeout(() => {
          voiceWaitTimerRef.current = null;
          const loaded = refreshVoices();
          proceedWithVoices(loaded);
        }, VOICE_LOAD_WAIT_MS);
        return;
      }

      proceedWithVoices(freshVoices);
    },
    [clearTimers, isSupported, refreshVoices, speakWithVoice, stop]
  );

  return {
    isSupported,
    voices,
    activeId,
    speechError,
    clearSpeechError: () => setSpeechError(''),
    hasVoiceForLanguage,
    speak,
    stop,
  };
}
