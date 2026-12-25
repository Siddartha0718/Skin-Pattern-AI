import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { Loader2, AlertCircle } from 'lucide-react';
import { auth, logOut as firebaseLogOut, signInWithGoogle } from './lib/firebase.ts';
import {
  authFetch,
  getCustomSessionToken,
  hasCustomSessionToken,
  setCustomSessionToken,
} from './lib/api.ts';
import type { PatientProfile, SkinScanRecord } from './types.ts';
import { Header } from './components/Header.tsx';
import { LandingView } from './components/LandingView.tsx';
import { AnalyzeView } from './components/AnalyzeView.tsx';
import { HistoryView } from './components/HistoryView.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { ImageWithFallback } from './components/ImageWithFallback.tsx';

type WorkspaceTab = 'analyze' | 'history' | 'guide' | 'profile';

export default function App() {
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('analyze');
  const [scans, setScans] = useState<SkinScanRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const fetchScans = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const response = await authFetch('/api/scans');
      const data = (await response.json()) as {
        scans?: SkinScanRecord[];
        error?: string;
      };
      if (!response.ok) {
        setHistoryError(data.error || 'Could not load your saved history.');
        return;
      }
      setScans(data.scans ?? []);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : 'Could not load your saved history.',
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const fetchProfile = useCallback(async () => {
    try {
      const response = await authFetch('/api/me');
      const data = (await response.json()) as {
        profile?: PatientProfile;
        error?: string;
      };
      if (response.ok && data.profile) {
        setProfile(data.profile);
      }
    } catch {
      // Keep fallback state silently if /api/me briefly fails
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setAuthReady(true);
      if (hasCustomSessionToken()) {
        return;
      }
      if (firebaseUser) {
        setProfile({
          uid: firebaseUser.uid,
          username: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Patient',
          email: firebaseUser.email ?? '',
          phone: '',
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Patient',
          authProvider: 'google',
          totalScans: 0,
        });
        void fetchProfile();
        void fetchScans();
      } else {
        setProfile(null);
        setScans([]);
        setHistoryError('');
      }
    });
    return () => unsubscribe();
  }, [fetchProfile, fetchScans]);

  const handleCustomAuthSuccess = (token: string, nextProfile: PatientProfile) => {
    setCustomSessionToken(token);
    setProfile(nextProfile);
    setAuthError('');
    setActiveTab('analyze');
    void fetchScans();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      setCustomSessionToken(null);
      await signInWithGoogle();
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the sign-in window. Please allow pop-ups for this site and try again.',
        );
      } else {
        setAuthError('Could not complete Google sign-in. Please try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      const customToken = getCustomSessionToken();
      if (customToken) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${customToken}` },
        }).catch(() => {});
        setCustomSessionToken(null);
      }
      if (auth.currentUser) {
        await firebaseLogOut();
      }
      setProfile(null);
      setScans([]);
      setHistoryError('');
      setActiveTab('analyze');
    } catch {
      setAuthError('Could not sign out. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleNavigate = (target: 'analyze' | 'history' | 'guide') => {
    if (!profile) {
      if (target === 'guide') {
        document.getElementById('guide')?.scrollIntoView({ behavior: 'smooth' });
      } else {
        document.getElementById('auth-panel')?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    if (target === 'history') {
      setActiveTab('history');
    } else if (target === 'guide') {
      setActiveTab('guide');
    } else {
      setActiveTab('analyze');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScanSaved = (scan: SkinScanRecord) => {
    setScans((prev) => [scan, ...prev.filter((item) => item.id !== scan.id)]);
  };

  const handleDeleteScan = async (scanId: number) => {
    const response = await authFetch(`/api/scans/${scanId}`, {
      method: 'DELETE',
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setHistoryError(data.error || 'Could not delete that history item.');
      return;
    }
    setScans((prev) => prev.filter((item) => item.id !== scanId));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F9] text-[#14232B]">
      <Header
        isAuthenticated={Boolean(profile)}
        authBusy={authBusy}
        onSignIn={() => {
          document.getElementById('auth-panel')?.scrollIntoView({ behavior: 'smooth' });
          document.getElementById('auth-username')?.focus();
        }}
        onSignOut={() => void handleSignOut()}
        onNavigate={handleNavigate}
      />

      {authError && (
        <div className="no-print max-w-[1200px] w-full mx-auto px-6 pt-4">
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{authError}</span>
          </div>
        </div>
      )}

      <main className="flex-1">
        {!authReady ? (
          <div className="max-w-[1200px] mx-auto px-6 py-24 flex items-center justify-center gap-3 text-sm text-[#52646E]">
            <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" aria-hidden="true" />
            <span>Loading Skin Pattern AI...</span>
          </div>
        ) : !profile ? (
          <LandingView
            authBusy={authBusy}
            onGoogleSignIn={() => void handleGoogleSignIn()}
            onCustomAuthSuccess={handleCustomAuthSuccess}
          />
        ) : (
          <div className="max-w-[1200px] mx-auto px-6 py-8 sm:py-10 space-y-8">
            {/* Signed-in Workspace Header & Segmented Tabs */}
            <div className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#DCE4E8]">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14232B]">
                  Welcome, {profile.username || profile.displayName || 'Patient'}
                </h1>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-[#52646E] mt-1 tabular-nums">
                  <span>{profile.email}</span>
                  {profile.phone && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{profile.phone}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>
                    {scans.length} saved {scans.length === 1 ? 'check' : 'checks'}
                  </span>
                </div>
              </div>

              <div
                role="tablist"
                aria-label="Workspace sections"
                className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EFF3F5] rounded-lg self-start lg:self-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'analyze'}
                  onClick={() => setActiveTab('analyze')}
                  className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'analyze'
                      ? 'bg-[#FFFFFF] text-[#14232B] shadow-sm'
                      : 'text-[#52646E] hover:text-[#14232B]'
                  }`}
                >
                  New Check
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'history'}
                  onClick={() => setActiveTab('history')}
                  className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    activeTab === 'history'
                      ? 'bg-[#FFFFFF] text-[#14232B] shadow-sm'
                      : 'text-[#52646E] hover:text-[#14232B]'
                  }`}
                >
                  History ({scans.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'guide'}
                  onClick={() => setActiveTab('guide')}
                  className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'guide'
                      ? 'bg-[#FFFFFF] text-[#14232B] shadow-sm'
                      : 'text-[#52646E] hover:text-[#14232B]'
                  }`}
                >
                  Guide
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'profile'}
                  onClick={() => setActiveTab('profile')}
                  className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'profile'
                      ? 'bg-[#FFFFFF] text-[#14232B] shadow-sm'
                      : 'text-[#52646E] hover:text-[#14232B]'
                  }`}
                >
                  Profile
                </button>
              </div>
            </div>

            {activeTab === 'analyze' && (
              <AnalyzeView
                onScanSaved={handleScanSaved}
                onOpenHistory={() => setActiveTab('history')}
              />
            )}

            {activeTab === 'history' && (
              <HistoryView
                scans={scans}
                loading={historyLoading}
                errorMessage={historyError}
                onRetryLoad={() => void fetchScans()}
                onStartNew={() => setActiveTab('analyze')}
                onDeleteScan={handleDeleteScan}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                profile={profile}
                totalScans={scans.length}
                onProfileUpdated={(updated) => setProfile(updated)}
              />
            )}

            {activeTab === 'guide' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#14232B] mb-1">
                    How it works & photo guide
                  </h2>
                  <p className="text-sm text-[#52646E]">
                    Quick steps and photo tips for clearer results and higher confidence scores.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl p-6 text-sm">
                  <div>
                    <p className="font-mono text-[#0F766E] mb-1 tabular-nums">01. Upload a photo</p>
                    <p className="text-[#52646E]">
                      Choose a clear picture of the skin area and add optional symptom notes.
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[#0F766E] mb-1 tabular-nums">02. Review the report</p>
                    <p className="text-[#52646E]">
                      See the possible condition, confidence score (0–100%), precautions, and care options.
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[#0F766E] mb-1 tabular-nums">03. Revisit history</p>
                    <p className="text-[#52646E]">
                      Every check is saved privately so you never need to re-upload the same photo.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <article className="bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl overflow-hidden flex flex-col sm:flex-row">
                    <div className="sm:w-44 aspect-[4/3] sm:aspect-auto bg-[#EFF3F5] shrink-0">
                      <ImageWithFallback
                        src="/src/assets/images/guide_good_lighting_1797944933010.jpg"
                        alt="Even natural window daylight falling across a smooth neutral surface"
                        fallbackLabel="Use even natural daylight"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex flex-col justify-center">
                      <h3 className="font-display text-base font-semibold text-[#14232B] mb-1">
                        Use soft, natural daylight
                      </h3>
                      <p className="text-sm leading-relaxed text-[#52646E]">
                        Face a window instead of using flash so redness and dry flakes stay clearly visible.
                      </p>
                    </div>
                  </article>

                  <article className="bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl overflow-hidden flex flex-col sm:flex-row">
                    <div className="sm:w-44 aspect-[4/3] sm:aspect-auto bg-[#EFF3F5] shrink-0">
                      <ImageWithFallback
                        src="/src/assets/images/guide_steady_focus_1797944933001.jpg"
                        alt="Clean minimalist clinical surface with folded pale teal cotton cloth"
                        fallbackLabel="Hold steady and focus sharply"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex flex-col justify-center">
                      <h3 className="font-display text-base font-semibold text-[#14232B] mb-1">
                        Keep the camera steady and close
                      </h3>
                      <p className="text-sm leading-relaxed text-[#52646E]">
                        Hold about 15 cm away, tap to focus, and avoid digital zoom or beauty filters.
                      </p>
                    </div>
                  </article>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('analyze')}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D625C] rounded-lg transition-colors cursor-pointer"
                  >
                    Upload a Photo Now
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="no-print border-t border-[#DCE4E8] bg-[#FFFFFF] mt-16">
        <div className="max-w-[1200px] mx-auto px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#52646E]">
          <p className="max-w-2xl leading-relaxed">
            Skin Pattern AI is for educational reference only and is not a substitute for
            professional medical advice, diagnosis, or treatment. Always consult a
            qualified healthcare provider with questions about a skin condition or
            medication.
          </p>
          <span className="whitespace-nowrap shrink-0">
            © {new Date().getFullYear()} Skin Pattern AI
          </span>
        </div>
      </footer>
    </div>
  );
}
