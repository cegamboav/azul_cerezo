export function Loading({ label = "Cargando…" }) {
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-3 py-10 text-sm text-stone-600">
      <span
        aria-hidden="true"
        className="h-4 w-4 animate-spin rounded-full border-2 border-azul/20 border-t-azul"
      />
      {label}
    </div>
  );
}
