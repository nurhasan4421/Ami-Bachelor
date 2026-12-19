import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  ChevronDown,
  ChevronUp,
  Download,
  CheckCircle2,
  X,
  RefreshCw,
} from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import {
  CURRENT_APP_VERSION,
  performAppUpdate,
  type AppReleaseInfo,
} from '../lib/appVersion';

interface SoftwareUpdateModalProps {
  isOpen: boolean;
  release: AppReleaseInfo | null;
  completedVersion: string | null;
  onLater: () => void;
  onDismissCompleted: () => void;
}

export function SoftwareUpdateModal({
  isOpen,
  release,
  completedVersion,
  onLater,
  onDismissCompleted,
}: SoftwareUpdateModalProps) {
  const { tr, n, lang } = useLanguage();
  const [notesExpanded, setNotesExpanded] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<'cache' | 'fetch' | 'reload'>('cache');

  useEffect(() => {
    if (!isOpen) {
      setNotesExpanded(false);
    }
  }, [isOpen]);

  // Prevent background scrolling when modal is visible
  useEffect(() => {
    if (!isOpen && !completedVersion) return;
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, [isOpen, completedVersion]);

  if (typeof document === 'undefined') return null;

  const showCompleted = Boolean(completedVersion);
  const showAvailable = Boolean(isOpen && release && !showCompleted);

  if (!showCompleted && !showAvailable) return null;

  const notes =
    lang === 'bn'
      ? release?.notesBn?.length
        ? release.notesBn
        : release?.notesEn || []
      : release?.notesEn?.length
      ? release.notesEn
      : release?.notesBn || [];

  const titleText =
    lang === 'bn'
      ? release?.titleBn || release?.titleEn || tr('New Improvements & Fixes', 'নতুন উন্নতি ও সংশোধন')
      : release?.titleEn || release?.titleBn || tr('New Improvements & Fixes', 'নতুন উন্নতি ও সংশোধন');

  const showExpandToggle = notes.length > 2 || notes.join(' ').length > 140;

  const handleStartUpdate = async () => {
    if (!release || isUpdating) return;
    setIsUpdating(true);
    setProgress(8);
    setStage('cache');
    try {
      await performAppUpdate(release.version, (pct, st) => {
        setProgress(pct);
        setStage(st);
      });
    } catch {
      setIsUpdating(false);
    }
  };

  const stageLabel =
    stage === 'cache'
      ? tr('Clearing old cache…', 'পুরনো ক্যাশ পরিষ্কার হচ্ছে…')
      : stage === 'fetch'
      ? tr('Downloading latest version…', 'নতুন ভার্সন ডাউনলোড হচ্ছে…')
      : tr('Finishing & reloading…', 'আপডেট সম্পন্ন, রিলোড হচ্ছে…');

  return createPortal(
    <AnimatePresence>
      {showCompleted && completedVersion ? (
        <div
          key="update-completed-modal"
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs select-none"
          onClick={onDismissCompleted}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            className="w-full max-w-[360px] rounded-[24px] bg-white border border-[#d6d6d6] p-6 shadow-2xl text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
              <CheckCircle2 size={26} />
            </div>
            <div className="space-y-1">
              <h3 className="font-sf-bold text-base text-[#141414]">
                {tr('Update Completed!', 'আপডেট সম্পন্ন হয়েছে!')}
              </h3>
              <p className="text-xs font-sf-medium text-[#626262]">
                {tr(
                  `Ami Bachelor is now running version v${completedVersion}.`,
                  `Ami Bachelor এখন v${n(completedVersion)} ভার্সনে চলছে।`
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissCompleted}
              className="w-full py-2.5 rounded-[14px] bg-[#141414] hover:bg-black text-white font-sf-bold text-xs cursor-pointer transition-colors"
            >
              {tr('Continue', 'চালিয়ে যান')}
            </button>
          </motion.div>
        </div>
      ) : showAvailable && release ? (
        <div
          key="update-available-modal"
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs select-none"
          onClick={() => {
            if (!isUpdating) onLater();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            className="w-full max-w-[400px] max-h-[86dvh] flex flex-col rounded-[24px] bg-[#f8f8f6] border border-[#d6d6d6] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#e5e6e1]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-[12px] bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                  <Sparkles size={18} />
                </div>
                <div className="min-w-0">
                  <h3 className="font-sf-bold text-[15px] text-[#141414] truncate">
                    {tr('Software Update', 'সফটওয়্যার আপডেট')}
                  </h3>
                  <p className="text-[11px] font-sf-medium text-[#626262]">
                    v{n(CURRENT_APP_VERSION)} →{' '}
                    <span className="font-sf-bold text-red-600">v{n(release.version)}</span>
                    {release.releasedAt ? ` • ${release.releasedAt}` : ''}
                  </p>
                </div>
              </div>
              {!isUpdating && (
                <button
                  type="button"
                  onClick={onLater}
                  className="h-8 w-8 rounded-full bg-[#f3f3f1] text-[#626262] hover:bg-[#e5e6e1] flex items-center justify-center cursor-pointer shrink-0"
                  aria-label={tr('Close', 'বন্ধ করুন')}
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Body */}
            <div className="p-4 space-y-3.5 overflow-y-auto flex-1">
              <div className="bg-white rounded-[16px] border border-[#d6d6d6] p-3.5 space-y-2">
                <p className="font-sf-bold text-[13px] text-[#141414] leading-snug">
                  {titleText}
                </p>

                {notes.length > 0 && (
                  <div
                    className={`pr-1 space-y-1.5 overflow-y-auto transition-all duration-200 ${
                      notesExpanded ? 'max-h-[45dvh]' : 'max-h-[118px]'
                    }`}
                  >
                    <ul className="space-y-1.5">
                      {notes.map((line, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-[12px] leading-relaxed text-[#444] font-sf-medium"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-red-600 shrink-0" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {showExpandToggle && (
                  <div className="pt-1 border-t border-[#f0f0ec] flex justify-center">
                    <button
                      type="button"
                      onClick={() => setNotesExpanded(!notesExpanded)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f3f3f1] hover:bg-[#e5e6e1] text-[10px] font-sf-bold text-[#626262] hover:text-[#141414] transition-colors cursor-pointer"
                      aria-label={notesExpanded ? tr('Collapse release notes', 'ছোট করুন') : tr('Expand release notes', 'সব দেখুন')}
                    >
                      <span>
                        {notesExpanded
                          ? tr('Show less', 'ছোট করুন')
                          : tr('Full release notes', 'সম্পূর্ণ রিলিজ নোট')}
                      </span>
                      {notesExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                  </div>
                )}
              </div>

              {isUpdating && (
                <div className="bg-white rounded-[16px] border border-[#d6d6d6] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-sf-bold">
                    <span className="text-[#141414] flex items-center gap-1.5">
                      <RefreshCw size={12} className="animate-spin text-red-600" />
                      {stageLabel}
                    </span>
                    <span className="text-red-600">{n(progress)}%</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#e5e6e1] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-red-600 transition-all duration-300 ease-out"
                      style={{ width: `${Math.min(100, Math.max(5, progress))}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            {!isUpdating && (
              <div className="px-4 py-3 bg-white border-t border-[#e5e6e1] flex gap-2">
                <button
                  type="button"
                  onClick={onLater}
                  className="flex-1 py-2.5 rounded-[12px] bg-[#f3f3f1] hover:bg-[#e5e6e1] text-[#626262] font-sf-bold text-xs cursor-pointer transition-colors"
                >
                  {tr('Later', 'পরে')}
                </button>
                <button
                  type="button"
                  onClick={handleStartUpdate}
                  className="flex-[1.5] py-2.5 rounded-[12px] bg-red-600 hover:bg-red-700 text-white font-sf-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-red-600/20 transition-colors"
                >
                  <Download size={14} />
                  <span>{tr('Update Now', 'এখনই আপডেট করুন')}</span>
                </button>
              </div>
            )}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
