const values = [
  {
    title: "Professional",
    text: "Thoughtful service with attention to detail.",
  },
  {
    title: "Personalized",
    text: "Cleaning solutions built around your home.",
  },
  {
    title: "Reliable",
    text: "Clear communication from request to service.",
  },
];

export function TrustStrip() {
  return (
    <section aria-labelledby="trust-heading" className="border-y border-[#e4ddd4] bg-white">
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
        <h2 id="trust-heading" className="max-w-xl font-brand text-3xl leading-tight text-ink sm:text-4xl">
          Cleaning with care. Service with intention.
        </h2>
        <ul className="mt-12 grid gap-10 md:grid-cols-3">
          {values.map((item) => (
            <li key={item.title} className="border-t border-ink/15 pt-5">
              <h3 className="font-brand text-2xl text-ink">{item.title}</h3>
              <p className="mt-3 max-w-xs text-base leading-7 text-[#5F6368]">{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
