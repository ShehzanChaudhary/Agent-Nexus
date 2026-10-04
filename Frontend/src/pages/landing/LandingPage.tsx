import { LandingNav } from "./components/LandingNav";
import { Hero } from "./components/Hero";
import { StepsSection } from "./components/StepsSection";
import { CTASection, LandingFooter } from "./components/CTASection";

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#faf9f7] font-sans text-zinc-900">
      <LandingNav />
      <Hero />
      <StepsSection />
      <CTASection />
      <LandingFooter />
    </div>
  );
}
