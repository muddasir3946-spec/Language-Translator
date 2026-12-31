import { LanguageSelector } from './LanguageSelector';
import { SwapIcon } from './Icons';

export function LanguageBar({
  languages,
  sourceLang,
  targetLang,
  onSourceChange,
  onTargetChange,
  onSwap,
  canSwap,
  isSwapped,
  disabled = false,
}) {
  return (
    <div className="language-bar">
      <LanguageSelector
        id="source-language"
        label="Source language"
        value={sourceLang}
        onChange={onSourceChange}
        languages={languages}
        includeAuto
        disabled={disabled}
      />

      <button
        type="button"
        className={`swap-button ${isSwapped ? 'is-swapped' : ''}`}
        onClick={onSwap}
        disabled={disabled || !canSwap}
        aria-label="Swap source and target languages"
        title={
          canSwap
            ? 'Swap languages and text'
            : 'Choose a source language or translate first to swap'
        }
      >
        <span className="swap-icon">
          <SwapIcon size={18} />
        </span>
      </button>

      <LanguageSelector
        id="target-language"
        label="Target language"
        value={targetLang}
        onChange={onTargetChange}
        languages={languages}
        disabled={disabled}
      />
    </div>
  );
}
