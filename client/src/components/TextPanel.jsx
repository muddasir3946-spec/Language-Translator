import { CheckIcon, CloseIcon, CopyIcon, StopIcon, VolumeIcon } from './Icons';

export function SourcePanel({
  text,
  maxChars,
  byteCount,
  maxBytes,
  sourceLabel,
  onChange,
  onClear,
  onKeyDown,
  onSpeak,
  isSpeaking,
  speechSupported,
  voiceAvailable,
}) {
  const isAtLimit = text.length >= maxChars || byteCount > maxBytes;
  const hasText = text.trim().length > 0;

  return (
    <section className="text-panel text-panel--source" aria-label="Source text">
      <div className="panel-header">
        <label htmlFor="source-text" className="panel-label">
          {sourceLabel}
        </label>
        {hasText && (
          <div className="panel-header-actions">
            <button
              type="button"
              className={`clear-button ${isSpeaking ? 'is-speaking' : ''}`}
              onClick={onSpeak}
              aria-label={isSpeaking ? 'Stop reading source text' : 'Listen to source text'}
              title={
                !speechSupported
                  ? 'Text-to-speech is not supported in this browser'
                  : voiceAvailable
                    ? `Read ${sourceLabel} text aloud`
                    : `No ${sourceLabel} voice detected on this browser (click for details)`
              }
              aria-pressed={isSpeaking}
            >
              {isSpeaking ? <StopIcon size={12} /> : <VolumeIcon size={14} />}
              {isSpeaking ? 'Stop' : 'Listen'}
            </button>
            <button
              type="button"
              className="clear-button"
              onClick={onClear}
              aria-label="Clear source text"
            >
              <CloseIcon size={14} />
              Clear
            </button>
          </div>
        )}
      </div>

      <textarea
        id="source-text"
        className="text-area"
        value={text}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Type or paste text to translate..."
        maxLength={maxChars}
        dir="auto"
        spellCheck="true"
      />

      <div className="panel-footer">
        <span className="shortcut-hint">
          Press <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to translate
        </span>
        <span
          className={`char-count ${isAtLimit ? 'is-limit' : ''}`}
          aria-live="polite"
          title={
            byteCount > maxBytes
              ? `Exceeds MyMemory's ${maxBytes}-byte UTF-8 limit (${byteCount} bytes)`
              : `${byteCount} / ${maxBytes} bytes`
          }
        >
          {text.length.toLocaleString()} / {maxChars.toLocaleString()}
        </span>
      </div>
    </section>
  );
}

export function ResultPanel({
  targetLabel,
  translatedText,
  detectedLabel,
  isLoading,
  isCopied,
  onCopy,
  onSpeak,
  isSpeaking,
  speechSupported,
  voiceAvailable,
}) {
  const hasTranslation = Boolean(translatedText) && !isLoading;

  return (
    <section
      className="text-panel text-panel--target"
      aria-label="Translation result"
      aria-live="polite"
    >
      <div className="panel-header">
        <span className="panel-label">{targetLabel}</span>
        {detectedLabel && !isLoading && (
          <span className="detected-badge">Detected: {detectedLabel}</span>
        )}
      </div>

      <div className="result-area" dir="auto">
        {isLoading ? (
          <div className="skeleton-group" role="status" aria-label="Translating">
            <div className="skeleton-line skeleton-line--full" />
            <div className="skeleton-line skeleton-line--medium" />
            <div className="skeleton-line skeleton-line--short" />
          </div>
        ) : translatedText ? (
          <p className="result-text">{translatedText}</p>
        ) : (
          <p className="result-placeholder">
            Your translation will appear here...
          </p>
        )}
      </div>

      <div className="panel-footer">
        <div className="panel-footer-actions">
          <button
            type="button"
            className={`copy-button ${isSpeaking ? 'is-speaking' : ''}`}
            onClick={onSpeak}
            disabled={!hasTranslation}
            aria-label={
              isSpeaking ? 'Stop reading translation' : 'Listen to translation'
            }
            title={
              !speechSupported
                ? 'Text-to-speech is not supported in this browser'
                : voiceAvailable
                  ? `Read ${targetLabel} translation aloud`
                  : `No ${targetLabel} voice detected on this browser (click for details)`
            }
            aria-pressed={isSpeaking}
          >
            {isSpeaking ? (
              <>
                <StopIcon size={14} />
                Stop
              </>
            ) : (
              <>
                <VolumeIcon size={16} />
                Listen
              </>
            )}
          </button>

          <button
            type="button"
            className={`copy-button ${isCopied ? 'is-copied' : ''}`}
            onClick={onCopy}
            disabled={!hasTranslation}
            aria-label={isCopied ? 'Translation copied' : 'Copy translation'}
          >
            {isCopied ? (
              <>
                <CheckIcon size={16} />
                Copied!
              </>
            ) : (
              <>
                <CopyIcon size={16} />
                Copy
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
