import { InteriorVisual } from "./interior-visual.jsx";
import { TextLink } from "./home-actions.jsx";
import { SectionHeading } from "./section-heading.jsx";

const services = [
  {
    id: "recurring-cleaning",
    tone: "living",
    title: "Recurring Cleaning",
    text: "Consistent professional cleaning to keep your home fresh, comfortable, and cared for.",
    label: "Calm living room with a wide window, placeholder for recurring cleaning.",
  },
  {
    id: "deep-cleaning",
    tone: "bedroom",
    title: "Deep Cleaning",
    text: "A detailed clean designed to refresh your space and take care of the areas that need extra attention.",
    label: "Quiet bedroom in morning light, placeholder for deep cleaning.",
  },
  {
    id: "move-cleaning",
    tone: "entry",
    title: "Move In / Move Out",
    text: "Detailed cleaning to help make moving into or leaving a home easier.",
    label: "Bright entryway, placeholder for move-in and move-out cleaning.",
  },
  {
    id: "custom-cleaning",
    tone: "kitchen",
    title: "Customized Cleaning",
    text: "A flexible approach for homes with specific cleaning needs.",
    label: "Simple kitchen in warm light, placeholder for customized cleaning.",
  },
];

export function ServicesSection() {
  return (
    <section id="services" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8 lg:py-28">
      <SectionHeading
        kicker="OUR SERVICES"
        title="Cleaning that fits your life."
        intro="From routine maintenance to detailed deep cleaning, we tailor our services to the needs of your home."
      />
      <div className="mt-16 grid gap-20">
        {services.map((service, index) => {
          const reversed = index % 2 === 1;
          return (
            <article
              key={service.id}
              id={service.id}
              className="grid scroll-mt-24 items-center gap-8 lg:grid-cols-12 lg:gap-14"
            >
              <div className={reversed ? "lg:col-span-5 lg:col-start-8" : "lg:col-span-5"}>
                <h3 className="font-brand text-3xl text-ink sm:text-4xl">{service.title}</h3>
                <p className="mt-4 max-w-md text-base leading-7 text-[#5F6368]">{service.text}</p>
                <TextLink href={`#${service.id}`} className="mt-4">
                  LEARN MORE →
                </TextLink>
              </div>
              <div className={reversed ? "lg:col-span-7 lg:col-start-1 lg:row-start-1" : "lg:col-span-7"}>
                <InteriorVisual tone={service.tone} label={service.label} className="aspect-[5/4]" />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
