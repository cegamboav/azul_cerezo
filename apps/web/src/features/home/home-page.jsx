import { useDocumentTitle } from "../../lib/document-title.js";
import { ContactSection } from "./contact-section.jsx";
import { CtaSection } from "./cta-section.jsx";
import { Hero } from "./hero.jsx";
import { ProcessSteps } from "./process-steps.jsx";
import { ServicesSection } from "./services-section.jsx";
import { SiteFooter } from "./site-footer.jsx";
import { SiteHeader } from "./site-header.jsx";
import { TrustStrip } from "./trust-strip.jsx";
import { ValueSection } from "./value-section.jsx";
import { WhySection } from "./why-section.jsx";

export function HomePage() {
  useDocumentTitle("Professional Cleaning Services");

  return (
    <div lang="en" className="min-h-screen scroll-smooth bg-[#F7F5F1] text-ink">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:bg-white focus:px-3 focus:py-2 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-azul"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="content">
        <Hero />
        <TrustStrip />
        <ServicesSection />
        <ValueSection />
        <ProcessSteps />
        <WhySection />
        <CtaSection />
        <ContactSection />
      </main>
      <SiteFooter />
    </div>
  );
}
