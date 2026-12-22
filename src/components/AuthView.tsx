import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  mapAuthError,
  registerWithEmail,
  requestPasswordReset,
  resendVerificationEmail,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
} from '../firebase';
import type { AppRoutePath } from '../utils/router';
import { LegalModal } from './LegalModal';

interface AuthViewProps {
  mode: 'login' | 'register' | 'forgot-password' | 'verify-email';
  currentUser: User | null;
  onNavigate: (route: AppRoutePath) => void;
  onVerified: () => Promise<void>;
  onToast: (title: string, description?: string, tone?: 'success' | 'info' | 'warning') => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthView({
  mode,
  currentUser,
  onNavigate,
  onVerified,
  onToast,
}: AuthViewProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [legalKind, setLegalKind] = useState<'privacy' | 'terms' | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Clear alerts whenever auth route changes
  useEffect(() => {
    setErrorMsg('');
    setSuccessMsg('');
  }, [mode]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleGoogleAuth = async () => {
    if (submitting || googleBusy) return;
    setErrorMsg('');
    setGoogleBusy(true);
    try {
      await signInWithGoogle();
      onToast('Welcome to SentinelKey AI', 'Signed in securely with Google.', 'success');
      onNavigate('/app');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg('');
    setSuccessMsg('');

    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await signInWithEmail(email, password);
      if (!user.emailVerified) {
        onNavigate('/verify-email');
      } else {
        onToast('Welcome back', 'Loaded your personal security dashboard.', 'success');
        onNavigate('/app');
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg('');
    setSuccessMsg('');

    const cleanName = fullName.trim();
    if (cleanName.length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg('Please agree to the Terms of Use and Privacy Policy to continue.');
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmail(cleanName, email, password);
      setSuccessMsg('Account created. We sent a verification link to your email address.');
      onNavigate('/verify-email');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg('');
    setSuccessMsg('');

    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSuccessMsg(
        'If an account is associated with that email address, a password reset link has been sent. Please check your inbox and spam folder.'
      );
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
      if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') {
        // Privacy-preserving: avoid confirming whether an email address is registered
        setSuccessMsg(
          'If an account is associated with that email address, a password reset link has been sent. Please check your inbox and spam folder.'
        );
      } else {
        setErrorMsg(mapAuthError(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!currentUser || resendCooldown > 0 || submitting) return;
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      await resendVerificationEmail(currentUser);
      setResendCooldown(45);
      setSuccessMsg('Verification email sent. Please check your inbox.');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckVerified = async () => {
    if (!currentUser || submitting) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      await onVerified();
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D19] text-[#EEF4FC] lg:grid lg:grid-cols-12">
      {/* Left Form Column */}
      <div className="flex min-h-screen flex-col justify-between px-4 py-8 sm:px-8 lg:col-span-6 lg:px-14">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3987FF]/15 text-[#19D7E7]">
              <Shield className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-[#EEF4FC]">
              SentinelKey AI
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8EA3C0] transition-colors hover:text-[#EEF4FC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Home
          </button>
        </div>

        <main className="mx-auto my-10 w-full max-w-md">
          {mode === 'login' && (
            <div className="sk-view-enter">
              <h1 className="font-display text-2xl font-bold text-[#EEF4FC] sm:text-3xl">
                Sign in to your account
              </h1>
              <p className="mt-2 text-sm text-[#8EA3C0]">
                Access your personal security posture, saved metadata, and recommendations.
              </p>

              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="login-email" className="block text-xs font-medium text-[#8EA3C0]">
                    Email address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 min-h-[46px] w-full rounded-lg border border-[#2B4266] bg-[#101A2B] px-3.5 py-2.5 text-sm text-[#EEF4FC] placeholder:text-[#8EA3C0]/60 focus:border-[#3987FF] focus:outline-none focus:ring-2 focus:ring-[#3987FF]/30"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-password" className="block text-xs font-medium text-[#8EA3C0]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => onNavigate('/forgot-password')}
                      className="text-xs font-medium text-[#19D7E7] hover:text-[#EEF4FC]"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="min-h-[46px] w-full rounded-lg border border-[#2B4266] bg-[#101A2B] py-2.5 pr-11 pl-3.5 text-sm text-[#EEF4FC] placeholder:text-[#8EA3C0]/60 focus:border-[#3987FF] focus:outline-none focus:ring-2 focus:ring-[#3987FF]/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-2 flex items-center px-2 text-[#8EA3C0] hover:text-[#EEF4FC]"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <p role="alert" className="rounded-lg border border-[#F15B72]/40 bg-[#F15B72]/10 px-3.5 py-2.5 text-xs text-[#F15B72]">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || googleBusy}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#3987FF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2E78EE] disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {submitting ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <div className="my-5 flex items-center gap-3 text-xs text-[#8EA3C0]">
                <div className="h-px flex-1 bg-[#1F314D]" />
                <span>or</span>
                <div className="h-px flex-1 bg-[#1F314D]" />
              </div>

              <button
                type="button"
                disabled={submitting || googleBusy}
                onClick={handleGoogleAuth}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-lg border border-[#2B4266] bg-[#142238] px-4 py-2.5 text-sm font-medium text-[#EEF4FC] transition-colors hover:bg-[#182A45] disabled:opacity-50"
              >
                {googleBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-4 w-4 text-[#19D7E7]" aria-hidden="true" />
                )}
                Continue with Google
              </button>

              <p className="mt-6 text-center text-xs text-[#8EA3C0]">
                New to SentinelKey AI?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('/register')}
                  className="font-semibold text-[#19D7E7] hover:text-[#EEF4FC]"
                >
                  Create an account
                </button>
              </p>
            </div>
          )}

          {mode === 'register' && (
            <div className="sk-view-enter">
              <h1 className="font-display text-2xl font-bold text-[#EEF4FC] sm:text-3xl">
                Create your account
              </h1>
              <p className="mt-2 text-sm text-[#8EA3C0]">
                Get a private dashboard to analyze password resilience and track account hygiene.
              </p>

              <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-medium text-[#8EA3C0]">
                    Full name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    maxLength={80}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#2B4266] bg-[#101A2B] px-3.5 py-2.5 text-sm text-[#EEF4FC] placeholder:text-[#8EA3C0]/60 focus:border-[#3987FF] focus:outline-none focus:ring-2 focus:ring-[#3987FF]/30"
                  />
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-xs font-medium text-[#8EA3C0]">
                    Email address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#2B4266] bg-[#101A2B] px-3.5 py-2.5 text-sm text-[#EEF4FC] placeholder:text-[#8EA3C0]/60 focus:border-[#3987FF] focus:outline-none focus:ring-2 focus:ring-[#3987FF]/30"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-password" className="block text-xs font-medium text-[#8EA3C0]">
                      Password (8+ chars)
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create password"
                        className="min-h-[44px] w-full rounded-lg border border-[#2B4266] bg-[#101A2B] py-2.5 pr-10 pl-3 text-sm text-[#EEF4FC] placeholder:text-[#8EA3C0]/60 focus:border-[#3987FF] focus:outline-none focus:ring-2 focus:ring-[#3987FF]/30"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-2 flex items-center px-1.5 text-[#8EA3C0] hover:text-[#EEF4FC]"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#8EA3C0]">
                      Confirm password
                    </label>
                    <input
                      id="reg-confirm"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#2B4266] bg-[#101A2B] px-3 py-2.5 text-sm text-[#EEF4FC] placeholder:text-[#8EA3C0]/60 focus:border-[#3987FF] focus:outline-none focus:ring-2 focus:ring-[#3987FF]/30"
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#8EA3C0]">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#2B4266] bg-[#101A2B] accent-[#3987FF]"
                  />
                  <span className="leading-relaxed">
                    I agree to the{' '}
                    <button
                      type="button"
                      onClick={() => setLegalKind('terms')}
                      className="text-[#19D7E7] underline-offset-2 hover:underline"
                    >
                      Terms of Use
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => setLegalKind('privacy')}
                      className="text-[#19D7E7] underline-offset-2 hover:underline"
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                </label>

                {errorMsg && (
                  <p role="alert" className="rounded-lg border border-[#F15B72]/40 bg-[#F15B72]/10 px-3.5 py-2.5 text-xs text-[#F15B72]">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || googleBusy}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#3987FF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2E78EE] disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {submitting ? 'Creating account...' : 'Create Account'}
                </button>
              </form>

              <div className="my-5 flex items-center gap-3 text-xs text-[#8EA3C0]">
                <div className="h-px flex-1 bg-[#1F314D]" />
                <span>or</span>
                <div className="h-px flex-1 bg-[#1F314D]" />
              </div>

              <button
                type="button"
                disabled={submitting || googleBusy}
                onClick={handleGoogleAuth}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-lg border border-[#2B4266] bg-[#142238] px-4 py-2.5 text-sm font-medium text-[#EEF4FC] transition-colors hover:bg-[#182A45] disabled:opacity-50"
              >
                {googleBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-4 w-4 text-[#19D7E7]" aria-hidden="true" />
                )}
                Sign up with Google
              </button>

              <p className="mt-6 text-center text-xs text-[#8EA3C0]">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="font-semibold text-[#19D7E7] hover:text-[#EEF4FC]"
                >
                  Sign in
                </button>
              </p>
            </div>
          )}

          {mode === 'forgot-password' && (
            <div className="sk-view-enter">
              <h1 className="font-display text-2xl font-bold text-[#EEF4FC] sm:text-3xl">
                Reset your password
              </h1>
              <p className="mt-2 text-sm text-[#8EA3C0]">
                Enter your email address and we will send a password reset link if an account exists.
              </p>

              <form onSubmit={handleResetSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-medium text-[#8EA3C0]">
                    Email address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 min-h-[46px] w-full rounded-lg border border-[#2B4266] bg-[#101A2B] px-3.5 py-2.5 text-sm text-[#EEF4FC] placeholder:text-[#8EA3C0]/60 focus:border-[#3987FF] focus:outline-none focus:ring-2 focus:ring-[#3987FF]/30"
                  />
                </div>

                {errorMsg && (
                  <p role="alert" className="rounded-lg border border-[#F15B72]/40 bg-[#F15B72]/10 px-3.5 py-2.5 text-xs text-[#F15B72]">
                    {errorMsg}
                  </p>
                )}

                {successMsg && (
                  <p role="status" className="rounded-lg border border-[#32D583]/40 bg-[#32D583]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#32D583]">
                    {successMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#3987FF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2E78EE] disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {submitting ? 'Sending link...' : 'Send Reset Link'}
                </button>
              </form>

              <p className="mt-6 text-center text-xs text-[#8EA3C0]">
                Remembered your password?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="font-semibold text-[#19D7E7] hover:text-[#EEF4FC]"
                >
                  Return to Sign In
                </button>
              </p>
            </div>
          )}

          {mode === 'verify-email' && (
            <div className="sk-view-enter">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#19D7E7]/15 text-[#19D7E7]">
                <MailCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="mt-4 font-display text-2xl font-bold text-[#EEF4FC]">
                Verify your email address
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#8EA3C0]">
                We sent a verification link to{' '}
                <span className="font-medium text-[#EEF4FC]">
                  {currentUser?.email || 'your email address'}
                </span>
                . Please verify your inbox to unlock your private Firestore dashboard.
              </p>

              {errorMsg && (
                <p role="alert" className="mt-4 rounded-lg border border-[#F15B72]/40 bg-[#F15B72]/10 px-3.5 py-2.5 text-xs text-[#F15B72]">
                  {errorMsg}
                </p>
              )}

              {successMsg && (
                <p role="status" className="mt-4 rounded-lg border border-[#32D583]/40 bg-[#32D583]/10 px-3.5 py-2.5 text-xs text-[#32D583]">
                  {successMsg}
                </p>
              )}

              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleCheckVerified}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#3987FF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2E78EE] disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  I&apos;ve Verified — Continue to Dashboard
                </button>

                <button
                  type="button"
                  disabled={submitting || resendCooldown > 0}
                  onClick={handleResendVerification}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[#2B4266] px-4 py-2 text-sm font-medium text-[#EEF4FC] hover:bg-[#142238] disabled:opacity-50"
                >
                  {resendCooldown > 0
                    ? `Resend email in ${resendCooldown}s`
                    : 'Resend Verification Email'}
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await signOutUser();
                    onNavigate('/login');
                  }}
                  className="w-full py-2 text-xs font-medium text-[#8EA3C0] hover:text-[#EEF4FC]"
                >
                  Sign out and use a different account
                </button>
              </div>
            </div>
          )}
        </main>

        <div className="flex flex-col gap-2 text-xs text-[#8EA3C0] sm:flex-row sm:items-center sm:justify-between">
          <p>SentinelKey AI sign-in credentials are handled strictly by Firebase Authentication.</p>
          <button
            type="button"
            onClick={() => onNavigate('/demo')}
            className="shrink-0 font-medium text-[#19D7E7] hover:text-[#EEF4FC] text-left sm:text-right"
          >
            Explore Judge Demo (No Sign-Up)
          </button>
        </div>
      </div>

      {/* Right Split Brand / Benefits Panel */}
      <aside className="hidden flex-col justify-between border-l border-[#1F314D] bg-[#101A2B] p-12 lg:col-span-6 lg:flex">
        <div>
          <p className="text-xs font-medium text-[#19D7E7]">Privacy-first security workspace</p>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-[#EEF4FC]">
            Your Digital Identity. Intelligently Protected.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#8EA3C0]">
            Bring password strength checks, opt-in breach screening, account risk scoring, and prioritized AI guidance into one personal command center.
          </p>
        </div>

        <ul className="space-y-4 text-sm text-[#EEF4FC]">
          {[
            'Analyze passwords locally inside browser memory—never stored or logged.',
            'Track non-sensitive account metadata isolated strictly to your Firebase UID.',
            'Inspect every anonymized JSON payload before it reaches the AI advisor.',
            'Export or permanently delete your account and stored data anytime.',
          ].map((item) => (
            <li key={item} className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#32D583]" aria-hidden="true" />
              <span className="leading-relaxed text-[#EEF4FC]/90">{item}</span>
            </li>
          ))}
        </ul>

        <div className="rounded-xl border border-[#1F314D] bg-[#142238] p-5 text-xs leading-relaxed text-[#8EA3C0]">
          <p className="font-semibold text-[#EEF4FC]">Clear separation of credentials</p>
          <p className="mt-1">
            Never enter real third-party banking or email passwords into the account inventory—record only non-sensitive metadata and generic aliases.
          </p>
        </div>
      </aside>

      <LegalModal kind={legalKind} onClose={() => setLegalKind(null)} />
    </div>
  );
}
