import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import type { PatientProfile } from '../types.ts';
import { authFetch } from '../lib/api.ts';

interface ProfileViewProps {
  profile: PatientProfile;
  totalScans: number;
  onProfileUpdated: (profile: PatientProfile) => void;
}

export function ProfileView({
  profile,
  totalScans,
  onProfileUpdated,
}: ProfileViewProps) {
  const [username, setUsername] = useState(profile.username || profile.displayName);
  const [phone, setPhone] = useState(profile.phone);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (username.trim().length < 3) {
      setErrorMessage('User name must be at least 3 characters.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setErrorMessage('Please enter a valid phone number.');
      return;
    }

    setSaving(true);
    try {
      const response = await authFetch('/api/me', {
        method: 'PATCH',
        body: JSON.stringify({
          username: username.trim(),
          phone: phone.trim(),
        }),
      });
      const data = (await response.json()) as {
        profile?: PatientProfile;
        error?: string;
      };
      if (!response.ok || !data.profile) {
        setErrorMessage(data.error || 'Could not update your details.');
        return;
      }
      onProfileUpdated(data.profile);
      setSuccessMessage('Your account details have been updated.');
    } catch {
      setErrorMessage('Could not reach the server. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl p-6 sm:p-8 space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#14232B] mb-1">
          Account details
        </h2>
        <p className="text-sm text-[#52646E] tabular-nums">
          {totalScans} saved {totalScans === 1 ? 'check' : 'checks'} linked to your account.
        </p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div>
          <label
            htmlFor="profile-username"
            className="block text-sm font-medium text-[#14232B] mb-1"
          >
            User name
          </label>
          <input
            id="profile-username"
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#DCE4E8] rounded-lg text-[#14232B] focus:outline-none focus:border-[#0F766E]"
          />
        </div>

        <div>
          <label
            htmlFor="profile-phone"
            className="block text-sm font-medium text-[#14232B] mb-1"
          >
            Phone
          </label>
          <input
            id="profile-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. +91 98765 43210"
            className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#DCE4E8] rounded-lg text-[#14232B] focus:outline-none focus:border-[#0F766E] tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="profile-email"
            className="block text-sm font-medium text-[#14232B] mb-1"
          >
            Email
          </label>
          <input
            id="profile-email"
            type="email"
            value={profile.email}
            readOnly
            disabled
            className="w-full px-3.5 py-2.5 text-sm bg-[#EFF3F5] border border-[#DCE4E8] rounded-lg text-[#52646E] cursor-not-allowed"
          />
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="flex items-start gap-2 p-3 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-sm text-[#15803D]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D625C] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Saving...</span>
            </>
          ) : (
            <span>Save Changes</span>
          )}
        </button>
      </form>
    </div>
  );
}
