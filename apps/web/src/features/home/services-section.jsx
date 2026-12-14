import { InteriorVisual } from "./interior-visual.jsx";
import { TextLink } from "./home-actions.jsx";
import { SectionHeading } from "./section-heading.jsx";

const services = [
  {
    id: "recurring-cleaning",
    src: `${import.meta.env.BASE_URL}images/home/services-cleaning.jpg`,
    title: "Recurring Cleaning",
    text: "Consistent professional cleaning to keep your home fresh, comfortable, and cared for.",
    label: "Linen sectional with navy and burgundy cushions, white hydrangeas, and a dining table in the next room.",
  },
  {
    id: "deep-cleaning",
    src: `${import.meta.env.BASE_URL}images/home/services-deep-cleaning.jpg`,
    title: "Deep Cleaning",
    text: "A detailed clean designed to refresh your space and take care of the areas that need extra attention.",
    label: "Marble kitchen island with white hydrangeas, a bowl of cherries, and sunlight across white cabinets.",
  },
  {
    id: "move-cleaning",
    src: `${import.meta.env.BASE_URL}images/home/services-move-in-out.jpg`,
    title: "Move In / Move Out",
    text: "Detailed cleaning to help make moving into or leaving a home easier.",
    label: "Empty sunlit entry with wood floors, a staircase, and windows looking onto trees.",
  },
  {
    id: "custom-cleaning",
    src: `${import.meta.env.BASE_URL}images/home/services-deep-cleaning.jpg`,
    title: "Customized Cleaning",
    text: "A flexible approach for homes with specific cleaning needs.",
    label: "Marble kitchen island with white hydrangeas, a bowl of cherries, and sunlight across white cabinets.",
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
                <InteriorVisual src={service.src} label={service.label} className="aspect-[5/4]" />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
