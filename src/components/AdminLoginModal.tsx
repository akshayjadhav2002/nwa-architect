import React, { useState, useEffect } from 'react';
import { AuthenticatedAdmin } from '../types';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: AuthenticatedAdmin, token: string) => void;
  sessionNotice?: string | null;
}

interface SetupStatus {
  needsSetup: boolean;
  requiresBootstrapPasscode: boolean;
  envAllowlistConfigured: boolean;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  sessionNotice,
}) => {
  const [setupStatus, setSetupStatus] = useState<SetupStatus | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  // Sign In fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // First-Run Owner Setup fields
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [bootstrapPasscode, setBootstrapPasscode] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setError(null);
    setPassword('');
    setConfirmPassword('');
    setBootstrapPasscode('');
    setCheckingStatus(true);

    fetch('/api/auth/setup-status')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Status check failed'))))
      .then((data: SetupStatus) => {
        if (!cancelled) {
          setSetupStatus({
            needsSetup: Boolean(data.needsSetup),
            requiresBootstrapPasscode: Boolean(data.requiresBootstrapPasscode),
            envAllowlistConfigured: Boolean(data.envAllowlistConfigured),
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSetupStatus({
            needsSetup: false,
            requiresBootstrapPasscode: false,
            envAllowlistConfigured: false,
          });
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingStatus(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isSetupMode = Boolean(setupStatus?.needsSetup);

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setError('Please enter your approved studio email.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success || !data.token || !data.user) {
        setIsLoading(false);
        setError(data.error || 'Invalid email or password. Access is restricted to approved studio accounts.');
        return;
      }

      setIsLoading(false);
      setPassword('');
      onLoginSuccess(data.user as AuthenticatedAdmin, data.token as string);
    } catch {
      setIsLoading(false);
      setError('Unable to reach the authentication service. Please try again.');
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setError('Please enter the Owner full name.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid approved email address.');
      return;
    }
    if (password.length < 10 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setError('Password must be at least 10 characters and include both letters and numbers.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (setupStatus?.requiresBootstrapPasscode && !bootstrapPasscode.trim()) {
      setError('Please enter the server setup passcode to claim Owner access.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          password,
          bootstrapPasscode: bootstrapPasscode.trim() || undefined,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success || !data.token || !data.user) {
        setIsLoading(false);
        setError(data.error || 'Unable to complete initial Owner setup.');
        return;
      }

      setIsLoading(false);
      setPassword('');
      setConfirmPassword('');
      setBootstrapPasscode('');
      onLoginSuccess(data.user as AuthenticatedAdmin, data.token as string);
    } catch {
      setIsLoading(false);
      setError('Unable to reach the authentication service. Please try again.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-[#000000]/60 backdrop-blur-sm animate-fadeIn overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md max-h-[92vh] sm:max-h-[88vh] bg-[#ffffff] border border-[#747878]/20 shadow-2xl flex flex-col overflow-hidden transition-all duration-300 my-auto rounded-sm"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Architectural Accent Line */}
        <div className="h-1 bg-[#a33e00] w-full shrink-0" />

        {/* Header Section */}
        <div className="p-6 sm:p-8 pb-4 sm:pb-6 border-b border-[#747878]/15 bg-[#f8f9fa] flex justify-between items-start shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="material-symbols-outlined text-[#a33e00] text-xl">
                {isSetupMode ? 'verified_user' : 'admin_panel_settings'}
              </span>
              <span className="label-caps text-[#a33e00] tracking-widest text-[11px]">
                {isSetupMode ? 'First-Run Configuration' : 'Approved Access Only'}
              </span>
            </div>
            <h2 className="font-serif text-2xl font-bold text-[#000000] tracking-tight">
              {isSetupMode ? 'Initial Owner Setup' : 'Studio Portal Sign In'}
            </h2>
            <p className="text-xs text-[#444748] mt-1 font-sans">
              {isSetupMode
                ? 'Create the primary Owner account for the NWA Architects studio portal. This step locks permanently once completed.'
                : 'Sign in with your approved email and personal password.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-[#444748] hover:text-[#000000] p-1 rounded-full transition-colors focus:outline-none cursor-pointer"
            aria-label="Close login dialog"
          >
            <span className="material-symbols-outlined text-2xl">close</span>
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-8 space-y-5 overflow-y-auto flex-1">
          {sessionNotice && !error && (
            <div className="p-3 bg-amber-50 border-l-2 border-amber-600 text-amber-900 text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-sm shrink-0">info</span>
              <span>{sessionNotice}</span>
            </div>
          )}

          {error && (
            <div className="p-3 bg-[#ba1a1a]/10 border-l-2 border-[#ba1a1a] text-[#ba1a1a] text-xs flex items-start gap-2">
              <span className="material-symbols-outlined text-sm shrink-0 mt-0.5">error</span>
              <span>{error}</span>
            </div>
          )}

          {checkingStatus ? (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-xs text-[#444748]">
              <span className="inline-block w-6 h-6 border-2 border-[#000000] border-t-transparent rounded-full animate-spin" />
              <span className="label-caps uppercase tracking-wider">Checking portal status...</span>
            </div>
          ) : isSetupMode ? (
            <form onSubmit={handleSetupSubmit} className="space-y-4">
              {setupStatus?.envAllowlistConfigured && (
                <div className="bg-[#f3f4f5] p-3 border border-[#747878]/15 text-xs text-[#444748] flex items-start gap-2">
                  <span className="material-symbols-outlined text-sm text-[#a33e00] shrink-0 mt-0.5">policy</span>
                  <span>
                    An approved owner allowlist is configured on the server. Use an email from that list to initialize the portal.
                  </span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block label-caps text-[11px] text-[#444748]">
                  Full Name
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#747878]">
                    badge
                  </span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Principal Architect Name"
                    required
                    autoComplete="name"
                    className="w-full bg-[#f8f9fa] border border-[#747878]/25 pl-10 pr-4 py-2.5 text-sm text-[#191c1d] focus:outline-none focus:border-[#000000] focus:bg-white transition-all font-sans"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block label-caps text-[11px] text-[#444748]">
                  Approved Owner Email
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#747878]">
                    mail
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@yourstudio.com"
                    required
                    autoComplete="email"
                    className="w-full bg-[#f8f9fa] border border-[#747878]/25 pl-10 pr-4 py-2.5 text-sm text-[#191c1d] focus:outline-none focus:border-[#000000] focus:bg-white transition-all font-sans"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block label-caps text-[11px] text-[#444748]">
                  New Password
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#747878]">
                    lock
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 10 chars, letters & numbers"
                    required
                    autoComplete="new-password"
                    className="w-full bg-[#f8f9fa] border border-[#747878]/25 pl-10 pr-10 py-2.5 text-sm text-[#191c1d] focus:outline-none focus:border-[#000000] focus:bg-white transition-all font-sans"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#747878] hover:text-[#000000] focus:outline-none cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <span className="material-symbols-outlined text-lg">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block label-caps text-[11px] text-[#444748]">
                  Confirm Password
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#747878]">
                    lock_reset
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    required
                    autoComplete="new-password"
                    className="w-full bg-[#f8f9fa] border border-[#747878]/25 pl-10 pr-4 py-2.5 text-sm text-[#191c1d] focus:outline-none focus:border-[#000000] focus:bg-white transition-all font-sans"
                  />
                </div>
              </div>

              {setupStatus?.requiresBootstrapPasscode && (
                <div className="space-y-1.5">
                  <label className="block label-caps text-[11px] text-[#444748]">
                    Server Setup Passcode
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#747878]">
                      key
                    </span>
                    <input
                      type="password"
                      value={bootstrapPasscode}
                      onChange={(e) => setBootstrapPasscode(e.target.value)}
                      placeholder="Configured setup passcode"
                      required
                      autoComplete="off"
                      className="w-full bg-[#f8f9fa] border border-[#747878]/25 pl-10 pr-4 py-2.5 text-sm text-[#191c1d] focus:outline-none focus:border-[#000000] focus:bg-white transition-all font-sans"
                    />
                  </div>
                </div>
              )}

              <div className="pt-2 flex flex-col gap-2.5">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-[#000000] text-white label-caps py-3 px-6 hover:bg-[#a33e00] transition-colors duration-300 uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50 text-xs font-semibold cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Initializing Owner...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Owner Account</span>
                      <span className="material-symbols-outlined text-sm">arrow_forward</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full bg-transparent text-[#444748] hover:text-[#000000] label-caps py-1.5 text-center text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Return to Website
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSignInSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block label-caps text-[11px] text-[#444748]">
                  Approved Email
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#747878]">
                    mail
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@studio.com"
                    required
                    autoComplete="email"
                    className="w-full bg-[#f8f9fa] border border-[#747878]/25 pl-10 pr-4 py-2.5 text-sm text-[#191c1d] focus:outline-none focus:border-[#000000] focus:bg-white transition-all font-sans"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block label-caps text-[11px] text-[#444748]">
                  Password
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#747878]">
                    lock
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••"
                    required
                    autoComplete="current-password"
                    className="w-full bg-[#f8f9fa] border border-[#747878]/25 pl-10 pr-10 py-2.5 text-sm text-[#191c1d] focus:outline-none focus:border-[#000000] focus:bg-white transition-all font-sans"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#747878] hover:text-[#000000] focus:outline-none cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <span className="material-symbols-outlined text-lg">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-[#747878] leading-relaxed">
                Sessions expire automatically when you close this tab or sign out. Need access? Ask a Studio Owner to approve your email.
              </p>

              <div className="pt-2 flex flex-col gap-2.5">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-[#000000] text-white label-caps py-3 px-6 hover:bg-[#a33e00] transition-colors duration-300 uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50 text-xs font-semibold cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <span>Enter Studio Admin</span>
                      <span className="material-symbols-outlined text-sm">arrow_forward</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full bg-transparent text-[#444748] hover:text-[#000000] label-caps py-1.5 text-center text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Return to Website
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer info */}
        <div className="px-8 py-3 bg-[#f3f4f5] border-t border-[#747878]/15 text-center text-[10px] text-[#747878] label-caps">
          NWA Architects • Protected Studio Portal
        </div>
      </div>
    </div>
  );
};
