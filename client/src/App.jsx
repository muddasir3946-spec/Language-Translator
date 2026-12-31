import { useEffect, useMemo, useRef, useState } from 'react';
import { Header } from './components/Header';
import { ErrorBanner } from './components/ErrorBanner';
import { LanguageBar } from './components/LanguageBar';
import { ResultPanel, SourcePanel } from './components/TextPanel';
import { TranslateButton } from './components/TranslateButton';
import { fetchHealth, fetchLanguages, translateText } from './api/translatorApi';
import { useSpeech } from './hooks/useSpeech';

const MAX_CHARS = 500;
const MAX_BYTES = 500;
const SAMPLE_PHRASES = [
  'Hello',
  'Good morning',
  'Thank you',
  'How are you?',
  'Welcome to our app',
];

function resolveDropdownCode(languages, code) {
  if (!code || code === 'auto') return null;
  const lower = code.toLowerCase();
  const base = lower.split('-')[0];
  const match =
    languages.find((lang) => lang.code.toLowerCase() === lower) ||
    languages.find((lang) => lang.code.toLowerCase().split('-')[0] === base);
  return match ? match.code : null;
}

function findLanguageName(languages, code) {
  if (code === 'auto') return 'Auto-detect';
  const resolved = resolveDropdownCode(languages, code);
  if (resolved) {
    const match = languages.find((lang) => lang.code === resolved);
    if (match) return match.name;
  }
  return code.toUpperCase();
}

function copyTextFallback(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const succeeded = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!succeeded) throw new Error('Fallback copy failed');
}

