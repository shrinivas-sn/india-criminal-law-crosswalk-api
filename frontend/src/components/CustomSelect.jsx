export default function CustomSelect({ id, label, value, onChange, options, allowEmpty = true, emptyLabel = 'All' }) {
  return (
    <label className="select-field" htmlFor={id}>
      <span className="field-label">{label}</span>
      <select
        id={id}
        className="select-control"
        value={value}
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
      >
        {allowEmpty && <option value="">{emptyLabel}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
