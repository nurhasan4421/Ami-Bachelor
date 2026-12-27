import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Calculator,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  SlidersHorizontal,
  RotateCcw,
  Check,
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import { useLanguage } from '../lib/i18n';
import { useUiTheme, getBrandLogoSrc } from '../lib/uiTheme';
import {
  calculateMonthAccounts,
  computeMultiMonthCalculation,
  buildMmcReportFilename,
  canonicalMemberKey,
  getBalanceStatus,
  roundWhole,
  type MonthDataset,
  type MonthCalculationResult,
  type MmcAggregateResult,
  type CalcMonthMeta,
} from '../lib/monthCalculations';
import { generatePrintableDoc, openPrintableWindow, escapeHtml } from '../lib/pdfReportTemplate';

interface MultiMonthCalculationProps {
  isManager: boolean;
  hostelName?: string;
  activeMonthId: string;
  months: CalcMonthMeta[];
  currentMonthDataset: MonthDataset | null;
  currentUserId?: string;
  registeredName?: string;
}

async function fetchMonthDatasetFromSupabase(month: CalcMonthMeta): Promise<MonthDataset> {
  const [rooms, exps, meals, deposits, adjustments, fixed] = await Promise.all([
    supabase.from('roommates').select('id, name, user_id, role, plan').eq('month_id', month.id).order('name'),
    supabase.from('expenses').select('id, description, amount, category, paidBy, date, split_among').eq('month_id', month.id),
    supabase.from('daily_meals').select('id, date, meals, guest_meals').eq('month_id', month.id),
    supabase.from('food_deposits').select('id, person, amount, date').eq('month_id', month.id),
    supabase.from('manual_adjustments').select('person, amount').eq('month_id', month.id),
    supabase.from('fixed_costs').select('id, category, amount').eq('month_id', month.id),
  ]);

  let resolvedFixed = (fixed.data || []) as Array<{ id?: string | number; category: string; amount: number }>;
  if (resolvedFixed.length === 0 && typeof localStorage !== 'undefined') {
    try {
      const cached = localStorage.getItem(`ami_fixed_costs_${month.id}`);
      if (cached) resolvedFixed = JSON.parse(cached);
    } catch {}
  }

  const adjMap: Record<string, number> = {};
  (adjustments.data || []).forEach((item: any) => {
    adjMap[item.person] = (adjMap[item.person] || 0) + Number(item.amount || 0);
  });

  return {
    month,
    roommatesData: (rooms.data || []) as any[],
    expenses: (exps.data || []).map((e: any) => ({ ...e, amount: parseFloat(e.amount) || 0 })),
    dailyMeals: (meals.data || []) as any[],
    fixedCosts: resolvedFixed,
    foodDeposits: (deposits.data || []).map((d: any) => ({ ...d, amount: parseFloat(d.amount) || 0 })),
    manualAdjustments: adjMap,
  };
}

