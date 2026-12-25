import { useRef, useState, type DragEvent } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { SkinScanRecord } from '../types.ts';
import { authFetch } from '../lib/api.ts';
import { prepareImageForUpload } from '../lib/imageUtils.ts';
import { ReportView } from './ReportView.tsx';

const BODY_AREAS = [
  'Arm / Forearm',
  'Hand / Fingers',
  'Face / Cheek',
  'Neck / Chest',
  'Back / Shoulder',
  'Leg / Foot',
  'Scalp',
  'Other area',
];

const DURATIONS = [
  'Less than a week',
  '1 to 4 weeks',
  '1 to 3 months',
  'Over 3 months',
  'Not sure',
];

const SYMPTOM_OPTIONS = [
  'Itchy',
  'Red or warm',
  'Dry or flaky',
  'Painful or tender',
  'Bumps or blisters',
  'Spreading',
];

interface AnalyzeViewProps {
  onScanSaved: (scan: SkinScanRecord) => void;
  onOpenHistory: () => void;
}

export function AnalyzeView({ onScanSaved, onOpenHistory }: AnalyzeViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [bodyArea, setBodyArea] = useState<string>(BODY_AREAS[0]);
  const [duration, setDuration] = useState<string>(DURATIONS[0]);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [patientNote, setPatientNote] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [warningMessage, setWarningMessage] = useState<string>('');
  const [latestScan, setLatestScan] = useState<SkinScanRecord | null>(null);

  const handleFileSelected = async (file: File | undefined | null) => {
    if (!file) return;
    setErrorMessage('');
    setWarningMessage('');
    try {
      const processed = await prepareImageForUpload(file);
      setImageDataUrl(processed);
      setFileName(file.name);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not load that image.');
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    void handleFileSelected(file);
  };

  const toggleSymptom = (label: string) => {
    setSymptoms((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  };

  const resetForm = () => {
    setImageDataUrl('');
    setFileName('');
    setSymptoms([]);
    setPatientNote('');
    setErrorMessage('');
    setWarningMessage('');
    setLatestScan(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAnalyze = async () => {
    if (!imageDataUrl || analyzing) return;
    setAnalyzing(true);
    setErrorMessage('');
    setWarningMessage('');

    try {
      const response = await authFetch('/api/scans/analyze', {
        method: 'POST',
        body: JSON.stringify({
          imageDataUrl,
          bodyArea,
          duration,
          symptoms,
          patientNote,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        saved?: boolean;
        isSkinImage?: boolean;
        message?: string;
        scan?: SkinScanRecord;
      };

      if (!response.ok) {
        setErrorMessage(data.error || 'Could not analyze the photo right now.');
        return;
      }

      if (data.isSkinImage === false) {
        setWarningMessage(
          data.message ||
            'This photo does not clearly show a skin area. Please upload a brighter, sharper close-up photo.',
        );
        return;
      }

      if (data.scan) {
        setLatestScan(data.scan);
        onScanSaved(data.scan);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not reach the server. Please check your connection and try again.',
      );
    } finally {
      setAnalyzing(false);
    }
  };

  if (latestScan) {
    return (
      <ReportView
        scan={latestScan}
        onOpenHistory={onOpenHistory}
        onStartNew={resetForm}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column: Photo Upload & Simple Questions */}
      <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl p-6 sm:p-8 space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#14232B] mb-1">
            Upload a skin photo
          </h2>
          <p className="text-sm text-[#52646E]">
            Your photo and report will be saved automatically to your account history.
          </p>
        </div>

        {/* Upload Dropzone */}
        <div>
          <input
            ref={fileInputRef}
            id="skin-photo-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => void handleFileSelected(e.target.files?.[0])}
          />

          {!imageDataUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-[#0F766E] bg-[#E9F4F2]'
                  : 'border-[#C5D2D9] bg-[#F6F8F9] hover:border-[#0F766E] hover:bg-[#EFF5F4]'
              }`}
            >
              <Upload className="w-8 h-8 text-[#0F766E] mb-3" aria-hidden="true" />
              <p className="text-base font-semibold text-[#14232B] mb-1">
                Click to choose a photo or drop it here
              </p>
              <p className="text-sm text-[#52646E]">
                JPG, PNG, or WebP · Natural daylight works best
              </p>
            </div>
          ) : (
            <div className="border border-[#DCE4E8] rounded-xl overflow-hidden bg-[#F6F8F9]">
              <div className="relative bg-[#EFF3F5]">
                <img
                  src={imageDataUrl}
                  alt="Selected skin photo preview"
                  className="w-full max-h-80 object-contain mx-auto"
                />
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3 bg-[#FFFFFF] border-t border-[#DCE4E8]">
                <span className="text-sm text-[#52646E] truncate">{fileName}</span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={analyzing}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F766E] hover:text-[#0D625C] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Change Photo</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Optional Simple Context */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="body-area"
              className="block text-sm font-medium text-[#14232B] mb-1.5"
            >
              Where is this area?
            </label>
            <select
              id="body-area"
              value={bodyArea}
              onChange={(e) => setBodyArea(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#DCE4E8] rounded-lg text-[#14232B] focus:outline-none focus:border-[#0F766E]"
            >
              {BODY_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="duration"
              className="block text-sm font-medium text-[#14232B] mb-1.5"
            >
              How long have you noticed it?
            </label>
            <select
              id="duration"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#DCE4E8] rounded-lg text-[#14232B] focus:outline-none focus:border-[#0F766E]"
            >
              {DURATIONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Symptom Checkboxes */}
        <div>
          <p className="text-sm font-medium text-[#14232B] mb-2">
            Any symptoms you feel? <span className="font-normal text-[#52646E]">(Optional)</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {SYMPTOM_OPTIONS.map((symptom) => {
              const selected = symptoms.includes(symptom);
              return (
                <button
                  key={symptom}
                  type="button"
                  onClick={() => toggleSymptom(symptom)}
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-[#E9F4F2] border-[#0F766E] text-[#0F766E]'
                      : 'bg-[#FFFFFF] border-[#DCE4E8] text-[#52646E] hover:border-[#9EB0BA] hover:text-[#14232B]'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>{symptom}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Note */}
        <div>
          <label
            htmlFor="patient-note"
            className="block text-sm font-medium text-[#14232B] mb-1.5"
          >
            Short note <span className="font-normal text-[#52646E]">(Optional)</span>
          </label>
          <textarea
            id="patient-note"
            rows={2}
            maxLength={500}
            value={patientNote}
            onChange={(e) => setPatientNote(e.target.value)}
            placeholder="Example: Started after using a new soap or spending time outdoors..."
            className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#DCE4E8] rounded-lg text-[#14232B] placeholder:text-[#7E909A] focus:outline-none focus:border-[#0F766E]"
          />
        </div>

        {/* Error / Warning Messages */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {warningMessage && (
          <div
            role="status"
            className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-sm text-[#92400E]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{warningMessage}</span>
          </div>
        )}

        {/* Primary Action */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => void handleAnalyze()}
            disabled={!imageDataUrl || analyzing}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D625C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Analyzing Photo...</span>
              </>
            ) : (
              <span>Analyze Photo & Save</span>
            )}
          </button>

          {imageDataUrl && !analyzing && (
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-3 text-sm font-medium text-[#52646E] hover:text-[#14232B] cursor-pointer"
            >
              Clear Form
            </button>
          )}
        </div>
      </div>

      {/* Right Column: What You'll Receive */}
      <aside className="lg:col-span-5 bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl p-6 sm:p-8 space-y-6">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#14232B] mb-2">
            What your report includes
          </h3>
          <p className="text-sm text-[#52646E]">
            Every check is written in plain language so you can read it easily and
            share it during a doctor visit.
          </p>
        </div>

        <ol className="divide-y divide-[#DCE4E8] border-t border-b border-[#DCE4E8] text-sm">
          <li className="py-3.5">
            <p className="font-semibold text-[#14232B]">Possible condition overview</p>
            <p className="text-[#52646E] mt-0.5">
              Plain-English summary, visual match level, and similar possibilities.
            </p>
          </li>
          <li className="py-3.5">
            <p className="font-semibold text-[#14232B]">Daily precautions</p>
            <p className="text-[#52646E] mt-0.5">
              Simple steps to calm the skin and avoid common triggers.
            </p>
          </li>
          <li className="py-3.5">
            <p className="font-semibold text-[#14232B]">Medication & care options</p>
            <p className="text-[#52646E] mt-0.5">
              Common over-the-counter ingredients to ask a pharmacist about, plus
              treatments doctors may discuss.
            </p>
          </li>
          <li className="py-3.5">
            <p className="font-semibold text-[#14232B]">Saved in your private history</p>
            <p className="text-[#52646E] mt-0.5">
              Open past photos and reports anytime without uploading again.
            </p>
          </li>
        </ol>

        <p className="text-xs leading-relaxed text-[#52646E]">
          Educational notice: Skin Pattern AI provides general skin information, not a
          medical diagnosis. Seek prompt medical attention for severe pain, fever,
          rapidly spreading redness, bleeding, or changes in a mole.
        </p>
      </aside>
    </div>
  );
}
