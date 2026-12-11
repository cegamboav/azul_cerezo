const variants = {
  primary:
    "bg-azul text-white hover:bg-[#163e6d] disabled:bg-stone-300 disabled:text-stone-600",
  secondary:
    "bg-white text-ink ring-1 ring-line hover:bg-stone-50 disabled:text-stone-500",
  ghost: "bg-transparent text-stone-200 hover:bg-white/10 disabled:text-stone-500",
};

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
