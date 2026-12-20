import React, { useState, useEffect, useCallback } from 'react';
import { StudioSettings, AdminAccount, AdminRole, AuthenticatedAdmin } from '../../types';
import { ConfirmationModal } from '../../components/ConfirmationModal';

interface AdminSettingsProps {
  settings: StudioSettings;
  authToken: string | null;
  currentUser: AuthenticatedAdmin | null;
  onUpdateSettings: (newSettings: StudioSettings) => void;
  onTokenUpdated: (token: string, user: AuthenticatedAdmin) => void;
  onAuthExpired?: () => void;
  onNavigate?: (view: 'dashboard' | 'projects' | 'jobs' | 'applications' | 'settings') => void;
}

export const AdminSettings: React.FC<AdminSettingsProps> = ({
  settings,
  authToken,
  currentUser,
  onUpdateSettings,
  onTokenUpdated,
  onAuthExpired,
  onNavigate,
}) => {
  const isOwner = currentUser?.role === 'owner';
  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'team' | 'security'>(
    isOwner ? 'profile' : 'security'
  );

  useEffect(() => {
    if (!isOwner && activeSubTab !== 'security') {
      setActiveSubTab('security');
    }
  }, [isOwner, activeSubTab]);

  // Studio Profile states (Owner only)
  const [name, setName] = useState(settings.profile.name);
  const [regNum, setRegNum] = useState(settings.profile.registrationNumber);
  const [address, setAddress] = useState(settings.profile.hqAddress);
  const [email, setEmail] = useState(settings.profile.contactEmail);
  const [phone, setPhone] = useState(settings.profile.phoneNumber);
  const [twoFactor, setTwoFactor] = useState(settings.security?.twoFactorEnabled || false);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    setName(settings.profile.name);
    setRegNum(settings.profile.registrationNumber);
    setAddress(settings.profile.hqAddress);
    setEmail(settings.profile.contactEmail);
    setPhone(settings.profile.phoneNumber);
    setTwoFactor(settings.security?.twoFactorEnabled || false);
  }, [settings]);

  // Approved Admin Accounts (Owner only, backed by PostgreSQL)
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [envAllowedEmails, setEnvAllowedEmails] = useState<string[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);

  // Add Account Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<AdminRole>('editor');
  const [newPassword, setNewPassword] = useState('');
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<AdminAccount | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  // Remove Confirmation Modal
  const [accountToRemove, setAccountToRemove] = useState<AdminAccount | null>(null);

  // Self-Service Password Change (Owner & Editor)
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [confirmNextPassword, setConfirmNextPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwFeedback, setPwFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showNotice = (msg: string) => {
    setErrorBanner(null);
    setSavedFeedback(msg);
    setTimeout(() => setSavedFeedback(null), 3500);
  };

  const fetchAccounts = useCallback(async () => {
    if (!isOwner || !authToken) return;
    setLoadingAccounts(true);
    try {
      const res = await fetch('/api/admin/accounts', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorBanner(data.error || 'Failed to load approved admin emails.');
        return;
      }
      setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
      setEnvAllowedEmails(Array.isArray(data.envAllowedEmails) ? data.envAllowedEmails : []);
    } catch {
      setErrorBanner('Unable to reach server while loading approved accounts.');
    } finally {
      setLoadingAccounts(false);
    }
  }, [isOwner, authToken, onAuthExpired]);

  useEffect(() => {
    if (isOwner && activeSubTab === 'team') {
      fetchAccounts();
    }
  }, [isOwner, activeSubTab, fetchAccounts]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ...settings,
      profile: {
        name,
        registrationNumber: regNum,
        hqAddress: address,
        contactEmail: email,
        phoneNumber: phone,
      },
      security: {
        twoFactorEnabled: twoFactor,
      },
    });
    showNotice('Studio profile saved successfully.');
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    if (!authToken) return;

    if (newPassword.length < 10 || !/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setAddError('Temporary password must be at least 10 characters with letters and numbers.');
      return;
    }

    setAddSubmitting(true);
    try {
      const res = await fetch('/api/admin/accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim().toLowerCase(),
          role: newRole,
          password: newPassword,
        }),
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAddError(data.error || 'Could not add approved email.');
        return;
      }
      setAddModalOpen(false);
      setNewName('');
      setNewEmail('');
      setNewRole('editor');
      setNewPassword('');
      await fetchAccounts();
      showNotice('Approved account created. Share the temporary password securely.');
    } catch {
      setAddError('Network error while creating account.');
    } finally {
      setAddSubmitting(false);
    }
  };

  const handleUpdateAccount = async (account: AdminAccount, patch: { role?: AdminRole; status?: 'active' | 'disabled' }) => {
    if (!authToken) return;
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/admin/accounts/${encodeURIComponent(account.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(patch),
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorBanner(data.error || 'Failed to update account.');
        return;
      }
      await fetchAccounts();
      showNotice(`Updated access for ${account.email}. Existing sessions were refreshed.`);
    } catch {
      setErrorBanner('Network error while updating account.');
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || !authToken) return;
    setResetError(null);

    if (resetPasswordValue.length < 10 || !/[A-Za-z]/.test(resetPasswordValue) || !/[0-9]/.test(resetPasswordValue)) {
      setResetError('New password must be at least 10 characters with letters and numbers.');
      return;
    }

    setResetSubmitting(true);
    try {
      const res = await fetch(`/api/admin/accounts/${encodeURIComponent(resetTarget.id)}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ newPassword: resetPasswordValue }),
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResetError(data.error || 'Failed to reset password.');
        return;
      }
      const targetEmail = resetTarget.email;
      setResetTarget(null);
      setResetPasswordValue('');
      await fetchAccounts();
      showNotice(`Password reset for ${targetEmail}. Active sessions were signed out.`);
    } catch {
      setResetError('Network error while resetting password.');
    } finally {
      setResetSubmitting(false);
    }
  };

  const handleDeleteAccount = async (account: AdminAccount) => {
    if (!authToken) return;
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/admin/accounts/${encodeURIComponent(account.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorBanner(data.error || 'Failed to remove approved account.');
        return;
      }
      await fetchAccounts();
      showNotice(`Removed ${account.email} from approved studio access.`);
    } catch {
      setErrorBanner('Network error while removing account.');
    }
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwFeedback(null);
    if (!authToken) return;

    if (nextPassword.length < 10 || !/[A-Za-z]/.test(nextPassword) || !/[0-9]/.test(nextPassword)) {
      setPwFeedback({
        type: 'error',
        text: 'New password must be at least 10 characters and include both letters and numbers.',
      });
      return;
    }
    if (nextPassword !== confirmNextPassword) {
      setPwFeedback({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    setPwSaving(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword: nextPassword,
        }),
      });
      if (res.status === 401 && currentPassword.length === 0) {
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token || !data.user) {
        setPwFeedback({ type: 'error', text: data.error || 'Could not update password.' });
        return;
      }
      onTokenUpdated(data.token as string, data.user as AuthenticatedAdmin);
      setCurrentPassword('');
      setNextPassword('');
      setConfirmNextPassword('');
      setPwFeedback({
        type: 'success',
        text: 'Password updated. All other sessions have been signed out.',
      });
    } catch {
      setPwFeedback({ type: 'error', text: 'Network error while updating password.' });
    } finally {
      setPwSaving(false);
    }
  };

  const unprovisionedEnvEmails = envAllowedEmails.filter(
    (envEmail) => !accounts.some((acc) => acc.email.toLowerCase() === envEmail.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-[#f8f9fa] overflow-hidden">
      {/* Header */}
      <header className="px-6 md:px-20 py-8 border-b border-[#747878]/15 bg-[#f8f9fa] shrink-0">
        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="md:hidden inline-flex items-center gap-1.5 text-xs label-caps font-bold text-[#a33e00] hover:text-[#000000] mb-3 transition-colors uppercase tracking-wider"
          >
            <span className="material-symbols-outlined text-base">arrow_back</span>
            <span>Back to Dashboard</span>
          </button>
        )}
        <h2 className="font-serif text-3xl md:text-5xl font-bold text-[#000000] mb-2">
          {isOwner ? 'Studio Settings' : 'Account Security'}
        </h2>
        <p className="text-base text-[#444748]">
          {isOwner
            ? 'Manage studio profile details, approved admin access, and security credentials.'
            : 'Update your personal password and review your active session.'}
        </p>

        {/* Sub-Navigation Tabs */}
        <div className="flex flex-wrap gap-8 mt-8">
          {isOwner && (
            <>
              <button
                type="button"
                onClick={() => setActiveSubTab('profile')}
                className={`label-caps pb-2 transition-colors cursor-pointer ${
                  activeSubTab === 'profile'
                    ? 'text-[#000000] border-b-2 border-[#000000] font-bold'
                    : 'text-[#444748] hover:text-[#000000]'
                }`}
              >
                Studio Profile
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab('team')}
                className={`label-caps pb-2 transition-colors cursor-pointer ${
                  activeSubTab === 'team'
                    ? 'text-[#000000] border-b-2 border-[#000000] font-bold'
                    : 'text-[#444748] hover:text-[#000000]'
                }`}
              >
                Approved Emails &amp; Team
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setActiveSubTab('security')}
            className={`label-caps pb-2 transition-colors cursor-pointer ${
              activeSubTab === 'security'
                ? 'text-[#000000] border-b-2 border-[#000000] font-bold'
                : 'text-[#444748] hover:text-[#000000]'
            }`}
          >
            Account Security
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-6 md:px-20 py-12">
        <div className="max-w-3xl mx-auto space-y-10">
          {savedFeedback && (
            <div className="p-4 bg-[#a33e00]/10 border border-[#a33e00] text-[#a33e00] label-caps text-xs">
              {savedFeedback}
            </div>
          )}

          {errorBanner && (
            <div className="p-4 bg-[#ba1a1a]/10 border border-[#ba1a1a] text-[#ba1a1a] text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-base shrink-0">error</span>
              <span>{errorBanner}</span>
            </div>
          )}

          {/* SubTab 1: Studio Profile (Owner only) */}
          {isOwner && activeSubTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-8">
              <div>
                <h3 className="font-serif text-2xl font-bold text-[#000000]">
                  Studio Profile
                </h3>
                <p className="text-sm text-[#444748] mt-1">
                  General studio details and official registration information.
                </p>
              </div>

              <div className="flex flex-col">
                <label className="label-caps text-[#444748] mb-2 uppercase">
                  Studio Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-underline text-lg text-[#000000] py-2"
                />
              </div>

              <div className="flex flex-col">
                <label className="label-caps text-[#444748] mb-2 uppercase">
                  AIA Registration Number
                </label>
                <input
                  type="text"
                  value={regNum}
                  onChange={(e) => setRegNum(e.target.value)}
                  className="input-underline text-base text-[#000000] py-2"
                />
              </div>

              <div className="flex flex-col">
                <label className="label-caps text-[#444748] mb-2 uppercase">
                  HQ Address
                </label>
                <textarea
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full border border-[#747878]/20 p-3 text-base focus:border-[#000000] focus:ring-0 bg-transparent resize-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="flex flex-col">
                  <label className="label-caps text-[#444748] mb-2 uppercase">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-underline text-base text-[#000000] py-2"
                  />
                </div>

                <div className="flex flex-col">
                  <label className="label-caps text-[#444748] mb-2 uppercase">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="input-underline text-base text-[#000000] py-2"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="bg-[#000000] text-white label-caps px-8 py-3 hover:bg-[#a33e00] transition-colors uppercase cursor-pointer"
                >
                  Save Settings
                </button>
              </div>
            </form>
          )}

          {/* SubTab 2: Approved Emails & Team Access (Owner only) */}
          {isOwner && activeSubTab === 'team' && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end border-b border-[#747878]/15 pb-4 gap-4">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-[#000000]">
                    Approved Emails &amp; Roles
                  </h3>
                  <p className="text-sm text-[#444748] mt-1">
                    Only active emails listed below can sign in to the studio admin portal. Owners have full access; Editors can manage Projects and Job Postings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAddError(null);
                    setNewName('');
                    setNewEmail('');
                    setNewRole('editor');
                    setNewPassword('');
                    setAddModalOpen(true);
                  }}
                  className="bg-[#000000] text-white label-caps px-6 py-2.5 hover:bg-[#a33e00] transition-colors uppercase shrink-0 cursor-pointer"
                >
                  + Approve Email
                </button>
              </div>

              {loadingAccounts ? (
                <div className="py-10 text-center text-xs text-[#747878] label-caps uppercase">
                  Loading approved accounts...
                </div>
              ) : (
                <div className="divide-y divide-[#747878]/15 bg-white border border-[#747878]/15">
                  {accounts.length === 0 ? (
                    <div className="p-6 text-sm text-[#444748]">
                      No approved admin accounts found.
                    </div>
                  ) : (
                    accounts.map((acc) => {
                      const isSelf = currentUser?.id === acc.id;
                      const initials = acc.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase();

                      return (
                        <div
                          key={acc.id}
                          className="p-4 sm:p-5 flex flex-col sm:flex-row justify-between sm:items-center gap-4"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="w-10 h-10 bg-[#000000] text-white rounded-full flex items-center justify-center font-bold label-caps text-xs shrink-0">
                              {initials || 'AD'}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-semibold text-base text-[#000000] truncate">
                                  {acc.name}
                                </h4>
                                {isSelf && (
                                  <span className="text-[10px] label-caps text-[#a33e00] font-bold uppercase">
                                    You
                                  </span>
                                )}
                                {acc.status === 'disabled' && (
                                  <span className="text-[10px] label-caps text-[#ba1a1a] font-bold uppercase">
                                    Disabled
                                  </span>
                                )}
                                {acc.mustChangePassword && (
                                  <span className="text-[10px] label-caps text-amber-800 uppercase">
                                    Temp Password
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#444748] truncate">{acc.email}</p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
                            <select
                              aria-label={`Role for ${acc.email}`}
                              value={acc.role}
                              onChange={(e) =>
                                handleUpdateAccount(acc, { role: e.target.value as AdminRole })
                              }
                              className="bg-[#f8f9fa] border border-[#747878]/25 text-xs px-2.5 py-1.5 text-[#000000] cursor-pointer"
                            >
                              <option value="owner">Owner</option>
                              <option value="editor">Editor</option>
                            </select>

                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateAccount(acc, {
                                  status: acc.status === 'active' ? 'disabled' : 'active',
                                })
                              }
                              className="px-2.5 py-1.5 border border-[#747878]/25 text-[11px] label-caps text-[#191c1d] hover:border-[#000000] cursor-pointer"
                            >
                              {acc.status === 'active' ? 'Disable' : 'Enable'}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setResetTarget(acc);
                                setResetPasswordValue('');
                                setResetError(null);
                              }}
                              className="px-2.5 py-1.5 border border-[#747878]/25 text-[11px] label-caps text-[#191c1d] hover:border-[#000000] cursor-pointer"
                            >
                              Reset Password
                            </button>

                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => setAccountToRemove(acc)}
                                className="text-[11px] text-[#ba1a1a] hover:underline label-caps cursor-pointer px-1"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Server Environment Allowlist Overview */}
              {envAllowedEmails.length > 0 && (
                <div className="p-5 bg-[#f3f4f5] border border-[#747878]/20 space-y-3">
                  <h4 className="label-caps text-xs font-bold text-[#000000] uppercase">
                    Server Allowlist (ADMIN_ALLOWED_EMAILS)
                  </h4>
                  <p className="text-xs text-[#444748]">
                    Emails configured in the server environment. Provision any pending email with an initial password so they can sign in.
                  </p>
                  <div className="divide-y divide-[#747878]/15">
                    {envAllowedEmails.map((envEmail) => {
                      const isProvisioned = !unprovisionedEnvEmails.includes(envEmail);
                      return (
                        <div key={envEmail} className="py-2 flex items-center justify-between gap-3 text-xs">
                          <span className="font-mono text-[#191c1d] truncate">{envEmail}</span>
                          {isProvisioned ? (
                            <span className="label-caps text-[10px] text-emerald-800 uppercase">Provisioned</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setAddError(null);
                                setNewEmail(envEmail);
                                setNewName(envEmail.split('@')[0]);
                                setNewRole('owner');
                                setNewPassword('');
                                setAddModalOpen(true);
                              }}
                              className="label-caps text-[10px] text-[#a33e00] font-bold hover:underline uppercase cursor-pointer"
                            >
                              Not yet provisioned — Add
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SubTab 3: Account Security (Owner & Editor) */}
          {activeSubTab === 'security' && (
            <div className="space-y-8">
              <div>
                <h3 className="font-serif text-2xl font-bold text-[#000000]">
                  Account Security
                </h3>
                <p className="text-sm text-[#444748] mt-1">
                  Manage your personal password and review your current portal session.
                </p>
              </div>

              {currentUser?.mustChangePassword && (
                <div className="p-4 bg-amber-50 border-l-2 border-amber-600 text-amber-900 text-xs flex items-start gap-2">
                  <span className="material-symbols-outlined text-base shrink-0 mt-0.5">warning</span>
                  <span>
                    You are signed in with a temporary password. Please set a new personal password below.
                  </span>
                </div>
              )}

              {/* Change My Password */}
              <form
                onSubmit={handleChangeOwnPassword}
                className="p-6 bg-white border border-[#747878]/15 space-y-5"
              >
                <div>
                  <h4 className="font-semibold text-base text-[#000000]">
                    Change My Password
                  </h4>
                  <p className="text-xs text-[#444748] mt-0.5">
                    Use at least 10 characters with a mix of letters and numbers.
                  </p>
                </div>

                {pwFeedback && (
                  <div
                    className={`p-3 text-xs border-l-2 ${
                      pwFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                        : 'bg-[#ba1a1a]/10 border-[#ba1a1a] text-[#ba1a1a]'
                    }`}
                  >
                    {pwFeedback.text}
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex flex-col">
                    <label className="label-caps text-[11px] text-[#444748] mb-1.5">
                      Current Password
                    </label>
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="input-underline text-sm py-2"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="flex flex-col">
                      <label className="label-caps text-[11px] text-[#444748] mb-1.5">
                        New Password
                      </label>
                      <input
                        type="password"
                        required
                        autoComplete="new-password"
                        value={nextPassword}
                        onChange={(e) => setNextPassword(e.target.value)}
                        className="input-underline text-sm py-2"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="label-caps text-[11px] text-[#444748] mb-1.5">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        required
                        autoComplete="new-password"
                        value={confirmNextPassword}
                        onChange={(e) => setConfirmNextPassword(e.target.value)}
                        className="input-underline text-sm py-2"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={pwSaving}
                    className="bg-[#000000] text-white label-caps px-6 py-2.5 text-xs hover:bg-[#a33e00] transition-colors uppercase disabled:opacity-50 cursor-pointer"
                  >
                    {pwSaving ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>

              {isOwner && (
                <div className="p-6 bg-white border border-[#747878]/15 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h4 className="font-semibold text-base text-[#000000]">
                        Two-Factor Authentication Preference
                      </h4>
                      <p className="text-xs text-[#444748]">
                        Studio policy toggle stored with your studio settings.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = !twoFactor;
                        setTwoFactor(updated);
                        onUpdateSettings({
                          ...settings,
                          security: { twoFactorEnabled: updated },
                        });
                      }}
                      className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                        twoFactor ? 'bg-[#000000]' : 'bg-[#e1e3e4]'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform ${
                          twoFactor ? 'translate-x-6' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}

              <div className="p-6 bg-white border border-[#747878]/15 space-y-2">
                <h4 className="font-semibold text-base text-[#000000]">
                  Current Session
                </h4>
                <div className="text-sm text-[#444748] flex flex-wrap justify-between items-center gap-2">
                  <span>
                    {currentUser?.email} ({currentUser?.role === 'owner' ? 'Owner' : 'Editor'})
                  </span>
                  <span className="label-caps text-emerald-700 text-xs font-bold">In-Memory Token</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Approve Email Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#f8f9fa] w-full max-w-md border border-[#747878]/30 p-8 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="absolute top-4 right-4 text-[#000000] hover:text-[#a33e00] cursor-pointer"
              aria-label="Close modal"
            >
              <span className="material-symbols-outlined text-2xl">close</span>
            </button>

            <h3 className="font-serif text-2xl font-bold text-[#000000] mb-6">
              Approve Admin Email
            </h3>

            {addError && (
              <div className="mb-4 p-3 bg-[#ba1a1a]/10 border-l-2 border-[#ba1a1a] text-[#ba1a1a] text-xs">
                {addError}
              </div>
            )}

            <form onSubmit={handleAddAccount} className="flex flex-col gap-5">
              <div>
                <label className="label-caps text-[#444748] block mb-1.5 text-[11px] uppercase">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sarah Chen"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="input-underline text-base w-full py-2"
                />
              </div>

              <div>
                <label className="label-caps text-[#444748] block mb-1.5 text-[11px] uppercase">Approved Email *</label>
                <input
                  type="email"
                  required
                  placeholder="sarah@nwa.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="input-underline text-base w-full py-2"
                />
              </div>

              <div>
                <label className="label-caps text-[#444748] block mb-1.5 text-[11px] uppercase">Access Role *</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as AdminRole)}
                  className="input-underline text-base w-full py-2 cursor-pointer"
                >
                  <option value="editor">Editor (Projects &amp; Job Postings only)</option>
                  <option value="owner">Owner (Full Studio Access)</option>
                </select>
              </div>

              <div>
                <label className="label-caps text-[#444748] block mb-1.5 text-[11px] uppercase">
                  Temporary Password *
                </label>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  placeholder="Min 10 chars, letters & numbers"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input-underline text-base w-full py-2"
                />
              </div>

              <div className="flex justify-end gap-4 pt-3">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-6 py-2.5 border border-[#000000] label-caps text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSubmitting}
                  className="px-6 py-2.5 bg-[#000000] text-white label-caps text-xs hover:bg-[#a33e00] uppercase disabled:opacity-50 cursor-pointer"
                >
                  {addSubmitting ? 'Adding...' : 'Approve Email'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#f8f9fa] w-full max-w-md border border-[#747878]/30 p-8 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              className="absolute top-4 right-4 text-[#000000] hover:text-[#a33e00] cursor-pointer"
              aria-label="Close modal"
            >
              <span className="material-symbols-outlined text-2xl">close</span>
            </button>

            <h3 className="font-serif text-2xl font-bold text-[#000000] mb-2">
              Reset Password
            </h3>
            <p className="text-xs text-[#444748] mb-5">
              Set a new temporary password for <strong>{resetTarget.email}</strong>. Their current sessions will be signed out immediately.
            </p>

            {resetError && (
              <div className="mb-4 p-3 bg-[#ba1a1a]/10 border-l-2 border-[#ba1a1a] text-[#ba1a1a] text-xs">
                {resetError}
              </div>
            )}

            <form onSubmit={handleResetPasswordSubmit} className="space-y-5">
              <div>
                <label className="label-caps text-[#444748] block mb-1.5 text-[11px] uppercase">
                  New Temporary Password *
                </label>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  placeholder="Min 10 chars, letters & numbers"
                  value={resetPasswordValue}
                  onChange={(e) => setResetPasswordValue(e.target.value)}
                  className="input-underline text-base w-full py-2"
                />
              </div>

              <div className="flex justify-end gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-6 py-2.5 border border-[#000000] label-caps text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetSubmitting}
                  className="px-6 py-2.5 bg-[#000000] text-white label-caps text-xs hover:bg-[#a33e00] uppercase disabled:opacity-50 cursor-pointer"
                >
                  {resetSubmitting ? 'Resetting...' : 'Reset Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Removing Approved Account */}
      <ConfirmationModal
        isOpen={!!accountToRemove}
        title="Remove Approved Access"
        message={
          accountToRemove ? (
            <p>
              Are you sure you want to remove{' '}
              <strong className="text-[#000000] font-semibold">{accountToRemove.name}</strong> (
              <span className="font-mono text-xs">{accountToRemove.email}</span>)?
              They will immediately lose access to the studio administration portal.
            </p>
          ) : null
        }
        confirmLabel="Remove Access"
        onConfirm={() => {
          if (accountToRemove) {
            handleDeleteAccount(accountToRemove);
            setAccountToRemove(null);
          }
        }}
        onCancel={() => setAccountToRemove(null)}
      />
    </div>
  );
};
