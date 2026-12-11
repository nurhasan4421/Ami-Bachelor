import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ShoppingBag, Settings2, ArrowUp, ArrowDown, Calendar, X, RefreshCw, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../lib/i18n';
import {
  getLocalDateStr,
  getBazarDutyForDate,
  type BazarRotationConfig,
} from '../lib/hostelFeatures';

interface BazarDutyStripProps {
  config?: BazarRotationConfig | null;
  roommates: string[];
  targetDate?: string;
  isManager: boolean;
  onSaveConfig?: (config: BazarRotationConfig) => Promise<void>;
}

export function BazarDutyStrip({
  config,
  roommates,
  targetDate = getLocalDateStr(),
  isManager,
  onSaveConfig,
}: BazarDutyStripProps) {
  const { tr, n, lang } = useLanguage();
  const [showSetup, setShowSetup] = useState(false);

  const [enabled, setEnabled] = useState<boolean>(Boolean(config?.enabled));
  const [mode, setMode] = useState<'daily' | 'weekly'>(config?.mode || 'daily');
  const [startDate, setStartDate] = useState<string>(config?.start_date || targetDate);
  const [orderedMembers, setOrderedMembers] = useState<string[]>(
    config?.members?.length ? config.members : roommates
  );
  const [overrides, setOverrides] = useState<Record<string, string>>(config?.overrides || {});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setEnabled(Boolean(config?.enabled));
    setMode(config?.mode || 'daily');
    setStartDate(config?.start_date || targetDate);
    setOrderedMembers(config?.members?.length ? config.members : roommates);
    setOverrides(config?.overrides || {});
  }, [config, roommates, targetDate]);

  const liveDuty = getBazarDutyForDate(config, targetDate, roommates);
  const previewDuty = getBazarDutyForDate(
    { enabled: true, mode, start_date: startDate, members: orderedMembers, overrides },
    targetDate,
    roommates
  );

  const toggleMember = (name: string) => {
    setOrderedMembers((prev) =>
      prev.includes(name) ? prev.filter((m) => m !== name) : [...prev, name]
    );
  };

  const moveMember = (index: number, dir: -1 | 1) => {
    const nextIndex = index + dir;
    if (nextIndex < 0 || nextIndex >= orderedMembers.length) return;
    const copy = [...orderedMembers];
    [copy[index], copy[nextIndex]] = [copy[nextIndex], copy[index]];
    setOrderedMembers(copy);
  };

  const handleSave = async () => {
    if (!onSaveConfig) return;
    setSaving(true);
    try {
      await onSaveConfig({
        enabled,
        mode,
        start_date: startDate,
        members: orderedMembers.length > 0 ? orderedMembers : roommates,
        overrides,
      });
      setShowSetup(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSwapToday = async () => {
    if (!onSaveConfig || !config || !liveDuty.nextMember) return;
    const nextOverrides = { ...(config.overrides || {}), [targetDate]: liveDuty.nextMember };
    await onSaveConfig({ ...config, overrides: nextOverrides });
  };

  const formatShortDate = (dStr: string) => {
    try {
      return n(
        new Date(dStr + 'T00:00:00').toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
          day: '2-digit',
          month: 'short',
        })
      );
    } catch {
      return n(dStr);
    }
  };

  if (!isManager && !liveDuty.currentMember) return null;

  return (
    <>
      <div className="flex items-center justify-between gap-2 rounded-[14px] bg-white border border-[#d6d6d6] px-3 py-2 shadow-2xs">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="flex h-7 w-7 items-center justify-center rounded-[9px] bg-red-50 text-red-600 shrink-0">
            <ShoppingBag size={14} />
          </div>
          {liveDuty.currentMember ? (
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-sf-bold text-[#141414] truncate">
                {tr("Today's Bazar:", 'আজকের বাজার:')}{' '}
                <span className="text-red-600 capitalize">{liveDuty.currentMember}</span>
                {liveDuty.nextMember && (
                  <span className="text-[#626262] font-sf-medium">
                    {' '}• {tr('Next:', 'পরবর্তী:')} <span className="capitalize">{liveDuty.nextMember}</span>
                  </span>
                )}
              </p>
            </div>
          ) : (
            <p className="text-[11px] font-sf-medium text-[#626262] truncate">
              {tr('Set daily or weekly Bazar duty rotation', 'দৈনিক বা সাপ্তাহিক বাজারের পালা সেট করুন')}
            </p>
          )}
        </div>

        {isManager && (
          <div className="flex items-center gap-1.5 shrink-0">
            {liveDuty.currentMember && liveDuty.nextMember && (
              <button
                type="button"
                onClick={handleSwapToday}
                className="px-2 py-1 rounded-[8px] bg-[#f3f3f1] hover:bg-[#e5e6e1] text-[10px] font-sf-bold text-[#141414] transition-colors cursor-pointer"
                title={tr('Skip today to next member', 'আজকের পালা পরবর্তী জনকে দিন')}
              >
                {tr('Skip', 'বদল')}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowSetup(true)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[#141414] hover:bg-black text-white text-[10px] font-sf-bold transition-colors cursor-pointer"
            >
              <Settings2 size={11} />
              <span>{liveDuty.currentMember ? tr('Duty', 'রুটিন') : tr('Setup', 'সেটআপ')}</span>
            </button>
          </div>
        )}
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showSetup && (
              <div
                className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs select-none"
                onClick={() => setShowSetup(false)}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 12 }}
                  className="w-full max-w-[400px] max-h-[84dvh] flex flex-col rounded-[24px] bg-[#f8f8f6] border border-[#d6d6d6] shadow-2xl overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#e5e6e1]">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-[12px] bg-red-50 text-red-600 flex items-center justify-center">
                        <ShoppingBag size={18} />
                      </div>
                      <div>
                        <h3 className="font-sf-bold text-[15px] text-[#141414]">
                          {tr('Bazar Duty Rotation', 'বাজারের পালা রুটিন')}
                        </h3>
                        <p className="text-[11px] text-[#8e8e8e]">
                          {tr('Assign rotation order & start date', 'সদস্যদের ক্রম ও শুরুর তারিখ নির্ধারণ করুন')}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSetup(false)}
                      className="h-8 w-8 rounded-full bg-[#f3f3f1] text-[#626262] hover:bg-[#e5e6e1] flex items-center justify-center cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Body */}
                  <div className="p-4 space-y-4 overflow-y-auto flex-1">
                    {/* Enable Toggle */}
                    <div className="flex items-center justify-between bg-white p-3 rounded-[14px] border border-[#d6d6d6]">
                      <span className="font-sf-bold text-xs text-[#141414]">
                        {tr('Enable Bazar Duty Roster', 'বাজারের পালা চালু রাখুন')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEnabled(!enabled)}
                        className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                          enabled ? 'bg-emerald-600' : 'bg-[#d6d6d6]'
                        }`}
                      >
                        <div
                          className={`h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                            enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Cadence & Start Date */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="bg-white p-3 rounded-[14px] border border-[#d6d6d6] space-y-1.5">
                        <span className="text-[10px] font-sf-bold uppercase text-[#626262]">
                          {tr('Rotation Type', 'ঘূর্ণনের ধরন')}
                        </span>
                        <div className="grid grid-cols-2 gap-1 bg-[#f3f3f1] p-1 rounded-[10px]">
                          {(['daily', 'weekly'] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setMode(m)}
                              className={`py-1.5 rounded-[7px] text-[11px] font-sf-bold transition-all cursor-pointer ${
                                mode === m
                                  ? 'bg-[#141414] text-white shadow-2xs'
                                  : 'text-[#626262]'
                              }`}
                            >
                              {m === 'daily' ? tr('Daily', 'দৈনিক') : tr('Weekly', 'সাপ্তাহিক')}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="bg-white p-3 rounded-[14px] border border-[#d6d6d6] space-y-1.5">
                        <span className="text-[10px] font-sf-bold uppercase text-[#626262] flex items-center gap-1">
                          <Calendar size={11} /> {tr('Start Date', 'শুরুর তারিখ')}
                        </span>
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="w-full px-2 py-1.5 bg-[#f3f3f1] border border-[#d6d6d6] rounded-[8px] text-xs font-sf-bold text-[#141414] outline-none"
                        />
                      </div>
                    </div>

                    {/* Member Order */}
                    <div className="bg-white p-3 rounded-[14px] border border-[#d6d6d6] space-y-2">
                      <p className="text-[10px] font-sf-bold uppercase text-[#626262]">
                        {tr('Rotation Order (Select & Reorder)', 'সদস্যদের ক্রম (নির্বাচন ও সাজান)')}
                      </p>
                      <div className="space-y-1.5">
                        {orderedMembers.map((name, idx) => (
                          <div
                            key={name}
                            className="flex items-center justify-between px-2.5 py-2 rounded-[10px] bg-[#f8f8f6] border border-[#e5e6e1]"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="h-5 w-5 rounded-full bg-[#141414] text-white text-[10px] font-sf-bold flex items-center justify-center shrink-0">
                                {n(idx + 1)}
                              </span>
                              <span className="font-sf-bold text-xs text-[#141414] truncate capitalize">{name}</span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveMember(idx, -1)}
                                className="p-1 text-[#626262] hover:text-black disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === orderedMembers.length - 1}
                                onClick={() => moveMember(idx, 1)}
                                className="p-1 text-[#626262] hover:text-black disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleMember(name)}
                                className="p-1 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                                title={tr('Remove from rotation', 'রুটিন থেকে বাদ দিন')}
                              >
                                <X size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {roommates.filter((r) => !orderedMembers.includes(r)).length > 0 && (
                        <div className="pt-1.5 border-t border-[#e5e6e1]">
                          <p className="text-[10px] text-[#8e8e8e] mb-1">
                            {tr('Add excluded flatmates:', 'বাদ পড়া সদস্য যোগ করুন:')}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {roommates
                              .filter((r) => !orderedMembers.includes(r))
                              .map((r) => (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => toggleMember(r)}
                                  className="px-2 py-1 rounded-full bg-[#f3f3f1] hover:bg-emerald-50 border border-[#d6d6d6] text-[10px] font-sf-bold text-[#141414] cursor-pointer"
                                >
                                  + {r}
                                </button>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Preview Upcoming 5 Turns */}
                    {previewDuty.upcoming.length > 0 && (
                      <div className="bg-white p-3 rounded-[14px] border border-[#d6d6d6] space-y-1.5">
                        <p className="text-[10px] font-sf-bold uppercase text-[#626262]">
                          {tr('Upcoming Preview', 'আসন্ন পালা প্রিভিউ')}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {previewDuty.upcoming.map((u, i) => (
                            <div
                              key={u.date}
                              className={`px-2.5 py-1 rounded-[8px] border text-[10px] font-sf-bold ${
                                i === 0
                                  ? 'bg-red-50 border-red-200 text-red-700'
                                  : 'bg-[#f8f8f6] border-[#e5e6e1] text-[#141414]'
                              }`}
                            >
                              {formatShortDate(u.date)}: <span className="capitalize">{u.member}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="px-4 py-3 bg-white border-t border-[#e5e6e1] flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSetup(false)}
                      className="flex-1 py-2.5 rounded-[12px] bg-[#f3f3f1] text-[#626262] font-sf-bold text-xs cursor-pointer"
                    >
                      {tr('Cancel', 'বাতিল')}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSave}
                      className="flex-1 py-2.5 rounded-[12px] bg-red-600 hover:bg-red-700 text-white font-sf-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {saving ? <RefreshCw size={13} className="animate-spin" /> : <Check size={14} />}
                      <span>{tr('Save Duty', 'সংরক্ষণ করুন')}</span>
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
