import { Button } from "./Button.jsx";

export function ErrorState({ title = "No se pudo cargar la información", message, onRetry }) {
  return (
    <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-8">
      <h2 className="font-brand text-xl text-rose-950">{title}</h2>
      <p className="mt-2 text-sm text-rose-900">{message}</p>
      {onRetry ? (
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          Reintentar
        </Button>
      ) : null}
    </div>
  );
}
