import { useEffect, useId, useRef, useState } from "react";
import { Outlet } from "react-router-dom";
import { Button } from "../components/ui/Button.jsx";
import { useAuth } from "./auth-context.jsx";
import { BrandMark, SideNav } from "./navigation-view.jsx";

export function AppShell() {
  const { session, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeRef = useRef(null);
  const menuButtonRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (!menuOpen) {
      return undefined;
    }
    closeRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
      menuButtonRef.current?.focus();
    };
  }, [menuOpen]);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2"
      >
        Saltar al contenido
      </a>
      <aside className="fixed inset-y-0 left-0 hidden w-72 flex-col bg-ink px-4 py-6 lg:flex">
        <BrandMark />
        <div className="mt-8 flex-1 overflow-y-auto">
          <SideNav />
        </div>
      </aside>
      {menuOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink/60"
            aria-label="Cerrar menú"
            onClick={() => setMenuOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="relative flex h-full w-72 max-w-[85vw] flex-col bg-ink px-4 py-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div id={titleId}>
                <BrandMark compact />
              </div>
              <button
                ref={closeRef}
                type="button"
                className="rounded-lg px-2 py-1 text-sm text-stone-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                onClick={() => setMenuOpen(false)}
              >
                Cerrar
              </button>
            </div>
            <div className="mt-6 overflow-y-auto">
              <SideNav onNavigate={() => setMenuOpen(false)} />
            </div>
          </div>
        </div>
      ) : null}
      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur sm:px-6">
          <button
            ref={menuButtonRef}
            type="button"
            className="rounded-lg px-3 py-2 text-sm font-semibold text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul lg:hidden"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            Menú
          </button>
          <p className="hidden text-xs tracking-[0.14em] text-stone-500 uppercase lg:block">
            Operación interna
          </p>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-disabled="true"
              aria-label="Notificaciones, próximamente"
              title="Próximamente"
              onClick={(event) => event.preventDefault()}
              className="grid h-10 w-10 cursor-not-allowed place-items-center rounded-full text-stone-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul"
            >
              <BellIcon />
            </button>
            <p className="max-w-40 truncate text-sm text-stone-700 sm:max-w-xs" title={session?.email}>
              {session?.email || "Sesión iniciada"}
            </p>
            <Button variant="secondary" onClick={logout}>
              Cerrar sesión
            </Button>
          </div>
        </header>
        <main id="contenido" className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function BellIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-2">
      <path d="M6 9a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 19a2 2 0 0 0 4 0" strokeLinecap="round" />
    </svg>
  );
}
