import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage({
  onSuccess,
  onNavigateLogin,
  onNavigateLanding,
  hasUnsavedBrief,
  returnNotice,
}) {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const policyChecks = useMemo(
    () => [
      { label: 'At least 8 characters', met: password.length >= 8 },
      { label: 'One uppercase letter', met: /[A-Z]/.test(password) },
      { label: 'One lowercase letter', met: /[a-z]/.test(password) },
      { label: 'One number', met: /\d/.test(password) },
    ],
    [password]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanedName = fullName.trim();
    const cleanedEmail = email.trim().toLowerCase();

    if (cleanedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!cleanedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (policyChecks.some((c) => !c.met)) {
      setError('Please meet all password requirements before creating your account.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        fullName: cleanedName,
        email: cleanedEmail,
        password,
        confirmPassword,
      });
      onSuccess(user);
    } catch (err) {
      setError(err.message || 'Unable to create account. Please try again.');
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
            <span>Cloud Brief Persistence</span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#FFF8F2]">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-[#A9A3A0]">
            Save AI-generated project briefs in the cloud, revisit them from any device, and track progress.
          </p>

          {(hasUnsavedBrief || returnNotice) && (
            <div className="mt-5 rounded-xl border border-[#FF6500]/40 bg-[#FF6500]/10 p-3.5 text-xs text-[#F5EDE5] flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#FF7900] mt-0.5" />
              <span>
                {returnNotice ||
                  'Your generated brief is saved locally while you sign up. We’ll take you right back to save it to your account.'}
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
                htmlFor="reg-name"
                className="block text-xs font-semibold uppercase tracking-wider text-[#A9A3A0] mb-1.5"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A9A3A0]" />
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-xl border border-[#353139] bg-[#101014] pl-10 pr-4 py-3 text-sm text-[#FFF8F2] placeholder:text-[#6E6866] focus:border-[#FF6500] focus:outline-none focus:ring-2 focus:ring-[#FF6500]/25 transition-all"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold uppercase tracking-wider text-[#A9A3A0] mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A9A3A0]" />
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-xl border border-[#353139] bg-[#101014] pl-10 pr-4 py-3 text-sm text-[#FFF8F2] placeholder:text-[#6E6866] focus:border-[#FF6500] focus:outline-none focus:ring-2 focus:ring-[#FF6500]/25 transition-all"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#A9A3A0] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A9A3A0]" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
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

              {/* Password policy feedback */}
              <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                {policyChecks.map((check) => (
                  <div
                    key={check.label}
                    className={`flex items-center gap-1.5 text-[11px] transition-colors ${
                      check.met ? 'text-[#4D9B75]' : 'text-[#A9A3A0]'
                    }`}
                  >
                    <span
                      className={`flex h-3.5 w-3.5 items-center justify-center rounded-full border ${
                        check.met
                          ? 'border-[#4D9B75] bg-[#4D9B75]/20'
                          : 'border-[#353139] bg-[#101014]'
                      }`}
                    >
                      {check.met && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </span>
                    <span>{check.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-confirm-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#A9A3A0] mb-1.5"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A9A3A0]" />
                <input
                  id="reg-confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-xl border border-[#353139] bg-[#101014] pl-10 pr-11 py-3 text-sm text-[#FFF8F2] placeholder:text-[#6E6866] focus:border-[#FF6500] focus:outline-none focus:ring-2 focus:ring-[#FF6500]/25 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#A9A3A0] hover:text-[#FFF8F2] cursor-pointer"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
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
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-[#353139] pt-5 text-center text-sm text-[#A9A3A0]">
            Already have an account?{' '}
            <button
              type="button"
              onClick={onNavigateLogin}
              className="font-semibold text-[#FF7900] hover:text-[#FF6500] transition-colors cursor-pointer"
            >
              Sign in
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
