import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Check, AlertCircle } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import type { AuthUser } from '../../types/storage';
import type { AppView } from '../FolioTopBand';

interface AuthPagesProps {
  mode: 'login' | 'register';
  onSwitchMode: (mode: 'login' | 'register') => void;
  onSuccessAuth: (user: AuthUser) => void;
  onBackToLanding: (view: AppView) => void;
}

export const AuthPages: React.FC<AuthPagesProps> = ({
  mode,
  onSwitchMode,
  onSuccessAuth,
  onBackToLanding,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem('tgcloud.rememberedEmail') || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(email));
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showForgotNote, setShowForgotNote] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const pwChecks = {
    minLength: password.length >= 8,
    hasNumberOrSymbol: /[\d!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
    matches: password.length > 0 && password === confirmPassword,
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setErrorMsg('Please enter your full name (at least 2 characters).');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setErrorMsg('Please enter a valid email address.');
        return;
      }
      if (!pwChecks.minLength) {
        setErrorMsg('Password must be at least 8 characters long.');
        return;
      }
      if (!pwChecks.matches) {
        setErrorMsg('Password and confirmation do not match.');
        return;
      }

      setLoading(true);
      try {
        const session = await apiClient.register(fullName.trim(), email.trim(), password);
        setSuccessMsg('Account registered. Redirecting to your personal cloud dashboard...');
        setTimeout(() => onSuccessAuth(session.user), 450);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const session = await apiClient.login(email.trim(), password);
      try {
        if (rememberMe) {
          localStorage.setItem('tgcloud.rememberedEmail', email.trim());
        } else {
          localStorage.removeItem('tgcloud.rememberedEmail');
        }
      } catch {
        setErrorMsg(null);
      }
      onSuccessAuth(session.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="pt-[40px] min-h-screen" style={{ background: 'var(--paper)' }}>
      <div className="spread-container py-10 lg:py-16">
        <div className="mb-6">
          <button
            type="button"
            onClick={() => onBackToLanding('landing')}
            className="inline-flex items-center gap-2 text-[13px] font-medium bg-transparent border-0 p-0 cursor-pointer hover:underline"
            style={{ color: 'var(--ink-2)' }}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to project overview</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 border" style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}>
          <div
            className="lg:col-span-5 p-6 sm:p-8 border-b lg:border-b-0 lg:border-r flex flex-col justify-between gap-8"
            style={{ borderColor: 'var(--rule)' }}
          >
            <div>
              <p className="font-mono-meta text-[11px] font-semibold mb-3" style={{ color: 'var(--violet-ink)' }}>
                {mode === 'login' ? 'AUTHENTICATION / SIGN IN' : 'AUTHENTICATION / REGISTER'}
              </p>
              <h1
                className="font-normal tracking-[-0.03em] leading-[1.06] mb-4"
                style={{ fontSize: 'clamp(30px, 3vw, 44px)', color: 'var(--ink)' }}
              >
                {mode === 'login' ? 'Access your Telegram cloud library.' : 'Create your private storage workspace.'}
              </h1>
              <p className="text-[14px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                Sessions authenticate against the backend REST API using salted server-side password
                hashes. Your files remain isolated to your own user account.
              </p>
            </div>

            <div className="space-y-2 pt-6 border-t" style={{ borderColor: 'var(--rule)' }}>
              <div className="font-mono-meta text-[11px] uppercase tracking-wider" style={{ color: 'var(--ink-3)' }}>
                Security Guarantees
              </div>
              <p className="text-[13px] leading-snug" style={{ color: 'var(--ink-2)' }}>
                Secured · Free Forever. Telegram Bot Tokens remain strictly on the server, and every
                upload or download verifies user ownership before streaming.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10">
            <div className="seg-group mb-6" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                aria-pressed={mode === 'login'}
                className="seg-btn"
                onClick={() => {
                  setErrorMsg(null);
                  setSuccessMsg(null);
                  onSwitchMode('login');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                aria-pressed={mode === 'register'}
                className="seg-btn"
                onClick={() => {
                  setErrorMsg(null);
                  setSuccessMsg(null);
                  onSwitchMode('register');
                }}
              >
                Create Account
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 border p-3 flex items-start gap-2.5 text-[13px]"
                style={{
                  borderColor: 'var(--vermilion)',
                  background: 'var(--paper)',
                  color: 'var(--vermilion-ink)',
                }}
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="mb-5 border p-3 flex items-start gap-2.5 text-[13px]"
                style={{
                  borderColor: 'var(--violet-500)',
                  background: 'var(--paper)',
                  color: 'var(--violet-ink)',
                }}
              >
                <Check className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-fullname" className="block text-[13px] font-medium mb-1.5" style={{ color: 'var(--ink)' }}>
                    Full name
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ada Lovelace"
                    className="w-full h-10 px-3 border text-[14px]"
                    style={{
                      borderColor: 'var(--ink)',
                      background: 'var(--paper)',
                      color: 'var(--ink)',
                    }}
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-[13px] font-medium mb-1.5" style={{ color: 'var(--ink)' }}>
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="engineer@domain.org"
                  className="w-full h-10 px-3 border text-[14px]"
                  style={{
                    borderColor: 'var(--ink)',
                    background: 'var(--paper)',
                    color: 'var(--ink)',
                  }}
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-[13px] font-medium mb-1.5" style={{ color: 'var(--ink)' }}>
                  Password
                </label>
                <div className="relative flex items-center">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full h-10 px-3 pr-10 border text-[14px]"
                    style={{
                      borderColor: 'var(--ink)',
                      background: 'var(--paper)',
                      color: 'var(--ink)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 bg-transparent border-0 p-1 cursor-pointer"
                    style={{ color: 'var(--ink-2)' }}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <>
                  <div>
                    <label htmlFor="auth-confirm" className="block text-[13px] font-medium mb-1.5" style={{ color: 'var(--ink)' }}>
                      Confirm password
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="auth-confirm"
                        type={showConfirm ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        className="w-full h-10 px-3 pr-10 border text-[14px]"
                        style={{
                          borderColor: 'var(--ink)',
                          background: 'var(--paper)',
                          color: 'var(--ink)',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((v) => !v)}
                        className="absolute right-2.5 bg-transparent border-0 p-1 cursor-pointer"
                        style={{ color: 'var(--ink-2)' }}
                        aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                      >
                        {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="border p-3 space-y-1 text-[12px]" style={{ borderColor: 'var(--rule)', background: 'var(--paper)' }}>
                    <div className="flex items-center gap-2" style={{ color: pwChecks.minLength ? 'var(--violet-ink)' : 'var(--ink-3)' }}>
                      <Check className="h-3.5 w-3.5" />
                      <span>At least 8 characters</span>
                    </div>
                    <div className="flex items-center gap-2" style={{ color: pwChecks.hasNumberOrSymbol ? 'var(--violet-ink)' : 'var(--ink-3)' }}>
                      <Check className="h-3.5 w-3.5" />
                      <span>Includes a number or symbol (recommended)</span>
                    </div>
                    <div className="flex items-center gap-2" style={{ color: pwChecks.matches ? 'var(--violet-ink)' : 'var(--ink-3)' }}>
                      <Check className="h-3.5 w-3.5" />
                      <span>Passwords match</span>
                    </div>
                  </div>
                </>
              )}

              {mode === 'login' && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer" style={{ color: 'var(--ink-2)' }}>
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 accent-[var(--violet-ink)]"
                    />
                    <span>Remember email on this browser</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotNote((v) => !v)}
                    className="text-[13px] font-medium underline underline-offset-4 bg-transparent border-0 p-0 cursor-pointer"
                    style={{ color: 'var(--violet-ink)' }}
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {mode === 'login' && showForgotNote && (
                <div className="border p-3 text-[12px] leading-relaxed" style={{ borderColor: 'var(--rule)', background: 'var(--paper)', color: 'var(--ink-2)' }}>
                  Self-hosted accounts store salted password hashes in SQLite. If you need a password
                  reset on your instance, reset the user row via the backend CLI or register a fresh
                  account.
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="folio-btn folio-btn--primary w-full"
                >
                  {loading
                    ? mode === 'login'
                      ? 'Authenticating...'
                      : 'Creating account...'
                    : mode === 'login'
                      ? 'Sign In to Cloud Storage'
                      : 'Register Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
};
