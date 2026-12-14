import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { QuoteLink } from "./home-actions.jsx";
import { PORTAL_PATH, PUBLIC_NAV } from "./home-links.js";

const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef(null);
  const firstLinkRef = useRef(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    firstLinkRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
      buttonRef.current?.focus();
    };
  }, [open]);

  function close() {
    setOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#e4ddd4] bg-[#F7F5F1]/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-6 px-5 py-4 sm:px-8">
        <Link to="/" className={`shrink-0 ${focus}`}>
          <img
            src={`${import.meta.env.BASE_URL}brand/azul-cerezo-logo.jpg`}
            alt="Azul Cerezo, Precision House Studio"
            className="h-14 w-auto mix-blend-multiply sm:h-16"
          />
        </Link>
        <nav aria-label="Primary" className="ml-auto hidden items-center gap-6 lg:flex">
          {PUBLIC_NAV.map((item) => (
            <a key={item.id} href={item.href} className={`text-sm text-[#5F6368] hover:text-ink ${focus}`}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="hidden lg:block">
          <QuoteLink>REQUEST A QUOTE</QuoteLink>
        </div>
        <Link
          to={PORTAL_PATH}
          className={`hidden text-sm text-[#5F6368] hover:text-ink lg:inline ${focus}`}
        >
          Client / Team Portal
        </Link>
        <button
          ref={buttonRef}
          type="button"
          className={`ml-auto inline-flex min-h-11 items-center px-3 text-sm font-semibold text-ink lg:hidden ${focus}`}
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="mr-2 flex flex-col gap-1" aria-hidden="true">
            <span className="block h-px w-4 bg-current" />
            <span className="block h-px w-4 bg-current" />
            <span className="block h-px w-4 bg-current" />
          </span>
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open ? (
        <nav id="site-menu" aria-label="Mobile" className="border-t border-[#e4ddd4] px-5 py-4 lg:hidden">
          <QuoteLink ref={firstLinkRef} className="w-full" onClick={close}>
            REQUEST A QUOTE
          </QuoteLink>
          <ul className="mt-4 grid">
            {PUBLIC_NAV.map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  onClick={close}
                  className={`flex min-h-11 items-center text-base text-ink ${focus}`}
                >
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <Link
                to={PORTAL_PATH}
                onClick={close}
                className={`flex min-h-11 items-center text-base text-[#5F6368] ${focus}`}
              >
                Client / Team Portal
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
