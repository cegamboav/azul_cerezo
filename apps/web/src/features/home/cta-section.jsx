import { QuoteLink } from "./home-actions.jsx";

export function CtaSection() {
  return (
    <section id="request" className="scroll-mt-24 bg-azul px-5 py-20 text-white sm:px-8 lg:py-28">
      <div className="mx-auto w-full max-w-3xl">
        <h2 className="font-brand text-4xl leading-tight sm:text-5xl">Ready for a cleaner space?</h2>
        <p className="mt-5 max-w-xl text-lg leading-8 text-white/85">
          Tell us a little about your home and what you need. We'll take it from there.
        </p>
        <QuoteLink tone="inverse" className="mt-8 w-full sm:w-auto">
          REQUEST A QUOTE →
        </QuoteLink>
      </div>
    </section>
  );
}
