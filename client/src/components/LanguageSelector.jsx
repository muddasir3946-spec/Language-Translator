export function LanguageSelector({
  id,
  label,
  value,
  onChange,
  languages,
  includeAuto = false,
  disabled = false,
}) {
  const hasOptions = languages.length > 0;

  return (
    <div className="language-select-wrapper">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        className="language-select"
        value={hasOptions ? value : ''}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled || !hasOptions}
      >
        {!hasOptions && <option value="">Loading languages...</option>}
        {hasOptions && includeAuto && <option value="auto">Auto-detect</option>}
        {hasOptions &&
          languages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.name}
            </option>
          ))}
      </select>
    </div>
  );
}
