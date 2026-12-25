import { useMemo, useState } from 'react';
import { ChevronRight, Search, Upload } from 'lucide-react';
import type { SkinScanRecord, UrgencyLevel } from '../types.ts';
import { formatScanDate } from '../lib/imageUtils.ts';
import { ImageWithFallback } from './ImageWithFallback.tsx';
import { ReportView, getUrgencyPresentation } from './ReportView.tsx';

interface HistoryViewProps {
  scans: SkinScanRecord[];
  loading: boolean;
  errorMessage: string;
  onRetryLoad: () => void;
  onStartNew: () => void;
  onDeleteScan: (scanId: number) => Promise<void>;
}

const FILTER_OPTIONS: Array<'All' | UrgencyLevel> = ['All', 'Mild', 'Moderate', 'Urgent'];

export function HistoryView({
  scans,
  loading,
  errorMessage,
  onRetryLoad,
  onStartNew,
  onDeleteScan,
}: HistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState<'All' | UrgencyLevel>('All');
  const [selectedScanId, setSelectedScanId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const filteredScans = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return scans.filter((scan) => {
      if (urgencyFilter !== 'All' && scan.urgencyLevel !== urgencyFilter) {
        return false;
      }
      if (!query) return true;
      return (
        scan.conditionName.toLowerCase().includes(query) ||
        scan.bodyArea.toLowerCase().includes(query) ||
        scan.patientNote.toLowerCase().includes(query)
      );
    });
  }, [scans, searchQuery, urgencyFilter]);

  const selectedScan = scans.find((item) => item.id === selectedScanId) ?? null;

  const handleConfirmDelete = async (scanId: number) => {
    setDeletingId(scanId);
    try {
      await onDeleteScan(scanId);
      setConfirmDeleteId(null);
      if (selectedScanId === scanId) {
        setSelectedScanId(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  if (selectedScan) {
    return (
      <ReportView
        scan={selectedScan}
        showBackButton
        onBack={() => {
          setSelectedScanId(null);
          setConfirmDeleteId(null);
        }}
        onStartNew={onStartNew}
        deleting={deletingId === selectedScan.id}
        confirmDelete={confirmDeleteId === selectedScan.id}
        onRequestDelete={() => setConfirmDeleteId(selectedScan.id)}
        onCancelDelete={() => setConfirmDeleteId(null)}
        onDelete={(id) => void handleConfirmDelete(id)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#14232B] mb-1">
            Saved skin check history
          </h2>
          <p className="text-sm text-[#52646E]">
            Open any past report to view your uploaded photo, precautions, and care
            notes without uploading again.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D625C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="w-4 h-4" aria-hidden="true" />
          <span>New Skin Check</span>
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#738690] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by condition, body area, or note"
            aria-label="Search saved skin check history"
            className="w-full pl-10 pr-4 py-2 text-sm bg-[#FFFFFF] border border-[#DCE4E8] rounded-lg text-[#14232B] placeholder:text-[#7E909A] focus:outline-none focus:border-[#0F766E]"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filter by urgency level"
          className="inline-flex items-center gap-1 p-1 bg-[#EFF3F5] rounded-lg self-start sm:self-auto"
        >
          {FILTER_OPTIONS.map((option) => {
            const active = urgencyFilter === option;
            return (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setUrgencyFilter(option)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#FFFFFF] text-[#14232B] shadow-sm'
                    : 'text-[#52646E] hover:text-[#14232B]'
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      {/* Error State */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#991B1B]">{errorMessage}</p>
          <button
            type="button"
            onClick={onRetryLoad}
            className="px-3.5 py-1.5 text-sm font-medium text-[#14232B] bg-[#FFFFFF] border border-[#DCE4E8] rounded-lg hover:bg-[#EFF3F5] cursor-pointer"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl divide-y divide-[#DCE4E8]">
          {[1, 2, 3].map((row) => (
            <div key={row} className="p-4 flex items-center gap-4 animate-pulse">
              <div className="w-16 h-16 rounded-lg bg-[#EFF3F5] shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-48 bg-[#EFF3F5] rounded" />
                <div className="h-3 w-64 bg-[#EFF3F5] rounded" />
              </div>
              <div className="h-4 w-20 bg-[#EFF3F5] rounded hidden sm:block" />
            </div>
          ))}
        </div>
      ) : scans.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl p-12 text-center">
          <h3 className="font-display text-lg font-semibold text-[#14232B] mb-2">
            No skin checks saved yet
          </h3>
          <p className="text-sm text-[#52646E] max-w-md mx-auto mb-6">
            When you upload and analyze a photo, both the image and its care report
            will appear here so you can check back anytime.
          </p>
          <button
            type="button"
            onClick={onStartNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D625C] rounded-lg transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Upload First Photo</span>
          </button>
        </div>
      ) : filteredScans.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl p-10 text-center">
          <p className="text-sm text-[#52646E] mb-4">
            No saved records match your current search or filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setUrgencyFilter('All');
            }}
            className="px-4 py-2 text-sm font-medium text-[#0F766E] hover:text-[#0D625C] cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#DCE4E8] rounded-xl divide-y divide-[#DCE4E8]">
          {filteredScans.map((scan) => {
            const urgency = getUrgencyPresentation(scan.urgencyLevel);
            const UrgencyIcon = urgency.Icon;
            return (
              <div
                key={scan.id}
                onClick={() => setSelectedScanId(scan.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedScanId(scan.id);
                  }
                }}
                className="p-4 sm:p-5 flex items-center gap-4 hover:bg-[#F6F8F9] transition-colors cursor-pointer"
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border border-[#DCE4E8] bg-[#EFF3F5] shrink-0">
                  <ImageWithFallback
                    src={scan.imageDataUrl}
                    alt={`Thumbnail for ${scan.conditionName}`}
                    fallbackLabel="Photo"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#52646E] mb-1 tabular-nums">
                    <span>{formatScanDate(scan.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{scan.bodyArea}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#0F766E]">
                      {scan.confidenceScore}% confidence
                    </span>
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-semibold text-[#14232B] truncate">
                    {scan.conditionName}
                  </h3>
                  <p className="text-sm text-[#52646E] truncate mt-0.5">
                    {scan.summary}
                  </p>
                </div>

                <div className="hidden md:flex items-center shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap ${urgency.className}`}
                  >
                    <UrgencyIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{scan.urgencyLevel}</span>
                  </span>
                </div>

                <ChevronRight
                  className="w-5 h-5 text-[#738690] shrink-0"
                  aria-hidden="true"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
