import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AccountCategory,
  AccountCriticality,
  AccountRecord,
  BreachAccountStatus,
  MfaMethod,
  PasswordStatus,
  SecurityAssessmentSnapshot,
} from '../types/security';
import { ACCOUNTS_PAGE_SIZE, MAX_ACCOUNTS } from '../utils/constants';
import { CRITICALITY_MULTIPLIER, RISK_WEIGHTS } from '../utils/riskEngine';
import { ConfirmDialog } from './ConfirmDialog';

const CATEGORIES: AccountCategory[] = [
  'Email',
  'Banking',
  'Social Media',
  'Education',
  'Cloud Storage',
  'Shopping',
  'Entertainment',
  'Other',
];

const CRITICALITIES: AccountCriticality[] = ['Low', 'Medium', 'High', 'Critical'];

const PASSWORD_STATUSES: PasswordStatus[] = [
  'Unique Strong',
  'Unique Average',
  'Reused',
  'Breached',
];

const MFA_METHODS: MfaMethod[] = [
  'None',
  'SMS',
  'Authenticator App',
  'Hardware Key / Passkey',
];

const BREACH_STATUSES: BreachAccountStatus[] = [
  'Unchecked',
  'No match found',
  'Compromised',
  'Check unavailable',
];

interface AccountsViewProps {
  accounts: AccountRecord[];
  snapshot: SecurityAssessmentSnapshot;
  onSaveAccount: (account: AccountRecord, isNew: boolean) => void;
  onDeleteAccount: (accountId: string) => void;
  openAddSignal: number;
}

const emptyDraft = (): AccountRecord => ({
  id: '',
  alias: '',
  category: 'Email',
  criticality: 'High',
  passwordStatus: 'Unique Average',
  breachStatus: 'Unchecked',
  mfaEnabled: false,
  mfaMethod: 'None',
  recoveryReviewed: false,
  unknownDevicesReviewed: false,
  suspiciousActivity: false,
  activeSessionsReviewed: false,
  updatedAt: new Date().toISOString(),
});

