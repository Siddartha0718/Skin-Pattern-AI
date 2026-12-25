import { useState, type FormEvent } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import type { PatientProfile } from '../types.ts';

interface AuthCardProps {
  googleBusy: boolean;
  onGoogleSignIn: () => void;
  onCustomAuthSuccess: (token: string, profile: PatientProfile) => void;
  initialMode?: 'register' | 'login';
}

export function AuthCard({
  googleBusy,
  onGoogleSignIn,
  onCustomAuthSuccess,
  initialMode = 'register',
}: AuthCardProps) {
  const [mode, setMode] = useState<'register' | 'login'>(initialMode);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleModeChange = (nextMode: 'register' | 'login') => {
    setMode(nextMode);
    setErrorMessage('');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');

    if (mode === 'register') {
      if (username.trim().length < 3) {
        setErrorMessage('Please enter a user name of at least 3 characters.');
        return;
      }
      if (password.length < 8) {
        setErrorMessage('Please choose a password of at least 8 characters.');
        return;
      }
      if (phone.replace(/\D/g, '').length < 7) {
        setErrorMessage('Please enter a valid phone number.');
        return;
      }
      if (!email.includes('@') || !email.includes('.')) {
        setErrorMessage('Please enter a valid email address.');
        return;
      }
    } else if (!identifier.trim() || !password) {
      setErrorMessage('Please enter your user name (or email) and password.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? {
              username: username.trim(),
              password,
              phone: phone.trim(),
              email: email.trim(),
            }
          : {
              identifier: identifier.trim(),
              password,
            };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as {
        token?: string;
        profile?: PatientProfile;
        error?: string;
      };

      if (!response.ok || !data.token || !data.profile) {
        setErrorMessage(
          data.error ||
            (mode === 'register'
              ? 'Could not create your account right now.'
              : 'Could not sign you in right now.'),
        );
        return;
      }

      onCustomAuthSuccess(data.token, data.profile);
    } catch {
      setErrorMessage('Could not reach the server. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="auth-panel"
      className="bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl p-6 sm:p-7 flex flex-col justify-between"
    >
      <div>
        <div
          role="tablist"
          aria-label="Account access"
          className="grid grid-cols-2 gap-1 p-1 bg-[#EFF3F5] rounded-lg mb-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => handleModeChange('register')}
            className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'register'
                ? 'bg-[#FFFFFF] text-[#14232B] shadow-sm'
                : 'text-[#52646E] hover:text-[#14232B]'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => handleModeChange('login')}
            className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'login'
                ? 'bg-[#FFFFFF] text-[#14232B] shadow-sm'
                : 'text-[#52646E] hover:text-[#14232B]'
            }`}
          >
            Sign In
          </button>
        </div>

        <h2 className="font-display text-xl font-bold text-[#14232B] mb-1">
          {mode === 'register' ? 'Patient registration' : 'Welcome back'}
        </h2>
        <p className="text-sm text-[#52646E] mb-5">
          {mode === 'register'
            ? 'Enter your details below to upload skin photos and save your history.'
            : 'Sign in to access your saved photos, reports, and confidence scores.'}
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          {mode === 'register' ? (
            <>
              <div>
                <label
                  htmlFor="auth-username"
                  className="block text-sm font-medium text-[#14232B] mb-1"
                >
                  User name
                </label>
                <input
                  id="auth-username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your user name"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#DCE4E8] rounded-lg text-[#14232B] placeholder:text-[#7E909A] focus:outline-none focus:border-[#0F766E]"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-medium text-[#14232B] mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-[#FFFFFF] border border-[#DCE4E8] rounded-lg text-[#14232B] placeholder:text-[#7E909A] focus:outline-none focus:border-[#0F766E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#52646E] hover:text-[#14232B] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-phone"
                  className="block text-sm font-medium text-[#14232B] mb-1"
                >
                  Phone
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#DCE4E8] rounded-lg text-[#14232B] placeholder:text-[#7E909A] focus:outline-none focus:border-[#0F766E] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-sm font-medium text-[#14232B] mb-1"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#DCE4E8] rounded-lg text-[#14232B] placeholder:text-[#7E909A] focus:outline-none focus:border-[#0F766E]"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label
                  htmlFor="auth-identifier"
                  className="block text-sm font-medium text-[#14232B] mb-1"
                >
                  User name or Email
                </label>
                <input
                  id="auth-identifier"
                  type="text"
                  autoComplete="username"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter your user name or email"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#DCE4E8] rounded-lg text-[#14232B] placeholder:text-[#7E909A] focus:outline-none focus:border-[#0F766E]"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-login-password"
                  className="block text-sm font-medium text-[#14232B] mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-[#FFFFFF] border border-[#DCE4E8] rounded-lg text-[#14232B] placeholder:text-[#7E909A] focus:outline-none focus:border-[#0F766E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#52646E] hover:text-[#14232B] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || googleBusy}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D625C] rounded-lg transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>{mode === 'register' ? 'Creating Account...' : 'Signing In...'}</span>
              </>
            ) : (
              <span>{mode === 'register' ? 'Create Account & Continue' : 'Sign In & Continue'}</span>
            )}
          </button>
        </form>
      </div>

      <div className="mt-5 pt-4 border-t border-[#DCE4E8]">
        <button
          type="button"
          onClick={onGoogleSignIn}
          disabled={submitting || googleBusy}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#14232B] bg-[#FFFFFF] hover:bg-[#EFF3F5] border border-[#DCE4E8] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
        >
          <span>{googleBusy ? 'Connecting Google...' : 'Or continue with Google'}</span>
        </button>
      </div>
    </div>
  );
}
