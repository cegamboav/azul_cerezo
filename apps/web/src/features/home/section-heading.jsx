export function SectionHeading({ kicker, title, intro, id, titleId, align = "left" }) {
  const alignment = align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl";
  return (
    <header id={id} className={`scroll-mt-24 ${alignment}`}>
      {kicker ? (
        <p className="text-xs font-semibold tracking-[0.2em] text-[#5F6368] uppercase">{kicker}</p>
      ) : null}
      <h2 id={titleId} className="mt-3 font-brand text-3xl leading-tight text-ink sm:text-4xl lg:text-[2.75rem]">
        {title}
      </h2>
      {intro ? <p className="mt-4 text-base leading-7 text-[#5F6368] sm:text-lg">{intro}</p> : null}
    </header>
  );
}
