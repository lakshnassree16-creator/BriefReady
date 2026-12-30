import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Enabled in local dev and public hackathon demo deployments (VITE_ENABLE_DEMO_LOGIN=true).
// Hidden and tree-shaken out of customer production builds unless explicitly opted in.
const SHOW_DEMO_AUTOFILL =
  import.meta.env.VITE_ENABLE_DEMO_LOGIN !== 'false' &&
  (import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true');

export default function LoginPage({
  onSuccess,
  onNavigateRegister,
  onNavigateLanding,
  hasUnsavedBrief,
  returnNotice,
}) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [demoFilled, setDemoFilled] = useState(false);

  const handleUseDemoAccount = () => {
    if (!SHOW_DEMO_AUTOFILL) return;
    setEmail('demo@briefready.com');
    setPassword('BriefReady@2026');
    setError('');
    setDemoFilled(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: trimmedEmail, password });
      onSuccess(user);
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="relative min-h-[calc(100vh-70px)] overflow-hidden bg-[#101014] hero-grid-bg py-12 sm:py-16 flex items-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-[380px] w-[640px] -translate-x-1/2 rounded-full bg-[#FF6500]/15 blur-[120px]"
      />

      <div className="relative mx-auto w-full max-w-md px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigateLanding('#home')}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#A9A3A0] hover:text-[#FFF8F2] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to BriefReady
        </button>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="rounded-3xl border border-[#353139] bg-[#19191F]/95 p-7 sm:p-9 shadow-2xl orange-card-glow backdrop-blur-md"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#FF7900] mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Welcome Back</span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#FFF8F2]">
            Sign in to Brief<span className="text-[#FF6500]">Ready</span>
          </h1>
          <p className="mt-2 text-sm text-[#A9A3A0]">
            Access your saved project briefs, continue editing, and manage client requirements securely.
          </p>

          {(hasUnsavedBrief || returnNotice) && (
            <div className="mt-5 rounded-xl border border-[#FF6500]/40 bg-[#FF6500]/10 p-3.5 text-xs text-[#F5EDE5] flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#FF7900] mt-0.5" />
              <span>
                {returnNotice ||
                  'Your current generated brief is safely preserved. After signing in, you will return directly to save it.'}
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-[#D65C55]/50 bg-[#D65C55]/10 p-3.5 text-xs sm:text-sm text-[#FFF8F2] flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-[#D65C55] mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold uppercase tracking-wider text-[#A9A3A0] mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A9A3A0]" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (demoFilled) setDemoFilled(false);
                  }}
                  placeholder="you@company.com"
                  className="w-full rounded-xl border border-[#353139] bg-[#101014] pl-10 pr-4 py-3 text-sm text-[#FFF8F2] placeholder:text-[#6E6866] focus:border-[#FF6500] focus:outline-none focus:ring-2 focus:ring-[#FF6500]/25 transition-all"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#A9A3A0] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A9A3A0]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (demoFilled) setDemoFilled(false);
                  }}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-[#353139] bg-[#101014] pl-10 pr-11 py-3 text-sm text-[#FFF8F2] placeholder:text-[#6E6866] focus:border-[#FF6500] focus:outline-none focus:ring-2 focus:ring-[#FF6500]/25 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#A9A3A0] hover:text-[#FFF8F2] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6500] px-5 py-3.5 text-sm font-bold text-[#FFF8F2] orange-glow transition-all hover:bg-[#FF7900] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:translate-y-0 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {SHOW_DEMO_AUTOFILL && (
            <div className="mt-4 rounded-xl border border-[#353139] bg-[#101014]/80 px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#A9A3A0]">
                  Testing the demo?
                </span>
                <button
                  type="button"
                  onClick={handleUseDemoAccount}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF6500]/45 bg-[#FF6500]/10 px-2.5 py-1 text-xs font-semibold text-[#FF7900] hover:bg-[#FF6500]/20 hover:border-[#FF6500] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" />
                  Use Demo Account
                </button>
              </div>
              {demoFilled && (
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#4D9B75]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  Demo credentials filled. Click Sign In to authenticate.
                </p>
              )}
            </div>
          )}

          <div className="mt-6 border-t border-[#353139] pt-5 text-center text-sm text-[#A9A3A0]">
            Don’t have an account yet?{' '}
            <button
              type="button"
              onClick={onNavigateRegister}
              className="font-semibold text-[#FF7900] hover:text-[#FF6500] transition-colors cursor-pointer"
            >
              Create free account
            </button>
          </div>

          <p className="mt-4 text-center text-[11px] text-[#7A736E]">
            Protected with Argon2id hashing and secure HTTP-only sessions.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
