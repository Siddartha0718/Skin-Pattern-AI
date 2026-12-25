import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Printer,
  ShieldCheck,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import type { SkinScanRecord, UrgencyLevel } from '../types.ts';
import { formatScanDateTime } from '../lib/imageUtils.ts';
import { ImageWithFallback } from './ImageWithFallback.tsx';

interface ReportViewProps {
  scan: SkinScanRecord;
  showBackButton?: boolean;
  onBack?: () => void;
  onOpenHistory?: () => void;
  onStartNew?: () => void;
  onDelete?: (scanId: number) => void;
  deleting?: boolean;
  confirmDelete?: boolean;
  onRequestDelete?: () => void;
  onCancelDelete?: () => void;
}

export function getUrgencyPresentation(urgency: UrgencyLevel) {
  if (urgency === 'Urgent') {
    return {
      label: 'Urgent — See a doctor promptly',
      className: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]',
      Icon: AlertTriangle,
    };
  }
  if (urgency === 'Moderate') {
    return {
      label: 'Moderate — Consider a doctor visit',
      className: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]',
      Icon: Clock,
    };
  }
  return {
    label: 'Mild — Home care may help',
    className: 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]',
    Icon: CheckCircle2,
  };
}

export function ReportView({
  scan,
  showBackButton = false,
  onBack,
  onOpenHistory,
  onStartNew,
  onDelete,
  deleting = false,
  confirmDelete = false,
  onRequestDelete,
  onCancelDelete,
}: ReportViewProps) {
  const urgency = getUrgencyPresentation(scan.urgencyLevel);
  const UrgencyIcon = urgency.Icon;

  return (
    <div className="print-container space-y-6">
      {/* Top Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          {showBackButton && onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#52646E] hover:text-[#14232B] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Saved History</span>
            </button>
          ) : (
            <p className="text-sm text-[#0F766E] font-medium">
              Saved to your private history
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#14232B] bg-[#FFFFFF] hover:bg-[#EFF3F5] border border-[#DCE4E8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print Report</span>
          </button>

          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#14232B] bg-[#FFFFFF] hover:bg-[#EFF3F5] border border-[#DCE4E8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View All History</span>
            </button>
          )}

          {onStartNew && (
            <button
              type="button"
              onClick={onStartNew}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D625C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>New Skin Check</span>
            </button>
          )}

          {onDelete && !confirmDelete && (
            <button
              type="button"
              onClick={onRequestDelete}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#B91C1C] bg-[#FFFFFF] hover:bg-[#FEF2F2] border border-[#DCE4E8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Delete Confirmation */}
      {confirmDelete && onDelete && (
        <div className="no-print flex flex-wrap items-center justify-between gap-4 p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl">
          <p className="text-sm font-medium text-[#991B1B]">
            Remove this check and its saved photo from your history? This cannot be undone.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onCancelDelete}
              disabled={deleting}
              className="px-3.5 py-1.5 text-sm font-medium text-[#14232B] bg-[#FFFFFF] border border-[#DCE4E8] rounded-lg hover:bg-[#EFF3F5] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onDelete(scan.id)}
              disabled={deleting}
              className="px-3.5 py-1.5 text-sm font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg cursor-pointer disabled:opacity-60"
            >
              {deleting ? 'Removing...' : 'Confirm Delete'}
            </button>
          </div>
        </div>
      )}

      {/* Main Summary Card */}
      <article className="print-card bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-4 bg-[#EFF3F5] border-b md:border-b-0 md:border-r border-[#DCE4E8]">
            <ImageWithFallback
              src={scan.imageDataUrl}
              alt={`Uploaded skin photo for ${scan.conditionName}`}
              fallbackLabel="Saved skin photo"
              className="w-full h-64 md:h-full object-cover"
            />
          </div>

          <div className="md:col-span-8 p-6 lg:p-8 flex flex-col justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#52646E] mb-3 tabular-nums">
                <span>{formatScanDateTime(scan.createdAt)}</span>
                <span aria-hidden="true">·</span>
                <span>Area: {scan.bodyArea}</span>
                <span aria-hidden="true">·</span>
                <span>Duration: {scan.duration}</span>
                <span aria-hidden="true">·</span>
                <span>Confidence: {scan.confidenceScore}%</span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14232B] mb-3">
                {scan.conditionName}
              </h2>

              <div
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-medium mb-5 ${urgency.className}`}
              >
                <UrgencyIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{urgency.label}</span>
              </div>

              {/* Confidence Score Readout */}
              <div className="mb-5 pb-5 border-b border-[#DCE4E8]">
                <div className="flex items-baseline justify-between gap-4 mb-2">
                  <span className="text-sm font-semibold text-[#14232B]">
                    Confidence score
                  </span>
                  <div className="flex items-baseline gap-2 tabular-nums">
                    <span className="font-mono text-2xl font-bold text-[#0F766E]">
                      {scan.confidenceScore}%
                    </span>
                    <span className="text-xs text-[#52646E]">
                      ({scan.confidenceLevel} match)
                    </span>
                  </div>
                </div>
                <div
                  className="w-full h-2.5 bg-[#EFF3F5] rounded-full overflow-hidden"
                  role="progressbar"
                  aria-label="Analysis confidence score"
                  aria-valuenow={scan.confidenceScore}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      scan.confidenceScore >= 75
                        ? 'bg-[#0F766E]'
                        : scan.confidenceScore >= 50
                          ? 'bg-[#D97706]'
                          : 'bg-[#738690]'
                    }`}
                    style={{ width: `${scan.confidenceScore}%` }}
                  />
                </div>
                <p className="text-xs text-[#52646E] mt-1.5">
                  Estimated from photo clarity and visible patterns — always confirm with a doctor.
                </p>
              </div>

              <p className="text-base leading-relaxed text-[#263842] max-w-2xl">
                {scan.summary}
              </p>
            </div>

            {(scan.symptoms.length > 0 || scan.patientNote) && (
              <div className="pt-4 border-t border-[#DCE4E8] text-sm text-[#52646E] space-y-1">
                {scan.symptoms.length > 0 && (
                  <p>
                    <span className="font-medium text-[#14232B]">Reported symptoms:</span>{' '}
                    {scan.symptoms.join(', ')}
                  </p>
                )}
                {scan.patientNote && (
                  <p>
                    <span className="font-medium text-[#14232B]">Your note:</span>{' '}
                    {scan.patientNote}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </article>

      {/* Two-Column Actionable Care Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Precautions to Take */}
        <section className="print-card bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-5 h-5 text-[#0F766E] shrink-0" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold text-[#14232B]">
              Precautions to take
            </h3>
          </div>
          <ol className="space-y-3 text-sm leading-relaxed text-[#263842]">
            {scan.precautions.map((item, idx) => (
              <li key={idx} className="flex gap-3">
                <span className="font-mono text-xs text-[#0F766E] pt-0.5 tabular-nums shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Common Medications & Care Options */}
        <section className="print-card bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Stethoscope className="w-5 h-5 text-[#0F766E] shrink-0" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold text-[#14232B]">
              Common medication & care options
            </h3>
          </div>

          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-[#14232B] mb-2">
                Over-the-counter options to ask a pharmacist about
              </h4>
              <ul className="divide-y divide-[#DCE4E8] border-t border-b border-[#DCE4E8]">
                {scan.otcMedications.map((med, idx) => (
                  <li key={idx} className="py-3 text-sm">
                    <p className="font-semibold text-[#14232B]">{med.name}</p>
                    <p className="text-[#263842] mt-0.5">{med.purpose}</p>
                    <p className="text-[#52646E] text-xs mt-1">{med.usageNote}</p>
                  </li>
                ))}
              </ul>
            </div>

            {scan.doctorMedications.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-[#14232B] mb-1.5">
                  Treatments a doctor may discuss if needed
                </h4>
                <ul className="space-y-1.5 text-sm text-[#52646E] list-disc pl-5">
                  {scan.doctorMedications.map((med, idx) => (
                    <li key={idx}>{med}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Causes, Similar Conditions & Warning Signs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="print-card bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl p-6 space-y-5">
          {scan.possibleCauses.length > 0 && (
            <div>
              <h3 className="font-display text-lg font-semibold text-[#14232B] mb-2.5">
                Common triggers or causes
              </h3>
              <ul className="space-y-1.5 text-sm text-[#263842] list-disc pl-5">
                {scan.possibleCauses.map((cause, idx) => (
                  <li key={idx}>{cause}</li>
                ))}
              </ul>
            </div>
          )}

          {scan.otherPossibilities.length > 0 && (
            <div className={scan.possibleCauses.length > 0 ? 'pt-5 border-t border-[#DCE4E8]' : ''}>
              <h3 className="font-display text-lg font-semibold text-[#14232B] mb-2.5">
                Other conditions that can look similar
              </h3>
              <ul className="space-y-2.5 text-sm">
                {scan.otherPossibilities.map((alt, idx) => (
                  <li key={idx}>
                    <p className="font-semibold text-[#14232B]">{alt.name}</p>
                    <p className="text-[#52646E]">{alt.reason}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="print-card bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl p-6">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold text-[#14232B]">
              When to see a doctor
            </h3>
          </div>
          <ul className="space-y-2 text-sm leading-relaxed text-[#263842] list-disc pl-5 mb-5">
            {scan.whenToSeeDoctor.map((flag, idx) => (
              <li key={idx}>{flag}</li>
            ))}
          </ul>
          <p className="pt-4 border-t border-[#DCE4E8] text-xs leading-relaxed text-[#52646E]">
            Important: This summary is educational information based on a photo, not
            a medical diagnosis. Always check with a licensed doctor or pharmacist
            before starting, stopping, or combining any medication, especially if
            you have allergies, are pregnant, or are treating a child.
          </p>
        </section>
      </div>
    </div>
  );
}