export function MultiMonthCalculation({
  isManager,
  hostelName = 'Ami Bachelor',
  activeMonthId,
  months,
  currentMonthDataset,
  currentUserId,
  registeredName = '',
}: MultiMonthCalculationProps) {
  const { tr, n } = useLanguage();
  const { uiVersion } = useUiTheme();

  // Shared dataset cache keyed by monthId
  const [datasetsByMonth, setDatasetsByMonth] = useState<Record<string, MonthDataset>>({});
  const [loadingMonths, setLoadingMonths] = useState<Record<string, boolean>>({});
  const [isCardExpanded, setIsCardExpanded] = useState(false);

  // Manager MMC state
  const [selectedMonthIds, setSelectedMonthIds] = useState<string[]>([]);
  const [managerInitialized, setManagerInitialized] = useState(false);
  const [expandedMonthDropdowns, setExpandedMonthDropdowns] = useState<Record<string, boolean>>({});
  const [selectedMembersByMonth, setSelectedMembersByMonth] = useState<Record<string, string[]>>({});
  const [managerResult, setManagerResult] = useState<MmcAggregateResult | null>(null);

  // Member MMC state
  const [memberLoadedAll, setMemberLoadedAll] = useState(false);
  const [memberCustomOpen, setMemberCustomOpen] = useState(false);
  const [memberSelectedIds, setMemberSelectedIds] = useState<string[]>([]);
  const [memberAppliedIds, setMemberAppliedIds] = useState<string[] | null>(null); // null => auto unsettled + current

  // Keep active month dataset always fresh in cache
  useEffect(() => {
    if (currentMonthDataset) {
      setDatasetsByMonth((prev) => ({
        ...prev,
        [currentMonthDataset.month.id]: currentMonthDataset,
      }));
    }
  }, [currentMonthDataset]);

  const loadMonthsIntoCache = useCallback(
    async (targetMonths: CalcMonthMeta[]): Promise<Record<string, MonthDataset>> => {
      const baseSnapshot: Record<string, MonthDataset> = { ...datasetsByMonth };
      if (currentMonthDataset) {
        baseSnapshot[currentMonthDataset.month.id] = currentMonthDataset;
      }
      const missing = targetMonths.filter(
        (m) => !baseSnapshot[m.id] && !loadingMonths[m.id]
      );
      if (missing.length === 0) return baseSnapshot;

      setLoadingMonths((prev) => {
        const next = { ...prev };
        missing.forEach((m) => {
          next[m.id] = true;
        });
        return next;
      });

      try {
        const fetched = await Promise.all(
          missing.map((m) => fetchMonthDatasetFromSupabase(m))
        );
        const merged = { ...baseSnapshot };
        fetched.forEach((ds) => {
          merged[ds.month.id] = ds;
        });
        setDatasetsByMonth((prev) => ({ ...prev, ...merged }));
        return merged;
      } finally {
        setLoadingMonths((prev) => {
          const next = { ...prev };
          missing.forEach((m) => {
            delete next[m.id];
          });
          return next;
        });
      }
    },
    [datasetsByMonth, loadingMonths, currentMonthDataset]
  );

  // Preload all accessible hostel months automatically so both Manager & Member 1-2 line summary cards show live Debit/Credit immediately
  useEffect(() => {
    if (months.length === 0) return;
    loadMonthsIntoCache(months).then((merged) => {
      if (!isManager) {
        setMemberLoadedAll(true);
      } else if (!managerInitialized) {
        const allIds = months.map((m) => m.id);
        setSelectedMonthIds(allIds);
        const datasets = months.map((m) => merged[m.id]).filter((d): d is MonthDataset => Boolean(d));
        if (datasets.length > 0) {
          setManagerResult(
            computeMultiMonthCalculation({
              datasets,
              selectedMonthIds: allIds,
              excludeInterMonthCarryover: true,
            })
          );
          setManagerInitialized(true);
        }
      }
    });
  }, [isManager, months, managerInitialized, loadMonthsIntoCache]);

  // Cached single-month calculations for dropdown previews
  const monthCalcMap = useMemo(() => {
    const out: Record<string, MonthCalculationResult> = {};
    months.forEach((m) => {
      const ds = datasetsByMonth[m.id];
      if (!ds) return;
      out[m.id] = calculateMonthAccounts({
        monthId: ds.month.id,
        monthMeta: ds.month,
        roommatesData: ds.roommatesData,
        expenses: ds.expenses,
        dailyMeals: ds.dailyMeals,
        fixedCosts: ds.fixedCosts,
        foodDeposits: ds.foodDeposits,
        manualAdjustments: ds.manualAdjustments,
      });
    });
    return out;
  }, [months, datasetsByMonth]);

  // Initialize default member selection for newly loaded months (for Manager)
  useEffect(() => {
    if (!isManager) return;
    setSelectedMembersByMonth((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const m of months) {
        const calc = monthCalcMap[m.id];
        if (calc && next[m.id] === undefined && selectedMonthIds.includes(m.id)) {
          next[m.id] = calc.indAccounts.map((a) => canonicalMemberKey(a.userId, a.name));
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [isManager, months, monthCalcMap, selectedMonthIds]);

  const formatSignedBalance = (netBalance: number) => {
    const rounded = roundWhole(netBalance);
    if (rounded === 0) return `৳${n(0)}`;
    const abs = Math.abs(rounded);
    return rounded > 0 ? `+৳${n(abs)}` : `-৳${n(abs)}`;
  };

  const statusBadge = (netBalance: number) => {
    const st = getBalanceStatus(netBalance);
    if (st === 'credited') {
      return {
        label: tr('Credited', 'জমা'),
        textCls: 'text-emerald-700',
        pillCls: 'bg-emerald-100 text-emerald-700 border-emerald-200',
      };
    }
    if (st === 'debited') {
      return {
        label: tr('Debited', 'বাকি'),
        textCls: 'text-red-600 ui-neg-text',
        pillCls: 'bg-red-100 text-red-600 border-red-200 ui-neg-pill',
      };
    }
    return {
      label: tr('Settled', 'সমান'),
      textCls: 'text-[#626262]',
      pillCls: 'bg-[#e5e6e1] text-[#626262] border-[#d6d6d6]',
    };
  };

  // ================= MANAGER MMC HANDLERS =================
  const toggleManagerMonth = async (month: CalcMonthMeta) => {
    const isCurrentlySelected = selectedMonthIds.includes(month.id);
    if (isCurrentlySelected) {
      setSelectedMonthIds((prev) => prev.filter((id) => id !== month.id));
    } else {
      setSelectedMonthIds((prev) => [...prev, month.id]);
      if (!datasetsByMonth[month.id]) {
        await loadMonthsIntoCache([month]);
      }
      const calc = monthCalcMap[month.id];
      if (calc && selectedMembersByMonth[month.id] === undefined) {
        setSelectedMembersByMonth((prev) => ({
          ...prev,
          [month.id]: calc.indAccounts.map((a) => canonicalMemberKey(a.userId, a.name)),
        }));
      }
    }
  };

  const toggleManagerMonthDropdown = async (month: CalcMonthMeta) => {
    const nextOpen = !expandedMonthDropdowns[month.id];
    setExpandedMonthDropdowns((prev) => ({ ...prev, [month.id]: nextOpen }));
    if (nextOpen && !datasetsByMonth[month.id]) {
      await loadMonthsIntoCache([month]);
    }
  };

  const toggleManagerMember = (monthId: string, memberKey: string) => {
    const calc = monthCalcMap[monthId];
    const allKeys = calc ? calc.indAccounts.map((a) => canonicalMemberKey(a.userId, a.name)) : [];
    setSelectedMembersByMonth((prev) => {
      const cur = prev[monthId] ?? allKeys;
      const exists = cur.includes(memberKey);
      const nextKeys = exists ? cur.filter((k) => k !== memberKey) : [...cur, memberKey];
      // Auto-check month if selecting a member inside an unchecked month
      if (!exists && !selectedMonthIds.includes(monthId)) {
        setSelectedMonthIds((mIds) => [...mIds, monthId]);
      }
      return { ...prev, [monthId]: nextKeys };
    });
  };

  const handleSelectAllManagerMonths = async () => {
    const latestMap = await loadMonthsIntoCache(months);
    const allIds = months.map((m) => m.id);
    setSelectedMonthIds(allIds);
    setSelectedMembersByMonth(() => {
      const next: Record<string, string[]> = {};
      months.forEach((m) => {
        const ds = latestMap[m.id];
        if (ds) {
          const calc = calculateMonthAccounts({
            monthId: ds.month.id,
            monthMeta: ds.month,
            roommatesData: ds.roommatesData,
            expenses: ds.expenses,
            dailyMeals: ds.dailyMeals,
            fixedCosts: ds.fixedCosts,
            foodDeposits: ds.foodDeposits,
            manualAdjustments: ds.manualAdjustments,
          });
          next[m.id] = calc.indAccounts.map((a) => canonicalMemberKey(a.userId, a.name));
        }
      });
      return next;
    });
  };

  const handleClearManagerMonths = () => {
    setSelectedMonthIds([]);
    setSelectedMembersByMonth({});
    setManagerResult(null);
  };

  const totalSelectedMemberEntries = useMemo(() => {
    return selectedMonthIds.reduce((sum, mId) => {
      const calc = monthCalcMap[mId];
      if (!calc) return sum;
      const chosen = selectedMembersByMonth[mId];
      return sum + (chosen ? chosen.length : calc.indAccounts.length);
    }, 0);
  }, [selectedMonthIds, selectedMembersByMonth, monthCalcMap]);

  const handleCalculateManagerMmc = async () => {
    if (selectedMonthIds.length === 0) return;
    const targetMeta = months.filter((m) => selectedMonthIds.includes(m.id));
    const latestMap = await loadMonthsIntoCache(targetMeta);
    const datasets = months
      .map((m) => latestMap[m.id])
      .filter((d): d is MonthDataset => Boolean(d));

    const res = computeMultiMonthCalculation({
      datasets,
      selectedMonthIds,
      selectedMembersByMonth,
      excludeInterMonthCarryover: true,
    });
    setManagerResult(res);
  };

  const handleExportMmcPdf = (res: MmcAggregateResult, titleLabel: string) => {
    const monthsText = res.includedMonths.map((m) => escapeHtml(m.name)).join(', ');
    const memberHeaderNote =
      res.members.length === 1
        ? ` • ${escapeHtml(res.members[0].name)}`
        : res.members.length > 1
        ? ` • ${res.members.length} ${tr('Members', 'সদস্য')}`
        : '';
    const rowsHtml = res.members
      .map((m) => {
        const badge =
          m.status === 'credited'
            ? `<span class="credit">${tr('CREDITED', 'জমা')} +৳${n(Math.abs(roundWhole(m.netBalance)))}</span>`
            : m.status === 'debited'
            ? `<span class="due">${tr('DEBITED', 'বাকি')} -৳${n(Math.abs(roundWhole(m.netBalance)))}</span>`
            : `<span>${tr('SETTLED', 'সমান')} ৳${n(0)}</span>`;
        const subMonths = m.months
          .map(
            (mm) =>
              `<div style="font-size:11px;color:#475569;margin-top:2px;">• ${escapeHtml(mm.monthName)}: ${
                mm.status === 'credited'
                  ? `<span class="credit">+৳${n(Math.abs(roundWhole(mm.netBalance)))}</span>`
                  : mm.status === 'debited'
                  ? `<span class="due">-৳${n(Math.abs(roundWhole(mm.netBalance)))}</span>`
                  : `৳${n(0)}`
              }</div>`
          )
          .join('');
        return `
          <tr>
            <td><b>${escapeHtml(m.name)}</b>${subMonths}</td>
            <td class="text-right font-mono">৳${n(roundWhole(m.totalBill))}</td>
            <td class="text-right font-mono">৳${n(roundWhole(m.totalPaid))}</td>
            <td class="text-right font-mono">${badge}</td>
          </tr>
        `;
      })
      .join('');

    const contentHtml = `
      <div style="text-align:center;margin-bottom:24px;">
        <img src="${window.location.origin}${getBrandLogoSrc(uiVersion, false)}" style="height:48px;object-fit:contain;margin-bottom:8px;" />
        <h1>${escapeHtml(titleLabel)}</h1>
        <p style="color:#64748b;font-size:12px;margin:4px 0 0 0;">${escapeHtml(hostelName)}${memberHeaderNote} • ${monthsText}</p>
      </div>
      <table>
        <thead>
          <tr>
            <th>${tr('Member & Months Breakdown', 'সদস্য ও মাসভিত্তিক বিবরণ')}</th>
            <th class="text-right">${tr('Total Bill', 'মোট বিল')}</th>
            <th class="text-right">${tr('Total Paid', 'মোট জমা')}</th>
            <th class="text-right">${tr('Final Status', 'চূড়ান্ত অবস্থা')}</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;

    const html = generatePrintableDoc({
      defaultFilename: buildMmcReportFilename(res, hostelName),
      contentHtml,
    });
    openPrintableWindow(html);
  };

  // ================= MEMBER MMC COMPUTATION =================
  const memberOwnEntries = useMemo(() => {
    if (isManager) return [];
    const targetLower = registeredName.trim().toLowerCase();
    return months
      .map((m) => {
        const calc = monthCalcMap[m.id];
        if (!calc) return null;
        const myAcc = calc.indAccounts.find(
          (a) =>
            (currentUserId && a.userId === currentUserId) ||
            (targetLower && a.name.trim().toLowerCase() === targetLower)
        );
        if (!myAcc) return null;
        // Standalone month net (excluding carryover adjustment) to test whether the month itself settled cleanly
        const ds = datasetsByMonth[m.id];
        let standaloneNet = myAcc.netBalance;
        if (ds && m.carryover_enabled && m.carryover_source_month_id) {
          const standaloneCalc = calculateMonthAccounts({
            monthId: ds.month.id,
            monthMeta: ds.month,
            roommatesData: ds.roommatesData,
            expenses: ds.expenses,
            dailyMeals: ds.dailyMeals,
            fixedCosts: ds.fixedCosts,
            foodDeposits: ds.foodDeposits,
            manualAdjustments: ds.manualAdjustments,
            excludeCarryover: true,
          });
          const standAcc = standaloneCalc.indAccounts.find(
            (a) =>
              (currentUserId && a.userId === currentUserId) ||
              (targetLower && a.name.trim().toLowerCase() === targetLower)
          );
          if (standAcc) standaloneNet = standAcc.netBalance;
        }
        return {
          month: m,
          account: myAcc,
          standaloneNet,
          isCurrent: m.id === activeMonthId,
          isSettled: Math.abs(standaloneNet) < 0.5,
          memberKey: canonicalMemberKey(myAcc.userId, myAcc.name),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [isManager, months, monthCalcMap, datasetsByMonth, currentUserId, registeredName, activeMonthId]);

  const memberAutoSelectedIds = useMemo(() => {
    return memberOwnEntries
      .filter((e) => e.isCurrent || !e.isSettled)
      .map((e) => e.month.id);
  }, [memberOwnEntries]);

  useEffect(() => {
    if (!isManager && memberAppliedIds === null && memberAutoSelectedIds.length > 0) {
      setMemberSelectedIds(memberAutoSelectedIds);
    }
  }, [isManager, memberAppliedIds, memberAutoSelectedIds]);

  const effectiveMemberMonthIds = memberAppliedIds ?? memberAutoSelectedIds;

  const memberMmcResult = useMemo(() => {
    if (isManager || memberOwnEntries.length === 0 || effectiveMemberMonthIds.length === 0) {
      return null;
    }
    const memberKeysByMonth: Record<string, string[]> = {};
    memberOwnEntries.forEach((entry) => {
      memberKeysByMonth[entry.month.id] = [entry.memberKey];
    });
    const datasets = months
      .map((m) => datasetsByMonth[m.id])
      .filter((d): d is MonthDataset => Boolean(d));
    return computeMultiMonthCalculation({
      datasets,
      selectedMonthIds: effectiveMemberMonthIds,
      selectedMembersByMonth: memberKeysByMonth,
      excludeInterMonthCarryover: true,
    });
  }, [isManager, memberOwnEntries, effectiveMemberMonthIds, months, datasetsByMonth]);

  const memberAggregate = memberMmcResult?.members[0] || null;
  const anyLoading = Object.values(loadingMonths).some(Boolean);

  // ================= RENDER: MEMBER MMC =================
  if (!isManager) {
    const net = memberAggregate?.netBalance ?? 0;
    const badge = statusBadge(net);
    const unsettledPrevCount = memberOwnEntries.filter((e) => !e.isCurrent && !e.isSettled).length;
    const subtitleText =
      !memberLoadedAll && anyLoading
        ? tr('Calculating previous months…', 'আগের মাসগুলোর হিসাব লোড হচ্ছে…')
        : memberAppliedIds !== null
        ? tr(
            `Custom: ${n(effectiveMemberMonthIds.length)} month(s) selected`,
            `কাস্টম: ${n(effectiveMemberMonthIds.length)}টি মাস নির্বাচিত`
          )
        : unsettledPrevCount > 0
        ? tr(
            `${n(unsettledPrevCount)} unsettled prev + Current`,
            `${n(unsettledPrevCount)}টি বকেয়া/জমা মাস + চলতি মাস`
          )
        : tr('All previous months settled', 'আগের সব মাস পরিশোধিত');

    return (
      <section className="rounded-[24px] bg-[#e5e6e1] border border-[#d6d6d6] overflow-hidden">
        {/* Compact 1-2 Line Default Summary Header */}
        <div
          onClick={() => setIsCardExpanded((v) => !v)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsCardExpanded((v) => !v);
            }
          }}
          className="px-4 py-3.5 bg-white flex items-center justify-between gap-3 cursor-pointer hover:bg-[#fafaf8] transition-colors"
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <Calculator size={14} className="text-red-600 shrink-0" />
              <h3 className="font-sf-bold text-[13px] text-[#141414] truncate">
                {tr('My Multi-Month Balance (MMC)', 'আমার একাধিক মাসের হিসাব (MMC)')}
              </h3>
            </div>
            <p className="font-sf-regular text-[11px] text-[#626262] truncate">
              {subtitleText}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-sf-bold ${badge.pillCls}`}
              >
                <span>{badge.label}</span>
                <span>{formatSignedBalance(net)}</span>
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsCardExpanded(true);
                setMemberCustomOpen((prev) => !prev);
              }}
              className={`h-8 w-8 rounded-[10px] border flex items-center justify-center transition-colors cursor-pointer ${
                memberCustomOpen
                  ? 'bg-[#141414] text-white border-[#141414]'
                  : 'bg-[#f3f3f1] text-[#141414] border-[#d6d6d6] hover:bg-[#e5e6e1]'
              }`}
              title={tr('Recalculate custom months', 'নিজের মতো মাস বেছে হিসাব করুন')}
              aria-label={tr('Recalculate custom months', 'নিজের মতো মাস বেছে হিসাব করুন')}
            >
              <SlidersHorizontal size={14} />
            </button>

            <span className="text-[#626262]">
              {isCardExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </span>
          </div>
        </div>

        {/* Expanded Section: Breakdown + Optional Custom Recalculate Picker */}
        {isCardExpanded && (
          <div className="p-4 space-y-3 border-t border-[#d6d6d6]">
            {anyLoading && !memberLoadedAll ? (
              <div className="flex items-center justify-center gap-2 py-4 text-xs text-[#626262]">
                <Loader2 size={15} className="animate-spin text-red-600" />
                <span>{tr('Loading your month history…', 'আপনার আগের মাসগুলোর হিসাব আনা হচ্ছে…')}</span>
              </div>
            ) : (
              <>
                {/* Included Months Breakdown */}
                {memberAggregate && (
                  <div className="rounded-[18px] bg-white border border-[#d6d6d6] divide-y divide-[#ecece8] overflow-hidden">
                    {memberAggregate.months.map((mm) => {
                      const mb = statusBadge(mm.netBalance);
                      return (
                        <div
                          key={mm.monthId}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-sf-semibold text-[#141414] truncate">
                              {mm.monthName}
                              {mm.monthId === activeMonthId && (
                                <span className="ml-1.5 text-[10px] font-sf-bold text-red-600">
                                  ({tr('Current', 'চলতি')})
                                </span>
                              )}
                            </p>
                            {mm.carryoverExcluded && (
                              <p className="text-[10px] text-[#8e8e8e]">
                                {tr('Carryover excluded to avoid double count', 'ডাবল হিসাব এড়াতে ক্যারিওভার বাদ দেওয়া হয়েছে')}
                              </p>
                            )}
                          </div>
                          <span className={`font-sf-bold shrink-0 ${mb.textCls}`}>
                            {mb.label} {formatSignedBalance(mm.netBalance)}
                          </span>
                        </div>
                      );
                    })}
                    <div className="px-3.5 py-2.5 bg-[#f8f8f6] flex items-center justify-between text-xs font-sf-bold">
                      <span className="text-[#141414]">{tr('Final Net Status', 'চূড়ান্ত নেট অবস্থা')}</span>
                      <span className={badge.textCls}>
                        {badge.label} {formatSignedBalance(net)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Custom Month Picker (opened via mini Recalculate icon) */}
                {memberCustomOpen && (
                  <div className="rounded-[18px] bg-white border border-[#d6d6d6] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-sf-bold text-xs text-[#141414]">
                        {tr('Select Months to Recalculate', 'পুনরায় হিসাবের জন্য মাস বাছুন')}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setMemberAppliedIds(null);
                          setMemberSelectedIds(memberAutoSelectedIds);
                        }}
                        className="inline-flex items-center gap-1 text-[10px] font-sf-bold text-red-600 hover:underline cursor-pointer"
                      >
                        <RotateCcw size={11} />
                        <span>{tr('Auto Reset', 'অটো রিসেট')}</span>
                      </button>
                    </div>

                    <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-0.5">
                      {memberOwnEntries.map((entry) => {
                        const checked = memberSelectedIds.includes(entry.month.id);
                        const eb = statusBadge(entry.standaloneNet);
                        return (
                          <button
                            key={entry.month.id}
                            type="button"
                            onClick={() =>
                              setMemberSelectedIds((prev) =>
                                prev.includes(entry.month.id)
                                  ? prev.filter((id) => id !== entry.month.id)
                                  : [...prev, entry.month.id]
                              )
                            }
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[12px] border text-left transition-colors cursor-pointer ${
                              checked
                                ? 'bg-red-50/50 border-red-200'
                                : 'bg-[#f8f8f6] border-[#e5e6e1]'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`h-4 w-4 rounded-[5px] border flex items-center justify-center shrink-0 ${
                                  checked
                                    ? 'bg-[#141414] border-[#141414] text-white'
                                    : 'bg-white border-[#bdbdbd]'
                                }`}
                              >
                                {checked && <Check size={11} />}
                              </span>
                              <span className="font-sf-semibold text-xs text-[#141414] truncate">
                                {entry.month.name}
                              </span>
                              {entry.isSettled && (
                                <span className="text-[9px] font-sf-bold px-1.5 py-0.5 rounded bg-[#e5e6e1] text-[#626262]">
                                  {tr('Settled', 'পরিশোধিত')}
                                </span>
                              )}
                            </div>
                            <span className={`text-[11px] font-sf-bold shrink-0 ${eb.textCls}`}>
                              {formatSignedBalance(entry.standaloneNet)}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={memberSelectedIds.length === 0}
                      onClick={() => setMemberAppliedIds([...memberSelectedIds])}
                      className="w-full py-2.5 rounded-[12px] bg-[#141414] hover:bg-black disabled:opacity-40 text-white font-sf-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Calculator size={14} />
                      <span>
                        {tr(
                          `Calculate (${memberSelectedIds.length} Months)`,
                          `হিসাব করুন (${n(memberSelectedIds.length)} মাস)`
                        )}
                      </span>
                    </button>
                  </div>
                )}

                {memberMmcResult && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        handleExportMmcPdf(
                          memberMmcResult,
                          tr('My Multi-Month Statement (MMC)', 'আমার একাধিক মাসের হিসাব (MMC)')
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#d6d6d6] text-[11px] font-sf-bold text-[#141414] hover:bg-slate-50 cursor-pointer"
                    >
                      <Download size={12} />
                      <span>{tr('Download MMC PDF', 'MMC পিডিএফ ডাউনলোড')}</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </section>
    );
  }

  // ================= RENDER: MANAGER MMC =================
  const managerCollapsedRight = managerResult ? (
    (() => {
      const nb = managerResult.netCombined;
      const mb = statusBadge(nb);
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-sf-bold ${mb.pillCls}`}
        >
          <span>{mb.label}</span>
          <span>{formatSignedBalance(nb)}</span>
        </span>
      );
    })()
  ) : anyLoading ? (
    <Loader2 size={14} className="animate-spin text-red-600" />
  ) : (
    <span className="px-2.5 py-1 rounded-full bg-[#f3f3f1] border border-[#d6d6d6] text-[10px] font-sf-bold text-[#141414]">
      {tr('Expand', 'খুলুন')}
    </span>
  );

  return (
    <section className="rounded-[24px] bg-[#e5e6e1] border border-[#d6d6d6] overflow-hidden">
      {/* Compact 1-2 Line Default Summary Card */}
      <div
        onClick={() => setIsCardExpanded((v) => !v)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsCardExpanded((v) => !v);
          }
        }}
        className="px-4 py-3.5 bg-white flex items-center justify-between gap-3 cursor-pointer hover:bg-[#fafaf8] transition-colors"
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-1.5">
            <Calculator size={14} className="text-red-600 shrink-0" />
            <h3 className="font-sf-bold text-[13px] text-[#141414] truncate">
              {tr('Multi-Month Calculation (MMC)', 'মাল্টি-মাস হিসাব (MMC)')}
            </h3>
          </div>
          <p className="font-sf-regular text-[11px] text-[#626262] truncate">
            {managerResult
              ? tr(
                  `${managerResult.includedMonths.length} months • ${managerResult.members.length} members calculated`,
                  `${n(managerResult.includedMonths.length)}টি মাস • ${n(managerResult.members.length)} জন সদস্য হিসাবকৃত`
                )
              : tr(
                  `${n(months.length)} hostel months • Tap to select months & members`,
                  `${n(months.length)}টি মাস রয়েছে • মাস ও সদস্য নির্বাচন করুন`
                )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {managerCollapsedRight}
          <span className="text-[#626262]">
            {isCardExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </span>
        </div>
      </div>

      {/* Expanded Manager MMC Selector & Results */}
      {isCardExpanded && (
        <div className="p-4 space-y-3.5 border-t border-[#d6d6d6]">
          {/* Quick Bulk Actions */}
          <div className="flex items-center justify-between gap-2">
            <span className="font-sf-bold text-[11px] uppercase tracking-wider text-[#626262]">
              {tr('Select Months & Members', 'মাস ও সদস্য নির্বাচন করুন')}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAllManagerMonths}
                className="text-[11px] font-sf-bold text-[#141414] hover:underline cursor-pointer"
              >
                {tr('Select All', 'সব বাছুন')}
              </button>
              <span className="text-[#bdbdbd]">•</span>
              <button
                type="button"
                onClick={handleClearManagerMonths}
                className="text-[11px] font-sf-bold text-red-600 hover:underline cursor-pointer"
              >
                {tr('Clear', 'মুছুন')}
              </button>
            </div>
          </div>

          {/* Months Accordion List */}
          <div className="space-y-2">
            {months.map((m) => {
              const isChecked = selectedMonthIds.includes(m.id);
              const isExpanded = Boolean(expandedMonthDropdowns[m.id]);
              const isLoading = Boolean(loadingMonths[m.id]);
              const calc = monthCalcMap[m.id];
              const allKeys = calc
                ? calc.indAccounts.map((a) => canonicalMemberKey(a.userId, a.name))
                : [];
              const chosenKeys = selectedMembersByMonth[m.id] ?? (isChecked ? allKeys : []);

              return (
                <div
                  key={m.id}
                  className={`rounded-[16px] border overflow-hidden transition-colors ${
                    isChecked
                      ? 'bg-white border-red-200'
                      : 'bg-white/80 border-[#d6d6d6]'
                  }`}
                >
                  {/* Month Row Header */}
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleManagerMonth(m)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <span
                        className={`h-4.5 w-4.5 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                          isChecked
                            ? 'bg-red-600 border-red-600 text-white'
                            : 'bg-[#f8f8f6] border-[#bdbdbd]'
                        }`}
                      >
                        {isChecked && <Check size={12} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-sf-bold text-xs text-[#141414] truncate">
                          {m.name}
                          {m.id === activeMonthId && (
                            <span className="ml-1.5 text-[10px] font-sf-bold text-red-600">
                              ({tr('Current', 'চলতি')})
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-[#626262]">
                          {isLoading
                            ? tr('Loading members…', 'সদস্যদের তথ্য লোড হচ্ছে…')
                            : calc
                            ? tr(
                                `${chosenKeys.length}/${calc.indAccounts.length} members selected`,
                                `${n(calc.indAccounts.length)} জনের মধ্যে ${n(chosenKeys.length)} জন নির্বাচিত`
                              )
                            : tr('Tap arrow to view members', 'সদস্যদের দেখতে তীরে ট্যাপ করুন')}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleManagerMonthDropdown(m)}
                      className="h-8 w-8 rounded-[10px] bg-[#f3f3f1] hover:bg-[#e5e6e1] text-[#141414] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      title={tr('Show members debit/credit', 'সদস্যদের জমা/বাকি তালিকা দেখুন')}
                      aria-label={tr('Toggle month members', 'মাসের সদস্য তালিকা')}
                    >
                      {isLoading ? (
                        <Loader2 size={14} className="animate-spin text-red-600" />
                      ) : isExpanded ? (
                        <ChevronUp size={15} />
                      ) : (
                        <ChevronDown size={15} />
                      )}
                    </button>
                  </div>

                  {/* Per-Month Member Debit/Credit Dropdown */}
                  {isExpanded && (
                    <div className="border-t border-[#e5e6e1] bg-[#f8f8f6] px-3.5 py-2.5 space-y-2">
                      {isLoading || !calc ? (
                        <div className="flex items-center justify-center gap-2 py-2 text-[11px] text-[#626262]">
                          <Loader2 size={13} className="animate-spin text-red-600" />
                          <span>{tr('Calculating month accounts…', 'মাসের হিসাব প্রস্তুত হচ্ছে…')}</span>
                        </div>
                      ) : calc.indAccounts.length === 0 ? (
                        <p className="text-[11px] text-[#8e8e8e] text-center py-2">
                          {tr('No members recorded in this month.', 'এই মাসে কোনো সদস্য নেই।')}
                        </p>
                      ) : (
                        <>
                          <div className="flex items-center justify-between text-[10px] font-sf-bold text-[#626262]">
                            <span>{tr('Select members to include:', 'হিসাবে যোগ করতে সদস্য নির্বাচন করুন:')}</span>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  if (!isChecked) setSelectedMonthIds((prev) => [...prev, m.id]);
                                  setSelectedMembersByMonth((prev) => ({ ...prev, [m.id]: allKeys }));
                                }}
                                className="text-[#141414] hover:underline cursor-pointer"
                              >
                                {tr('All', 'সবাই')}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedMembersByMonth((prev) => ({ ...prev, [m.id]: [] }))
                                }
                                className="text-red-600 hover:underline cursor-pointer"
                              >
                                {tr('None', 'কেউ নয়')}
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1">
                            {calc.indAccounts.map((acc) => {
                              const mKey = canonicalMemberKey(acc.userId, acc.name);
                              const memberChecked = chosenKeys.includes(mKey);
                              const mb = statusBadge(acc.netBalance);
                              return (
                                <button
                                  key={mKey}
                                  type="button"
                                  onClick={() => toggleManagerMember(m.id, mKey)}
                                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[10px] border text-left transition-colors cursor-pointer ${
                                    memberChecked
                                      ? 'bg-white border-[#141414]/25'
                                      : 'bg-white/50 border-[#e5e6e1] opacity-70'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span
                                      className={`h-4 w-4 rounded-[4px] border flex items-center justify-center shrink-0 ${
                                        memberChecked
                                          ? 'bg-[#141414] border-[#141414] text-white'
                                          : 'bg-white border-[#bdbdbd]'
                                      }`}
                                    >
                                      {memberChecked && <Check size={10} />}
                                    </span>
                                    <span className="font-sf-semibold text-xs text-[#141414] truncate capitalize">
                                      {acc.name}
                                    </span>
                                  </div>
                                  <span className={`text-[11px] font-sf-bold shrink-0 ${mb.textCls}`}>
                                    {mb.label} {formatSignedBalance(acc.netBalance)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Primary Calculate CTA */}
          <button
            type="button"
            disabled={selectedMonthIds.length === 0 || totalSelectedMemberEntries === 0 || anyLoading}
            onClick={handleCalculateManagerMmc}
            className="w-full py-3 rounded-[14px] bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white font-sf-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-red-600/20 cursor-pointer transition-all active:scale-[0.99]"
          >
            {anyLoading ? <Loader2 size={15} className="animate-spin" /> : <Calculator size={15} />}
            <span>
              {tr(
                `Calculate MMC (${selectedMonthIds.length} Months • ${totalSelectedMemberEntries} Entries)`,
                `হিসাব করুন (${n(selectedMonthIds.length)} মাস • ${n(totalSelectedMemberEntries)} এন্ট্রি)`
              )}
            </span>
          </button>

          {/* Final Calculated Result Card */}
          {managerResult && (
            <div className="rounded-[20px] bg-white border border-[#d6d6d6] overflow-hidden shadow-xs">
              <div className="p-3.5 bg-[#141414] text-white flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-[#a3a3a3]">
                    {tr('MMC Final Summary', 'MMC চূড়ান্ত ফলাফল')}
                  </p>
                  <p className="font-sf-bold text-xs truncate">
                    {managerResult.includedMonths.map((im) => im.name).join(' + ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleExportMmcPdf(
                      managerResult,
                      tr('Multi-Month Calculation (MMC) Report', 'মাল্টি-মাস হিসাব (MMC) রিপোর্ট')
                    )
                  }
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-sf-bold shrink-0 cursor-pointer"
                >
                  <Download size={12} />
                  <span>{tr('PDF', 'পিডিএফ')}</span>
                </button>
              </div>

              {/* Combined Credited vs Debited Totals */}
              <div className="grid grid-cols-2 divide-x divide-[#e5e6e1] border-b border-[#e5e6e1] bg-[#f8f8f6]">
                <div className="p-3 text-center">
                  <p className="text-[10px] font-sf-bold uppercase text-[#626262]">
                    {tr('Total Credited', 'মোট জমা (পাবেন)')}
                  </p>
                  <p className="font-sf-bold text-base text-emerald-700">
                    +৳{n(roundWhole(managerResult.totalCredited))}
                  </p>
                </div>
                <div className="p-3 text-center">
                  <p className="text-[10px] font-sf-bold uppercase text-[#626262]">
                    {tr('Total Debited', 'মোট বাকি (দিবেন)')}
                  </p>
                  <p className="font-sf-bold text-base text-red-600 ui-neg-text">
                    -৳{n(roundWhole(managerResult.totalDebited))}
                  </p>
                </div>
              </div>

              {managerResult.includedMonths.some((im) => im.carryoverExcluded) && (
                <p className="px-3.5 py-2 bg-amber-50 border-b border-amber-200/60 text-[10px] font-sf-medium text-amber-800">
                  {tr(
                    'Carryover between selected consecutive months was automatically excluded to prevent double-counting.',
                    'ডাবল হিসাব এড়াতে নির্বাচিত মাসগুলোর মধ্যকার ক্যারিওভার স্বয়ংক্রিয়ভাবে বাদ দেওয়া হয়েছে।'
                  )}
                </p>
              )}

              {/* Member-by-Member Result Breakdown */}
              <div className="divide-y divide-[#e5e6e1]">
                {managerResult.members.length === 0 ? (
                  <p className="p-4 text-center text-xs text-[#8e8e8e]">
                    {tr('No member entries matched the selection.', 'কোনো সদস্যের তথ্য পাওয়া যায়নি।')}
                  </p>
                ) : (
                  managerResult.members.map((mem) => {
                    const mb = statusBadge(mem.netBalance);
                    return (
                      <div key={mem.key} className="p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-sf-bold text-sm text-[#141414] capitalize truncate">
                              {mem.name}
                            </p>
                            <p className="text-[10px] text-[#626262]">
                              {n(mem.months.length)} {tr('month(s)', 'টি মাস')} •{' '}
                              {tr('Bill', 'বিল')} ৳{n(mem.totalBill.toFixed(0))} •{' '}
                              {tr('Paid', 'জমা')} ৳{n(mem.totalPaid.toFixed(0))}
                            </p>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-full border text-[11px] font-sf-bold shrink-0 ${mb.pillCls}`}
                          >
                            {mb.label} {formatSignedBalance(mem.netBalance)}
                          </span>
                        </div>

                        <div className="pl-2.5 border-l-2 border-[#e5e6e1] space-y-1">
                          {mem.months.map((mm) => {
                            const subBadge = statusBadge(mm.netBalance);
                            return (
                              <div
                                key={mm.monthId}
                                className="flex items-center justify-between text-[11px]"
                              >
                                <span className="text-[#626262] truncate">{mm.monthName}</span>
                                <span className={`font-sf-bold ${subBadge.textCls}`}>
                                  {subBadge.label} {formatSignedBalance(mm.netBalance)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
