import { motion } from 'framer-motion';
import { ArrowRight, PlayCircle, ShieldCheck, Sparkles } from 'lucide-react';
import HeroPreview from '../components/HeroPreview';
import ProblemSolutionSection from '../sections/ProblemSolutionSection';
import HowItWorksSection from '../sections/HowItWorksSection';
import FeaturesSection from '../sections/FeaturesSection';
import EvidenceAISection from '../sections/EvidenceAISection';
import WhyBriefReadySection from '../sections/WhyBriefReadySection';
import Footer from '../sections/Footer';

export default function LandingPage({ onNavigateGenerator, onNavigateLanding }) {
  const scrollToHowItWorks = () => {
    const el = document.querySelector('#how-it-works');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div id="home">
      {/* Hero Section — Near-Black with Geometric Grid & Orange Glow */}
      <section className="relative overflow-hidden bg-[#101014] hero-grid-bg py-16 sm:py-24 lg:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[#FF6500]/15 blur-[120px]"
        />
        <motion.div
          aria-hidden="true"
          animate={{ rotate: [0, 8, 0], y: [0, 10, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute left-8 bottom-12 hidden xl:block h-20 w-20 rounded-3xl border border-[#353139] bg-[#19191F]/60"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 items-center">
            {/* Hero Copy */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#353139] bg-[#19191F] px-3.5 py-1.5 text-xs font-medium text-[#FFF8F2]">
                <Sparkles className="h-3.5 w-3.5 text-[#FF6500]" />
                <span>AI-Powered Requirement Clarity</span>
              </div>

              <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-[#FFF8F2] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
                Turn Unclear Requests Into{' '}
                <span className="bg-gradient-to-r from-[#FF7900] via-[#FF6500] to-[#E94B00] bg-clip-text text-transparent">
                  Clear Project Briefs.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-[#A9A3A0]">
                Stop guessing what your clients mean. Convert scattered requests into structured requirements, missing decisions and actionable project briefs with AI.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigateGenerator(false)}
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#FF6500] px-6 py-4 text-sm sm:text-base font-bold text-[#FFF8F2] orange-glow transition-all duration-200 hover:bg-[#FF7900] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                >
                  <span>Generate Your First Brief</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={scrollToHowItWorks}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#353139] bg-[#19191F] px-6 py-4 text-sm sm:text-base font-semibold text-[#FFF8F2] transition-all duration-200 hover:border-[#FF6500]/70 hover:bg-[#19191F]/80 cursor-pointer"
                >
                  <PlayCircle className="h-4 w-4 text-[#FF7900]" />
                  <span>Explore How It Works</span>
                </button>
              </div>

              <div className="mt-9 grid grid-cols-3 gap-4 border-t border-[#353139] pt-6 max-w-lg">
                <div>
                  <div className="font-display text-xl sm:text-2xl font-extrabold text-[#FFF8F2]">
                    100%
                  </div>
                  <div className="text-xs text-[#A9A3A0]">Quote-backed scope</div>
                </div>
                <div>
                  <div className="font-display text-xl sm:text-2xl font-extrabold text-[#FF7900]">
                    8 Parts
                  </div>
                  <div className="text-xs text-[#A9A3A0]">Structured output</div>
                </div>
                <div>
                  <div className="font-display text-xl sm:text-2xl font-extrabold text-[#4D9B75] flex items-center gap-1">
                    <ShieldCheck className="h-5 w-5" />
                    Zero
                  </div>
                  <div className="text-xs text-[#A9A3A0]">Fabricated deadlines</div>
                </div>
              </div>
            </motion.div>

            {/* Animated Preview */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <HeroPreview onTryClick={() => onNavigateGenerator(true)} />
            </motion.div>
          </div>
        </div>
      </section>

      <ProblemSolutionSection />
      <HowItWorksSection />
      <FeaturesSection />
      <EvidenceAISection />
      <WhyBriefReadySection onNavigateGenerator={() => onNavigateGenerator(false)} />
      <Footer
        onNavigateGenerator={() => onNavigateGenerator(false)}
        onNavigateLanding={onNavigateLanding}
      />
    </div>
  );
}
