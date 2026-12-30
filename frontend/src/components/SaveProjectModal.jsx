import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Save, X } from 'lucide-react';

export const PROJECT_STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft', hint: 'Initial analysis & discovery in progress' },
  { value: 'in_review', label: 'In Review', hint: 'Waiting on client clarifications or feedback' },
  { value: 'approved', label: 'Approved', hint: 'Scope agreed & ready for delivery' },
  { value: 'archived', label: 'Archived', hint: 'Completed or paused project brief' },
];

export default function SaveProjectModal({
  isOpen,
  initialTitle,
  initialStatus = 'draft',
  isSaving,
  onClose,
  onConfirm,
}) {
  const [title, setTitle] = useState(initialTitle || '');
  const [status, setStatus] = useState(initialStatus || 'draft');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle(initialTitle || '');
      setStatus(initialStatus || 'draft');
      setError('');
    }
  }, [isOpen, initialTitle, initialStatus]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = title.trim();
    if (!cleaned) {
      setError('Please enter a project title.');
      return;
    }
    setError('');
    onConfirm({ title: cleaned, status });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-project-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={isSaving ? undefined : onClose}
            className="absolute inset-0 bg-[#0A0A0D]/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-md rounded-3xl border border-[#353139] bg-[#19191F] p-7 text-[#FFF8F2] shadow-2xl orange-card-glow"
          >
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-[#A9A3A0] hover:bg-[#101014] hover:text-[#FFF8F2] transition-colors cursor-pointer disabled:opacity-40"
            >
              <X className="h-4 w-4" />
            </button>

            <h2
              id="save-project-title"
              className="font-display text-xl font-extrabold text-[#FFF8F2]"
            >
              Save to My Projects
            </h2>
            <p className="mt-1.5 text-sm text-[#A9A3A0]">
              All sections, edits, quotes, notes, and deliverable checkmarks will be stored in your cloud account.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="save-title-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#A9A3A0] mb-1.5"
                >
                  Project Title
                </label>
                <input
                  id="save-title-input"
                  type="text"
                  maxLength={255}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., College Attendance & Marks Portal"
                  className="w-full rounded-xl border border-[#353139] bg-[#101014] px-4 py-2.5 text-sm text-[#FFF8F2] placeholder:text-[#6E6866] focus:border-[#FF6500] focus:outline-none focus:ring-2 focus:ring-[#FF6500]/25"
                />
                {error && <p className="mt-1.5 text-xs text-[#D65C55]">{error}</p>}
              </div>

              <div>
                <label
                  htmlFor="save-status-select"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#A9A3A0] mb-1.5"
                >
                  Project Status
                </label>
                <select
                  id="save-status-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-xl border border-[#353139] bg-[#101014] px-4 py-2.5 text-sm text-[#FFF8F2] focus:border-[#FF6500] focus:outline-none"
                >
                  {PROJECT_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} — {opt.hint}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={onClose}
                  className="rounded-xl border border-[#353139] bg-[#101014] px-4 py-2.5 text-sm font-semibold text-[#FFF8F2] hover:border-[#A9A3A0] transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FF6500] px-5 py-2.5 text-sm font-bold text-[#FFF8F2] hover:bg-[#FF7900] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Project
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