export function AccountsView({
  accounts,
  snapshot,
  onSaveAccount,
  onDeleteAccount,
  openAddSignal,
}: AccountsViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | AccountCategory>('All');
  const [sortBy, setSortBy] = useState<'risk-desc' | 'risk-asc' | 'criticality' | 'name'>('risk-desc');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ account: AccountRecord; isNew: boolean } | null>(null);
  const [lastOpenSignal, setLastOpenSignal] = useState(openAddSignal);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AccountRecord | null>(null);
  const [page, setPage] = useState(1);

  const atLimit = accounts.length >= MAX_ACCOUNTS;

  if (openAddSignal !== lastOpenSignal) {
    setLastOpenSignal(openAddSignal);
    if (!atLimit) {
      setEditing({ account: emptyDraft(), isNew: true });
      setFormError('');
    }
  }

  const assessmentMap = useMemo(() => {
    const map = new Map(snapshot.accountAssessments.map((a) => [a.accountId, a]));
    return map;
  }, [snapshot.accountAssessments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = accounts.filter((acc) => {
      if (categoryFilter !== 'All' && acc.category !== categoryFilter) return false;
      if (q && !acc.alias.toLowerCase().includes(q) && !acc.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const ra = assessmentMap.get(a.id)?.riskScore ?? 0;
      const rb = assessmentMap.get(b.id)?.riskScore ?? 0;
      if (sortBy === 'risk-desc') return rb - ra;
      if (sortBy === 'risk-asc') return ra - rb;
      if (sortBy === 'criticality') {
        return CRITICALITY_MULTIPLIER[b.criticality] - CRITICALITY_MULTIPLIER[a.criticality];
      }
      return a.alias.localeCompare(b.alias);
    });

    return list;
  }, [accounts, search, categoryFilter, sortBy, assessmentMap]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ACCOUNTS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedAccounts = useMemo(() => {
    const start = (safePage - 1) * ACCOUNTS_PAGE_SIZE;
    return filtered.slice(start, start + ACCOUNTS_PAGE_SIZE);
  }, [filtered, safePage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editing.isNew && atLimit) {
      setFormError(`Inventory limit reached (${MAX_ACCOUNTS} accounts maximum). Remove an entry first.`);
      return;
    }
    const alias = editing.account.alias.trim();
    if (alias.length < 2) {
      setFormError('Enter a short service name or alias (at least 2 characters).');
      return;
    }
    if (/\S+@\S+\.\S+/.test(alias)) {
      setFormError('Do not enter real email addresses—use a generic alias like "Primary Email".');
      return;
    }

    const saved: AccountRecord = {
      ...editing.account,
      id: editing.isNew ? `acc-${Date.now()}` : editing.account.id,
      alias: alias.slice(0, 60),
      mfaMethod: editing.account.mfaEnabled
        ? editing.account.mfaMethod === 'None'
          ? 'Authenticator App'
          : editing.account.mfaMethod
        : 'None',
      updatedAt: new Date().toISOString(),
    };

    onSaveAccount(saved, editing.isNew);
    setEditing(null);
    setFormError('');
  };

  const handleQuickToggle = (account: AccountRecord, patch: Partial<AccountRecord>) => {
    const next: AccountRecord = {
      ...account,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    if (!next.mfaEnabled) {
      next.mfaMethod = 'None';
    } else if (next.mfaMethod === 'None') {
      next.mfaMethod = 'Authenticator App';
    }
    onSaveAccount(next, false);
  };

  return (
    <div className="sk-view-enter space-y-6">
      {/* Header notice & controls */}
      <section className="rounded-xl border border-[#1F314D] bg-[#142238] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#EEF4FC]">Account Security Inventory</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#8EA3C0]">
              Stores only non-sensitive metadata you self-report ({accounts.length} / {MAX_ACCOUNTS} accounts). Never enter real passwords, recovery codes, or login credentials here.
            </p>
          </div>
          <button
            type="button"
            disabled={atLimit}
            title={atLimit ? `Maximum of ${MAX_ACCOUNTS} accounts reached` : undefined}
            onClick={() => {
              setEditing({ account: emptyDraft(), isNew: true });
              setFormError('');
            }}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#3987FF] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2E78EE] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {atLimit ? `Limit (${MAX_ACCOUNTS})` : 'Add Account'}
          </button>
        </div>

        {/* Search, filter, and sort toolbar */}
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#1F314D] pt-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8EA3C0]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search account alias or category..."
              aria-label="Search accounts"
              className="min-h-[40px] w-full rounded-lg border border-[#1F314D] bg-[#080D19] py-2 pr-3 pl-9 text-sm text-[#EEF4FC] placeholder:text-[#8EA3C0]/70 focus:border-[#3987FF] focus:outline-none focus:ring-2 focus:ring-[#3987FF]/30"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value as 'All' | AccountCategory);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="min-h-[40px] w-full rounded-lg border border-[#1F314D] bg-[#080D19] px-3 py-2 text-sm text-[#EEF4FC] focus:border-[#3987FF] focus:outline-none focus:ring-2 focus:ring-[#3987FF]/30"
            >
              <option value="All">All categories ({accounts.length})</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'risk-desc' | 'risk-asc' | 'criticality' | 'name')
              }
              aria-label="Sort accounts"
              className="min-h-[40px] w-full rounded-lg border border-[#1F314D] bg-[#080D19] px-3 py-2 text-sm text-[#EEF4FC] focus:border-[#3987FF] focus:outline-none focus:ring-2 focus:ring-[#3987FF]/30"
            >
              <option value="risk-desc">Sort: Highest risk</option>
              <option value="risk-asc">Sort: Lowest risk</option>
              <option value="criticality">Sort: Criticality</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Account table / list */}
      <section className="overflow-hidden rounded-xl border border-[#1F314D] bg-[#142238]">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-base font-medium text-[#EEF4FC]">No matching accounts found</p>
            <p className="mt-1 text-xs text-[#8EA3C0]">
              {accounts.length === 0
                ? 'Add your first non-sensitive account entry to start evaluating risk.'
                : 'Adjust your search query or category filter.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#1F314D]">
            {/* Desktop column header */}
            <div className="hidden grid-cols-12 gap-3 bg-[#101A2B] px-5 py-2.5 text-xs font-medium text-[#8EA3C0] lg:grid">
              <div className="col-span-4">Account / Category</div>
              <div className="col-span-2">Password status</div>
              <div className="col-span-2">MFA</div>
              <div className="col-span-2 text-right">Risk score</div>
              <div className="col-span-2 text-right">Actions</div>
            </div>

            {pagedAccounts.map((account) => {
              const assessed = assessmentMap.get(account.id);
              const isExpanded = expandedId === account.id;
              const riskScore = assessed?.riskScore ?? 0;
              const riskLevel = assessed?.riskLevel ?? 'Low';
              const effectiveBreachStatus: BreachAccountStatus =
                account.breachStatus ?? (account.passwordStatus === 'Breached' ? 'Compromised' : 'Unchecked');

              const riskColor =
                riskLevel === 'Critical'
                  ? 'text-[#F15B72]'
                  : riskLevel === 'High'
                    ? 'text-[#F5B942]'
                    : riskLevel === 'Moderate'
                      ? 'text-[#19D7E7]'
                      : 'text-[#32D583]';

              return (
                <div key={account.id}>
                  <div className="grid grid-cols-1 gap-3 px-5 py-3.5 transition-colors hover:bg-[#182A45]/60 lg:grid-cols-12 lg:items-center">
                    {/* Account alias & meta */}
                    <div className="min-w-0 lg:col-span-4">
                      <p className="truncate text-sm font-medium text-[#EEF4FC]">{account.alias}</p>
                      <p className="mt-0.5 text-xs text-[#8EA3C0]">
                        {account.category} · {account.criticality} importance ·{' '}
                        <span
                          className={
                            effectiveBreachStatus === 'Compromised'
                              ? 'text-[#F15B72]'
                              : effectiveBreachStatus === 'No match found'
                                ? 'text-[#32D583]'
                                : 'text-[#8EA3C0]'
                          }
                        >
                          Breach: {effectiveBreachStatus}
                        </span>
                      </p>
                    </div>

                    {/* Password status */}
                    <div className="flex items-center gap-2 text-xs lg:col-span-2">
                      <span className="text-[#8EA3C0] lg:hidden">Password:</span>
                      <span
                        className={`font-medium ${
                          account.passwordStatus === 'Breached'
                            ? 'text-[#F15B72]'
                            : account.passwordStatus === 'Reused'
                              ? 'text-[#F5B942]'
                              : account.passwordStatus === 'Unique Strong'
                                ? 'text-[#32D583]'
                                : 'text-[#EEF4FC]'
                        }`}
                      >
                        {account.passwordStatus}
                      </span>
                    </div>

                    {/* MFA status */}
                    <div className="flex items-center gap-2 text-xs lg:col-span-2">
                      <span className="text-[#8EA3C0] lg:hidden">MFA:</span>
                      <span
                        className={
                          account.mfaEnabled
                            ? account.mfaMethod === 'SMS'
                              ? 'text-[#F5B942]'
                              : 'text-[#32D583]'
                            : 'text-[#F15B72]'
                        }
                      >
                        {account.mfaEnabled ? account.mfaMethod : 'Disabled'}
                      </span>
                    </div>

                    {/* Risk Score */}
                    <div className="flex items-center justify-between lg:col-span-2 lg:justify-end lg:gap-2">
                      <span className="text-xs text-[#8EA3C0] lg:hidden">Risk:</span>
                      <span className={`font-mono text-sm font-semibold tabular-nums ${riskColor}`}>
                        {riskScore}/100 · {riskLevel}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-1.5 lg:col-span-2">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : account.id)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#1F314D] px-2.5 py-1 text-xs font-medium text-[#EEF4FC] hover:bg-[#1F314D]"
                        aria-expanded={isExpanded}
                      >
                        {isExpanded ? (
                          <>
                            Hide
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </>
                        ) : (
                          <>
                            Details
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing({ account: { ...account }, isNew: false });
                          setFormError('');
                        }}
                        className="flex h-[34px] w-[34px] items-center justify-center rounded-md border border-[#1F314D] text-[#8EA3C0] hover:bg-[#1F314D] hover:text-[#EEF4FC]"
                        aria-label={`Edit ${account.alias}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(account)}
                        className="flex h-[34px] w-[34px] items-center justify-center rounded-md border border-[#1F314D] text-[#8EA3C0] hover:border-[#F15B72]/50 hover:bg-[#F15B72]/15 hover:text-[#F15B72]"
                        aria-label={`Delete ${account.alias}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded risk breakdown & one-click toggles */}
                  {isExpanded && assessed && (
                    <div className="border-t border-[#1F314D] bg-[#101A2B] px-5 py-4">
                      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        <div className="lg:col-span-7">
                          <p className="text-xs font-semibold text-[#EEF4FC]">
                            Risk Assessment Breakdown (Protection Score: {assessed.protectionScore}/100)
                          </p>
                          {assessed.factors.length === 0 ? (
                            <p className="mt-2 text-xs text-[#32D583]">
                              No active weaknesses reported for this account.
                            </p>
                          ) : (
                            <ul className="mt-2.5 divide-y divide-[#1F314D]">
                              {assessed.factors.map((factor) => (
                                <li key={factor.id} className="py-2.5 text-xs">
                                  <div className="flex items-baseline justify-between gap-2">
                                    <span className="font-medium text-[#EEF4FC]">
                                      {factor.label}{' '}
                                      <span className="text-[#8EA3C0]">({factor.severity})</span>
                                    </span>
                                    <span className="font-mono text-[#F5B942] tabular-nums shrink-0">
                                      +{factor.penalty} risk
                                    </span>
                                  </div>
                                  <p className="mt-1 leading-relaxed text-[#8EA3C0]">
                                    {factor.recommendation}
                                  </p>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="lg:col-span-5">
                          <p className="text-xs font-semibold text-[#EEF4FC]">Quick Hardening Toggles</p>
                          <p className="mt-0.5 text-[11px] text-[#8EA3C0]">
                            Update protections to watch the risk score recalculate instantly.
                          </p>
                          <div className="mt-3 space-y-2 text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickToggle(account, {
                                  passwordStatus:
                                    account.passwordStatus === 'Unique Strong'
                                      ? 'Reused'
                                      : 'Unique Strong',
                                })
                              }
                              className="flex min-h-[38px] w-full items-center justify-between rounded-lg border border-[#1F314D] bg-[#142238] px-3 py-2 text-left text-[#EEF4FC] hover:border-[#2B4266]"
                            >
                              <span>Set password to Unique Strong</span>
                              <span
                                className={
                                  account.passwordStatus === 'Unique Strong'
                                    ? 'text-[#32D583]'
                                    : 'text-[#8EA3C0]'
                                }
                              >
                                {account.passwordStatus === 'Unique Strong' ? 'Active' : 'Apply'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleQuickToggle(account, {
                                  mfaEnabled: !account.mfaEnabled,
                                  mfaMethod: !account.mfaEnabled ? 'Authenticator App' : 'None',
                                })
                              }
                              className="flex min-h-[38px] w-full items-center justify-between rounded-lg border border-[#1F314D] bg-[#142238] px-3 py-2 text-left text-[#EEF4FC] hover:border-[#2B4266]"
                            >
                              <span>Multi-factor authentication</span>
                              <span
                                className={account.mfaEnabled ? 'text-[#32D583]' : 'text-[#F15B72]'}
                              >
                                {account.mfaEnabled ? 'Enabled' : 'Disabled'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleQuickToggle(account, {
                                  recoveryReviewed: !account.recoveryReviewed,
                                })
                              }
                              className="flex min-h-[38px] w-full items-center justify-between rounded-lg border border-[#1F314D] bg-[#142238] px-3 py-2 text-left text-[#EEF4FC] hover:border-[#2B4266]"
                            >
                              <span>Recovery options reviewed</span>
                              <span
                                className={
                                  account.recoveryReviewed ? 'text-[#32D583]' : 'text-[#8EA3C0]'
                                }
                              >
                                {account.recoveryReviewed ? 'Reviewed' : 'Pending'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleQuickToggle(account, {
                                  unknownDevicesReviewed: !account.unknownDevicesReviewed,
                                  activeSessionsReviewed: !account.activeSessionsReviewed,
                                  suspiciousActivity: false,
                                })
                              }
                              className="flex min-h-[38px] w-full items-center justify-between rounded-lg border border-[#1F314D] bg-[#142238] px-3 py-2 text-left text-[#EEF4FC] hover:border-[#2B4266]"
                            >
                              <span>Mark devices &amp; sessions reviewed</span>
                              <span
                                className={
                                  account.unknownDevicesReviewed &&
                                  account.activeSessionsReviewed &&
                                  !account.suspiciousActivity
                                    ? 'text-[#32D583]'
                                    : 'text-[#8EA3C0]'
                                }
                              >
                                {account.unknownDevicesReviewed &&
                                account.activeSessionsReviewed &&
                                !account.suspiciousActivity
                                  ? 'Done'
                                  : 'Mark Done'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#101A2B] px-5 py-3 text-xs text-[#8EA3C0]">
                <span>
                  Showing {(safePage - 1) * ACCOUNTS_PAGE_SIZE + 1}–
                  {Math.min(safePage * ACCOUNTS_PAGE_SIZE, filtered.length)} of {filtered.length} accounts
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#1F314D] px-2.5 py-1 text-xs font-medium text-[#EEF4FC] hover:bg-[#142238] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Prev
                  </button>
                  <span className="font-mono tabular-nums text-[#EEF4FC]">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#1F314D] px-2.5 py-1 text-xs font-medium text-[#EEF4FC] hover:bg-[#142238] disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Transparent scoring weights reference */}
      <section className="rounded-xl border border-[#1F314D] bg-[#101A2B] px-5 py-4">
        <h3 className="text-xs font-semibold text-[#EEF4FC]">Deterministic Risk Weighting Model</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[#8EA3C0]">
          Penalties per account (capped at 100 risk points): Breached password (+{RISK_WEIGHTS.breachedPassword}), Suspicious activity (+{RISK_WEIGHTS.suspiciousActivity}), Reused password (+{RISK_WEIGHTS.reusedPassword}), MFA disabled (+{RISK_WEIGHTS.mfaDisabled}), Unknown devices unreviewed (+{RISK_WEIGHTS.unknownDevicesUnreviewed}), Recovery unreviewed (+{RISK_WEIGHTS.recoveryUnreviewed}), Active sessions unreviewed (+{RISK_WEIGHTS.activeSessionsUnreviewed}), SMS-only MFA (+{RISK_WEIGHTS.smsMfaWeakness}), Breach check unavailable (+{RISK_WEIGHTS.breachCheckUnavailable}), Breach unchecked (+{RISK_WEIGHTS.breachUnchecked}). Account criticality multiplies recommendation priority without double-counting breached passwords.
        </p>
      </section>

      {/* Add / Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D19]/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-modal-title"
          onClick={() => setEditing(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#2B4266] bg-[#142238] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="account-modal-title" className="text-lg font-semibold text-[#EEF4FC]">
                  {editing.isNew ? 'Add Account Metadata' : 'Edit Account Metadata'}
                </h3>
                <p className="mt-1 text-xs text-[#8EA3C0]">
                  Enter only non-sensitive labels and security settings—never actual passwords or email addresses.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1.5 text-[#8EA3C0] hover:bg-[#1F314D] hover:text-[#EEF4FC]"
                aria-label="Close modal"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="acc-alias" className="block text-xs font-medium text-[#8EA3C0]">
                  Service name or alias
                </label>
                <input
                  id="acc-alias"
                  type="text"
                  maxLength={60}
                  value={editing.account.alias}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      account: { ...editing.account, alias: e.target.value },
                    })
                  }
                  placeholder="e.g., Personal Email, University Portal"
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#2B4266] bg-[#080D19] px-3 py-2 text-sm text-[#EEF4FC] placeholder:text-[#8EA3C0]/60 focus:border-[#3987FF] focus:outline-none focus:ring-2 focus:ring-[#3987FF]/30"
                />
                {formError && <p className="mt-1.5 text-xs text-[#F15B72]">{formError}</p>}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="acc-cat" className="block text-xs font-medium text-[#8EA3C0]">
                    Category
                  </label>
                  <select
                    id="acc-cat"
                    value={editing.account.category}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        account: {
                          ...editing.account,
                          category: e.target.value as AccountCategory,
                        },
                      })
                    }
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#2B4266] bg-[#080D19] px-3 py-2 text-sm text-[#EEF4FC] focus:border-[#3987FF] focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="acc-crit" className="block text-xs font-medium text-[#8EA3C0]">
                    Importance / criticality
                  </label>
                  <select
                    id="acc-crit"
                    value={editing.account.criticality}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        account: {
                          ...editing.account,
                          criticality: e.target.value as AccountCriticality,
                        },
                      })
                    }
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#2B4266] bg-[#080D19] px-3 py-2 text-sm text-[#EEF4FC] focus:border-[#3987FF] focus:outline-none"
                  >
                    {CRITICALITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="acc-pw" className="block text-xs font-medium text-[#8EA3C0]">
                    Password status (self-reported)
                  </label>
                  <select
                    id="acc-pw"
                    value={editing.account.passwordStatus}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        account: {
                          ...editing.account,
                          passwordStatus: e.target.value as PasswordStatus,
                        },
                      })
                    }
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#2B4266] bg-[#080D19] px-3 py-2 text-sm text-[#EEF4FC] focus:border-[#3987FF] focus:outline-none"
                  >
                    {PASSWORD_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="acc-mfa-method" className="block text-xs font-medium text-[#8EA3C0]">
                    MFA method
                  </label>
                  <select
                    id="acc-mfa-method"
                    value={editing.account.mfaEnabled ? editing.account.mfaMethod : 'None'}
                    onChange={(e) => {
                      const val = e.target.value as MfaMethod;
                      setEditing({
                        ...editing,
                        account: {
                          ...editing.account,
                          mfaEnabled: val !== 'None',
                          mfaMethod: val,
                        },
                      });
                    }}
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#2B4266] bg-[#080D19] px-3 py-2 text-sm text-[#EEF4FC] focus:border-[#3987FF] focus:outline-none"
                  >
                    {MFA_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m === 'None' ? 'Disabled (No MFA)' : m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="acc-breach-status" className="block text-xs font-medium text-[#8EA3C0]">
                  Breach check status (non-sensitive status label only)
                </label>
                <select
                  id="acc-breach-status"
                  value={
                    editing.account.breachStatus ??
                    (editing.account.passwordStatus === 'Breached' ? 'Compromised' : 'Unchecked')
                  }
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      account: {
                        ...editing.account,
                        breachStatus: e.target.value as BreachAccountStatus,
                        breachCheckedAt: new Date().toISOString(),
                      },
                    })
                  }
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#2B4266] bg-[#080D19] px-3 py-2 text-sm text-[#EEF4FC] focus:border-[#3987FF] focus:outline-none"
                >
                  {BREACH_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
                {(
                  [
                    { key: 'recoveryReviewed', label: 'Recovery options reviewed' },
                    { key: 'unknownDevicesReviewed', label: 'Unknown devices reviewed' },
                    { key: 'activeSessionsReviewed', label: 'Active sessions reviewed' },
                    { key: 'suspiciousActivity', label: 'Recent suspicious activity reported' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex min-h-[42px] cursor-pointer items-center gap-3 rounded-lg border border-[#1F314D] bg-[#101A2B] px-3 py-2 text-xs text-[#EEF4FC]"
                  >
                    <input
                      type="checkbox"
                      checked={editing.account[item.key]}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          account: {
                            ...editing.account,
                            [item.key]: e.target.checked,
                          },
                        })
                      }
                      className="h-4 w-4 accent-[#3987FF]"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#1F314D]">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="min-h-[40px] rounded-lg border border-[#2B4266] px-4 py-2 text-sm font-medium text-[#EEF4FC] hover:bg-[#1F314D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-lg bg-[#3987FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2E78EE]"
                >
                  {editing.isNew ? 'Save Account' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete account entry?"
        description={`Remove "${deleteTarget?.alias ?? ''}" from your local inventory. This updates your Protection Score immediately.`}
        confirmLabel="Delete Account"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteAccount(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