export function App() {
  const [languages, setLanguages] = useState([]);
  const [isLanguagesLoading, setIsLanguagesLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState('checking');

  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState('es');
  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [detectedLangCode, setDetectedLangCode] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isSwapped, setIsSwapped] = useState(false);
  const [error, setError] = useState('');

  const copyTimerRef = useRef(null);
  const requestIdRef = useRef(0);
  const textEncoder = useMemo(() => new TextEncoder(), []);
  const byteCount = useMemo(
    () => textEncoder.encode(inputText.trim()).length,
    [inputText, textEncoder]
  );

  const speech = useSpeech();

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Load backend status and supported languages on mount
  useEffect(() => {
    let isCancelled = false;

    async function initialize() {
      setIsLanguagesLoading(true);
      setConnectionStatus('checking');

      try {
        const [health, langData] = await Promise.all([
          fetchHealth(),
          fetchLanguages(),
        ]);

        if (isCancelled) return;

        setConnectionStatus(health.configured ? 'ready' : 'missing_key');
        setLanguages(langData.languages);

        // Ensure default selected languages exist in the returned list
        const codes = new Set(langData.languages.map((l) => l.code));
        if (!codes.has('en') && langData.languages.length > 0) {
          setSourceLang('auto');
        }
        if (!codes.has('es') && langData.languages.length > 0) {
          setTargetLang(langData.languages[0].code);
        }
      } catch (err) {
        if (isCancelled) return;
        setConnectionStatus('offline');
        setError(
          err.message ||
            'Unable to connect to the backend server. Please start it on port 5000.'
        );
      } finally {
        if (!isCancelled) {
          setIsLanguagesLoading(false);
        }
      }
    }

    initialize();

    return () => {
      isCancelled = true;
    };
  }, []);

  const clearCopyState = () => {
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    setIsCopied(false);
  };

  const resolvedDetectedCode = resolveDropdownCode(languages, detectedLangCode);
  const canSwap =
    languages.length > 0 &&
    (sourceLang !== 'auto' || Boolean(resolvedDetectedCode));

  const runTranslation = async (
    textToTranslate = inputText,
    fromLang = sourceLang,
    toLang = targetLang
  ) => {
    const trimmed = textToTranslate.trim();

    if (!trimmed) {
      setError('Please enter some text to translate.');
      return;
    }

    if (textEncoder.encode(trimmed).length > MAX_BYTES) {
      setError(
        `Text is too long for MyMemory API (maximum ${MAX_BYTES} bytes per request). Please shorten your text and try again.`
      );
      return;
    }

    if (languages.length === 0) {
      setError(
        'Languages are not loaded yet. Make sure the backend server is running.'
      );
      return;
    }

    const currentRequestId = ++requestIdRef.current;
    speech.stop();
    speech.clearSpeechError();
    clearCopyState();
    setError('');
    setIsLoading(true);

    try {
      const result = await translateText({
        text: trimmed,
        sourceLanguage: fromLang,
        targetLanguage: toLang,
      });

      // Ignore stale responses if the user triggered a newer request, swapped, or cleared
      if (currentRequestId !== requestIdRef.current) return;

      setTranslatedText(result.translatedText);
      setDetectedLangCode(result.detectedSourceLanguage ?? null);
      setConnectionStatus('ready');
    } catch (err) {
      if (currentRequestId !== requestIdRef.current) return;

      if (err.isNetworkError) {
        setConnectionStatus('offline');
      }

      setTranslatedText('');
      setDetectedLangCode(null);
      setError(err.message || 'Translation failed. Please try again.');
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  };

  const handleInputChange = (nextText) => {
    setInputText(nextText);
    if (speech.activeId === 'source') speech.stop();
    if (error) setError('');
    if (!nextText.trim()) {
      requestIdRef.current += 1;
      speech.stop();
      setTranslatedText('');
      setDetectedLangCode(null);
      setIsLoading(false);
      clearCopyState();
    }
  };

  const handleClear = () => {
    requestIdRef.current += 1;
    speech.stop();
    speech.clearSpeechError();
    setInputText('');
    setTranslatedText('');
    setDetectedLangCode(null);
    setIsLoading(false);
    clearCopyState();
    setError('');
  };

  const handleSourceChange = (nextSource) => {
    speech.stop();
    setSourceLang(nextSource);
    setDetectedLangCode(null);
    clearCopyState();
    if (error) setError('');
  };

  const handleTargetChange = (nextTarget) => {
    speech.stop();
    setTargetLang(nextTarget);
    clearCopyState();
    if (error) setError('');
  };

  const handleSwap = () => {
    if (!canSwap) return;

    const effectiveSource =
      sourceLang === 'auto' ? resolvedDetectedCode : sourceLang;
    if (!effectiveSource) return;

    // Cancel any in-flight request so an old response cannot overwrite the swapped view
    requestIdRef.current += 1;
    speech.stop();
    speech.clearSpeechError();
    clearCopyState();
    setIsLoading(false);
    setError('');

    setSourceLang(targetLang);
    setTargetLang(effectiveSource);
    setIsSwapped((prev) => !prev);
    setDetectedLangCode(null);

    if (translatedText) {
      setInputText(translatedText);
      setTranslatedText(inputText.trim());
    }
  };

  const handleCopy = async () => {
    if (!translatedText) return;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(translatedText);
      } else {
        copyTextFallback(translatedText);
      }
    } catch {
      try {
        copyTextFallback(translatedText);
      } catch {
        setError(
          'Could not copy automatically. Please select the translated text and copy it manually.'
        );
        return;
      }
    }

    setIsCopied(true);
    setError('');

    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setIsCopied(false);
      copyTimerRef.current = null;
    }, 2000);
  };

  const handleSampleClick = (phrase) => {
    setInputText(phrase);
    setSourceLang('en');
    setError('');
    runTranslation(phrase, 'en', targetLang);
  };

  const handleKeyDown = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      if (!isLoading) runTranslation();
    }
  };

  const activeError = error || speech.speechError;
  const dismissError = () => {
    setError('');
    speech.clearSpeechError();
  };

  return (
    <div className="app">
      <div className="app-container">
        <Header connectionStatus={connectionStatus} />

        <ErrorBanner message={activeError} onDismiss={dismissError} />

        <main className="translator-card">
          <LanguageBar
            languages={languages}
            sourceLang={sourceLang}
            targetLang={targetLang}
            onSourceChange={handleSourceChange}
            onTargetChange={handleTargetChange}
            onSwap={handleSwap}
            canSwap={canSwap}
            isSwapped={isSwapped}
            disabled={isLanguagesLoading || languages.length === 0}
          />

          <div className="panels-grid">
            <SourcePanel
              text={inputText}
              maxChars={MAX_CHARS}
              byteCount={byteCount}
              maxBytes={MAX_BYTES}
              sourceLabel={findLanguageName(languages, sourceLang)}
              onChange={handleInputChange}
              onClear={handleClear}
              onKeyDown={handleKeyDown}
              onSpeak={() => {
                const effectiveSource =
                  sourceLang === 'auto'
                    ? resolvedDetectedCode || 'en'
                    : sourceLang;
                speech.speak(
                  'source',
                  inputText,
                  effectiveSource,
                  findLanguageName(languages, effectiveSource)
                );
              }}
              isSpeaking={speech.activeId === 'source'}
              speechSupported={speech.isSupported}
              voiceAvailable={speech.hasVoiceForLanguage(
                sourceLang === 'auto' ? resolvedDetectedCode || 'en' : sourceLang
              )}
            />

            <ResultPanel
              targetLabel={findLanguageName(languages, targetLang)}
              translatedText={translatedText}
              detectedLabel={
                detectedLangCode
                  ? findLanguageName(languages, detectedLangCode)
                  : null
              }
              isLoading={isLoading}
              isCopied={isCopied}
              onCopy={handleCopy}
              onSpeak={() =>
                speech.speak(
                  'target',
                  translatedText,
                  targetLang,
                  findLanguageName(languages, targetLang)
                )
              }
              isSpeaking={speech.activeId === 'target'}
              speechSupported={speech.isSupported}
              voiceAvailable={speech.hasVoiceForLanguage(targetLang)}
            />
          </div>

          <div className="action-bar">
            <div className="sample-phrases" aria-label="Quick sample phrases">
              <span className="sample-label">Try:</span>
              {SAMPLE_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  className="phrase-chip"
                  onClick={() => handleSampleClick(phrase)}
                >
                  {phrase}
                </button>
              ))}
            </div>

            <TranslateButton
              isLoading={isLoading}
              disabled={!inputText.trim() || languages.length === 0}
              onClick={() => runTranslation()}
            />
          </div>
        </main>

        <footer className="app-footer">
          Powered by React, Node.js / Express &amp; MyMemory Translation API.
        </footer>
      </div>
    </div>
  );
}

export default App;
