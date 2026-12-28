import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { supabase } from '@/supabaseClient';
import { useLanguage } from '@/lib/i18n';
import { useUiTheme } from '@/lib/uiTheme';
import { calculateMonthAccounts, canonicalMemberKey, roundWhole } from '@/lib/monthCalculations';

export interface TimelineStatMonthMeta {
  id: string;
  name: string;
  created_at?: string;
}

interface ComputedMonthStat {
  id: string;
  name: string;
  totalCost: number;
  totalMeals: number;
  memberCount: number;
}

interface TimelineStatsCardProps {
  monthsInHostel: TimelineStatMonthMeta[];
  activeMonthId: string | null;
  isManager: boolean;
  currentUserId?: string;
  registeredName?: string;
}

/**
 * Compact analytics bar-chart card matching Timeline hero dimensions:
 * Shows last 12 months with dashed value connectors and cylindrical bars.
 */
export function TimelineStatsCard({
  monthsInHostel,
  activeMonthId,
  isManager,
  currentUserId,
  registeredName = '',
}: TimelineStatsCardProps) {
  const { tr, n } = useLanguage();
  const { uiVersion, isUi2 } = useUiTheme();
  const isUi7 = uiVersion === 'ui7';
  const [metric, setMetric] = useState<'cost' | 'meal'>('cost');
  const [selectedMonthId, setSelectedMonthId] = useState<string | null>(activeMonthId);
  const [statsById, setStatsById] = useState<Record<string, ComputedMonthStat>>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  // Last 12 months sorted oldest -> newest so latest sits on the right
  const last12Months = useMemo(() => {
    const sorted = [...monthsInHostel].sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      return ta - tb;
    });
    return sorted.slice(-12);
  }, [monthsInHostel]);

  useEffect(() => {
    if (activeMonthId && last12Months.some((m) => m.id === activeMonthId)) {
      setSelectedMonthId(activeMonthId);
    } else if (last12Months.length > 0 && !last12Months.some((m) => m.id === selectedMonthId)) {
      setSelectedMonthId(last12Months[last12Months.length - 1].id);
    }
  }, [activeMonthId, last12Months, selectedMonthId]);

  useEffect(() => {
    if (last12Months.length === 0) {
      setStatsById({});
      return;
    }
    let cancelled = false;
    (async () => {
      const monthIds = last12Months.map((m) => m.id);
      const [roomsRes, expsRes, mealsRes, fixedRes] = await Promise.all([
        supabase.from('roommates').select('id, name, user_id, role, plan, month_id').in('month_id', monthIds),
        supabase.from('expenses').select('id, amount, category, paidBy, split_among, month_id').in('month_id', monthIds),
        supabase.from('daily_meals').select('month_id, meals, guest_meals').in('month_id', monthIds),
        supabase.from('fixed_costs').select('month_id, category, amount').in('month_id', monthIds),
      ]);
      if (cancelled) return;

      const rooms = roomsRes.data || [];
      const exps = expsRes.data || [];
      const meals = mealsRes.data || [];
      const fixed = fixedRes.data || [];
      const userKey = canonicalMemberKey(registeredName);

      const nextMap: Record<string, ComputedMonthStat> = {};
      for (const m of last12Months) {
        const mRooms = rooms.filter((r: any) => r.month_id === m.id);
        const mExps = exps.filter((e: any) => e.month_id === m.id).map((e: any) => ({ ...e, amount: Number(e.amount) || 0 }));
        const mMeals = meals.filter((d: any) => d.month_id === m.id);
        let mFixed = fixed.filter((f: any) => f.month_id === m.id);
        if (mFixed.length === 0 && typeof localStorage !== 'undefined') {
          try {
            const cached = localStorage.getItem(`ami_fixed_costs_${m.id}`);
            if (cached) mFixed = JSON.parse(cached);
          } catch {}
        }

        const calc = calculateMonthAccounts({
          monthId: m.id,
          roommatesData: mRooms,
          expenses: mExps,
          dailyMeals: mMeals,
          fixedCosts: mFixed,
          foodDeposits: [],
          manualAdjustments: {},
        });

        if (isManager) {
          const totalFixed = roundWhole(mFixed.reduce((s: number, f: any) => s + (Number(f.amount) || 0), 0));
          const nonAccountExp = roundWhole(
            mExps
              .filter((e: any) => String(e.category || '').toLowerCase() !== 'account')
              .reduce((s: number, e: any) => s + e.amount, 0)
          );
          nextMap[m.id] = {
            id: m.id,
            name: m.name,
            totalCost: totalFixed + nonAccountExp,
            totalMeals: roundWhole(calc.totalMeals),
            memberCount: mRooms.length,
          };
        } else {
          const myAcc = calc.indAccounts.find(
            (a) =>
              (currentUserId && a.userId === currentUserId) ||
              (userKey && canonicalMemberKey(a.name) === userKey)
          );
          const myMealsStat = calc.mealStats.find(
            (s) => userKey && canonicalMemberKey(s.person) === userKey
          );
          nextMap[m.id] = {
            id: m.id,
            name: m.name,
            totalCost: myAcc ? roundWhole(myAcc.totalBill) : 0,
            totalMeals: roundWhole(myMealsStat?.meals ?? 0),
            memberCount: mRooms.length,
          };
        }
      }
      if (!cancelled) setStatsById(nextMap);
    })();

    return () => {
      cancelled = true;
    };
  }, [last12Months, isManager, currentUserId, registeredName]);

  // Keep selected bar scrolled into view
  useEffect(() => {
    const container = scrollRef.current;
    if (!container || !selectedMonthId) return;
    const activeEl = container.querySelector(`[data-stat-id="${selectedMonthId}"]`) as HTMLElement | null;
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedMonthId, last12Months.length]);

  const currentIndex = Math.max(
    0,
    last12Months.findIndex((m) => m.id === selectedMonthId)
  );
  const currentMonthMeta = last12Months[currentIndex] || last12Months[last12Months.length - 1];
  const activeStat = currentMonthMeta
    ? statsById[currentMonthMeta.id] || {
        id: currentMonthMeta.id,
        name: currentMonthMeta.name,
        totalCost: 0,
        totalMeals: 0,
        memberCount: 0,
      }
    : null;

  const maxVal = useMemo(() => {
    const vals = last12Months.map((m) => {
      const s = statsById[m.id];
      if (!s) return 0;
      return metric === 'cost' ? s.totalCost : s.totalMeals;
    });
    return Math.max(1, ...vals);
  }, [last12Months, statsById, metric]);

  const stepMonth = (dir: -1 | 1) => {
    if (last12Months.length === 0) return;
    const nextIdx = Math.min(last12Months.length - 1, Math.max(0, currentIndex + dir));
    setSelectedMonthId(last12Months[nextIdx].id);
  };

  if (last12Months.length === 0) return null;

  return (
    <section
      className={`rounded-[24px] px-[18px] py-[14px] border shadow-sm min-h-[180px] flex flex-col justify-between ${
        isUi2
          ? 'bg-white ui2-dot-light border-[#e4e7dc] text-[#132a0a]'
          : 'bg-white border-[#d6d6d6] text-[#141414]'
      }`}
    >
      {/* Top Row: < Selected Month Name > + Metric Toggle + Compact KPI Chips */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            disabled={currentIndex <= 0}
            onClick={() => stepMonth(-1)}
            aria-label={tr('Previous month', 'আগের মাস')}
            className="h-6 w-6 rounded-full bg-[#f3f4f0] hover:bg-[#e5e8df] disabled:opacity-35 flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <ChevronLeft size={13} />
          </button>
          <span className="font-sf-bold text-sm tracking-tight truncate max-w-[130px] sm:max-w-[180px] px-1">
            {activeStat?.name || tr('Statistics', 'পরিসংখ্যান')}
          </span>
          <button
            type="button"
            disabled={currentIndex >= last12Months.length - 1}
            onClick={() => stepMonth(1)}
            aria-label={tr('Next month', 'পরের মাস')}
            className="h-6 w-6 rounded-full bg-[#f3f4f0] hover:bg-[#e5e8df] disabled:opacity-35 flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <ChevronRight size={13} />
          </button>
        </div>

        {/* Selected Month Stats: Admin (Cost, Meal, Members) | Member (Cost, Meal) */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="px-2 py-0.5 rounded-full bg-[#f5f6f2] border border-[#e4e7dc] text-[10px] font-sf-bold text-[#132a0a]">
            ৳{n((activeStat?.totalCost || 0).toLocaleString())}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#f5f6f2] border border-[#e4e7dc] text-[10px] font-sf-bold text-[#132a0a]">
            {n(activeStat?.totalMeals || 0)} {tr('Meals', 'মিল')}
          </span>
          {isManager && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#132a0a] text-[#b4f000] text-[10px] font-sf-black">
              <Users size={10} />
              <span>{n(activeStat?.memberCount || 0)}</span>
            </span>
          )}

          <div className="inline-flex rounded-full bg-[#f1f2ee] p-0.5 border border-[#e2e5da]">
            <button
              type="button"
              onClick={() => setMetric('cost')}
              className={`px-2 py-0.5 rounded-full text-[9px] font-sf-bold transition-all cursor-pointer ${
                metric === 'cost'
                  ? isUi7
                    ? 'bg-[#141414] text-[#FDFDFD]'
                    : isUi2
                    ? 'bg-[#b4f000] text-[#132a0a]'
                    : 'bg-[#141414] text-white'
                  : 'text-[#626262]'
              }`}
            >
              {tr('Cost', 'খরচ')}
            </button>
            <button
              type="button"
              onClick={() => setMetric('meal')}
              className={`px-2 py-0.5 rounded-full text-[9px] font-sf-bold transition-all cursor-pointer ${
                metric === 'meal'
                  ? isUi7
                    ? 'bg-[#141414] text-[#FDFDFD]'
                    : isUi2
                    ? 'bg-[#b4f000] text-[#132a0a]'
                    : 'bg-[#141414] text-white'
                  : 'text-[#626262]'
              }`}
            >
              {tr('Meal', 'মিল')}
            </button>
          </div>
        </div>
      </div>

      {/* Cylindrical Pillar Bars with Dashed Value Connectors (Last 12 Months) */}
      <div
        ref={scrollRef}
        className="card-rail flex items-end gap-2.5 sm:gap-3 overflow-x-auto pt-2 pb-0.5 mt-2"
      >
        {last12Months.map((m) => {
          const stat = statsById[m.id];
          const val = stat ? (metric === 'cost' ? stat.totalCost : stat.totalMeals) : 0;
          const isSelected = m.id === currentMonthMeta?.id;
          const ratio = maxVal > 0 ? val / maxVal : 0;
          const barHeight = val > 0 ? Math.max(14, Math.round(ratio * 58)) : 8;

          return (
            <button
              key={m.id}
              data-stat-id={m.id}
              type="button"
              onClick={() => setSelectedMonthId(m.id)}
              title={`${m.name}: ৳${n((stat?.totalCost || 0).toLocaleString())} • ${n(stat?.totalMeals || 0)} ${tr('Meals', 'মিল')}`}
              className="flex flex-col items-center justify-end min-w-[50px] sm:min-w-[56px] flex-1 h-[108px] cursor-pointer group focus:outline-none shrink-0"
            >
              {/* Value + Vertical Dashed Connector */}
              <span
                className={`text-[9.5px] font-mono leading-none mb-1 whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'font-black text-[#132a0a]'
                    : 'font-semibold text-[#8c8f87] group-hover:text-[#141414]'
                }`}
              >
                {metric === 'cost' ? `৳${n(val.toLocaleString())}` : n(val)}
              </span>

              <div className="flex-1 flex flex-col items-center justify-end w-full min-h-[10px]">
                <span
                  className={`w-px flex-1 border-l border-dashed mb-1 transition-colors ${
                    isSelected
                      ? isUi7
                        ? 'border-[#F6671E]'
                        : 'border-[#6d9d00]'
                      : isUi7
                      ? 'border-[#CBCBCB]'
                      : 'border-[#d2d5ce]'
                  }`}
                />
                {/* Cylindrical Bar */}
                <div
                  style={{ height: `${barHeight}px` }}
                  className={`w-[24px] sm:w-[26px] rounded-t-[8px] rounded-b-[4px] transition-all duration-300 relative overflow-hidden ${
                    isSelected
                      ? isUi7
                        ? 'bg-gradient-to-b from-[#FC8748] via-[#F6671E] to-[#CE521E] shadow-md shadow-[#F6671E]/25 ring-1 ring-[#CE521E]'
                        : isUi2
                        ? 'bg-gradient-to-b from-[#d2ff3a] via-[#b4f000] to-[#9cd600] shadow-md shadow-[#b4f000]/35 ring-1 ring-[#88bf00]'
                        : 'bg-gradient-to-b from-[#ef4444] to-[#dc2626] shadow-md shadow-red-500/25'
                      : isUi7
                      ? val > 0
                        ? 'bg-gradient-to-b from-[#F6BB9D] to-[#848480]'
                        : 'bg-[#CBCBCB]'
                      : 'bg-gradient-to-b from-[#d6d8d3] to-[#c4c6c0] group-hover:from-[#c4c7c0] group-hover:to-[#b3b6af]'
                  }`}
                >
                  <div className="h-[4px] w-full bg-white/35" />
                </div>
              </div>

              {/* Exact Admin-Created Month Name */}
              <span
                className={`mt-1.5 text-[9.5px] max-w-[54px] truncate leading-tight ${
                  isSelected ? 'font-sf-black text-[#132a0a]' : 'font-sf-medium text-[#7c7f78]'
                }`}
              >
                {m.name}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
