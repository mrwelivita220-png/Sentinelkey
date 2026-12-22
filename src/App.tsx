/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ChevronDown, FlaskConical, Home, Loader2, LogOut, Menu, Plus, RotateCcw, Settings, Shield } from 'lucide-react';
import { AccountsView } from './components/AccountsView';
import { AuthView } from './components/AuthView';
import { CopilotView } from './components/CopilotView';
import { EducationView } from './components/EducationView';
import { LandingPage } from './components/LandingPage';
import { OverviewView } from './components/OverviewView';
import { PasswordAnalyzerView } from './components/PasswordAnalyzerView';
import { PasswordGeneratorView } from './components/PasswordGeneratorView';
import { RiskLabView } from './components/RiskLabView';
import { SettingsView } from './components/SettingsView';
import { NAV_ITEMS, Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { DEMO_SCENARIOS } from './data/demoScenarios';
import {
  auth,
  clearAllCloudData,
  deleteAccountAndAllData,
  deleteCloudAccount,
  ensureUserProfile,
  markOnboardingCompleted,
  pushCloudActivity,
  replaceCloudAccountsBatch,
  saveCloudAccount,
  signOutUser,
  subscribeUserAccounts,
  subscribeUserActivity,
  updateUserDisplayName,
  type UserProfileRecord,
} from './firebase';
import type {
  AccountRecord,
  ActivityEvent,
  BreachAccountStatus,
  DemoScenarioId,
  NavSectionId,
  ToastMessage,
} from './types/security';
import { MAX_ACCOUNTS } from './utils/constants';
import { evaluateAllAccounts } from './utils/riskEngine';
import {
  getPathFromSection,
  getSectionFromRoute,
  isAuthRoute,
  isProtectedRoute,
  normalizeRoute,
  type AppRoutePath,
} from './utils/router';
import { clearAllStoredData } from './utils/storage';

const SECTION_SUBTITLES: Record<NavSectionId, string> = {
  overview: 'Posture summary and priority recommendations',
  analyzer: 'Local pattern evaluation and opt-in k-anonymity breach check',
  generator: 'Cryptographically secure random passwords and passphrases',
  accounts: 'Non-sensitive account inventory and deterministic risk scoring',
  'risk-lab': 'Interactive simulation of security settings and risk impact',
  copilot: 'Explainable recommendations backed by anonymized snapshots',
  education: 'Practical guides aligned with NIST and OWASP guidance',
  settings: 'Profile, privacy controls, JSON import/export, and account deletion',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SK';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function buildInitialDemoAccounts(scenarioId: DemoScenarioId = 'student'): AccountRecord[] {
  const now = new Date().toISOString();
  return DEMO_SCENARIOS[scenarioId].accounts.map((a) => ({ ...a, updatedAt: now }));
}

function buildInitialDemoActivity(scenarioId: DemoScenarioId = 'student'): ActivityEvent[] {
  return [
    {
      id: `demo-act-${Date.now()}`,
      action: 'Synthetic demo session started',
      detail: `${DEMO_SCENARIOS[scenarioId].name} loaded strictly in memory. Zero data is persisted.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'scenario',
    },
  ];
}

export default function App() {
  const [route, setRoute] = useState<AppRoutePath>(() =>
    normalizeRoute(typeof window !== 'undefined' ? window.location.pathname : '/')
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [openAddSignal, setOpenAddSignal] = useState(0);

  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [activeScenario, setActiveScenario] = useState<DemoScenarioId | null>(null);

  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [aiModel, setAiModel] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // Isolated in-memory state for /demo judge preview (never touches Firestore or localStorage)
  const [demoSection, setDemoSection] = useState<NavSectionId>('overview');
  const [demoAccounts, setDemoAccounts] = useState<AccountRecord[]>(() =>
    buildInitialDemoAccounts('student')
  );
  const [demoActivity, setDemoActivity] = useState<ActivityEvent[]>(() =>
    buildInitialDemoActivity('student')
  );
  const [demoScenario, setDemoScenario] = useState<DemoScenarioId | null>('student');

  const isDemoMode = route === '/demo';

  const navigate = useCallback((nextPath: AppRoutePath, replace = false) => {
    const normalized = normalizeRoute(nextPath);
    if (typeof window !== 'undefined' && window.location.pathname !== normalized) {
      if (replace) {
        window.history.replaceState({}, '', normalized);
      } else {
        window.history.pushState({}, '', normalized);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setRoute(normalized);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  }, []);

  const navigateSection = useCallback(
    (section: NavSectionId) => {
      if (isDemoMode) {
        setDemoSection(section);
        setMobileMenuOpen(false);
        setProfileMenuOpen(false);
        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }
      navigate(getPathFromSection(section));
    },
    [isDemoMode, navigate]
  );

  // Sync route on browser back/forward
  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
      setMobileMenuOpen(false);
      setProfileMenuOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Close profile dropdown on outside click or Escape
  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [profileMenuOpen]);

  // Firebase Auth readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setProfile(null);
        setAccounts([]);
        setActivity([]);
        setActiveScenario(null);
      }
    });
    return unsubscribe;
  }, []);

  // Enforce strict route protection once authReady resolves
  useEffect(() => {
    if (!authReady) return;
    const verified = Boolean(user && user.emailVerified);

    if (isProtectedRoute(route)) {
      if (!user) {
        navigate('/login', true);
      } else if (!verified) {
        navigate('/verify-email', true);
      }
      return;
    }

    if (route === '/verify-email') {
      if (!user) {
        navigate('/login', true);
      } else if (verified) {
        navigate('/app', true);
      }
      return;
    }

    if (isAuthRoute(route) && verified) {
      navigate('/app', true);
    }
  }, [authReady, user, route, navigate]);

  // Load or initialize profile and attach Firestore listeners only for verified users
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    const uid = user.uid;
    let cancelled = false;

    setProfileLoading(true);
    void ensureUserProfile(uid, user.displayName)
      .then((loaded) => {
        if (!cancelled) {
          setProfile(loaded);
        }
      })
      .catch(() => {
        // Structured error already logged inside firebase.ts
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false);
      });

    const unsubAccounts = subscribeUserAccounts(
      uid,
      (cloudAccounts) => {
        setAccounts(cloudAccounts);
      },
      () => {
        // Structured error already logged by handleFirestoreError
      }
    );

    const unsubActivity = subscribeUserActivity(
      uid,
      (cloudActivity) => {
        setActivity(cloudActivity);
      },
      () => {
        // Structured error already logged
      }
    );

    return () => {
      cancelled = true;
      unsubAccounts();
      unsubActivity();
    };
  }, [authReady, user?.uid, user?.emailVerified, user?.displayName]);

  // Check real server-side AI configuration status
  useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setAiConfigured(Boolean(data.aiConfigured));
        setAiModel(typeof data.model === 'string' ? data.model : null);
      })
      .catch(() => {
        if (!cancelled) {
          setAiConfigured(false);
          setAiModel(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeAccounts = isDemoMode ? demoAccounts : accounts;
  const activeActivity = isDemoMode ? demoActivity : activity;
  const activeScenarioValue = isDemoMode ? demoScenario : activeScenario;

  const snapshot = useMemo(() => evaluateAllAccounts(activeAccounts), [activeAccounts]);

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'info') => {
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `toast-${Date.now()}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushActivity = useCallback(
    (action: string, detail: string, type: ActivityEvent['type'] = 'info') => {
      if (isDemoMode) {
        const eventId =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? `demo-act-${crypto.randomUUID()}`
            : `demo-act-${Date.now()}-${demoActivity.length}`;
        setDemoActivity((prev) => [
          {
            id: eventId,
            action,
            detail,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            type,
          },
          ...prev.slice(0, 49),
        ]);
        return;
      }
      if (user?.uid && user.emailVerified) {
        void pushCloudActivity(user.uid, action, detail, type).catch(() => {});
      }
    },
    [isDemoMode, user?.uid, user?.emailVerified]
  );

  const handleVerified = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    if (refreshed.emailVerified) {
      // Force React state refresh with updated emailVerified status
      setUser(Object.create(Object.getPrototypeOf(refreshed), Object.getOwnPropertyDescriptors(refreshed)));
      pushToast('Email verified', 'Welcome to your SentinelKey AI security dashboard.', 'success');
      navigate('/app', true);
    } else {
      pushToast(
        'Not verified yet',
        'Please click the verification link sent to your email inbox, then check again.',
        'info'
      );
    }
  }, [navigate, pushToast]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutUser();
      setAccounts([]);
      setActivity([]);
      setActiveScenario(null);
      setProfile(null);
      setProfileMenuOpen(false);
      navigate('/', true);
      pushToast('Signed out', 'Your session has been securely ended.', 'info');
    } catch {
      pushToast('Sign-out failed', 'Please try again.', 'warning');
    }
  }, [navigate, pushToast]);

  const handleUpdateDisplayName = useCallback(
    async (nextName: string) => {
      if (!user) return;
      await updateUserDisplayName(user, nextName);
      setProfile((prev) =>
        prev
          ? { ...prev, displayName: nextName }
          : {
              uid: user.uid,
              displayName: nextName,
              onboardingCompleted: true,
              isNewProfile: false,
            }
      );
    },
    [user]
  );

  const handleCompleteOnboarding = useCallback(() => {
    if (!user?.uid) return;
    setProfile((prev) => (prev ? { ...prev, onboardingCompleted: true } : prev));
    void markOnboardingCompleted(user.uid).catch(() => {});
  }, [user?.uid]);

  const handleDeleteAccount = useCallback(async () => {
    if (!user) return;
    await deleteAccountAndAllData(user);
    clearAllStoredData();
    setAccounts([]);
    setActivity([]);
    setActiveScenario(null);
    setProfile(null);
    navigate('/', true);
    pushToast('Account deleted', 'Your account and saved metadata were permanently removed.', 'info');
  }, [user, navigate, pushToast]);

  const handleSyncLocalToCloud = useCallback(async () => {
    if (!user?.uid) return;
    try {
      await replaceCloudAccountsBatch(user.uid, accounts);
      await pushCloudActivity(
        user.uid,
        'Synced metadata to cloud',
        `Saved ${accounts.length} non-sensitive account records to Firestore.`,
        'improved'
      );
      pushToast('Synced to Firebase', 'Non-sensitive account metadata updated in Firestore.', 'success');
    } catch {
      pushToast('Cloud sync failed', 'Check your connection or Firestore quota and try again.', 'warning');
    }
  }, [user?.uid, accounts, pushToast]);

  const handleLoadScenario = useCallback(
    (scenarioId: DemoScenarioId) => {
      const chosen = DEMO_SCENARIOS[scenarioId];
      const cloned = chosen.accounts.map((a) => ({ ...a, updatedAt: new Date().toISOString() }));

      if (isDemoMode) {
        setDemoScenario(scenarioId);
        setDemoAccounts(cloned);
        setDemoActivity([
          {
            id: `demo-act-${Date.now()}`,
            action: 'Synthetic scenario loaded',
            detail: `${chosen.name} preset loaded in memory with ${cloned.length} demonstration accounts.`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            type: 'scenario',
          },
        ]);
        pushToast(
          `Loaded ${chosen.name}`,
          'In-memory synthetic demonstration data updated.',
          'info'
        );
        return;
      }

      if (!user?.uid) return;
      setActiveScenario(scenarioId);

      void replaceCloudAccountsBatch(user.uid, cloned)
        .then(() =>
          pushCloudActivity(
            user.uid,
            'Synthetic scenario loaded',
            `${chosen.name} preset loaded with ${cloned.length} demonstration accounts.`,
            'scenario'
          )
        )
        .then(() => {
          pushToast(
            `Loaded ${chosen.name}`,
            'Clearly labeled synthetic demonstration data is active.',
            'info'
          );
        })
        .catch(() => {
          pushToast('Cloud save failed', 'Could not write scenario to Firestore.', 'warning');
        });
    },
    [isDemoMode, pushToast, user?.uid]
  );

  const handleResetDemo = useCallback(() => {
    handleLoadScenario('student');
  }, [handleLoadScenario]);

  const handleClearAll = useCallback(() => {
    if (isDemoMode) {
      setDemoScenario(null);
      setDemoAccounts([]);
      pushActivity('Demo inventory cleared', 'Removed all in-memory demonstration accounts.', 'warning');
      pushToast('Demo inventory cleared', 'In-memory synthetic entries removed.', 'warning');
      return;
    }

    clearAllStoredData();
    setActiveScenario(null);
    if (!user?.uid) return;
    void clearAllCloudData(user.uid)
      .then(() => {
        pushToast(
          'Inventory cleared',
          'All saved account metadata and activity logs were removed.',
          'warning'
        );
      })
      .catch(() => {
        pushToast('Clear failed', 'Could not delete cloud documents right now.', 'warning');
      });
  }, [isDemoMode, pushActivity, pushToast, user?.uid]);

  const handleSaveAccount = useCallback(
    (saved: AccountRecord, isNew: boolean) => {
      if (isDemoMode) {
        if (isNew && demoAccounts.length >= MAX_ACCOUNTS) {
          pushToast(
            'Account limit reached',
            `Maximum of ${MAX_ACCOUNTS} accounts supported.`,
            'warning'
          );
          return;
        }
        setDemoScenario(null);
        setDemoAccounts((prev) =>
          isNew ? [saved, ...prev] : prev.map((a) => (a.id === saved.id ? saved : a))
        );
        pushActivity(
          isNew ? 'Demo account added' : 'Demo account updated',
          `${saved.alias} (${saved.category}, ${saved.criticality} importance).`,
          isNew ? 'info' : 'improved'
        );
        pushToast(
          isNew ? 'Account added (demo)' : 'Account updated (demo)',
          'Risk scores recalculated in memory.',
          'success'
        );
        return;
      }

      if (!user?.uid) return;
      if (isNew && accounts.length >= MAX_ACCOUNTS) {
        pushToast(
          'Account limit reached',
          `Maximum of ${MAX_ACCOUNTS} accounts supported. Remove an entry first.`,
          'warning'
        );
        return;
      }

      setActiveScenario(null);
      void saveCloudAccount(user.uid, saved, isNew)
        .then(() =>
          pushCloudActivity(
            user.uid,
            isNew ? 'Account added to inventory' : 'Account security updated',
            `${saved.alias} (${saved.category}, ${saved.criticality} importance).`,
            isNew ? 'info' : 'improved'
          )
        )
        .then(() => {
          pushToast(
            isNew ? 'Account saved' : 'Account updated',
            'Risk scores and dashboard metadata updated.',
            'success'
          );
        })
        .catch(() => {
          pushToast('Save failed', 'Could not save metadata to Firestore.', 'warning');
        });
    },
    [accounts.length, demoAccounts.length, isDemoMode, pushActivity, pushToast, user?.uid]
  );

  const handleLinkBreachResult = useCallback(
    (accountId: string, status: BreachAccountStatus) => {
      const target = activeAccounts.find((a) => a.id === accountId);
      if (!target) return;
      const updated: AccountRecord = {
        ...target,
        breachStatus: status,
        breachCheckedAt: new Date().toISOString(),
        passwordStatus: status === 'Compromised' ? 'Breached' : target.passwordStatus,
        updatedAt: new Date().toISOString(),
      };
      handleSaveAccount(updated, false);
    },
    [activeAccounts, handleSaveAccount]
  );

  const handleDeleteAccountItem = useCallback(
    (accountId: string) => {
      if (isDemoMode) {
        const target = demoAccounts.find((a) => a.id === accountId);
        setDemoScenario(null);
        setDemoAccounts((prev) => prev.filter((a) => a.id !== accountId));
        if (target) {
          pushActivity('Demo account removed', `Deleted ${target.alias} from memory.`, 'info');
          pushToast('Account removed (demo)', `${target.alias} was deleted.`, 'info');
        }
        return;
      }

      if (!user?.uid) return;
      const target = accounts.find((a) => a.id === accountId);
      setActiveScenario(null);
      void deleteCloudAccount(user.uid, accountId)
        .then(() => {
          if (target) {
            return pushCloudActivity(
              user.uid,
              'Account removed',
              `Deleted ${target.alias} from inventory.`,
              'info'
            );
          }
          return undefined;
        })
        .then(() => {
          if (target) pushToast('Account removed', `${target.alias} was deleted.`, 'info');
        })
        .catch(() => {
          pushToast('Delete failed', 'Could not delete account from Firestore.', 'warning');
        });
    },
    [accounts, demoAccounts, isDemoMode, pushActivity, pushToast, user?.uid]
  );

  const handleImportAccounts = useCallback(
    (imported: AccountRecord[]) => {
      const bounded = imported.slice(0, MAX_ACCOUNTS);
      if (isDemoMode) {
        setDemoScenario(null);
        setDemoAccounts(bounded);
        pushActivity(
          'Demonstration data imported',
          `Loaded ${bounded.length} validated synthetic records into memory.`,
          'scenario'
        );
        return;
      }

      if (!user?.uid) return;
      setActiveScenario(null);
      void replaceCloudAccountsBatch(user.uid, bounded)
        .then(() =>
          pushCloudActivity(
            user.uid,
            'Demonstration data imported',
            `Loaded ${bounded.length} validated non-sensitive account records.`,
            'scenario'
          )
        )
        .catch(() => {
          pushToast('Import sync failed', 'Could not upload imported records to Firestore.', 'warning');
        });
    },
    [isDemoMode, pushActivity, pushToast, user?.uid]
  );

  // Branded loading gate while Firebase restores session (zero flicker)
  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#080D19] px-4 text-[#EEF4FC]">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#3987FF]/15 text-[#19D7E7]">
          <Shield className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm text-[#8EA3C0]">
          <Loader2 className="h-4 w-4 animate-spin text-[#19D7E7]" aria-hidden="true" />
          Loading SentinelKey AI...
        </div>
      </div>
    );
  }

  // Public Landing Page
  if (route === '/') {
    return (
      <>
        <LandingPage
          isAuthenticated={Boolean(user && user.emailVerified)}
          onNavigate={navigate}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Authentication Routes
  if (route === '/login' || route === '/register' || route === '/forgot-password' || route === '/verify-email') {
    const mode = route.slice(1) as 'login' | 'register' | 'forgot-password' | 'verify-email';
    return (
      <>
        <AuthView
          mode={mode}
          currentUser={user}
          onNavigate={navigate}
          onVerified={handleVerified}
          onToast={pushToast}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Guard while redirect effect runs for unauthenticated/unverified users hitting /app*
  if (!isDemoMode && (!user || !user.emailVerified)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#080D19] px-4 text-[#EEF4FC]">
        <Loader2 className="h-5 w-5 animate-spin text-[#19D7E7]" aria-hidden="true" />
      </div>
    );
  }

  const activeSection = isDemoMode ? demoSection : getSectionFromRoute(route);
  const currentNavItem = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];
  const resolvedDisplayName = isDemoMode
    ? 'Judge Preview'
    : profile?.displayName || user?.displayName || 'SentinelKey User';
  const showOnboarding =
    !isDemoMode && !profileLoading && profile !== null && !profile.onboardingCompleted;

  return (
    <div className="min-h-screen bg-[#080D19] text-[#EEF4FC]">
      <Sidebar
        activeSection={activeSection}
        onSelect={navigateSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        attentionCount={snapshot.attentionCount}
        aiConfigured={aiConfigured}
        user={isDemoMode ? null : user}
        profileDisplayName={resolvedDisplayName}
        demoMode={isDemoMode}
        onGoHome={() => navigate('/')}
        onSignOut={() => void handleSignOut()}
        onCreateAccount={() => navigate('/register')}
      />

      {/* Main content shell */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Clean single-row top header */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#1F314D] bg-[#080D19]/92 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#1F314D] text-[#EEF4FC] hover:bg-[#142238] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-[#EEF4FC] sm:text-lg">
                {currentNavItem.label}
              </h1>
              <p className="hidden truncate text-xs text-[#8EA3C0] sm:block">
                {SECTION_SUBTITLES[activeSection]}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                if (isDemoMode) {
                  setDemoSection('accounts');
                } else {
                  navigate('/app/accounts');
                }
                setOpenAddSignal((prev) => prev + 1);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#3987FF] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2E78EE] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF] sm:px-3.5"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Add Account</span>
              <span className="sm:hidden">Add</span>
            </button>

            {isDemoMode ? (
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="inline-flex min-h-[38px] items-center rounded-lg border border-[#2B4266] bg-[#101A2B] px-3 py-2 text-xs font-medium text-[#EEF4FC] transition-colors hover:bg-[#142238] whitespace-nowrap"
              >
                Create Account
              </button>
            ) : (
              /* Authenticated Profile Menu */
              <div ref={profileMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Open account menu"
                  className="flex min-h-[38px] items-center gap-2 rounded-lg border border-[#1F314D] bg-[#101A2B] px-2 py-1 text-left transition-colors hover:border-[#2B4266] hover:bg-[#142238] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#3987FF]/20 font-mono text-[11px] font-semibold text-[#19D7E7]">
                    {getInitials(resolvedDisplayName)}
                  </span>
                  <span className="hidden max-w-[120px] truncate text-xs font-medium text-[#EEF4FC] md:inline">
                    {resolvedDisplayName.split(/\s+/)[0]}
                  </span>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-[#8EA3C0] md:inline" aria-hidden="true" />
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-xl border border-[#2B4266] bg-[#101A2B] p-1.5 shadow-xl"
                  >
                    <div className="border-b border-[#1F314D] px-3 py-2.5">
                      <p className="truncate text-sm font-medium text-[#EEF4FC]">
                        {resolvedDisplayName}
                      </p>
                      <p className="truncate text-xs text-[#8EA3C0]">{user?.email}</p>
                    </div>
                    <div className="py-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => navigate('/app/settings')}
                        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#EEF4FC] transition-colors hover:bg-[#142238]"
                      >
                        <Settings className="h-4 w-4 text-[#8EA3C0]" aria-hidden="true" />
                        Profile &amp; Privacy Settings
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => navigate('/')}
                        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#EEF4FC] transition-colors hover:bg-[#142238]"
                      >
                        <Home className="h-4 w-4 text-[#8EA3C0]" aria-hidden="true" />
                        Public Home Page
                      </button>
                    </div>
                    <div className="border-t border-[#1F314D] pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleSignOut()}
                        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#F15B72] transition-colors hover:bg-[#F15B72]/10"
                      >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Transparent synthetic demonstration mode banner */}
        {isDemoMode && (
          <div className="border-b border-[#F5B942]/35 bg-[#F5B942]/10 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2 text-xs">
              <p className="flex items-center gap-2 text-[#EEF4FC]">
                <FlaskConical className="h-4 w-4 shrink-0 text-[#F5B942]" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-[#F5B942]">Synthetic Demonstration Mode</strong>{' '}
                  · No sign-up required · Changes stay strictly in memory (Local Advisor Copilot only).
                </span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1 rounded-md border border-[#2B4266] bg-[#101A2B] px-2.5 py-1 text-[11px] font-medium text-[#EEF4FC] hover:bg-[#142238]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Reset Demo
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="rounded-md bg-[#3987FF] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#2E78EE]"
                >
                  Create Free Account
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Active module viewport */}
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {activeSection === 'overview' && (
            <OverviewView
              snapshot={snapshot}
              activity={activeActivity}
              activeScenario={activeScenarioValue}
              userDisplayName={resolvedDisplayName}
              showOnboarding={showOnboarding}
              onCompleteOnboarding={handleCompleteOnboarding}
              onLoadScenario={handleLoadScenario}
              onResetDemo={handleResetDemo}
              onNavigate={navigateSection}
            />
          )}

          {activeSection === 'analyzer' && (
            <PasswordAnalyzerView
              accounts={activeAccounts}
              onLinkBreachResult={handleLinkBreachResult}
              onActivity={pushActivity}
            />
          )}

          {activeSection === 'generator' && (
            <PasswordGeneratorView onToast={pushToast} onActivity={pushActivity} />
          )}

          {activeSection === 'accounts' && (
            <AccountsView
              accounts={activeAccounts}
              snapshot={snapshot}
              onSaveAccount={handleSaveAccount}
              onDeleteAccount={handleDeleteAccountItem}
              openAddSignal={openAddSignal}
            />
          )}

          {activeSection === 'risk-lab' && <RiskLabView />}

          {activeSection === 'copilot' && (
            <CopilotView
              accounts={activeAccounts}
              snapshot={snapshot}
              aiConfigured={aiConfigured}
              aiModel={aiModel}
              demoMode={isDemoMode}
              onActivity={pushActivity}
            />
          )}

          {activeSection === 'education' && <EducationView />}

          {activeSection === 'settings' && (
            <SettingsView
              accounts={activeAccounts}
              snapshot={snapshot}
              aiConfigured={aiConfigured}
              user={isDemoMode ? null : user}
              profileDisplayName={resolvedDisplayName}
              demoMode={isDemoMode}
              onCreateAccount={() => navigate('/register')}
              onUpdateDisplayName={handleUpdateDisplayName}
              onSignOut={() => void handleSignOut()}
              onDeleteAccount={handleDeleteAccount}
              onSyncLocalToCloud={handleSyncLocalToCloud}
              onLoadScenario={handleLoadScenario}
              onResetDemo={handleResetDemo}
              onClearAll={handleClearAll}
              onImportAccounts={handleImportAccounts}
              onToast={pushToast}
            />
          )}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
