import { Link } from "react-router-dom";
import { QuoteLink } from "./home-actions.jsx";
import { PORTAL_PATH, PUBLIC_NAV } from "./home-links.js";

const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#e4ddd4] bg-white px-5 py-14 sm:px-8">
      <div className="mx-auto grid w-full max-w-6xl gap-10 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] md:items-start">
        <div>
          <img
            src={`${import.meta.env.BASE_URL}brand/azul-cerezo-logo.jpg`}
            alt="Azul Cerezo, Precision House Studio"
            className="h-16 w-auto mix-blend-multiply"
          />
          <p className="mt-2 text-sm text-[#5F6368]">Professional Cleaning Services</p>
        </div>
        <nav aria-label="Footer">
          <ul className="grid gap-2">
            {PUBLIC_NAV.map((item) => (
              <li key={item.id}>
                <a href={item.href} className={`text-sm text-ink ${focus}`}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="grid justify-items-start gap-4">
          <QuoteLink>REQUEST A QUOTE</QuoteLink>
          <Link to={PORTAL_PATH} className={`text-sm text-[#5F6368] ${focus}`}>
            Client / Team Portal
          </Link>
        </div>
      </div>
      <p className="mx-auto mt-12 w-full max-w-6xl text-sm text-[#5F6368]">© 2026 Azul Cerezo</p>
    </footer>
  );
}
