import { Link } from "react-router-dom";

export function AuthFrame({ title, lede, children }) {
  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[minmax(18rem,0.9fr)_minmax(22rem,1.1fr)]">
      <section className="flex flex-col justify-between bg-ink px-6 py-8 text-stone-100 sm:px-10 lg:px-12 lg:py-12">
        <div>
          <p className="text-xs tracking-[0.18em] text-stone-400 uppercase">Precision House Studio</p>
          <p className="mt-4 font-brand text-4xl text-white">AZUL CEREZO</p>
          <p className="mt-3 max-w-sm text-sm leading-6 text-stone-300">
            Professional Cleaning Services
          </p>
        </div>
        <p className="mt-10 hidden max-w-sm text-sm leading-6 text-stone-400 lg:block">
          Operación interna para solicitudes, clientes y el trabajo de campo.
        </p>
      </section>
      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <h1 className="font-brand text-3xl text-ink">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-stone-600">{lede}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </div>
  );
}

export function AuthLink({ to, children }) {
  return (
    <Link
      to={to}
      className="text-sm font-semibold text-azul focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul"
    >
      {children}
    </Link>
  );
}
