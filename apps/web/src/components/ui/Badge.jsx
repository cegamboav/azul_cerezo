const tones = {
  received: "bg-sky-100 text-sky-950",
  waiting: "bg-amber-100 text-amber-950",
  ready: "bg-teal-100 text-teal-950",
  quoted: "bg-emerald-100 text-emerald-950",
  closed: "bg-stone-200 text-stone-800",
  cancelled: "bg-rose-100 text-rose-950",
  neutral: "bg-stone-100 text-stone-700",
};

export function Badge({ tone = "neutral", children }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone] ?? tones.neutral}`}
    >
      {children}
    </span>
  );
}
