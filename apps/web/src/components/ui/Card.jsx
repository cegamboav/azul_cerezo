export function Card({ className = "", children }) {
  return (
    <section className={`rounded-2xl border border-line bg-white shadow-sm ${className}`}>
      {children}
    </section>
  );
}
