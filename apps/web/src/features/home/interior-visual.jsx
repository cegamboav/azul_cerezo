export function InteriorVisual({ src, label, className = "", position = "object-center" }) {
  return (
    <div className={`w-full overflow-hidden ${className}`}>
      <img src={src} alt={label} className={`h-full w-full object-cover ${position}`} />
    </div>
  );
}
