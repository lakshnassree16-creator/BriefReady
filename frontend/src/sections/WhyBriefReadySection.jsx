import { motion } from 'framer-motion';
import { ArrowRight, Layers, Clock, Users } from 'lucide-react';

export default function WhyBriefReadySection({ onNavigateGenerator }) {
  return (
    <section className="warm-surface py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-3 mb-14">
          {[
            {
              icon: Clock,
              stat: '8 Sections',
              label: 'Generated in seconds',
              desc: 'From overview and verified requirements to prioritized client questions and conflict checks.',
            },
            {
              icon: Layers,
              stat: '100% Editable',
              label: 'Workspace, not static text',
              desc: 'Edit titles, requirements, missing decisions, deliverables, and team notes before exporting.',
            },
            {
              icon: Users,
              stat: 'Zero Login',
              label: 'Immediate judge & team access',
              desc: 'Open BriefReady, paste any request, inspect source quotes, and ship clear scope immediately.',
            },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="rounded-2xl bg-[#F5EDE5] border border-[#101014]/10 p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-2xl font-extrabold text-[#E94B00]">
                    {card.stat}
                  </span>
                  <Icon className="h-5 w-5 text-[#101014]/70" />
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-[#101014]">
                  {card.label}
                </h3>
                <p className="mt-1.5 text-sm text-[#5C5652] leading-relaxed">{card.desc}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Balanced Orange Accent CTA Banner */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#FF6500] via-[#FF7900] to-[#E94B00] p-8 sm:p-12 text-[#FFF8F2] shadow-2xl orange-glow"
        >
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Ready to turn messy requests into structured briefs?
              </h2>
              <p className="mt-3 text-base text-[#FFF8F2]/90">
                Paste any client message or load the demo request right inside the BriefReady workspace.
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateGenerator}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#101014] px-6 py-4 text-sm font-bold text-[#FFF8F2] shadow-xl transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#19191F] cursor-pointer"
            >
              <span>Generate Your First Brief</span>
              <ArrowRight className="h-4 w-4 text-[#FF7900]" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
