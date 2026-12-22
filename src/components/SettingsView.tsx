import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Download,
  Loader2,
  LogOut,
  MailCheck,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  UserCircle2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { DEMO_SCENARIO_LIST } from '../data/demoScenarios';
import { mapAuthError, resendVerificationEmail } from '../firebase';
import type {
  AccountRecord,
  DemoScenarioId,
  SecurityAssessmentSnapshot,
} from '../types/security';
import { MAX_ACCOUNTS } from '../utils/constants';
import { sanitizeAccountImport } from '../utils/storage';
import { ConfirmDialog } from './ConfirmDialog';

interface SettingsViewProps {
  accounts: AccountRecord[];
  snapshot: SecurityAssessmentSnapshot;
  aiConfigured: boolean | null;
  user: User | null;
  profileDisplayName: string;
  demoMode?: boolean;
  onCreateAccount?: () => void;
  onUpdateDisplayName: (nextName: string) => Promise<void>;
  onSignOut: () => void;
  onDeleteAccount: () => Promise<void>;
  onSyncLocalToCloud: () => void;
  onLoadScenario: (id: DemoScenarioId) => void;
  onResetDemo: () => void;
  onClearAll: () => void;
  onImportAccounts: (imported: AccountRecord[]) => void;
  onToast: (title: string, description?: string, tone?: 'success' | 'warning' | 'critical') => void;
}

