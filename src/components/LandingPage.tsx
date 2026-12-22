import { useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Eye,
  FlaskConical,
  KeyRound,
  Lock,
  LockKeyhole,
  Menu,
  SearchCheck,
  Shield,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import type { AppRoutePath } from '../utils/router';
import { LegalModal } from './LegalModal';

interface LandingPageProps {
  isAuthenticated: boolean;
  onNavigate: (route: AppRoutePath) => void;
}

export function LandingPage({ isAuthenticated, onNavigate }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalKind, setLegalKind] = useState<'privacy' | 'terms' | null>(null);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div id="home" className="min-h-screen bg-[#080D19] text-[#EEF4FC]">
      {/* Sticky Public Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#1F314D]/80 bg-[#080D19]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          {/* Brand zone */}
          <button
            type="button"
            onClick={() => scrollToSection('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3987FF]/15 text-[#19D7E7]">
              <Shield className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-[#EEF4FC]">
              SentinelKey AI
            </span>
          </button>

          {/* Desktop smooth-scroll nav */}
          <nav className="hidden items-center gap-6 text-sm font-medium text-[#8EA3C0] lg:flex" aria-label="Landing navigation">
            <button
              type="button"
              onClick={() => scrollToSection('home')}
              className="whitespace-nowrap transition-colors hover:text-[#EEF4FC]"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="whitespace-nowrap transition-colors hover:text-[#EEF4FC]"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="whitespace-nowrap transition-colors hover:text-[#EEF4FC]"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('privacy')}
              className="whitespace-nowrap transition-colors hover:text-[#EEF4FC]"
            >
              Privacy &amp; Security
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="whitespace-nowrap transition-colors hover:text-[#EEF4FC]"
            >
              About
            </button>
          </nav>

          {/* Auth Actions */}
          <div className="hidden items-center gap-3 lg:flex shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => onNavigate('/app')}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#3987FF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2E78EE] whitespace-nowrap"
              >
                Open Dashboard
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="min-h-[38px] rounded-lg px-3.5 py-2 text-xs font-medium text-[#EEF4FC] transition-colors hover:bg-[#142238] whitespace-nowrap"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/register')}
                  className="min-h-[38px] rounded-lg bg-[#3987FF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2E78EE] whitespace-nowrap"
                >
                  Get Started
                </button>
              </>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#1F314D] text-[#EEF4FC] lg:hidden"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-[#1F314D] bg-[#101A2B] px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-1 text-sm font-medium text-[#EEF4FC]">
              {[
                { label: 'Home', id: 'home' },
                { label: 'Features', id: 'features' },
                { label: 'How It Works', id: 'how-it-works' },
                { label: 'Privacy & Security', id: 'privacy' },
                { label: 'About', id: 'about' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="min-h-[42px] rounded-lg px-3 text-left text-[#8EA3C0] hover:bg-[#142238] hover:text-[#EEF4FC]"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="mt-4 flex flex-col gap-2 border-t border-[#1F314D] pt-4">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate('/app');
                  }}
                  className="min-h-[44px] rounded-lg bg-[#3987FF] px-4 text-sm font-semibold text-white"
                >
                  Open Dashboard
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('/login');
                    }}
                    className="min-h-[44px] rounded-lg border border-[#2B4266] px-4 text-sm font-medium text-[#EEF4FC]"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('/register');
                    }}
                    className="min-h-[44px] rounded-lg bg-[#3987FF] px-4 text-sm font-semibold text-white"
                  >
                    Get Started
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#1F314D]/60">
        {/* Subtle restrained ambient lighting */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-[#3987FF]/12 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-24 right-0 h-[320px] w-[380px] rounded-full bg-[#865CFF]/10 blur-[110px]"
        />

        <div className="relative mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <h1 className="font-display text-[clamp(2.25rem,4.5vw,3.65rem)] font-bold leading-[1.08] tracking-tight text-[#EEF4FC]">
              Your Digital Identity.{' '}
              <span className="bg-gradient-to-r from-[#19D7E7] via-[#3987FF] to-[#865CFF] bg-clip-text text-transparent">
                Intelligently Protected.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#8EA3C0] sm:text-lg">
              Discover vulnerabilities, strengthen your accounts, and take control of your digital security with intelligent, privacy-first protection.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate(isAuthenticated ? '/app' : '/register')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#3987FF] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2E78EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
              >
                {isAuthenticated ? 'Go to My Dashboard' : 'Secure My Digital Life'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/demo')}
                className="inline-flex min-h-[48px] items-center rounded-lg border border-[#2B4266] bg-[#101A2B]/80 px-5 py-3 text-sm font-medium text-[#19D7E7] transition-colors hover:border-[#19D7E7]/60 hover:bg-[#142238] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19D7E7]"
              >
                Try Interactive Demo
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="inline-flex min-h-[48px] items-center rounded-lg border border-[#1F314D] bg-transparent px-5 py-3 text-sm font-medium text-[#8EA3C0] transition-colors hover:border-[#2B4266] hover:text-[#EEF4FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
              >
                Explore Features
              </button>
            </div>

            <p className="mt-5 text-xs text-[#8EA3C0]">
              Local zxcvbn-ts password checks · Opt-in k-anonymity breach screening · User-controlled data
            </p>
          </div>

          {/* Illustrative animated Digital Identity Visualization */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-[520px] rounded-2xl border border-[#1F314D] bg-[#101A2B]/85 p-6 backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs text-[#8EA3C0]">
                <span className="font-medium text-[#EEF4FC]">Illustrative Identity Protection Preview</span>
                <span>Sample Model</span>
              </div>

              <div className="relative mt-4 flex items-center justify-center py-2">
                <svg
                  viewBox="0 0 420 300"
                  className="h-auto w-full max-w-[420px]"
                  role="img"
                  aria-label="Illustrative diagram showing a central shield connected to password analysis, breach screening, MFA posture, and AI guidance nodes"
                >
                  <defs>
                    <radialGradient id="skGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#19D7E7" stopOpacity="0.28" />
                      <stop offset="60%" stopColor="#3987FF" stopOpacity="0.08" />
                      <stop offset="100%" stopColor="#080D19" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id="skShieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#19D7E7" />
                      <stop offset="55%" stopColor="#3987FF" />
                      <stop offset="100%" stopColor="#865CFF" />
                    </linearGradient>
                  </defs>

                  <circle cx="210" cy="150" r="128" fill="url(#skGlow)" />
                  <circle
                    cx="210"
                    cy="150"
                    r="112"
                    fill="none"
                    stroke="#1F314D"
                    strokeWidth="1"
                    strokeDasharray="5 7"
                  />
                  <circle
                    cx="210"
                    cy="150"
                    r="78"
                    fill="none"
                    stroke="#2B4266"
                    strokeWidth="1"
                  />

                  {/* Interconnecting node lines */}
                  <line x1="210" y1="150" x2="72" y2="78" stroke="#3987FF" strokeOpacity="0.45" strokeWidth="1.2" />
                  <line x1="210" y1="150" x2="348" y2="78" stroke="#19D7E7" strokeOpacity="0.45" strokeWidth="1.2" />
                  <line x1="210" y1="150" x2="72" y2="222" stroke="#865CFF" strokeOpacity="0.45" strokeWidth="1.2" />
                  <line x1="210" y1="150" x2="348" y2="222" stroke="#32D583" strokeOpacity="0.45" strokeWidth="1.2" />

                  {/* Central Shield */}
                  <path
                    d="M210 92 L254 110 V148 C254 180 235 202 210 214 C185 202 166 180 166 148 V110 Z"
                    fill="#142238"
                    stroke="url(#skShieldGrad)"
                    strokeWidth="2.5"
                  />
                  <path
                    d="M196 150 L206 160 L226 138"
                    fill="none"
                    stroke="#32D583"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Corner Nodes */}
                  <g>
                    <circle cx="72" cy="78" r="14" fill="#142238" stroke="#3987FF" strokeWidth="1.5" />
                    <circle cx="72" cy="78" r="4" fill="#3987FF" />
                    <text x="72" y="54" textAnchor="middle" fill="#EEF4FC" fontSize="11" fontFamily="DM Sans, sans-serif">
                      Local Analysis
                    </text>
                  </g>
                  <g>
                    <circle cx="348" cy="78" r="14" fill="#142238" stroke="#19D7E7" strokeWidth="1.5" />
                    <circle cx="348" cy="78" r="4" fill="#19D7E7" />
                    <text x="348" y="54" textAnchor="middle" fill="#EEF4FC" fontSize="11" fontFamily="DM Sans, sans-serif">
                      k-Anonymity
                    </text>
                  </g>
                  <g>
                    <circle cx="72" cy="222" r="14" fill="#142238" stroke="#865CFF" strokeWidth="1.5" />
                    <circle cx="72" cy="222" r="4" fill="#865CFF" />
                    <text x="72" y="252" textAnchor="middle" fill="#EEF4FC" fontSize="11" fontFamily="DM Sans, sans-serif">
                      AI Copilot
                    </text>
                  </g>
                  <g>
                    <circle cx="348" cy="222" r="14" fill="#142238" stroke="#32D583" strokeWidth="1.5" />
                    <circle cx="348" cy="222" r="4" fill="#32D583" />
                    <text x="348" y="252" textAnchor="middle" fill="#EEF4FC" fontSize="11" fontFamily="DM Sans, sans-serif">
                      MFA &amp; Risk Lab
                    </text>
                  </g>
                </svg>
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-[#1F314D] pt-4 text-center">
                <div>
                  <p className="font-mono text-sm font-semibold text-[#EEF4FC] tabular-nums">5 chars</p>
                  <p className="mt-0.5 text-[11px] text-[#8EA3C0]">Max breach prefix sent</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-semibold text-[#EEF4FC] tabular-nums">0</p>
                  <p className="mt-0.5 text-[11px] text-[#8EA3C0]">Raw passwords stored</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-semibold text-[#EEF4FC] tabular-nums">UID-only</p>
                  <p className="mt-0.5 text-[11px] text-[#8EA3C0]">Private account scope</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Privacy Principles */}
      <section className="border-b border-[#1F314D]/60 bg-[#101A2B]/60 py-14">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Privacy First',
                desc: 'Passwords are analyzed locally inside your browser memory and never stored in a database.',
              },
              {
                title: 'Intelligent Protection',
                desc: 'AI explains security weaknesses and prioritizes practical steps based on account importance.',
              },
              {
                title: 'Security Awareness',
                desc: 'Understand how reuse, missing MFA, and breaches combine before they turn into incidents.',
              },
              {
                title: 'You Stay in Control',
                desc: 'Review, export, or permanently delete your stored account metadata at any time.',
              },
            ].map((item) => (
              <div key={item.title}>
                <h2 className="text-sm font-semibold text-[#EEF4FC]">{item.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-[#8EA3C0]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Asymmetric Bento Grid */}
      <section id="features" className="scroll-mt-20 py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#EEF4FC]">
              Security tools built to work together
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#8EA3C0] sm:text-base">
              Move beyond single-line password meters with deterministic scoring, opt-in breach checks, simulations, and explainable recommendations.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
            {/* Marquee Card 1 */}
            <article className="flex flex-col justify-between rounded-xl border border-[#1F314D] bg-[#142238] p-6 transition-colors hover:border-[#2B4266] lg:col-span-7">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#3987FF]/15 text-[#19D7E7]">
                  <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#EEF4FC]">Smart Password Analyzer</h3>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#8EA3C0]">
                  Client-side <span className="font-mono text-[#EEF4FC]">zxcvbn-ts</span> evaluation catches common words, keyboard walks, predictable sequences, repeats, dates, and substitutions—supporting Unicode and multi-word passphrases using modern NIST and OWASP guidance.
                </p>
              </div>
              <p className="mt-5 border-t border-[#1F314D] pt-4 text-xs text-[#8EA3C0]">
                100% in-browser evaluation · Five clear strength levels
              </p>
            </article>

            {/* Card 2 */}
            <article className="flex flex-col justify-between rounded-xl border border-[#1F314D] bg-[#142238] p-6 transition-colors hover:border-[#2B4266] lg:col-span-5">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#19D7E7]/15 text-[#19D7E7]">
                  <SearchCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#EEF4FC]">Breached Password Detection</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#8EA3C0]">
                  Explicitly opt in to screen passwords against Have I Been Pwned using k-anonymity range search—sending only the first 5 characters of a local SHA-1 hash.
                </p>
              </div>
              <p className="mt-5 border-t border-[#1F314D] pt-4 text-xs text-[#8EA3C0]">
                Local suffix matching · Opt-in only
              </p>
            </article>

            {/* Card 3 */}
            <article className="flex flex-col justify-between rounded-xl border border-[#1F314D] bg-[#142238] p-6 transition-colors hover:border-[#2B4266] lg:col-span-4">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#32D583]/15 text-[#32D583]">
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#EEF4FC]">Secure Password Generator</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#8EA3C0]">
                  Generate cryptographically random passwords or multi-word passphrases using Web Crypto randomness with instant strength feedback and one-click copy.
                </p>
              </div>
            </article>

            {/* Card 4 */}
            <article className="flex flex-col justify-between rounded-xl border border-[#1F314D] bg-[#142238] p-6 transition-colors hover:border-[#2B4266] lg:col-span-4">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F5B942]/15 text-[#F5B942]">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#EEF4FC]">Account Security Intelligence</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#8EA3C0]">
                  Track non-sensitive account metadata—MFA status, reuse, recovery reviews, and criticality—scored by a transparent deterministic risk engine.
                </p>
              </div>
            </article>

            {/* Card 5 */}
            <article className="flex flex-col justify-between rounded-xl border border-[#1F314D] bg-[#142238] p-6 transition-colors hover:border-[#2B4266] lg:col-span-4">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#3987FF]/15 text-[#3987FF]">
                  <FlaskConical className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#EEF4FC]">Interactive Risk Lab</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#8EA3C0]">
                  Toggle hypothetical conditions like disabled MFA or password reuse to watch protection scores shift live inside a safe sandbox.
                </p>
              </div>
            </article>

            {/* Marquee Card 6 */}
            <article className="flex flex-col justify-between gap-4 rounded-xl border border-[#1F314D] bg-[#142238] p-6 transition-colors hover:border-[#2B4266] md:flex-row md:items-center lg:col-span-12">
              <div className="max-w-2xl">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#865CFF]/15 text-[#865CFF]">
                  <Bot className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#EEF4FC]">AI Security Copilot</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#8EA3C0]">
                  Translates your anonymized risk snapshot into plain-language summaries and top three priority actions through a protected backend Gemini proxy—with an inspectable payload preview and honest Local Advisor fallback.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(isAuthenticated ? '/app/copilot' : '/register')}
                className="inline-flex min-h-[42px] shrink-0 items-center gap-2 self-start rounded-lg border border-[#2B4266] px-4 py-2 text-xs font-semibold text-[#EEF4FC] transition-colors hover:bg-[#182A45] md:self-center whitespace-nowrap"
              >
                Try Copilot
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </article>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="scroll-mt-20 border-y border-[#1F314D]/60 bg-[#101A2B]/55 py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#EEF4FC]">
              How it works
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#8EA3C0] sm:text-base">
              Four straightforward steps from sign-up to measurable hygiene improvements.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Create your account',
                desc: 'Register with email verification or Google Sign-In to isolate your personal security workspace.',
              },
              {
                step: '02',
                title: 'Evaluate your posture',
                desc: 'Test sample or chosen passwords locally and record non-sensitive account protection settings.',
              },
              {
                step: '03',
                title: 'Review clear insights',
                desc: 'See deterministic risk scores and ask the AI Security Copilot to explain priorities in plain language.',
              },
              {
                step: '04',
                title: 'Strengthen protection',
                desc: 'Follow prioritized steps—unique passphrases, MFA, recovery reviews—and watch your score improve.',
              },
            ].map((item) => (
              <div key={item.step} className="border-t border-[#2B4266] pt-5">
                <span className="font-mono text-xs font-medium text-[#19D7E7]">{item.step}</span>
                <h3 className="mt-2 text-base font-semibold text-[#EEF4FC]">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#8EA3C0]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy Architecture */}
      <section id="privacy" className="scroll-mt-20 py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#EEF4FC]">
                Built around a strict privacy boundary
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#8EA3C0]">
                Your SentinelKey AI sign-in credentials are strictly separated from any password you analyze. Login accounts are managed solely by Firebase Authentication—never custom password tables.
              </p>
              <div className="mt-6 rounded-xl border border-[#1F314D] bg-[#101A2B] p-5 text-xs leading-relaxed text-[#8EA3C0]">
                <p className="font-semibold text-[#EEF4FC]">Honest scope disclosure</p>
                <p className="mt-1.5">
                  SentinelKey AI evaluates only the metadata and sample entries you choose to provide. It cannot access external accounts, and no security tool can promise 100% immunity from attacks.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {[
                {
                  icon: Lock,
                  title: 'Local password analysis',
                  desc: 'Strength scoring executes purely in browser memory with zero network calls required.',
                },
                {
                  icon: SearchCheck,
                  title: 'Privacy-preserving breach checks',
                  desc: 'Only the first 5 SHA-1 characters leave your device during opt-in range lookups.',
                },
                {
                  icon: Eye,
                  title: 'Zero passwords sent to AI',
                  desc: 'Copilot receives anonymized labels (Account 1, category, score)—inspectable before sending.',
                },
                {
                  icon: ShieldCheck,
                  title: 'User-isolated cloud data',
                  desc: 'Firestore rules enforce owner-only access with strict field validation and full account deletion.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-[#1F314D] bg-[#142238] p-5"
                  >
                    <Icon className="h-5 w-5 text-[#32D583]" aria-hidden="true" />
                    <h3 className="mt-3 text-sm font-semibold text-[#EEF4FC]">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#8EA3C0]">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* About & Final CTA */}
      <section id="about" className="scroll-mt-20 border-t border-[#1F314D]/60 bg-[#101A2B]/60 py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#2B4266] bg-[#142238] px-6 py-12 text-center sm:px-12">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#EEF4FC]">
              Your Security Journey Starts Here.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#8EA3C0] sm:text-base">
              Take the first step toward stronger digital protection with transparent risk analysis and practical recommendations.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(isAuthenticated ? '/app' : '/register')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#3987FF] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2E78EE]"
              >
                {isAuthenticated ? 'Open My Dashboard' : 'Create Your Free Account'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/demo')}
                className="inline-flex min-h-[48px] items-center rounded-lg border border-[#19D7E7]/45 bg-[#19D7E7]/10 px-5 py-3 text-sm font-medium text-[#19D7E7] transition-colors hover:bg-[#19D7E7]/20"
              >
                Try Interactive Demo
              </button>
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="inline-flex min-h-[48px] items-center rounded-lg border border-[#2B4266] px-6 py-3 text-sm font-medium text-[#EEF4FC] transition-colors hover:bg-[#182A45]"
                >
                  Sign In
                </button>
              )}
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[#8EA3C0]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#32D583]" aria-hidden="true" />
                No credit card required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#32D583]" aria-hidden="true" />
                Synthetic demo presets included
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#32D583]" aria-hidden="true" />
                Delete your data anytime
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#1F314D] bg-[#080D19] py-12">
        <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div>
            <div className="flex items-center gap-2">
              <Shield className="h-4.5 w-4.5 text-[#19D7E7]" aria-hidden="true" />
              <span className="font-display text-base font-bold text-[#EEF4FC]">SentinelKey AI</span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#8EA3C0]">
              Privacy-first password and account security assistant built to make modern digital hygiene understandable and actionable.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#EEF4FC]">Product</p>
            <ul className="mt-3 space-y-2 text-xs text-[#8EA3C0]">
              <li>
                <button type="button" onClick={() => scrollToSection('features')} className="hover:text-[#EEF4FC]">
                  Features
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollToSection('how-it-works')} className="hover:text-[#EEF4FC]">
                  How It Works
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollToSection('privacy')} className="hover:text-[#EEF4FC]">
                  Security Architecture
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#EEF4FC]">Legal &amp; Privacy</p>
            <ul className="mt-3 space-y-2 text-xs text-[#8EA3C0]">
              <li>
                <button type="button" onClick={() => setLegalKind('privacy')} className="hover:text-[#EEF4FC]">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setLegalKind('terms')} className="hover:text-[#EEF4FC]">
                  Terms of Use
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollToSection('privacy')} className="hover:text-[#EEF4FC]">
                  Security Information
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#EEF4FC]">Contact Team Aurora</p>
            <p className="mt-3 text-xs leading-relaxed text-[#8EA3C0]">
              Damsara Welivita<br />
              <a
                href="tel:0766058651"
                className="font-mono text-[#EEF4FC] tabular-nums transition-colors hover:text-[#19D7E7]"
              >
                0766058651
              </a>
            </p>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-[1240px] flex-col items-center justify-between gap-2 border-t border-[#1F314D] px-4 pt-6 text-xs text-[#8EA3C0] sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} SentinelKey AI. Proof-of-concept application.</p>
          <p>Your Digital Identity. Intelligently Protected.</p>
        </div>
      </footer>

      <LegalModal kind={legalKind} onClose={() => setLegalKind(null)} />
    </div>
  );
}
