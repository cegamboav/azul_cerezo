import { SectionHeading } from "./section-heading.jsx";

const points = ["Attention to Detail", "Personalized Service", "Clear Communication"];

export function WhySection() {
  return (
    <section id="about" className="scroll-mt-24 bg-white px-5 py-20 sm:px-8 lg:py-28">
      <div className="mx-auto w-full max-w-6xl">
        <SectionHeading
          kicker="WHY AZUL CEREZO"
          title="More than cleaning. It's how your home feels."
          intro="We believe professional cleaning should be more than a checklist. It should give you a space that feels comfortable, cared for, and ready for the life you live."
        />
        <ul className="mt-14 grid gap-8 md:grid-cols-3">
          {points.map((point) => (
            <li key={point} className="border-t border-ink/15 pt-5">
              <h3 className="font-brand text-2xl text-ink">{point}</h3>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
