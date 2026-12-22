import {
  BookOpen,
  Bot,
  FlaskConical,
  KeyRound,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { NavSectionId } from '../types/security';

export const NAV_ITEMS: Array<{
  id: NavSectionId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'analyzer', label: 'Password Analyzer', icon: LockKeyhole },
  { id: 'generator', label: 'Password Generator', icon: KeyRound },
  { id: 'accounts', label: 'My Accounts', icon: Users },
  { id: 'risk-lab', label: 'Risk Lab', icon: FlaskConical },
  { id: 'copilot', label: 'AI Security Copilot', icon: Bot },
  { id: 'education', label: 'Security Education', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  activeSection: NavSectionId;
  onSelect: (id: NavSectionId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  attentionCount: number;
  aiConfigured: boolean | null;
  user: User | null;
  profileDisplayName: string;
  demoMode?: boolean;
  onGoHome: () => void;
  onSignOut: () => void;
  onCreateAccount?: () => void;
}

export function Sidebar({
  activeSection,
  onSelect,
  mobileOpen,
  onCloseMobile,
  attentionCount,
  aiConfigured,
  user,
  profileDisplayName,
  demoMode = false,
  onGoHome,
  onSignOut,
  onCreateAccount,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col bg-[#101A2B] border-r border-[#1F314D]">
      {/* Brand mark */}
      <div className="flex h-16 shrink-0 items-center justify-between px-5 border-b border-[#1F314D]">
        <button
          type="button"
          onClick={() => {
            onSelect('overview');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF] rounded-md"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#3987FF]/15 text-[#19D7E7]">
            <Shield className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <span className="font-display text-[17px] font-bold tracking-tight text-[#EEF4FC] whitespace-nowrap shrink-0">
            SentinelKey AI
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-[#8EA3C0] hover:bg-[#142238] hover:text-[#EEF4FC] lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(item.id);
                    onCloseMobile();
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[42px] w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF] ${
                    isActive
                      ? 'bg-[#142238] text-[#EEF4FC]'
                      : 'text-[#8EA3C0] hover:bg-[#142238]/60 hover:text-[#EEF4FC]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`h-4.5 w-4.5 shrink-0 ${
                        isActive
                          ? item.id === 'copilot'
                            ? 'text-[#865CFF]'
                            : 'text-[#19D7E7]'
                          : 'text-[#8EA3C0]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'accounts' && attentionCount > 0 && (
                    <span className="font-mono text-xs font-medium text-[#F5B942] tabular-nums">
                      {attentionCount}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom privacy, advisor mode & optional Firebase sync */}
      <div className="shrink-0 space-y-3 border-t border-[#1F314D] px-4 py-4">
        <div className="px-1">
          <p className="text-xs font-medium text-[#EEF4FC]">
            {demoMode ? 'Synthetic demo mode' : 'Local-first privacy'}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[#8EA3C0]">
            AI mode:{' '}
            <span className="text-[#EEF4FC]">
              {demoMode
                ? 'Local Advisor'
                : aiConfigured === null
                  ? 'Checking'
                  : aiConfigured
                    ? 'Gemini AI'
                    : 'Local Advisor'}
            </span>{' '}
            ·{' '}
            <span className={demoMode ? 'text-[#F5B942]' : user ? 'text-[#32D583]' : 'text-[#8EA3C0]'}>
              {demoMode ? 'In-Memory Only' : user ? 'Cloud Sync' : 'Local Only'}
            </span>
          </p>
        </div>

        {demoMode ? (
          <div className="rounded-lg border border-[#2B4266] bg-[#142238] px-3 py-2.5">
            <p className="text-xs font-medium text-[#EEF4FC]">Judge Preview</p>
            <p className="mt-0.5 text-[11px] text-[#8EA3C0]">No sign-up · Synthetic data only</p>
            {onCreateAccount && (
              <button
                type="button"
                onClick={() => {
                  onCreateAccount();
                  onCloseMobile();
                }}
                className="mt-2.5 w-full rounded-md bg-[#3987FF] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#2E78EE]"
              >
                Create Free Account
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[#1F314D] bg-[#142238] px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#EEF4FC]">
                {profileDisplayName || user?.displayName || 'SentinelKey User'}
              </p>
              <p className="truncate text-[11px] text-[#8EA3C0]">{user?.email || 'Cloud workspace'}</p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#8EA3C0] hover:bg-[#1F314D] hover:text-[#EEF4FC]"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            onGoHome();
            onCloseMobile();
          }}
          className="w-full rounded-lg px-2 py-1 text-left text-[11px] font-medium text-[#8EA3C0] transition-colors hover:text-[#EEF4FC]"
        >
          View public landing page
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-[#080D19]/75 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-64 max-w-[82vw]">{navContent}</div>
        </div>
      )}
    </>
  );
}
