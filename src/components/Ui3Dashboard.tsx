import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Plus,
  ArrowUpRight,
  Banknote,
  LayoutGrid,
  Users,
  Send,
  Clock,
  Trash2,
  TrendingUp,
  X,
  UserCheck,
  UserX,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { roundWhole } from '@/lib/monthCalculations';
import {
  DashboardHeader,
  SectionTitle,
  SheetCard,
  type DashboardView,
  type PendingJoinRequest,
} from '@/components/DashboardShared';
import { HostelLogEntryCard } from '@/components/HostelLogEntryCard';
import {
  isPastCutoffTime,
  formatCutoffTime,
  type PendingTransaction,
  type HostelNoticeItem,
} from '@/lib/hostelFeatures';

interface Ui3DashboardProps {
  mode: 'admin' | 'member';
  onNavigate: (view: DashboardView) => void;
  activeView?: DashboardView;
  onToggleRole?: () => void;
  registeredName?: string;
  registeredUsername?: string;
  hostelName?: string;
  monthName?: string;
  roommates?: string[];
  calculations?: any;
  mealSchedule?: { breakfast: string; lunch: string; dinner: string };
  onUpdateMealMenu?: (type: 'breakfast' | 'lunch' | 'dinner', value: string) => void;
  availability?: Array<{ id: number; name: string; status: 'in' | 'out'; user_id?: string }>;
  onToggleAvailability?: (status: 'in' | 'out') => void;
  expensesList?: any[];
  foodDeposits?: any[];
  dailyMeals?: any[];
  fixedCosts?: Array<{ id?: string | number; category: string; amount: number }>;
  broadcastNotice?: string;
  onSendNotice?: (text: string) => void;
  onAddDailyMeal?: (date: string, person: string, count: number) => void;
  onAddExpense?: (ed: any) => Promise<void>;
  onDeleteExpense?: (id: string) => Promise<void>;
  onDeleteDeposit?: (id: string | number) => Promise<void>;
  onAddDeposit?: (person: string, amount: number, date: string) => Promise<void>;
  currentUserId?: string;
  showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onOpenInstallPwa?: () => void;
  onLogout?: () => void;
  isSuperAdmin?: boolean;
  onOpenSuperAdmin?: () => void;
  pendingJoinRequests?: PendingJoinRequest[];
  onApproveJoinRequest?: (req: PendingJoinRequest, editedName?: string) => Promise<boolean>;
  onRejectJoinRequest?: (reqId: string) => Promise<void>;
  pendingTransactions?: PendingTransaction[];
  onReviewPendingTransaction?: (id: string, action: 'approve' | 'reject' | 'comment', comment?: string) => Promise<void>;
  allowMemberExpenseForm?: boolean;
  onSubmitMemberTransaction?: (tx: any) => Promise<void>;
  myPendingTransactions?: PendingTransaction[];
  memberRevisionTransactions?: PendingTransaction[];
  onOpenRevisionModal?: (tx: PendingTransaction) => void;
  hostelNotices?: HostelNoticeItem[];
  mealCutoffTime?: string | null;
  defaultDailyWeight?: number;
  onAutoFillTodayMeals?: () => void;
  onAddGuestMeal?: (date: string, person: string, count: number) => void;
  hasAvailableUpdate?: boolean;
  onOpenUpdateModal?: () => void;
}

/**
 * UI 3 Dashboard ("Tally°" Industrial Minimalist / Braun & Nothing OS Inspired)
 * Warm alabaster canvas (#F2F2EE), crisp white bento cards (#FAF9F7),
 * matte obsidian dark cards (#111111), radial & dot-matrix visualizers,
 * and signal vermilion (#EA4C2B) highlights — carrying 100% of UI 1 features.
 */
