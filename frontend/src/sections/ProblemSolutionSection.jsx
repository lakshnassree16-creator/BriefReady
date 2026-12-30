import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, FileWarning, Sparkles } from 'lucide-react';

export default function ProblemSolutionSection() {
  return (
    <section className="warm-surface py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="max-w-3xl"
        >
          <span className="inline-flex items-center gap-2 rounded-full bg-[#F5EDE5] border border-[#101014]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#E94B00]">
            The Discovery Gap
          </span>
          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[#101014] sm:text-4xl">
            Why client kickoff stalls before code even begins.
          </h2>
          <p className="mt-3 text-base sm:text-lg text-[#4B4643] leading-relaxed">
            Most software projects begin as fragmented chats or hurried emails. Teams waste days decoding hidden assumptions—or worse, start building on guesswork.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-8 lg:grid-cols-12 items-stretch">
          {/* Problem Card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-5 rounded-2xl bg-[#F5EDE5] border border-[#101014]/10 p-7 flex flex-col justify-between"
          >
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#D65C55]/15 text-[#D65C55]">
                <FileWarning className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-bold text-[#101014]">
                What teams usually receive
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-[#4B4643]">
                <li className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D65C55]" />
                  <span>Vague adjectives like “fast”, “modern”, “secure”, and “as soon as possible”.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D65C55]" />
                  <span>Zero mention of budget ceilings, user roles, hosting, or tech constraints.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D65C55]" />
                  <span>Hidden contradictions between “no login needed” and “private dashboards”.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D65C55]" />
                  <span>Generic AI summaries that quietly invent fake timelines and features.</span>
                </li>
              </ul>
            </div>

            <div className="mt-6 rounded-xl bg-[#FFF8F2] border border-[#101014]/10 p-4 font-mono text-xs text-[#5C5652]">
              “Make it work on mobile, keep it simple and secure, launch ASAP.”
            </div>
          </motion.div>

          {/* Solution Card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="lg:col-span-7 rounded-2xl bg-[#101014] text-[#FFF8F2] border border-[#353139] p-7 sm:p-8 shadow-2xl flex flex-col justify-between"
          >
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-[#FF6500]/15 border border-[#FF6500]/40 px-3 py-1 text-xs font-semibold text-[#FF7900]">
                <Sparkles className="h-3.5 w-3.5" />
                The BriefReady Solution
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold text-[#FFF8F2]">
                Strict separation between proven facts and open questions.
              </h3>
              <p className="mt-3 text-sm sm:text-base text-[#A9A3A0] leading-relaxed">
                BriefReady enforces an evidence-first pipeline: every confirmed requirement is anchored to a verbatim quotation from the client’s message, while missing decisions and ambiguities are surfaced explicitly for sign-off.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  {
                    title: 'Quote-Anchored Scope',
                    desc: 'Every confirmed item displays the exact client phrase that supports it.',
                  },
                  {
                    title: 'Zero Fabricated Answers',
                    desc: 'Unstated deadlines, budgets, and stacks go straight to Missing Decisions.',
                  },
                  {
                    title: 'Prioritized Client Questions',
                    desc: 'Ready-to-send Critical, Important, and Optional clarification prompts.',
                  },
                  {
                    title: 'Editable Deliverables',
                    desc: 'Refine every section, manage checklists, and export PDF or DOCX.',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl border border-[#353139] bg-[#19191F] p-4"
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#FFF8F2]">
                      <CheckCircle2 className="h-4 w-4 text-[#4D9B75] shrink-0" />
                      {item.title}
                    </div>
                    <p className="mt-1.5 text-xs text-[#A9A3A0] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
