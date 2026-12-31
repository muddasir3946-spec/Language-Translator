import { ArrowRightIcon, SpinnerIcon } from './Icons';

export function TranslateButton({ isLoading, disabled, onClick }) {
  return (
    <button
      type="button"
      className="translate-button"
      onClick={onClick}
      disabled={disabled || isLoading}
    >
      {isLoading ? (
        <>
          <SpinnerIcon size={18} />
          Translating...
        </>
      ) : (
        <>
          Translate
          <ArrowRightIcon size={18} />
        </>
      )}
    </button>
  );
}