export function Ui3Dashboard({
  mode,
  onNavigate,
  activeView = 'dashboard',
  onToggleRole,
  registeredName = 'Member',
  registeredUsername = '',
  hostelName = 'Hostel',
  monthName = '',
  roommates = [],
  calculations,
  mealSchedule = { breakfast: '0', lunch: '0', dinner: '0' },
  onUpdateMealMenu,
  availability = [],
  onToggleAvailability,
  expensesList = [],
  foodDeposits = [],
  dailyMeals = [],
  fixedCosts = [],
  broadcastNotice = '',
  onSendNotice,
  onAddDailyMeal,
  onAddExpense,
  onDeleteExpense,
  onDeleteDeposit,
  onAddDeposit,
  currentUserId,
  showToast,
  onOpenInstallPwa,
  onLogout,
  isSuperAdmin = false,
  onOpenSuperAdmin,
  pendingJoinRequests = [],
  onApproveJoinRequest,
  onRejectJoinRequest,
  pendingTransactions = [],
  onReviewPendingTransaction,
  allowMemberExpenseForm = false,
  onSubmitMemberTransaction,
  myPendingTransactions = [],
  memberRevisionTransactions = [],
  onOpenRevisionModal,
  hostelNotices = [],
  mealCutoffTime = null,
  defaultDailyWeight = 3,
  onAutoFillTodayMeals,
  onAddGuestMeal,
  hasAvailableUpdate = false,
  onOpenUpdateModal,
}: Ui3DashboardProps) {
  const { tr, n, lang } = useLanguage();
  const isManager = mode === 'admin';
  const [hideAmount, setHideAmount] = useState(false);
  const [showManageEntriesModal, setShowManageEntriesModal] = useState(false);
  const [showMemberNoticeBanner, setShowMemberNoticeBanner] = useState(false);
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [expenseFilter, setExpenseFilter] = useState<'all' | 'deposits' | 'grocery'>('all');
  const [editingMealType, setEditingMealType] = useState<'breakfast' | 'lunch' | 'dinner' | null>(null);
  const [mealMenuInput, setMealMenuInput] = useState('');
  const [requestedLogTab, setRequestedLogTab] = useState<{ tab: 'expense' | 'meal'; seq: number }>({
    tab: 'expense',
    seq: 0,
  });
  const [pulseLogCard, setPulseLogCard] = useState(false);

  // Calculations (whole integer currency everywhere, fractional Meal Rate only)
  const costPerMeal = calculations?.costPerMeal
    ? Number(calculations.costPerMeal).toFixed(2)
    : '0.00';
  const totalMeals = roundWhole(calculations?.totalMeals || 0);
  const totalMealCost = (calculations?.costPerMeal && calculations?.totalMeals)
    ? roundWhole(Number(calculations.costPerMeal) * Number(calculations.totalMeals))
    : roundWhole(calculations?.totalMealCost || 0);
  const groupFundBalance = roundWhole(calculations?.groupFundBalance || 0);
  const totalMealDeposited = roundWhole(calculations?.totalDeposits || 0);

  const totalFixedCosts = roundWhole(fixedCosts.reduce((sum, fc) => sum + Number(fc.amount || 0), 0));
  const fixedExpensesPaid = roundWhole(
    expensesList
      .filter((e) => e.category === 'Account' || fixedCosts.some((f) => f.category.toLowerCase() === e.category?.toLowerCase()))
      .reduce((s, e) => s + Number(e.amount || 0), 0)
  );
  const fixedDueToPay = Math.max(0, totalFixedCosts - fixedExpensesPaid);
  const fixedCollected = Math.min(totalFixedCosts, fixedExpensesPaid);
  const fixedToBeCollected = Math.max(0, totalFixedCosts - fixedCollected);

  const myAccount =
    calculations?.indAccounts?.find(
      (a: any) =>
        (currentUserId && a.userId === currentUserId) ||
        a.name.toLowerCase() === registeredName.toLowerCase()
    ) || calculations?.indAccounts?.[0];

  const myTotalPaid = myAccount ? roundWhole(myAccount.paid || 0) : 0;
  const myTotalBill = myAccount?.expenses
    ? roundWhole(
        (Object.values(myAccount.expenses).reduce((s: number, val: any) => s + (Number(val) || 0), 0) as number) +
          (Number(myAccount.manualAdjustment) || 0)
      )
    : roundWhole(myAccount?.totalBill ?? 0);
  const myBalance = roundWhole(myTotalPaid - myTotalBill);
  const myMeals =
    calculations?.mealStats?.find(
      (s: any) => s.person?.toLowerCase() === registeredName.toLowerCase()
    )?.meals || myAccount?.mealsCount || 0;
  const myMealCost =
    myAccount?.expenses?.['Meal'] !== undefined
      ? roundWhole(Number(myAccount.expenses['Meal']))
      : roundWhole(myAccount?.mealCost || 0);
  const roommateCount = roommates.length || 1;

  const heroPrimaryAmount = isManager ? groupFundBalance : myBalance;
  const isHeroDue = heroPrimaryAmount < 0;

  // Progress ratio for Radial Meal Dial (24 ticks) & 15-dot Bento Bar
  const mealFundUsagePct =
    totalMealDeposited > 0
      ? Math.min(100, Math.max(5, Math.round((totalMealCost / totalMealDeposited) * 100)))
      : totalMeals > 0
      ? 64
      : 0;
  const radialFilledCount = Math.max(1, Math.round((mealFundUsagePct / 100) * 24));

  const collectionRatio =
    totalFixedCosts > 0 ? Math.min(1, Math.max(0, fixedCollected / totalFixedCosts)) : 0;
  const filledDotsCount = Math.round(collectionRatio * 15);

  const memberDepositList = (calculations?.indAccounts || []).map((a: any) => ({
    person: a.name,
    amount: roundWhole(Number(a.paid || 0)),
  }));
  const totalDepositRailSum = memberDepositList.reduce((s: number, d: any) => s + Number(d.amount), 0);

  const allTransactionItems = [
    ...expensesList.map((e: any) => ({
      id: `exp-${e.id}`,
      rawId: e.id,
      recordType: 'expense' as const,
      title: e.description,
      person: e.paidBy,
      category: e.category || 'Grocery',
      dateRaw: e.date,
      dateFormatted: n(new Date(e.date).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short' })),
      amount: roundWhole(Number(e.amount || 0)),
    })),
    ...foodDeposits.map((d: any) => ({
      id: `dep-${d.id}`,
      rawId: d.id,
      recordType: 'deposit' as const,
      title: 'Food Fund Deposit',
      person: d.person,
      category: 'Deposit',
      dateRaw: d.date,
      dateFormatted: n(new Date(d.date).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short' })),
      amount: roundWhole(Number(d.amount || 0)),
    })),
  ].sort((a, b) => new Date(b.dateRaw).getTime() - new Date(a.dateRaw).getTime());

  const displayedExpenses = allTransactionItems.filter((item) => {
    if (expenseFilter === 'deposits') return item.category === 'Deposit' || item.category === 'Meal' || item.category === 'Account';
    if (expenseFilter === 'grocery') return item.category === 'Grocery';
    return true;
  });
  const displayedTotalSum = displayedExpenses.reduce((s, item) => s + item.amount, 0);

  const recentGroceryItems = allTransactionItems.filter((item) => item.category === 'Grocery');
  const monthGroceryTotal = recentGroceryItems.reduce((s, item) => s + item.amount, 0);

  const totalIn = availability.filter((a) => a.status === 'in').length;
  const totalOut = availability.filter((a) => a.status === 'out').length;
  const myAvailRecord = availability.find(
    (a) => a.user_id === currentUserId || a.name.toLowerCase() === registeredName.toLowerCase()
  );
  const myCurrentStatus = myAvailRecord?.status || 'in';
  const cutoffPassed = !isManager && isPastCutoffTime(mealCutoffTime);

  const jumpToLogEntry = (tab: 'expense' | 'meal') => {
    setRequestedLogTab((prev) => ({ tab, seq: prev.seq + 1 }));
    setPulseLogCard(true);
    setTimeout(() => setPulseLogCard(false), 1800);
    setTimeout(() => {
      const el = document.getElementById('ui3-log-entry');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        onNavigate('expenses');
      }
    }, 60);
  };

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-[#F2F2EE] text-[#111111] pb-[112px]">
      <DashboardHeader
        current={isManager ? 'admin' : 'member'}
        activeView={activeView}
        onNavigate={onNavigate}
        onToggleRole={onToggleRole}
        registeredName={registeredName}
        hostelName={hostelName}
        broadcastNotice={broadcastNotice}
        onSendNotice={onSendNotice}
        onOpenNoticeModal={!isManager ? () => setShowMemberNoticeBanner(true) : undefined}
        onOpenInstallPwa={onOpenInstallPwa}
        onLogout={onLogout}
        isSuperAdmin={isSuperAdmin}
        onOpenSuperAdmin={onOpenSuperAdmin}
        pendingJoinRequests={isManager ? pendingJoinRequests : []}
        onApproveJoinRequest={isManager ? onApproveJoinRequest : undefined}
        onRejectJoinRequest={isManager ? onRejectJoinRequest : undefined}
        pendingTransactions={isManager ? pendingTransactions : []}
        onReviewPendingTransaction={isManager ? onReviewPendingTransaction : undefined}
        memberRevisionTransactions={memberRevisionTransactions}
        onOpenRevisionModal={onOpenRevisionModal}
        hostelNotices={hostelNotices}
        hasAvailableUpdate={hasAvailableUpdate}
        onOpenUpdateModal={onOpenUpdateModal}
      />

      <main className="mx-auto w-[calc(100%-32px)] max-w-[1060px] pt-2 space-y-5">
        {/* Member Notice Modal */}
        {!isManager && showMemberNoticeBanner && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
            onClick={() => setShowMemberNoticeBanner(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[26px] bg-[#FAF9F7] border border-black/5 p-5 shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#111111] text-white text-[10px] font-bold uppercase tracking-wider">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#EA4C2B]" />
                  {tr('Hostel Announcement', 'হোস্টেল নোটিশ')}
                </span>
                <button
                  type="button"
                  onClick={() => setShowMemberNoticeBanner(false)}
                  className="text-xs font-bold text-[#7C7C78] cursor-pointer"
                >
                  {tr('Close', 'বন্ধ')}
                </button>
              </div>
              <p className="text-sm font-medium text-[#111111] leading-relaxed">
                {broadcastNotice || tr('No active announcement.', 'কোনো নোটিশ নেই।')}
              </p>
            </div>
          </div>
        )}

        {/* 1. Matte Obsidian Hero Balance Card (Tally Screen 2 center dark card + UI 1 details) */}
        <section className="relative overflow-hidden rounded-[28px] bg-[#0E0E0E] ui3-dot-grid-dark px-5 py-5 sm:px-6 sm:py-6 text-[#F7F7F5] shadow-[0_14px_30px_rgba(0,0,0,0.16)] border border-white/10">
          {/* Top Row: User Info + Role + Hostel + Members Pill */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-[42px] w-[42px] rounded-full bg-white/10 border border-white/15 text-white font-black text-sm flex items-center justify-center shrink-0">
                {(registeredName || 'A').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase flex items-center gap-1.5 flex-wrap text-white/90">
                  <span className="truncate">{registeredName}</span>
                  {registeredUsername && (
                    <span className="font-mono text-[10px] lowercase text-[#8A8A86]">@{registeredUsername}</span>
                  )}
                  {isManager && (
                    <span className="px-2 py-0.5 rounded-full bg-[#EA4C2B] text-white text-[9px] font-bold">
                      {tr('Manager', 'ম্যানেজার')}
                    </span>
                  )}
                </p>
                <p className="text-lg font-black tracking-tight text-white truncate">{hostelName}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setHideAmount((v) => !v)}
                aria-label={tr('Toggle balance visibility', 'ব্যালেন্স লুকান বা দেখুন')}
                className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/15 text-[#A2A29E] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                {hideAmount ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/10 font-mono text-[11px] font-bold text-white flex items-center gap-1">
                <span>{n(roommates.length)}</span>
                <Users size={12} className="text-[#EA4C2B]" />
              </span>
            </div>
          </div>

          {/* Main Whole Balance & Deposited Pill */}
          <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8A8A86] mb-1">
                {isManager ? tr('Meal Balance', 'মিল ব্যালেন্স') : tr('Balance', 'ব্যালেন্স')}
              </p>
              <p className={`text-[34px] sm:text-[40px] font-black tracking-[-0.03em] leading-none ${isHeroDue ? 'text-[#FCA5A5]' : 'text-white'}`}>
                {hideAmount
                  ? '৳ ••••'
                  : heroPrimaryAmount > 0
                  ? `+৳${n(heroPrimaryAmount.toLocaleString())}`
                  : heroPrimaryAmount < 0
                  ? `-৳${n(Math.abs(heroPrimaryAmount).toLocaleString())}`
                  : `৳${n(0)}`}
              </p>
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2E1A15] border border-[#EA4C2B]/25 text-[#E86548] font-mono text-[11px] font-bold">
              <span>↗</span>
              <span>
                {isManager ? tr('Deposited', 'মোট জমা') : tr('Paid', 'মোট জমা')}: +৳{n((isManager ? totalMealDeposited : myTotalPaid).toLocaleString())}
              </span>
            </span>
          </div>

          {/* Bottom Row: Month Badge + Masked Tally Dual-Circle Card Mark */}
          <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-white/85">
              {monthName || tr('Current Month', 'চলতি মাস')}
            </span>
            <div className="flex items-center -space-x-2">
              <span className="h-5 w-5 rounded-full bg-[#EA4C2B]" />
              <span className="h-5 w-5 rounded-full bg-[#F5F5F2]/90" />
            </div>
          </div>
        </section>

        {/* 2. 4-Column Circular Quick Action Tiles (Tally° Screen 2: Top up | Send | Pay bills | More) */}
        <section className="grid grid-cols-4 gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() =>
              isManager || allowMemberExpenseForm ? jumpToLogEntry('meal') : onNavigate('meals')
            }
            className="rounded-[20px] bg-[#FAF9F7] hover:bg-white border border-black/5 shadow-[0_6px_18px_rgba(0,0,0,0.03)] py-3 px-1.5 flex flex-col items-center gap-1.5 transition-all active:scale-96 cursor-pointer"
          >
            <span className="h-9 w-9 rounded-full bg-[#EA4C2B] text-white flex items-center justify-center shadow-sm">
              <Plus size={17} strokeWidth={2.6} />
            </span>
            <span className="text-[11px] font-bold text-[#111111] truncate max-w-full">
              {isManager || allowMemberExpenseForm ? tr('Add Meal', 'মিল যোগ') : tr('Meals', 'মিল')}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              allowMemberExpenseForm || isManager ? jumpToLogEntry('expense') : onNavigate('expenses')
            }
            className="rounded-[20px] bg-[#FAF9F7] hover:bg-white border border-black/5 shadow-[0_6px_18px_rgba(0,0,0,0.03)] py-3 px-1.5 flex flex-col items-center gap-1.5 transition-all active:scale-96 cursor-pointer"
          >
            <span className="h-9 w-9 rounded-full bg-[#E5E5E1] text-[#111111] flex items-center justify-center">
              <ArrowUpRight size={16} strokeWidth={2.4} />
            </span>
            <span className="text-[11px] font-bold text-[#111111] truncate max-w-full">
              {isManager ? tr('Add Log', 'খরচ/জমা') : allowMemberExpenseForm ? tr('Submit', 'পাঠান') : tr('Grocery', 'বাজার')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('fixed-costs')}
            className="rounded-[20px] bg-[#FAF9F7] hover:bg-white border border-black/5 shadow-[0_6px_18px_rgba(0,0,0,0.03)] py-3 px-1.5 flex flex-col items-center gap-1.5 transition-all active:scale-96 cursor-pointer"
          >
            <span className="h-9 w-9 rounded-full bg-[#E5E5E1] text-[#111111] flex items-center justify-center">
              <Banknote size={16} strokeWidth={2.2} />
            </span>
            <span className="text-[11px] font-bold text-[#111111] truncate max-w-full">
              {tr('Fixed Cost', 'ফিক্সড')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('accounts')}
            className="rounded-[20px] bg-[#FAF9F7] hover:bg-white border border-black/5 shadow-[0_6px_18px_rgba(0,0,0,0.03)] py-3 px-1.5 flex flex-col items-center gap-1.5 transition-all active:scale-96 cursor-pointer"
          >
            <span className="h-9 w-9 rounded-full bg-[#E5E5E1] text-[#111111] flex items-center justify-center">
              <LayoutGrid size={16} strokeWidth={2.2} />
            </span>
            <span className="text-[11px] font-bold text-[#111111] truncate max-w-full">
              {tr('Accounts', 'হিসাব')}
            </span>
          </button>
        </section>

        {/* Responsive 2-Column Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN (7 cols on Desktop) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Quick Log Entry Form */}
            {(isManager || (allowMemberExpenseForm && onSubmitMemberTransaction && registeredName)) && (
              <section id="ui3-log-entry" className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <SectionTitle>{tr('Grocery Expense', 'বাজার খরচ')}</SectionTitle>
                  {isManager && (
                    <button
                      type="button"
                      onClick={() => setShowManageEntriesModal(true)}
                      className="text-[11px] font-bold text-[#EA4C2B] hover:underline cursor-pointer"
                    >
                      {tr('Manage / Delete', 'সম্পাদনা / মুছুন')}
                    </button>
                  )}
                </div>

                <div
                  className={`rounded-[24px] overflow-hidden border border-black/5 bg-[#FAF9F7] shadow-[0_8px_24px_rgba(0,0,0,0.04)] transition-all ${
                    pulseLogCard ? 'ui3-highlight-pulse' : ''
                  }`}
                >
                  <HostelLogEntryCard
                    roommates={roommates}
                    lockPaidByTo={isManager ? undefined : registeredName}
                    hideEditButton={!isManager}
                    onOpenEditModal={isManager ? () => setShowManageEntriesModal(true) : undefined}
                    defaultDailyWeight={defaultDailyWeight}
                    showToast={showToast}
                    requestedTab={requestedLogTab}
                    onAddDeposit={isManager ? onAddDeposit : undefined}
                    onAddExpense={isManager ? onAddExpense : undefined}
                    onAddDailyMeal={isManager ? onAddDailyMeal : undefined}
                    onAddGuestMeal={isManager ? onAddGuestMeal : undefined}
                    onAutoFillTodayMeals={isManager ? onAutoFillTodayMeals : undefined}
                    onSubmitMemberTransaction={!isManager ? onSubmitMemberTransaction : undefined}
                    submitButtonLabel={!isManager ? tr('Send for Approval', 'অনুমোদনের জন্য পাঠান') : undefined}
                  />
                </div>

                {!isManager && myPendingTransactions.length > 0 && (
                  <div className="rounded-[16px] bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Send size={13} className="text-amber-700 shrink-0" />
                      <p className="text-[11px] font-bold text-amber-900 truncate">
                        {tr(
                          `${myPendingTransactions.length} entry awaiting manager approval`,
                          `${n(myPendingTransactions.length)}টি হিসাব অনুমোদনের অপেক্ষায়`
                        )}
                      </p>
                    </div>
                    <Clock size={14} className="text-amber-700 shrink-0" />
                  </div>
                )}
              </section>
            )}

            {/* Tally° Asymmetric Bento Section: Radial Meal Dial + 15-Dot Fixed Cost / Availability */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <SectionTitle>{tr('Meal & Fixed Cost Overview', 'মিল ও ফিক্সড খরচ')}</SectionTitle>
                <button
                  type="button"
                  onClick={() => onNavigate('meals')}
                  className="text-[11px] font-bold text-[#7C7C78] hover:text-[#111111] cursor-pointer"
                >
                  {tr('Meal Details →', 'বিস্তারিত →')}
                </button>
              </div>

              <div className="grid grid-cols-12 gap-3 items-stretch">
                {/* Left Tall Bento: Radial Tick Dial (Count & Cost + Rate) */}
                <button
                  type="button"
                  onClick={() => onNavigate('meals')}
                  className="col-span-5 rounded-[24px] bg-[#FAF9F7] hover:bg-white border border-black/5 shadow-[0_8px_24px_rgba(0,0,0,0.04)] p-4 flex flex-col items-center justify-between text-center transition-all cursor-pointer"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C7C78]">
                    {tr('Count & Cost', 'মিল ও খরচ')}
                  </span>

                  <div className="relative w-[92px] h-[92px] flex items-center justify-center my-2">
                    <svg viewBox="0 0 100 100" className="w-full h-full">
                      {Array.from({ length: 24 }).map((_, idx) => {
                        const angle = (idx / 24) * 360 - 90;
                        const rad = (angle * Math.PI) / 180;
                        const x1 = 50 + Math.cos(rad) * 37;
                        const y1 = 50 + Math.sin(rad) * 37;
                        const x2 = 50 + Math.cos(rad) * 46;
                        const y2 = 50 + Math.sin(rad) * 46;
                        const filled = idx < radialFilledCount;
                        const isNeedle = idx === radialFilledCount - 1;
                        return (
                          <line
                            key={idx}
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke={isNeedle ? '#EA4C2B' : filled ? '#111111' : '#D6D6D2'}
                            strokeWidth={isNeedle ? 3.4 : 2.2}
                            strokeLinecap="round"
                          />
                        );
                      })}
                    </svg>
                    <div className="absolute h-10 w-10 rounded-full bg-[#111111] flex flex-col items-center justify-center text-white leading-tight">
                      <span className="font-mono text-[10px] font-bold text-[#EA4C2B]">৳{n(costPerMeal)}</span>
                    </div>
                  </div>

                  <div>
                    <p className="font-mono text-base font-black text-[#111111]">
                      {n(isManager ? totalMeals : myMeals)} <span className="text-[11px] font-semibold text-[#7C7C78]">{tr('Meals', 'মিল')}</span>
                    </p>
                    <p className="text-[10px] text-[#7C7C78] mt-0.5">
                      {tr('Bill', 'বিল')} ৳{n((isManager ? totalMealCost : myMealCost).toLocaleString())}
                    </p>
                  </div>
                </button>

                {/* Right Stacked Pair */}
                <div className="col-span-7 flex flex-col gap-3">
                  {/* Top Right: 15-Dot Progress Card (Rent & Utilities / Fixed Cost) */}
                  <button
                    type="button"
                    onClick={() => onNavigate('fixed-costs')}
                    className="flex-1 rounded-[24px] bg-[#FAF9F7] hover:bg-white border border-black/5 shadow-[0_8px_24px_rgba(0,0,0,0.04)] p-4 text-left flex flex-col justify-between transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C7C78]">
                        {isManager ? tr('Fixed Collection', 'ফিক্সড সংগ্রহ') : tr('My Fixed Share', 'আমার ফিক্সড')}
                      </span>
                      <span className="font-mono text-xs font-black text-[#111111]">
                        ৳{n((isManager ? fixedCollected : totalFixedCosts).toLocaleString())}
                      </span>
                    </div>

                    {/* 15 Horizontal Tally Progress Dots */}
                    <div className="flex items-center gap-[5px] my-2.5 flex-wrap">
                      {Array.from({ length: 15 }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`h-2 w-2 rounded-full ${
                            idx < filledDotsCount ? 'bg-[#111111]' : 'bg-[#D6D6D2]'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-[#7C7C78]">
                      <span>
                        {isManager
                          ? `${tr('Due', 'বাকি')} ৳${n(fixedDueToPay.toLocaleString())}`
                          : `${tr('Total Fixed', 'মোট ফিক্সড')} ৳${n(totalFixedCosts.toLocaleString())}`}
                      </span>
                      <span className="font-bold text-[#EA4C2B]">{tr('Configure', 'দেখুন')}</span>
                    </div>
                  </button>

                  {/* Bottom Right Dark Obsidian Bento: Live Status Toggle (like Tally° Virtual Card pill toggle) */}
                  <div className="rounded-[24px] bg-[#141414] ui3-dot-grid-dark text-white p-4 border border-white/10 shadow-md flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8A8A86]">
                        {tr('Meal Status', 'মিল স্ট্যাটাস')}
                      </p>
                      <p className="text-xs font-bold text-white mt-0.5 flex items-center gap-1.5">
                        <span className={myCurrentStatus === 'in' ? 'text-[#EA4C2B]' : 'text-[#FCA5A5]'}>
                          {myCurrentStatus === 'in' ? tr("I'm IN", 'চালু (IN)') : tr("I'm OUT", 'বন্ধ (OUT)')}
                        </span>
                        <span className="text-[10px] text-[#787875] font-mono">
                          ({n(totalIn)} IN / {n(totalOut)} OUT)
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={cutoffPassed}
                      onClick={() => onToggleAvailability?.(myCurrentStatus === 'in' ? 'out' : 'in')}
                      aria-label={tr('Toggle IN/OUT status', 'IN/OUT পরিবর্তন করুন')}
                      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors cursor-pointer disabled:opacity-50 ${
                        myCurrentStatus === 'in' ? 'bg-[#EA4C2B]' : 'bg-white/20'
                      }`}
                    >
                      <span
                        className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                          myCurrentStatus === 'in' ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Meal Sheet & Members Deposit Rail (Exact UI 1 Content in UI 3 Bento Style) */}
            <section className="space-y-3">
              <div className="card-rail flex gap-2.5 overflow-x-auto pb-1">
                <SheetCard
                  showPeople={true}
                  peopleCount={roommates?.length || 0}
                  total={String(totalMeals)}
                  roommates={roommates}
                  dailyMeals={dailyMeals}
                  onClick={() => onNavigate('meals')}
                />

                {isManager && (
                  <article
                    onClick={() => onNavigate('accounts')}
                    className="flex h-[128px] w-[220px] shrink-0 cursor-pointer flex-col justify-between rounded-[22px] bg-[#FAF9F7] border border-black/5 shadow-[0_8px_24px_rgba(0,0,0,0.04)] px-3.5 py-3 hover:bg-white transition-colors"
                    tabIndex={0}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-[#111111] whitespace-nowrap">
                        {tr('Members Deposit', 'সদস্যদের জমা')}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#111111] text-white font-mono text-[9px] font-bold">
                        ৳{n(totalDepositRailSum.toLocaleString())}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1 text-[10px]">
                      {memberDepositList.length > 0 ? (
                        memberDepositList.slice(0, 3).map((d: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between text-[#111111]">
                            <span className="text-[#7C7C78] font-medium uppercase truncate max-w-[110px]">
                              {d.person}
                            </span>
                            <span className="font-mono font-bold shrink-0">
                              ৳{n(Number(d.amount).toLocaleString())}
                            </span>
                          </div>
                        ))
                      ) : (
                        <span className="text-[#8A8A86] text-[9px] py-1 text-center">
                          {tr('No deposits yet', 'এখনো কোনো জমা নেই')}
                        </span>
                      )}
                    </div>
                  </article>
                )}

                <article
                  onClick={() => onNavigate('fixed-costs')}
                  className="flex h-[128px] w-[225px] shrink-0 cursor-pointer flex-col justify-between rounded-[22px] bg-[#FAF9F7] border border-black/5 shadow-[0_8px_24px_rgba(0,0,0,0.04)] px-3.5 py-3 hover:bg-white transition-colors"
                  tabIndex={0}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-[#111111]">
                      {isManager ? tr('Fixed Costs', 'ফিক্সড খরচ') : tr('Rent & Utilities', 'বাসা ভাড়া ও বিল')}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-[#EA4C2B]">
                      ৳{n(totalFixedCosts.toLocaleString())}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 text-[10px] text-[#7C7C78]">
                    {fixedCosts.slice(0, 3).map((fc, idx) => {
                      const val = isManager
                        ? roundWhole(Number(fc.amount))
                        : roundWhole(
                            myAccount?.expenses?.[fc.category] ?? Number(fc.amount || 0) / roommateCount
                          );
                      return (
                        <p key={fc.id ?? idx} className="flex justify-between">
                          <span className="truncate pr-2">{fc.category}</span>
                          <span className="font-mono font-bold text-[#111111]">৳{n(val.toLocaleString())}</span>
                        </p>
                      );
                    })}
                    {fixedCosts.length === 0 && (
                      <p className="text-center py-2 text-[#8A8A86]">{tr('No fixed costs', 'কোনো ফিক্সড খরচ নেই')}</p>
                    )}
                  </div>
                </article>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN (5 cols on Desktop): Expense History (Segmented Track) + Availability Grid + Menu */}
          <div className="lg:col-span-5 space-y-5">
            {/* Recent Activity / Expense History with Tally° Segmented Control */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <SectionTitle>
                  {isManager ? tr('Expense History', 'খরচের ইতিহাস') : tr('Recent Grocery', 'সাম্প্রতিক বাজার')}
                </SectionTitle>
                <button
                  type="button"
                  onClick={() => onNavigate('expenses')}
                  className="text-[11px] font-bold text-[#7C7C78] hover:text-[#111111] cursor-pointer"
                >
                  {tr('See all', 'সব দেখুন')}
                </button>
              </div>

              {isManager && (
                <div className="grid grid-cols-3 p-1 rounded-full bg-[#E5E5E1] border border-black/5">
                  {(['all', 'deposits', 'grocery'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setExpenseFilter(tab)}
                      className={`h-[30px] rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                        expenseFilter === tab
                          ? 'bg-[#141414] text-white shadow-xs'
                          : 'text-[#7C7C78] hover:text-[#111111]'
                      }`}
                    >
                      {tab === 'all' ? tr('All', 'সব') : tab === 'deposits' ? tr('Deposits', 'জমা') : tr('Grocery', 'বাজার')}
                    </button>
                  ))}
                </div>
              )}

              <div className="rounded-[24px] bg-[#FAF9F7] border border-black/5 shadow-[0_8px_24px_rgba(0,0,0,0.04)] p-3 flex flex-col min-h-[200px]">
                <div className="max-h-[200px] overflow-y-auto overscroll-contain pr-1 divide-y divide-black/5 mini-card-scroll">
                  {(isManager ? displayedExpenses : recentGroceryItems).map((item) => (
                    <div key={item.id} className="flex h-[46px] items-center justify-between px-1.5 gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="h-8 w-8 rounded-[10px] bg-[#F2F2EE] border border-black/5 text-[#111111] flex items-center justify-center shrink-0 font-mono text-[10px] font-bold">
                          {item.recordType === 'deposit' ? '+৳' : '৳'}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-xs text-[#111111]">
                            {item.title === 'Food Fund Deposit' ? tr('Food Fund Deposit', 'মিল ফান্ড জমা') : item.title}
                          </p>
                          <p className="truncate text-[9.5px] text-[#7C7C78]">
                            {item.person} · {item.dateFormatted}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-mono font-bold text-xs ${
                          item.recordType === 'deposit'
                            ? 'text-emerald-700'
                            : 'text-[#DC2626] ui-neg-text'
                        }`}
                      >
                        {item.recordType === 'deposit' ? '+' : '-'}৳{n(item.amount.toLocaleString())}
                      </span>
                    </div>
                  ))}
                  {(isManager ? displayedExpenses : recentGroceryItems).length === 0 && (
                    <p className="py-8 text-center text-xs text-[#8A8A86]">
                      {tr('No records found.', 'কোনো তথ্য পাওয়া যায়নি।')}
                    </p>
                  )}
                </div>

                <div className="mt-auto flex justify-between items-center pt-2.5 px-2 text-xs border-t border-black/5">
                  <span className="text-[#7C7C78] font-medium">
                    {isManager ? tr('Total', 'মোট') : tr('Month total', 'মাসের মোট')}
                  </span>
                  <span className="font-mono font-black text-[#111111]">
                    ৳{n((isManager ? displayedTotalSum : monthGroceryTotal).toLocaleString())}
                  </span>
                </div>
              </div>
            </section>

            {/* Member Availability Full Bento Card */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <SectionTitle>
                  {tr('Member Availability', 'সদস্যদের মিল অবস্থা')}
                  {!isManager && mealCutoffTime && (
                    <span className="ml-2 inline-flex items-center gap-1 text-[9px] font-mono text-[#7C7C78] bg-[#FAF9F7] px-2 py-0.5 rounded-full border border-black/5 align-middle">
                      <Clock size={9} />
                      {n(formatCutoffTime(mealCutoffTime))}
                    </span>
                  )}
                </SectionTitle>
                <button
                  type="button"
                  onClick={() => setShowAvailabilityModal(true)}
                  className="h-7 w-7 rounded-full bg-[#FAF9F7] border border-black/5 text-[#111111] flex items-center justify-center shadow-2xs cursor-pointer"
                  title={tr('View All Members', 'সকল সদস্য দেখুন')}
                >
                  <Users size={13} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={cutoffPassed}
                  onClick={() => onToggleAvailability?.('in')}
                  className={`rounded-[20px] p-3 border flex items-center justify-between transition-all cursor-pointer disabled:opacity-50 ${
                    myCurrentStatus === 'in'
                      ? 'bg-[#111111] text-white border-[#111111] shadow-md'
                      : 'bg-[#FAF9F7] text-[#111111] border-black/5'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <UserCheck size={14} className={myCurrentStatus === 'in' ? 'text-[#EA4C2B]' : 'text-emerald-700'} />
                    <span>{tr("I'm IN", 'আছি')}</span>
                  </div>
                  <span className="font-mono text-sm font-black">{n(totalIn)}</span>
                </button>

                <button
                  type="button"
                  disabled={cutoffPassed}
                  onClick={() => onToggleAvailability?.('out')}
                  className={`rounded-[20px] p-3 border flex items-center justify-between transition-all cursor-pointer disabled:opacity-50 ${
                    myCurrentStatus === 'out'
                      ? 'bg-[#DC2626] text-white border-[#DC2626] shadow-md ui-neg-pill'
                      : 'bg-[#FAF9F7] text-[#111111] border-black/5'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <UserX size={14} className={myCurrentStatus === 'out' ? 'text-white' : 'text-[#DC2626]'} />
                    <span>{tr("I'm OUT", 'বন্ধ')}</span>
                  </div>
                  <span className="font-mono text-sm font-black">{n(totalOut)}</span>
                </button>
              </div>
            </section>

            {/* Dark Obsidian "Meals To Cook" Card (with Tally italic title accent!) */}
            <section className="rounded-[24px] bg-[#111111] ui3-dot-grid-dark text-white p-4 border border-white/10 shadow-lg space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="italic font-bold text-sm tracking-tight text-white">
                  {tr('Meals To Cook', 'আজকের খাবারের মেনু')}
                </h3>
                {isManager && (
                  <span className="font-mono text-[9.5px] text-[#8A8A86]">
                    {tr('Tap to edit', 'ট্যাপ করে পরিবর্তন')}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { type: 'breakfast' as const, label: tr('BREAKFAST', 'সকাল'), value: mealSchedule.breakfast && mealSchedule.breakfast !== '0' ? mealSchedule.breakfast : tr('Roti + Dal', 'রুটি + ডাল') },
                  { type: 'lunch' as const, label: tr('LUNCH', 'দুপুর'), value: mealSchedule.lunch && mealSchedule.lunch !== '0' ? mealSchedule.lunch : tr('Rice + Fish', 'ভাত + মাছ') },
                  { type: 'dinner' as const, label: tr('DINNER', 'রাত'), value: mealSchedule.dinner && mealSchedule.dinner !== '0' ? mealSchedule.dinner : tr('Rice + Chicken', 'ভাত + মুরগি') },
                ].map(({ type, label, value }) => (
                  <button
                    key={label}
                    type="button"
                    disabled={!isManager || !onUpdateMealMenu}
                    onClick={() => {
                      if (!isManager || !onUpdateMealMenu) return;
                      setEditingMealType(type);
                      setMealMenuInput(value);
                    }}
                    className={`rounded-[14px] bg-white/8 border border-white/10 p-2 text-center ${
                      isManager && onUpdateMealMenu ? 'cursor-pointer hover:bg-white/12 transition-colors' : 'cursor-default'
                    }`}
                  >
                    <span className="block font-mono text-[8px] text-[#8A8A86] uppercase tracking-wider">
                      {label}
                    </span>
                    <span className="block truncate text-[11px] font-bold text-white mt-0.5">
                      {value}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Edit Meal Menu Modal (Manager) */}
      {isManager && editingMealType && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => setEditingMealType(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] bg-[#FAF9F7] p-6 shadow-2xl border border-black/10 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#111111] uppercase">
                {editingMealType === 'breakfast'
                  ? tr('Update Breakfast Menu', 'সকালের মেনু হালনাগাদ')
                  : editingMealType === 'lunch'
                  ? tr('Update Lunch Menu', 'দুপুরের মেনু হালনাগাদ')
                  : tr('Update Dinner Menu', 'রাতের মেনু হালনাগাদ')}
              </h3>
              <button
                type="button"
                onClick={() => setEditingMealType(null)}
                className="p-1 rounded-full text-[#7C7C78] hover:bg-black/5 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              value={mealMenuInput}
              onChange={(e) => setMealMenuInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-[12px] bg-white border border-black/10 text-sm font-medium outline-none focus:border-[#EA4C2B]"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditingMealType(null)}
                className="flex-1 py-2.5 rounded-full bg-[#E5E5E1] font-semibold text-xs text-[#666563] cursor-pointer"
              >
                {tr('Cancel', 'বাতিল')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateMealMenu?.(editingMealType, mealMenuInput);
                  setEditingMealType(null);
                }}
                className="flex-1 py-2.5 rounded-full bg-[#111111] text-white font-bold text-xs cursor-pointer"
              >
                {tr('Save', 'সংরক্ষণ করুন')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Availability Overview Modal */}
      {showAvailabilityModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => setShowAvailabilityModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[24px] bg-[#FAF9F7] p-6 shadow-2xl border border-black/10 space-y-4 max-h-[80dvh] flex flex-col"
          >
            <div className="flex items-center justify-between shrink-0">
              <h3 className="font-bold text-base text-[#111111]">
                {tr('Flatmate Availability', 'ফ্ল্যাটমেটদের মিল অবস্থা')}
              </h3>
              <button
                type="button"
                onClick={() => setShowAvailabilityModal(false)}
                className="p-1 rounded-full text-[#7C7C78] hover:bg-black/5 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto flex-1 pr-1 divide-y divide-black/5">
              {roommates.map((name) => {
                const rec = availability.find((a) => a.name.toLowerCase() === name.toLowerCase());
                const status = rec?.status || 'in';
                return (
                  <div key={name} className="flex items-center justify-between py-2.5">
                    <span className="font-bold text-xs text-[#111111] capitalize">{name}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase ${
                        status === 'in'
                          ? 'bg-[#111111] text-white'
                          : 'bg-red-100 text-[#DC2626] ui-neg-pill'
                      }`}
                    >
                      {status === 'in' ? tr('IN', 'চালু') : tr('OUT', 'বন্ধ')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Manager Manage / Delete Entries Modal */}
      {isManager && showManageEntriesModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          onClick={() => setShowManageEntriesModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[26px] bg-[#FAF9F7] border border-black/10 shadow-2xl overflow-hidden max-h-[82dvh] flex flex-col"
          >
            <div className="px-5 py-4 bg-[#111111] text-white flex items-center justify-between">
              <span className="font-bold text-sm">
                {tr('Manage Recent Entries', 'সাম্প্রতিক এন্ট্রি পরিচালনা')}
              </span>
              <button
                type="button"
                onClick={() => setShowManageEntriesModal(false)}
                className="text-xs font-bold text-[#EA4C2B] cursor-pointer"
              >
                {tr('Done', 'সম্পন্ন')}
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2">
              {expensesList.slice(0, 15).map((exp: any) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-[14px] bg-white border border-black/5"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-[#111111] truncate">{exp.description}</p>
                    <p className="text-[10px] text-[#7C7C78]">
                      {exp.paidBy} · ৳{n(roundWhole(Number(exp.amount || 0)))}
                    </p>
                  </div>
                  {onDeleteExpense && (
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(exp.id)}
                      className="p-1.5 rounded-full text-[#DC2626] ui-neg-text hover:bg-red-50 cursor-pointer"
                      aria-label={tr('Delete', 'মুছুন')}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
              {foodDeposits.slice(0, 10).map((dep: any) => (
                <div
                  key={`del-dep-${dep.id}`}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-[14px] bg-white border border-black/5"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-[#111111] truncate">
                      {dep.person} ({tr('Deposit', 'জমা')})
                    </p>
                    <p className="text-[10px] text-emerald-700 font-bold">
                      +৳{n(roundWhole(Number(dep.amount || 0)))}
                    </p>
                  </div>
                  {onDeleteDeposit && (
                    <button
                      type="button"
                      onClick={() => onDeleteDeposit(dep.id)}
                      className="p-1.5 rounded-full text-[#DC2626] ui-neg-text hover:bg-red-50 cursor-pointer"
                      aria-label={tr('Delete', 'মুছুন')}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
