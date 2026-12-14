import { InteriorVisual } from "./interior-visual.jsx";
import { QuoteLink, TextLink } from "./home-actions.jsx";

export function Hero() {
  return (
    <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 lg:py-20">
      <div>
        <p className="text-xs font-semibold tracking-[0.22em] text-azul uppercase">
          Professional Cleaning Services
        </p>
        <h1 className="mt-4 max-w-xl font-brand text-[2.65rem] leading-[1.08] text-ink sm:text-6xl">
          A cleaner space. A better experience.
        </h1>
        <p className="mt-5 max-w-md text-lg leading-8 text-[#5F6368]">
          Professional residential cleaning designed around your home, your needs, and your schedule.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <QuoteLink className="w-full sm:w-auto">REQUEST A QUOTE</QuoteLink>
          <TextLink href="#services" className="justify-center sm:justify-start">
            EXPLORE SERVICES →
          </TextLink>
        </div>
      </div>
      <InteriorVisual
        src={`${import.meta.env.BASE_URL}images/home/hero.jpg`}
        label="Sunlit living room with a linen sofa, navy and cherry cushions, red flowers, and a white kitchen beyond."
        className="aspect-[16/9]"
      />
    </section>
  );
}