export function SettingsView({
  accounts,
  snapshot,
  aiConfigured,
  user,
  profileDisplayName,
  demoMode = false,
  onCreateAccount,
  onUpdateDisplayName,
  onSignOut,
  onDeleteAccount,
  onSyncLocalToCloud,
  onLoadScenario,
  onResetDemo,
  onClearAll,
  onImportAccounts,
  onToast,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmDeleteAccountOpen, setConfirmDeleteAccountOpen] = useState(false);
  const [displayName, setDisplayName] = useState(profileDisplayName || user?.displayName || '');
  const [savingName, setSavingName] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [resendingEmail, setResendingEmail] = useState(false);

  useEffect(() => {
    setDisplayName(profileDisplayName || user?.displayName || '');
  }, [profileDisplayName, user?.displayName]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = displayName.trim();
    if (!cleaned) {
      onToast('Name required', 'Please enter a valid display name.', 'warning');
      return;
    }
    setSavingName(true);
    try {
      await onUpdateDisplayName(cleaned);
      onToast('Profile updated', 'Your display name has been saved.', 'success');
    } catch {
      onToast('Update failed', 'Could not update your display name right now.', 'warning');
    } finally {
      setSavingName(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setResendingEmail(true);
    try {
      await resendVerificationEmail(user);
      onToast('Verification email sent', 'Check your inbox to verify your email address.', 'success');
    } catch (err) {
      onToast('Could not send email', mapAuthError(err), 'warning');
    } finally {
      setResendingEmail(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setDeleteError('');
    setDeletingAccount(true);
    try {
      await onDeleteAccount();
      setConfirmDeleteAccountOpen(false);
    } catch (err) {
      const msg = mapAuthError(err);
      setDeleteError(msg);
      setConfirmDeleteAccountOpen(false);
      onToast('Account deletion blocked', msg, 'critical');
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleExport = () => {
    const payload = {
      application: 'SentinelKey AI',
      exportedAt: new Date().toISOString(),
      note: 'Contains non-sensitive account metadata and local risk scores only. No passwords or hashes are included.',
      overallProtectionScore: snapshot.overallProtectionScore,
      postureLabel: snapshot.postureLabel,
      accounts,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sentinelkey-assessment-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    onToast('Assessment exported', 'Saved non-sensitive JSON metadata to your device.', 'success');
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) {
      onToast('Import rejected', 'File exceeds the 200 KB demonstration import limit.', 'warning');
      e.target.value = '';
      return;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawList = Array.isArray(parsed) ? parsed : parsed?.accounts;
      const sanitized = sanitizeAccountImport(rawList);
      if (!sanitized || sanitized.length === 0) {
        onToast(
          'Invalid file format',
          'Could not find valid account metadata entries in the selected JSON file.',
          'warning'
        );
      } else {
        onImportAccounts(sanitized);
        onToast(
          'Demonstration data imported',
          `Loaded ${sanitized.length} validated account metadata entries.`,
          'success'
        );
      }
    } catch {
      onToast('Import failed', 'The selected file could not be parsed as JSON.', 'warning');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="sk-view-enter space-y-6">
      {/* Account Profile Section */}
      {demoMode ? (
        <section className="rounded-xl border border-[#2B4266] bg-[#142238] p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#19D7E7]/15 text-[#19D7E7]">
                <UserCircle2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-[#EEF4FC]">Synthetic Demonstration Mode</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-[#8EA3C0]">
                  You are exploring SentinelKey AI with synthetic in-memory data only. No cloud account is active, nothing is persisted to Firestore or localStorage, and live AI calls are disabled in demo mode.
                </p>
              </div>
            </div>
            {onCreateAccount && (
              <button
                type="button"
                onClick={onCreateAccount}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg bg-[#3987FF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2E78EE]"
              >
                Create Free Account
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-[#1F314D] bg-[#142238] p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#3987FF]/15 text-[#19D7E7]">
                <UserCircle2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-[#EEF4FC]">Profile &amp; Account</h2>
                <p className="mt-0.5 text-xs text-[#8EA3C0]">
                  Manage your SentinelKey AI identity, email verification status, and active session.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#2B4266] px-3.5 py-2 text-xs font-medium text-[#EEF4FC] transition-colors hover:bg-[#101A2B] self-start shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>

          <form onSubmit={handleSaveName} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <label htmlFor="settings-display-name" className="block text-xs font-medium text-[#8EA3C0]">
                Display name
              </label>
              <input
                id="settings-display-name"
                type="text"
                value={displayName}
                maxLength={80}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#1F314D] bg-[#080D19] px-3.5 py-2 text-sm text-[#EEF4FC] placeholder-[#8EA3C0]/60 focus:border-[#3987FF] focus:outline-none focus:ring-2 focus:ring-[#3987FF]/30"
                placeholder="Your name"
              />
            </div>

            <div className="md:col-span-5">
              <p className="text-xs font-medium text-[#8EA3C0]">Account email</p>
              <div className="mt-1.5 flex min-h-[42px] items-center justify-between gap-2 rounded-lg border border-[#1F314D] bg-[#101A2B] px-3.5 py-2 text-sm">
                <span className="truncate text-[#EEF4FC]">{user?.email || 'Connected account'}</span>
                {user?.emailVerified ? (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#32D583]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Verified
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={resendingEmail}
                    onClick={handleResendVerification}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#F5B942] hover:underline disabled:opacity-60"
                  >
                    <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {resendingEmail ? 'Sending...' : 'Verify'}
                  </button>
                )}
              </div>
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={savingName}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#3987FF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2E78EE] disabled:opacity-60"
              >
                {savingName && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                Save Name
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Data management */}
        <section className="rounded-xl border border-[#1F314D] bg-[#142238] p-6 lg:col-span-7">
          <h2 className="text-lg font-semibold text-[#EEF4FC]">Data &amp; Cloud Sync</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#8EA3C0]">
            {demoMode
              ? `In-memory demo workspace (${accounts.length} / ${MAX_ACCOUNTS} accounts). Changes reset when you reload or click Reset to Default Demo.`
              : `Non-sensitive account metadata (${accounts.length} / ${MAX_ACCOUNTS} accounts) and activity logs sync privately to your owner-isolated Firebase Firestore workspace. Raw passwords and hashes are never synced.`}
          </p>

          {!demoMode && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#1F314D] bg-[#101A2B] p-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#19D7E7]/15 text-[#19D7E7]">
                  <Cloud className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#EEF4FC]">
                    Cloud workspace connected
                  </p>
                  <p className="text-xs text-[#8EA3C0]">
                    Owner-scoped Firestore rules active · Zero passwords retained
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onSyncLocalToCloud}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#2B4266] px-3 py-1.5 text-xs font-medium text-[#EEF4FC] hover:bg-[#142238] shrink-0"
              >
                Sync Current View
              </button>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#3987FF] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2E78EE]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export Assessment JSON
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#2B4266] px-4 py-2 text-sm font-medium text-[#EEF4FC] transition-colors hover:bg-[#182A45]"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Import Demo JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileImport}
              className="hidden"
            />
          </div>

          <div className="mt-6 border-t border-[#1F314D] pt-5">
            <h3 className="text-sm font-semibold text-[#EEF4FC]">Synthetic Demonstration Scenarios</h3>
            <p className="mt-1 text-xs text-[#8EA3C0]">
              Load a pre-built synthetic dataset for walkthroughs and judging demonstrations.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {DEMO_SCENARIO_LIST.map((scenario) => (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => onLoadScenario(scenario.id)}
                  className="rounded-lg border border-[#1F314D] bg-[#101A2B] p-3.5 text-left transition-colors hover:border-[#2B4266]"
                >
                  <p className="text-sm font-medium text-[#EEF4FC]">{scenario.name}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#8EA3C0]">
                    {scenario.accounts.length} synthetic accounts
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#1F314D] pt-5">
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#2B4266] px-4 py-2 text-xs font-medium text-[#EEF4FC] hover:bg-[#182A45]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset to Default Demo
            </button>

            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#F5B942]/45 bg-[#F5B942]/10 px-4 py-2 text-xs font-medium text-[#F5B942] hover:bg-[#F5B942]/20"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear Saved Inventory
            </button>
          </div>
        </section>

        {/* Privacy Commitments & Boundaries */}
        <section className="rounded-xl border border-[#1F314D] bg-[#142238] p-6 lg:col-span-5">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#32D583]/15 text-[#32D583]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#EEF4FC]">Privacy Architecture</h2>
              <p className="mt-0.5 text-xs text-[#8EA3C0]">
                Clear separation between local analysis and optional external lookups.
              </p>
            </div>
          </div>

          <ul className="mt-5 divide-y divide-[#1F314D] text-xs leading-relaxed text-[#8EA3C0]">
            <li className="py-3">
              <strong className="font-medium text-[#EEF4FC]">Never retained:</strong> Raw passwords, complete SHA-1 hashes, recovery codes, authentication tokens, or private credentials are never saved or logged.
            </li>
            <li className="py-3">
              <strong className="font-medium text-[#EEF4FC]">Opt-in breach screening:</strong> Have I Been Pwned checks only run when you explicitly opt in, sending only the first 5 hex characters of a local SHA-1 hash.
            </li>
            <li className="py-3">
              <strong className="font-medium text-[#EEF4FC]">AI service boundary:</strong> Status is{' '}
              <span className="text-[#EEF4FC]">
                {aiConfigured ? 'Live Gemini AI via server proxy' : 'Local Advisor Fallback'}
              </span>
              . Only anonymized numeric summaries and generic labels leave your browser.
            </li>
            <li className="py-3">
              <strong className="font-medium text-[#EEF4FC]">Proof-of-concept scope:</strong> SentinelKey AI does not scrape, log into, or inspect external accounts directly. Scores represent deterministic hygiene guidance, not a guaranteed breach probability or compliance certification.
            </li>
          </ul>
        </section>
      </div>

      {/* Permanent Account Deletion (hidden in synthetic demo mode) */}
      {!demoMode && (
        <section className="rounded-xl border border-[#F15B72]/35 bg-[#101A2B] p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F15B72]/15 text-[#F15B72]">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#EEF4FC]">Delete Account &amp; Data</h2>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#8EA3C0]">
                  Permanently delete your SentinelKey AI user account along with all pages of saved account metadata, activity logs, and profile data. This action cannot be undone.
                </p>
                {deleteError && (
                  <p className="mt-2 text-xs font-medium text-[#F15B72]" role="alert">
                    {deleteError} If deletion stopped partway due to a network error or expired login, please sign in again and retry to finish removing remaining records.
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={deletingAccount}
              onClick={() => {
                setDeleteError('');
                setConfirmDeleteAccountOpen(true);
              }}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg border border-[#F15B72]/60 bg-[#F15B72]/15 px-4 py-2 text-xs font-semibold text-[#F15B72] transition-colors hover:bg-[#F15B72]/25 disabled:opacity-60"
            >
              {deletingAccount ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Delete My Account
            </button>
          </div>
        </section>
      )}

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all saved account metadata?"
        description="This permanently removes all saved account inventory entries and activity logs from your cloud workspace and local browser storage. Your SentinelKey AI login stays active."
        confirmLabel="Clear Inventory"
        destructive
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          onClearAll();
          setConfirmClearOpen(false);
        }}
      />

      <ConfirmDialog
        open={confirmDeleteAccountOpen}
        title="Permanently delete your SentinelKey AI account?"
        description="This deletes your profile, all saved account metadata, activity logs, and removes your authentication account. If you signed in a while ago, you may be asked to sign out and back in first."
        confirmLabel={deletingAccount ? 'Deleting...' : 'Permanently Delete Account'}
        destructive
        onCancel={() => setConfirmDeleteAccountOpen(false)}
        onConfirm={() => {
          void handleConfirmDeleteAccount();
        }}
      />
    </div>
  );
}
