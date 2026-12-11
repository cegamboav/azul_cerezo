const controlClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-base font-normal text-ink shadow-sm outline-none focus-visible:border-azul focus-visible:ring-2 focus-visible:ring-azul/30";

export function Input({ id, label, className = "", ...props }) {
  return (
    <label htmlFor={id} className={`grid gap-1.5 text-sm font-medium text-ink ${className}`}>
      {label}
      <input id={id} className={controlClass} {...props} />
    </label>
  );
}

export function Select({ id, label, className = "", children, ...props }) {
  return (
    <label htmlFor={id} className={`grid gap-1.5 text-sm font-medium text-ink ${className}`}>
      {label}
      <select id={id} className={controlClass} {...props}>
        {children}
      </select>
    </label>
  );
}
