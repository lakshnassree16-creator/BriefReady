import { motion } from 'framer-motion';
import {
  CheckSquare,
  CopyCheck,
  FileDown,
  GitCompare,
  HelpCircle,
  MessageSquareWarning,
  Quote,
  SlidersHorizontal,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Quote,
    title: 'Source-Quoted Requirements',
    desc: 'Every confirmed item must map to an exact verbatim quote from the client request—never silent assumptions.',
  },
  {
    icon: MessageSquareWarning,
    title: 'Unclear Wording Radar',
    desc: 'Catches slippery phrases like “ASAP”, “user friendly”, and “secure” and explains what needs narrowing.',
  },
  {
    icon: HelpCircle,
    title: 'Missing Decisions Ledger',
    desc: 'Flags absent deadlines, budgets, tech preferences, hosting, scale, and role permissions by priority.',
  },
  {
    icon: GitCompare,
    title: 'Contradiction Detector',
    desc: 'Surfaces conflicting instructions side by side with both supporting quotations—or explicitly confirms none exist.',
  },
  {
    icon: CheckSquare,
    title: 'Interactive Deliverables',
    desc: 'Check off tasks, edit wording, add custom deliverables, or remove items without losing your edits.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Prioritized Client Questions',
    desc: 'Generates targeted Critical, Important, and Optional questions across scope, budget, and timeline.',
  },
  {
    icon: CopyCheck,
    title: 'One-Click Clipboard Copy',
    desc: 'Copy the entire structured brief or any individual section cleanly to paste into Slack, Notion, or email.',
  },
  {
    icon: FileDown,
    title: 'PDF & DOCX Export',
    desc: 'Download polished, client-ready PDF and editable Microsoft Word (.docx) documents generated from your latest edits.',
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="cream-surface py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="text-center max-w-2xl mx-auto"
        >
          <span className="inline-flex items-center rounded-full bg-[#FFF8F2] border border-[#101014]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#E94B00]">
            Built For Real Discovery
          </span>
          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[#101014] sm:text-4xl">
            Every section your team needs before committing to an estimate.
          </h2>
        </motion.div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
                whileHover={{ y: -5 }}
                className="rounded-2xl bg-[#FFF8F2] border border-[#101014]/10 p-6 shadow-sm transition-shadow hover:shadow-xl"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF6500]/12 text-[#E94B00]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-[#101014]">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5C5652]">
                  {feat.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
