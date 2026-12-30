import { motion } from 'framer-motion';
import { ClipboardPaste, Cpu, FileCheck2, Send } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    title: 'Paste Raw Client Input',
    desc: 'Drop in messy emails, chat transcripts, RFP notes, or load the demo request in one click.',
    icon: ClipboardPaste,
  },
  {
    step: '02',
    title: 'Gemini + Quote Verification',
    desc: 'Our FastAPI + Gemini pipeline builds a strict JSON brief and verifies every supporting quote verbatim.',
    icon: Cpu,
  },
  {
    step: '03',
    title: 'Spot Ambiguity & Conflicts',
    desc: 'Review flagged vague wording, unmade technical/budget decisions, and contradictory instructions.',
    icon: FileCheck2,
  },
  {
    step: '04',
    title: 'Edit, Check Off & Export',
    desc: 'Customize any section inline, track deliverables, copy to clipboard, or download PDF & DOCX.',
    icon: Send,
  },
];

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="bg-[#101014] py-20 sm:py-24 border-y border-[#353139]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-[#FF6500]">
              Workflow Architecture
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#FFF8F2] sm:text-4xl">
              From scattered paragraph to kickoff-ready brief in four steps.
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#A9A3A0]">
            No login gate. No synthetic filler. Every output preserves the exact source wording for full stakeholder auditability.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
                whileHover={{ y: -6 }}
                className="group relative rounded-2xl border border-[#353139] bg-[#19191F] p-6 transition-colors hover:border-[#FF6500]/60"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FF6500]/15 text-[#FF7900] group-hover:bg-[#FF6500] group-hover:text-[#FFF8F2] transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-2xl font-bold text-[#353139] group-hover:text-[#FF6500]/60 transition-colors">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-6 font-display text-lg font-bold text-[#FFF8F2]">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A9A3A0]">
                  {item.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
