import { TextLink } from "./home-actions.jsx";
import { InteriorVisual } from "./interior-visual.jsx";

export function ValueSection() {
  return (
    <section className="bg-white">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:py-28">
        <div className="order-1 lg:order-2">
          <h2 className="font-brand text-3xl leading-tight text-ink sm:text-4xl lg:text-5xl">
            YOUR HOME, YOUR ROUTINE, YOUR WAY.
          </h2>
          <p className="mt-5 max-w-md text-base leading-7 text-[#5F6368] sm:text-lg">
            Every home is different. That's why we take the time to understand what you need before we
            recommend a service.
          </p>
          <TextLink href="#request" className="mt-6">
            TELL US WHAT YOU NEED →
          </TextLink>
        </div>
        <InteriorVisual
          src={`${import.meta.env.BASE_URL}images/home/services-move-in-out.jpg`}
          label="Empty sunlit entry with wood floors, a staircase, and windows looking onto trees."
          className="order-2 aspect-[4/3] lg:order-1"
        />
      </div>
    </section>
  );
}
