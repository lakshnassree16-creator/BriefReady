import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  return (
    <div className="fixed bottom-5 right-5 z-50 pointer-events-none max-w-[calc(100vw-2.5rem)]">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            role="status"
            aria-live="polite"
            className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md ${
              toast.type === 'error'
                ? 'bg-[#19191F]/95 border-[#D65C55]/60 text-[#FFF8F2]'
                : 'bg-[#19191F]/95 border-[#4D9B75]/60 text-[#FFF8F2]'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="h-5 w-5 shrink-0 text-[#D65C55]" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#4D9B75]" />
            )}
            <span className="text-sm font-medium">{toast.message}</span>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="ml-1 rounded-md p-1 text-[#A9A3A0] hover:text-[#FFF8F2] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
