import { SectionHeading } from "./section-heading.jsx";

const steps = [
  {
    number: "01",
    title: "Tell us about your home",
    text: "Share a few details about your space and what you're looking for.",
  },
  {
    number: "02",
    title: "We review your needs",
    text: "We look at the information provided and determine what your service requires.",
  },
  {
    number: "03",
    title: "Receive your quote",
    text: "We'll prepare a quote based on your specific needs.",
  },
  {
    number: "04",
    title: "Schedule your service",
    text: "Once everything is confirmed, we'll coordinate your service.",
  },
  {
    number: "05",
    title: "Enjoy your space",
    text: "We'll take care of the cleaning so you can enjoy your home.",
  },
];

export function ProcessSteps() {
  return (
    <section id="how-it-works" className="scroll-mt-24 px-5 py-20 sm:px-8 lg:py-28">
      <div className="mx-auto w-full max-w-6xl">
        <SectionHeading
          kicker="HOW IT WORKS"
          title="A simple process. A better experience."
        />
        <div className="relative mt-16">
          <div aria-hidden="true" className="absolute top-5 right-0 left-0 hidden h-px bg-[#e4ddd4] lg:block" />
          <ol className="grid gap-12 lg:grid-cols-5 lg:gap-8">
          {steps.map((step) => (
            <li key={step.number} className="relative border-t border-[#e4ddd4] pt-6 lg:border-t-0 lg:pt-0">
              <p className="relative z-10 w-fit bg-[#F7F5F1] pr-3 font-brand text-3xl text-cerezo">
                {step.number}
              </p>
              <h3 className="mt-4 font-brand text-xl leading-snug text-ink">{step.title}</h3>
              <p className="mt-3 text-sm leading-6 text-[#5F6368]">{step.text}</p>
            </li>
          ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
