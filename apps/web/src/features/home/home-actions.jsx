import { forwardRef } from "react";
import { QUOTE_HREF } from "./home-links.js";

const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul";

export const QuoteLink = forwardRef(function QuoteLink(
  { children, tone = "solid", className = "", onClick },
  ref,
) {
  const toneClass =
    tone === "inverse"
      ? "bg-[#F7F5F1] text-azul hover:bg-white"
      : "bg-azul text-white hover:bg-[#163e6d]";
  return (
    <a
      ref={ref}
      href={QUOTE_HREF}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center justify-center px-6 text-center text-sm font-semibold tracking-[0.14em] uppercase ${focus} ${toneClass} ${className}`}
    >
      {children}
    </a>
  );
});

export function TextLink({ href, children, tone = "azul", className = "" }) {
  const toneClass = tone === "light" ? "text-[#F7F5F1] hover:text-white" : "text-azul hover:text-[#163e6d]";
  return (
    <a
      href={href}
      className={`inline-flex min-h-11 items-center gap-2 text-sm font-semibold tracking-[0.14em] uppercase ${focus} ${toneClass} ${className}`}
    >
      {children}
    </a>
  );
}
