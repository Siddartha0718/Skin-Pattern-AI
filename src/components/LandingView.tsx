import { Lock, Upload, FileText } from 'lucide-react';
import type { PatientProfile } from '../types.ts';
import { AuthCard } from './AuthCard.tsx';
import { ImageWithFallback } from './ImageWithFallback.tsx';

interface LandingViewProps {
  authBusy: boolean;
  onGoogleSignIn: () => void;
  onCustomAuthSuccess: (token: string, profile: PatientProfile) => void;
}

export function LandingView({
  authBusy,
  onGoogleSignIn,
  onCustomAuthSuccess,
}: LandingViewProps) {
  return (
    <div id="top" className="w-full">
      {/* Hero Section: User authentication first alongside clear overview */}
      <section className="max-w-[1200px] mx-auto px-6 pt-10 pb-16 lg:pt-14 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-6 space-y-6 lg:pt-2">
            <div>
              <p className="text-sm font-medium text-[#0F766E] mb-3">
                Private Skin Health Guide
              </p>
              <h1 className="font-display text-[clamp(2.15rem,3.8vw,3.25rem)] leading-[1.1] font-bold tracking-tight text-[#14232B] mb-4">
                Sign in to check a skin concern with confidence.
              </h1>
              <p className="text-base leading-relaxed text-[#52646E] max-w-xl">
                Create your patient account first to upload a photo, view a clear
                confidence score, read precautions and medication options, and keep
                every report saved privately in your history.
              </p>
            </div>

            <div className="rounded-xl overflow-hidden border border-[#DCE4E8] bg-[#FFFFFF] aspect-[4/3] max-h-[340px] w-full">
              <ImageWithFallback
                src="/src/assets/images/hero_dermatology_care_1797944932511.jpg"
                alt="Calm sunlit dermatology consultation desk with skincare bottle and folded linen towel"
                fallbackLabel="Skin Pattern AI Consultation Studio"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 lg:max-w-[480px] lg:w-full lg:ml-auto">
            <AuthCard
              googleBusy={authBusy}
              onGoogleSignIn={onGoogleSignIn}
              onCustomAuthSuccess={onCustomAuthSuccess}
            />
          </div>
        </div>
      </section>

      {/* Combined Guide: Steps & Photo Tips in one compact section */}
      <section
        id="guide"
        className="border-t border-[#DCE4E8] bg-[#FFFFFF]"
      >
        <div className="max-w-[1200px] mx-auto px-6 py-12 lg:py-14 space-y-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14232B] mb-1.5">
              How it works & photo guide
            </h2>
            <p className="text-sm sm:text-base text-[#52646E]">
              Follow these quick steps and lighting tips for clearer results and higher confidence scores.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-[#DCE4E8]">
            <div>
              <div className="flex items-center gap-2 text-sm font-mono text-[#0F766E] mb-2 tabular-nums">
                <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>01. Create your account</span>
              </div>
              <p className="text-sm leading-relaxed text-[#52646E]">
                Register with your user name, password, phone, and email before uploading so only you can view or delete your saved checks.
              </p>
            </div>

            <div>
              <div className="flex items-center gap-2 text-sm font-mono text-[#0F766E] mb-2 tabular-nums">
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>02. Upload one clear photo</span>
              </div>
              <p className="text-sm leading-relaxed text-[#52646E]">
                Get the possible condition, a numeric confidence score (0–100%), daily precautions, and common care options.
              </p>
            </div>

            <div>
              <div className="flex items-center gap-2 text-sm font-mono text-[#0F766E] mb-2 tabular-nums">
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>03. Review history anytime</span>
              </div>
              <p className="text-sm leading-relaxed text-[#52646E]">
                Past photos, confidence scores, and reports stay saved in your account so you never have to re-upload the same photo.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <article className="bg-[#F6F8F9] border border-[#DCE4E8] rounded-xl overflow-hidden flex flex-col sm:flex-row">
              <div className="sm:w-44 aspect-[4/3] sm:aspect-auto bg-[#EFF3F5] shrink-0">
                <ImageWithFallback
                  src="/src/assets/images/guide_good_lighting_1797944933010.jpg"
                  alt="Even natural window daylight falling across a smooth neutral surface with a glass lens"
                  fallbackLabel="Use soft natural daylight"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex flex-col justify-center">
                <h3 className="font-display text-base font-semibold text-[#14232B] mb-1">
                  Use even, natural daylight
                </h3>
                <p className="text-sm leading-relaxed text-[#52646E]">
                  Stand near a window instead of using flash, which can wash out redness and dry patches.
                </p>
              </div>
            </article>

            <article className="bg-[#F6F8F9] border border-[#DCE4E8] rounded-xl overflow-hidden flex flex-col sm:flex-row">
              <div className="sm:w-44 aspect-[4/3] sm:aspect-auto bg-[#EFF3F5] shrink-0">
                <ImageWithFallback
                  src="/src/assets/images/guide_steady_focus_1797944933001.jpg"
                  alt="Clean minimalist clinical surface with porcelain dish and pale teal cotton cloth"
                  fallbackLabel="Hold steady and frame closely"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex flex-col justify-center">
                <h3 className="font-display text-base font-semibold text-[#14232B] mb-1">
                  Hold steady about 15 cm away
                </h3>
                <p className="text-sm leading-relaxed text-[#52646E]">
                  Tap to focus sharply on the skin area and avoid filters, makeup, or blurry digital zoom.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
