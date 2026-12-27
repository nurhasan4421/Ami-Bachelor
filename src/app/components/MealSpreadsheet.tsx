import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Utensils, Edit3, Save, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../lib/i18n';

interface DailyMeal {
  id?: string;
  date: string;
  meals: { [person: string]: number };
  guest_meals?: { [person: string]: number };
}

interface Props {
  roommates: string[];
  dailyMeals: DailyMeal[];
  onAddDailyMeal?: (date: string, person: string, meals: number) => void;
  costPerMeal: number;
  totalMeals: number;
  isManager: boolean;
  onSaveMeals?: (updatedMeals: DailyMeal[]) => void;
  onAutoFillToday?: () => void;
  defaultDailyWeight?: number;
}

export function MealSpreadsheet({
  roommates,
  dailyMeals,
  costPerMeal,
  totalMeals,
  isManager,
  onSaveMeals,
  onAutoFillToday,
  defaultDailyWeight = 3,
}: Props) {
  const { tr, n, lang } = useLanguage();
  const [isEditing, setIsEditing] = useState(false);
  const [draftMeals, setDraftMeals] = useState<DailyMeal[]>(dailyMeals);
  const [isDateCompact, setIsDateCompact] = useState(false);

  const tableScrollRef = useRef<HTMLDivElement>(null);
  const swipeStartXRef = useRef<number | null>(null);
  const stickySwipeXRef = useRef<number | null>(null);

  useEffect(() => {
    setDraftMeals(dailyMeals);
  }, [dailyMeals]);

  const sortedDates = useMemo(() => {
    return [...new Set(draftMeals.map((m) => m.date))].sort(
      (a, b) => new Date(b).getTime() - new Date(a).getTime()
    );
  }, [draftMeals]);

  const totals = useMemo(() => {
    const personTotals: Record<string, { regular: number; guest: number; total: number }> = {};
    roommates.forEach((r) => (personTotals[r] = { regular: 0, guest: 0, total: 0 }));
    draftMeals.forEach((d) => {
      Object.entries(d.meals || {}).forEach(([name, val]) => {
        if (!personTotals[name]) personTotals[name] = { regular: 0, guest: 0, total: 0 };
        const v = Number(val) || 0;
        personTotals[name].regular += v;
        personTotals[name].total += v;
      });
      Object.entries(d.guest_meals || {}).forEach(([name, val]) => {
        if (!personTotals[name]) personTotals[name] = { regular: 0, guest: 0, total: 0 };
        const v = Number(val) || 0;
        personTotals[name].guest += v;
        personTotals[name].total += v;
      });
    });
    return personTotals;
  }, [draftMeals, roommates]);

  const updateDraftMeal = (date: string, name: string, val: string) => {
    const clean = val.replace(/\D/g, '');
    const num = Math.max(0, parseInt(clean || '0', 10) || 0);
    setDraftMeals((prev) =>
      prev.map((d) => (d.date === date ? { ...d, meals: { ...d.meals, [name]: num } } : d))
    );
  };

  const updateDraftGuestMeal = (date: string, name: string, val: string) => {
    const clean = val.replace(/\D/g, '');
    const num = Math.max(0, parseInt(clean || '0', 10) || 0);
    setDraftMeals((prev) =>
      prev.map((d) =>
        d.date === date ? { ...d, guest_meals: { ...(d.guest_meals || {}), [name]: num } } : d
      )
    );
  };

  const handleSave = () => {
    if (onSaveMeals) {
      onSaveMeals(draftMeals);
      setIsEditing(false);
    }
  };

  // Auto-shrink Date column when user scrolls member columns left; handle pushing right at 1st column to expand Date back
  const handleTableScroll = () => {
    const el = tableScrollRef.current;
    if (!el) return;
    if (el.scrollLeft > 16 && !isDateCompact) {
      setIsDateCompact(true);
    }
  };

  const handleTableTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    swipeStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTableTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const el = tableScrollRef.current;
    if (!el || swipeStartXRef.current === null) return;
    const currentX = e.touches[0]?.clientX ?? swipeStartXRef.current;
    const deltaX = currentX - swipeStartXRef.current;

    // Pushing right when 1st member column is already flush (scrollLeft <= 2) -> restore full Date + Day + Month
    if (el.scrollLeft <= 2 && deltaX > 22 && isDateCompact) {
      setIsDateCompact(false);
    } else if (deltaX < -20 && !isDateCompact) {
      // Pushing left -> shrink Date column to day-number only
      setIsDateCompact(true);
    }
  };

  const handleTableWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = tableScrollRef.current;
    if (!el) return;
    if (el.scrollLeft <= 2 && e.deltaX < -12 && isDateCompact) {
      setIsDateCompact(false);
    } else if (e.deltaX > 12 && !isDateCompact) {
      setIsDateCompact(true);
    }
  };

  const handleStickyDateTouchStart = (e: React.TouchEvent) => {
    stickySwipeXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleStickyDateTouchEnd = (e: React.TouchEvent) => {
    if (stickySwipeXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? stickySwipeXRef.current;
    const deltaX = endX - stickySwipeXRef.current;
    stickySwipeXRef.current = null;
    if (deltaX < -16) {
      setIsDateCompact(true);
    } else if (deltaX > 16) {
      const el = tableScrollRef.current;
      if (!el || el.scrollLeft <= 2) setIsDateCompact(false);
    }
  };

  const formatDateCell = (dateStr: string) => {
    const dt = new Date(dateStr);
    if (isDateCompact) {
      const dayNum = dt.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
        day: '2-digit',
      });
      return n(dayNum);
    }
    return n(
      dt.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
        day: '2-digit',
        month: 'short',
        weekday: 'short',
      })
    );
  };

  return (
    <div className="flex flex-col h-full text-[#141414]">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="bg-red-50 p-2.5 rounded-xl text-red-600 border border-red-100">
            <Utensils size={20} />
          </div>
          <div>
            <h2 className="font-sf-bold text-lg text-[#141414]">{tr('Daily Meal Sheet', 'দৈনিক মিল শিট')}</h2>
            <p className="font-sf-regular text-[10px] text-[#626262] uppercase tracking-wider">
              {n(totalMeals)} {tr('Total Meals', 'মোট মিল')} • ৳{n(costPerMeal.toFixed(2))} / {tr('Meal', 'মিল')}
            </p>
          </div>
        </div>

        {isManager && (
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {onAutoFillToday && !isEditing && (
              <button
                type="button"
                onClick={onAutoFillToday}
                className="flex items-center gap-1.5 bg-white text-[#141414] border border-[#d6d6d6] hover:bg-slate-50 px-3 py-2 rounded-[12px] font-sf-bold text-[11px] transition-all shadow-2xs cursor-pointer"
                title={tr(`Fill today's meals (${defaultDailyWeight}) for all IN members`, `আজকে চালু থাকা সকল সদস্যের জন্য ${n(defaultDailyWeight)} মিল যোগ করুন`)}
              >
                <Sparkles size={13} className="text-red-600" />
                <span>{tr('Auto-Fill Today', 'আজকের অটো-মিল')}</span>
              </button>
            )}
            <button
              onClick={() => setIsEditing(!isEditing)}
              className={`p-2 rounded-[12px] border border-[#d6d6d6] transition-all cursor-pointer ${
                isEditing
                  ? 'bg-red-50 text-red-600 border-red-200'
                  : 'bg-[#e5e6e1] text-[#141414] hover:bg-[#dedfd9]'
              }`}
              title={isEditing ? tr('Cancel Edit', 'সম্পাদনা বাতিল') : tr('Edit Meal Cells', 'মিল সম্পাদনা')}
            >
              <Edit3 size={16} />
            </button>
            {isEditing && (
              <button
                onClick={handleSave}
                className="flex items-center gap-1.5 bg-red-600 text-white px-4 py-2 rounded-[30px] font-sf-semibold text-[11px] hover:bg-red-700 transition-colors shadow-md shadow-red-600/20 cursor-pointer"
              >
                <Save size={14} /> {tr('Save Changes', 'সংরক্ষণ করুন')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Spreadsheet Table */}
      <div
        ref={tableScrollRef}
        onScroll={handleTableScroll}
        onTouchStart={handleTableTouchStart}
        onTouchMove={handleTableTouchMove}
        onWheel={handleTableWheel}
        className="overflow-x-auto rounded-[16px] border border-[#d6d6d6] bg-[#e5e6e1] card-rail"
      >
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#d6d6d6] bg-black/5">
              <th
                onClick={() => setIsDateCompact((v) => !v)}
                onTouchStart={handleStickyDateTouchStart}
                onTouchEnd={handleStickyDateTouchEnd}
                title={isDateCompact ? tr('Tap to expand full date & month', 'সম্পূর্ণ তারিখ দেখতে ট্যাপ করুন') : tr('Tap or push left to shrink to date number', 'সংক্ষিপ্ত তারিখ দেখতে ট্যাপ বা বামে সরান')}
                className={`font-sf-bold text-[#626262] uppercase text-[10px] tracking-wider sticky left-0 z-10 bg-[#dedfd9] cursor-pointer select-none transition-all ${
                  isDateCompact ? 'w-[44px] min-w-[44px] max-w-[44px] px-1.5 py-3 text-center' : 'p-3'
                }`}
              >
                <span className="inline-flex items-center gap-0.5">
                  {isDateCompact ? (
                    <>
                      <span>{tr('Dt', 'তাং')}</span>
                      <ChevronRight size={10} />
                    </>
                  ) : (
                    <>
                      <span>{tr('Date', 'তারিখ')}</span>
                      <ChevronLeft size={10} />
                    </>
                  )}
                </span>
              </th>
              {roommates.map((r) => (
                <th
                  key={r}
                  className="p-3 font-sf-bold text-[#141414] text-center min-w-[70px] uppercase text-[10px]"
                >
                  {r}
                </th>
              ))}
              <th className="p-3 font-sf-bold text-red-600 text-center uppercase text-[10px] tracking-wider">
                {tr('Total', 'মোট')}
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedDates.length === 0 ? (
              <tr>
                <td
                  colSpan={roommates.length + 2}
                  className="p-6 text-center text-[#626262] font-sf-regular"
                >
                  {tr('No meals recorded yet.', 'এখনো কোনো মিল যোগ করা হয়নি।')}
                </td>
              </tr>
            ) : (
              sortedDates.map((date) => {
                const dayRecord = draftMeals.find((d) => d.date === date);
                const dayTotal = roommates.reduce(
                  (sum, r) => sum + (Number(dayRecord?.meals?.[r]) || 0) + (Number(dayRecord?.guest_meals?.[r]) || 0),
                  0
                );

                return (
                  <tr
                    key={date}
                    className="border-b border-[#d6d6d6]/60 hover:bg-black/5 transition-colors"
                  >
                    <td
                      onClick={() => setIsDateCompact((v) => !v)}
                      onTouchStart={handleStickyDateTouchStart}
                      onTouchEnd={handleStickyDateTouchEnd}
                      className={`font-sf-medium text-[#141414] whitespace-nowrap sticky left-0 z-10 bg-[#e5e6e1] cursor-pointer select-none transition-all ${
                        isDateCompact ? 'w-[44px] min-w-[44px] max-w-[44px] px-1.5 py-3 text-center font-sf-bold' : 'p-3'
                      }`}
                    >
                      {formatDateCell(date)}
                    </td>
                    {roommates.map((r) => {
                      const count = Number(dayRecord?.meals?.[r] || 0);
                      const guestCount = Number(dayRecord?.guest_meals?.[r] || 0);
                      return (
                        <td key={r} className="p-2 text-center">
                          {isEditing ? (
                            <div className="flex flex-col items-center gap-1">
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                value={count}
                                onChange={(e) => updateDraftMeal(date, r, e.target.value)}
                                className="w-14 mx-auto p-1 text-center bg-white border border-[#d6d6d6] rounded-[6px] font-sf-bold text-xs focus:border-red-500 focus:ring-1 focus:ring-red-400 outline-none"
                              />
                              <div className="flex items-center gap-0.5 text-[9px] text-[#626262]">
                                <span>{tr('G:', 'অ:')}</span>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  value={guestCount}
                                  onChange={(e) => updateDraftGuestMeal(date, r, e.target.value)}
                                  className="w-10 p-0.5 text-center bg-amber-50 border border-amber-200 rounded text-[10px] font-bold outline-none"
                                  title={tr('Guest meals', 'অতিথি মিল')}
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="inline-flex flex-col items-center gap-0.5">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-[6px] font-sf-bold ${
                                  count > 0 || guestCount > 0
                                    ? 'bg-white text-[#141414] shadow-xs'
                                    : 'text-[#8e8e8e]'
                                }`}
                              >
                                {count > 0 || guestCount > 0 ? n(count) : '-'}
                              </span>
                              {guestCount > 0 && (
                                <span className="text-[9px] font-sf-bold text-amber-700 bg-amber-100/80 px-1.5 rounded-full">
                                  +{n(guestCount)} {tr('G', 'অতিথি')}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                      );
                    })}
                    <td className="p-3 text-center font-sf-bold text-red-600">
                      {n(dayTotal)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-[#d6d6d6] bg-black/5 font-sf-bold">
              <td
                onClick={() => setIsDateCompact((v) => !v)}
                className={`uppercase text-[10px] text-[#626262] sticky left-0 z-10 bg-[#dedfd9] cursor-pointer select-none ${
                  isDateCompact ? 'w-[44px] min-w-[44px] max-w-[44px] px-1 py-3 text-center' : 'p-3'
                }`}
              >
                {isDateCompact ? tr('Sum', 'মোট') : tr('Total Meals', 'মোট মিল')}
              </td>
              {roommates.map((r) => (
                <td key={r} className="p-3 text-center text-[#141414] font-sf-bold text-sm">
                  <div>{n(totals[r]?.total || 0)}</div>
                  {(totals[r]?.guest || 0) > 0 && (
                    <div className="text-[9px] text-amber-700 font-sf-medium">
                      (+{n(totals[r].guest)} {tr('Guest', 'অতিথি')})
                    </div>
                  )}
                </td>
              ))}
              <td className="p-3 text-center text-red-600 text-sm font-sf-bold">
                {n(Object.values(totals).reduce((a, b) => a + (b?.total || 0), 0))}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
