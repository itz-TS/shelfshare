export default function FormField({ label, name, error, as = 'input', children, ...props }) {
  const Tag = as;
  return (
    <label className="field">
      <span>{label}</span>
      <Tag name={name} aria-invalid={Boolean(error)} {...props}>
        {children}
      </Tag>
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}
