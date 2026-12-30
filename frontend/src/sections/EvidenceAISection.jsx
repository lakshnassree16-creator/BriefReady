import { motion } from 'framer-motion';
import { Lock, ShieldCheck, CheckCircle2 } from 'lucide-react';

const GUARANTEES = [
  'User requests are isolated inside untrusted data tags so embedded prompt instructions are ignored.',
  'Gemini responses are forced into a strict JSON schema and validated with Pydantic on FastAPI.',
  'Every confirmed requirement undergoes server-side substring verification against the original text.',
  'Any claim lacking a verbatim quote is automatically demoted from Confirmed to Missing Decisions.',
  'Original client text is preserved verbatim for side-by-side audit comparison.',
];

export default function EvidenceAISection() {
  return (
    <section id="about" className="bg-[#19191F] py-20 sm:py-24 border-t border-[#353139]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#4D9B75]/40 bg-[#4D9B75]/15 px-3.5 py-1 text-xs font-semibold text-[#4D9B75]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Evidence-Backed AI Architecture
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[#FFF8F2] sm:text-4xl">
              AI that refuses to guess when the client hasn’t decided.
            </h2>
            <p className="mt-4 text-base text-[#A9A3A0] leading-relaxed">
              Standard chat assistants happily invent tech stacks, delivery dates, and unrequested features to sound helpful. BriefReady does the opposite: it audits the request like a principal architect and proves every requirement with an exact quote.
            </p>

            <div className="mt-7 space-y-3">
              {GUARANTEES.map((rule) => (
                <div key={rule} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF7900]" />
                  <p className="text-sm text-[#FFF8F2]/90 leading-relaxed">{rule}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="rounded-2xl border border-[#353139] bg-[#101014] p-6 sm:p-8 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#353139] pb-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#FFF8F2]">
                  <Lock className="h-4 w-4 text-[#FF6500]" />
                  Server-Side Verification Pipeline
                </div>
                <span className="font-mono text-xs text-[#4D9B75]">Pydantic v2 + Gemini</span>
              </div>

              <div className="mt-5 space-y-4 font-mono text-xs">
                <div className="rounded-xl border border-[#353139] bg-[#19191F] p-4">
                  <div className="text-[#A9A3A0]">01. INPUT ISOLATION</div>
                  <div className="mt-1 text-[#FFF8F2]">
                    &lt;untrusted_client_request&gt; ... &lt;/untrusted_client_request&gt;
                  </div>
                </div>
                <div className="rounded-xl border border-[#353139] bg-[#19191F] p-4">
                  <div className="text-[#A9A3A0]">02. STRUCTURED SCHEMA</div>
                  <div className="mt-1 text-[#FF7900]">
                    GeminiBriefOutput → strict JSON mimeType
                  </div>
                </div>
                <div className="rounded-xl border border-[#4D9B75]/40 bg-[#4D9B75]/10 p-4">
                  <div className="text-[#4D9B75]">03. QUOTE VERIFIER GUARD</div>
                  <div className="mt-1 text-[#FFF8F2]">
                    if quote not in original_request → demote to missing_decisions
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
