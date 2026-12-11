import { QuoteLink } from "./home-actions.jsx";

const details = ["Phone", "Email", "Service Area"];

export function ContactSection() {
  return (
    <section id="contact" className="scroll-mt-24 px-5 py-20 sm:px-8 lg:py-28">
      <div className="mx-auto w-full max-w-6xl">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#5F6368] uppercase">LET'S TALK</p>
        <h2 className="mt-3 max-w-xl font-brand text-3xl leading-tight text-ink sm:text-4xl">
          Have a question or need help deciding which service is right for your home?
        </h2>
        <dl className="mt-12 grid gap-8 sm:grid-cols-3">
          {details.map((label) => (
            <div key={label} className="border-t border-[#e4ddd4] pt-4">
              <dt className="text-xs font-semibold tracking-[0.16em] text-[#5F6368] uppercase">{label}</dt>
              <dd className="mt-3 font-brand text-2xl text-ink">—</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 max-w-md text-sm leading-6 text-[#5F6368]">
          Phone, email, and service area are not published yet.
        </p>
        <QuoteLink className="mt-8 w-full sm:w-auto">REQUEST A QUOTE →</QuoteLink>
      </div>
    </section>
  );
}
