import { AnimatePresence, motion } from 'framer-motion';
import {
  BookmarkPlus,
  CheckCircle2,
  CloudUpload,
  Lock,
  LogIn,
  UserPlus,
  X,
} from 'lucide-react';

export default function AuthPromptModal({
  isOpen,
  projectTitle,
  onClose,
  onSignIn,
  onRegister,
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-prompt-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0A0A0D]/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#353139] bg-[#19191F] p-7 text-[#FFF8F2] shadow-2xl orange-card-glow"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-[#A9A3A0] hover:bg-[#101014] hover:text-[#FFF8F2] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF6500]/15 border border-[#FF6500]/35 text-[#FF7900]">
              <BookmarkPlus className="h-6 w-6" />
            </div>

            <h2
              id="auth-prompt-title"
              className="font-display text-xl sm:text-2xl font-extrabold text-[#FFF8F2]"
            >
              Sign in to save your project
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A9A3A0]">
              Guest users can generate, edit, copy, and export briefs anytime. Create a free account or sign in to save{' '}
              <span className="font-semibold text-[#FFF8F2]">
                {projectTitle ? `“${projectTitle}”` : 'this brief'}
              </span>{' '}
              to your personal cloud workspace.
            </p>

            <ul className="mt-5 space-y-2.5 text-xs sm:text-sm text-[#F5EDE5]">
              <li className="flex items-center gap-2.5">
                <CloudUpload className="h-4 w-4 shrink-0 text-[#FF7900]" />
                <span>Store briefs securely in Neon PostgreSQL</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4D9B75]" />
                <span>Reopen, edit & sync checklist progress across devices</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 shrink-0 text-[#FF7900]" />
                <span>Your current work stays completely intact while signing in</span>
              </li>
            </ul>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onRegister}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6500] px-4 py-3 text-sm font-bold text-[#FFF8F2] orange-glow transition-all hover:bg-[#FF7900] cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                Create Free Account
              </button>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#353139] bg-[#101014] px-4 py-3 text-sm font-semibold text-[#FFF8F2] hover:border-[#FF6500] transition-colors cursor-pointer"
              >
                <LogIn className="h-4 w-4 text-[#FF7900]" />
                Sign In to Existing Account
              </button>
              <button
                type="button"
                onClick={onClose}
                className="mt-1 py-1.5 text-xs font-medium text-[#A9A3A0] hover:text-[#FFF8F2] transition-colors cursor-pointer"
              >
                Continue editing as guest
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
