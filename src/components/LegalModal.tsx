import { useEffect } from 'react';
import { X } from 'lucide-react';

interface LegalModalProps {
  kind: 'privacy' | 'terms' | null;
  onClose: () => void;
}

export function LegalModal({ kind, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!kind) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [kind, onClose]);

  if (!kind) return null;

  const isPrivacy = kind === 'privacy';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D19]/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#2B4266] bg-[#142238] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1F314D] pb-4">
          <h2 id="legal-modal-title" className="text-lg font-semibold text-[#EEF4FC]">
            {isPrivacy ? 'Privacy Policy (Proof of Concept)' : 'Terms of Use (Proof of Concept)'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#8EA3C0] hover:bg-[#1F314D] hover:text-[#EEF4FC]"
            aria-label="Close modal"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs leading-relaxed text-[#8EA3C0]">
          {isPrivacy ? (
            <>
              <p>
                <strong className="font-medium text-[#EEF4FC]">1. Local Password Evaluation:</strong>{' '}
                Any password or passphrase entered into the Smart Password Analyzer is evaluated strictly inside your browser memory. SentinelKey AI never saves, logs, or sends analyzed passwords to Firestore, server logs, or generative AI models.
              </p>
              <p>
                <strong className="font-medium text-[#EEF4FC]">2. Optional Breach Screening:</strong>{' '}
                Have I Been Pwned checks run only when you explicitly opt in. Your browser generates a SHA-1 digest locally and transmits only the first 5 hexadecimal characters via the k-anonymity range API.
              </p>
              <p>
                <strong className="font-medium text-[#EEF4FC]">3. Authentication vs. Analyzed Passwords:</strong>{' '}
                Your SentinelKey AI account credentials are handled exclusively by Firebase Authentication. Passwords you test in the analyzer are completely separate and never stored.
              </p>
              <p>
                <strong className="font-medium text-[#EEF4FC]">4. Account Metadata &amp; Control:</strong>{' '}
                When signed in, only non-sensitive metadata (display name, onboarding state, generic account aliases, categories, MFA toggles, non-sensitive breach check status labels, and activity summaries) is stored in your private owner-scoped Firestore workspace. You can export or permanently delete your data and account inside Settings at any time. Account deletion iterates through all pages of your saved subcollections before deleting your profile and authentication record; if interrupted, you can safely retry.
              </p>
              <p>
                <strong className="font-medium text-[#EEF4FC]">5. AI Advisory Boundary:</strong>{' '}
                Live requests to the AI Security Copilot require a verified sign-in token and send only allowlisted anonymized posture fields (generic labels such as &ldquo;Account 1&rdquo;, categories, status enums, and numeric scores). Predefined prompts are permitted by default; custom free-text questions require your explicit consent before leaving your browser. While best-effort automated redaction flags recognizable secrets, emails, tokens, and hashes, it cannot guarantee catching every sensitive string. Requests set <span className="font-mono text-[#EEF4FC]">store: false</span> where supported by the SDK, and you can switch to Local Advisor Only mode at any time to keep all advice inside your browser.
              </p>
              <p>
                <strong className="font-medium text-[#EEF4FC]">6. Demonstration Mode:</strong>{' '}
                The public <span className="font-mono text-[#EEF4FC]">/demo</span> workspace uses strictly synthetic in-memory data, makes no Firestore writes, and runs Copilot recommendations in Local Advisor mode only.
              </p>
            </>
          ) : (
            <>
              <p>
                <strong className="font-medium text-[#EEF4FC]">1. Educational &amp; Advisory Scope:</strong>{' '}
                SentinelKey AI is a cybersecurity proof-of-concept tool built to help users evaluate password hygiene and self-reported account settings. It does not guarantee protection against compromise, unauthorized access, or data breaches.
              </p>
              <p>
                <strong className="font-medium text-[#EEF4FC]">2. No Third-Party Inspection:</strong>{' '}
                Protection Scores reflect only user-provided information and clearly labeled synthetic demonstration scenarios. SentinelKey AI cannot connect to or inspect external third-party accounts.
              </p>
              <p>
                <strong className="font-medium text-[#EEF4FC]">3. Acceptable Use:</strong>{' '}
                Use the application with synthetic or non-sensitive aliases inside the Account Security Manager. Never enter real third-party banking, email, or recovery credentials.
              </p>
              <p>
                <strong className="font-medium text-[#EEF4FC]">4. Availability:</strong>{' '}
                External integrations (Have I Been Pwned range lookup and Gemini AI advice) depend on third-party availability and may fall back to local analysis without notice.
              </p>
            </>
          )}
        </div>

        <div className="mt-6 flex justify-end border-t border-[#1F314D] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] rounded-lg bg-[#3987FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E78EE]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
