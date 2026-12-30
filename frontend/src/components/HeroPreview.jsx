import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, HelpCircle, Quote, Sparkles } from 'lucide-react';

const PREVIEW_STAGES = [
  {
    id: 'confirmed',
    badge: 'Evidence-Backed Requirement',
    badgeColor: 'text-[#4D9B75] bg-[#4D9B75]/15 border-[#4D9B75]/35',
    icon: CheckCircle2,
    title: 'Role-Based Student, Faculty & Admin Views',
    quote: '"Students should be able to log in and view their attendance, internal marks, and academic announcements."',
    detail: 'Extracted strictly from source text with verbatim quotation verification.',
  },
  {
    id: 'unclear',
    badge: 'Unclear Wording Flagged',
    badgeColor: 'text-[#E5A13D] bg-[#E5A13D]/15 border-[#E5A13D]/35',
    icon: AlertTriangle,
    title: 'Ambiguous Delivery Expectation',
    quote: '"We need the first version ready as soon as possible, preferably within two months."',
    detail: 'Unclear deadline target — converted into a priority client question.',
  },
  {
    id: 'missing',
    badge: 'Missing Decision Detected',
    badgeColor: 'text-[#FF7900] bg-[#FF6500]/15 border-[#FF6500]/40',
    icon: HelpCircle,
    title: 'Stack, Hosting, Budget & Scale Undefined',
    quote: '"We haven\'t finalized the technology stack, hosting provider, budget, or exact number of users yet."',
    detail: 'Open decisions flagged clearly instead of guessing requirements.',
  },
];

export default function HeroPreview({ onTryClick }) {
  const [stageIdx, setStageIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStageIdx((prev) => (prev + 1) % PREVIEW_STAGES.length);
    }, 3400);
    return () => clearInterval(timer);
  }, []);

  const current = PREVIEW_STAGES[stageIdx];
  const Icon = current.icon;

  return (
    <div className="relative mx-auto w-full max-w-xl">
      {/* Subtle ambient orange glow + geometric 3D-inspired accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#FF6500]/25 via-[#FF7900]/10 to-transparent blur-2xl"
      />
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -right-4 -top-5 hidden sm:block h-14 w-14 rounded-2xl border border-[#FF6500]/40 bg-gradient-to-br from-[#FF6500]/25 to-[#19191F] rotate-12"
      />

      <div className="relative rounded-2xl border border-[#353139] bg-[#19191F]/95 p-5 sm:p-6 shadow-2xl orange-card-glow">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-[#353139] pb-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D65C55]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#E5A13D]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#4D9B75]" />
            <span className="ml-2 font-mono text-xs text-[#A9A3A0]">briefready-analyzer.json</span>
          </div>
          <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-[#FF6500]/40 bg-[#FF6500]/15 px-2.5 py-0.5 text-xs font-medium text-[#FF7900]">
            <Sparkles className="h-3 w-3" />
            Live Pipeline
          </span>
        </div>

        {/* Raw Input Card */}
        <div className="mt-4 rounded-xl border border-[#353139] bg-[#101014] p-4">
          <div className="flex items-center justify-between text-xs text-[#A9A3A0] mb-2">
            <span className="font-semibold uppercase tracking-wider text-[#FFF8F2]/80">
              Unstructured Client Request
            </span>
            <span className="font-mono">532 chars</span>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed text-[#A9A3A0]">
            “I need a responsive college management website.{' '}
            <span className="rounded bg-[#4D9B75]/20 px-1 text-[#FFF8F2]">
              Students should be able to log in and view their attendance, internal marks, and academic announcements.
            </span>{' '}
            We need the first version{' '}
            <span className="rounded bg-[#E5A13D]/20 px-1 text-[#FFF8F2]">
              as soon as possible, preferably within two months.
            </span>{' '}
            We haven’t finalized the{' '}
            <span className="rounded bg-[#FF6500]/20 px-1 text-[#FFF8F2]">
              tech stack, hosting, budget, or user count.
            </span>”
          </p>
        </div>

        {/* Transformation Indicator */}
        <div className="my-3 flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-xs font-medium text-[#A9A3A0]">
            <span className="inline-block h-2 w-2 rounded-full bg-[#FF6500] animate-pulse" />
            <span>Extracting verified brief sections</span>
          </div>
          <div className="flex gap-1.5">
            {PREVIEW_STAGES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStageIdx(idx)}
                aria-label={`Preview ${s.badge}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === stageIdx ? 'w-6 bg-[#FF6500]' : 'w-2 bg-[#353139]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Warm-White Output Preview Card */}
        <div className="min-h-[156px] rounded-xl bg-[#FFF8F2] p-4 text-[#101014] shadow-inner">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28 }}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${current.badgeColor}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {current.badge}
                </span>
                <span className="font-mono text-[11px] text-[#5C5652]">VERIFIED</span>
              </div>
              <h3 className="font-display text-sm sm:text-base font-bold text-[#101014]">
                {current.title}
              </h3>
              <div className="mt-2 flex items-start gap-2 rounded-lg bg-[#F5EDE5] px-3 py-2 text-xs text-[#101014]">
                <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF6500]" />
                <span className="italic">{current.quote}</span>
              </div>
              <p className="mt-2 text-xs text-[#5C5652]">{current.detail}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 pt-1">
          <span className="text-xs text-[#A9A3A0]">
            8 structured sections • Editable • PDF & DOCX export
          </span>
          <button
            type="button"
            onClick={onTryClick}
            className="text-xs font-semibold text-[#FF7900] hover:text-[#FF6500] underline underline-offset-4 cursor-pointer"
          >
            Test this prompt live →
          </button>
        </div>
      </div>
    </div>
  );
}
