import React, { useState, useEffect } from 'react';
import {
  Eye,
  EyeOff,
  Utensils,
  Plus,
  LayoutGrid,
  Users,
  Send,
  UserCheck,
  UserX,
  Clock,
  Trash2,
  TrendingUp,
  X,
  ShoppingBag,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { useUiTheme } from '@/lib/uiTheme';
import { roundWhole } from '@/lib/monthCalculations';
import {
  DashboardHeader,
  InfoCard,
  SectionTitle,
  SheetCard,
  type DashboardView,
  type PendingJoinRequest,
  type BazarAlertItem,
} from '@/components/DashboardShared';
import { HostelLogEntryCard } from '@/components/HostelLogEntryCard';
import {
  isPastCutoffTime,
  formatCutoffTime,
  type PendingTransaction,
  type HostelNoticeItem,
} from '@/lib/hostelFeatures';

interface Ui2DashboardProps {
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
  bazarAlerts?: BazarAlertItem[];
  prefillExpense?: { description: string; paidBy?: string; category?: 'Account' | 'Meal' | 'Grocery' | 'Special'; seq: number } | null;
}

export function Ui2Dashboard({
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
  bazarAlerts = [],
  prefillExpense = null,
}: Ui2DashboardProps) {
  const { tr, n, lang } = useLanguage();
  const { uiVersion } = useUiTheme();
  const isUi7 = uiVersion === 'ui7';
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

  useEffect(() => {
    if (prefillExpense?.seq) {
      setRequestedLogTab({ tab: 'expense', seq: prefillExpense.seq });
      setPulseLogCard(true);
      setTimeout(() => {
        document.getElementById('ui2-log-entry')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      setTimeout(() => setPulseLogCard(false), 1600);
    }
  }, [prefillExpense?.seq]);

  // Calculations mirroring UI 1 exact contents (whole numbers everywhere except fractional Meal Rate)
  const costPerMeal = calculations?.costPerMeal
    ? Number(calculations.costPerMeal).toFixed(2)
    : '0.00';
  const totalMeals = roundWhole(calculations?.totalMeals || 0);
  const totalMealCost = (calculations?.costPerMeal && calculations?.totalMeals)
    ? roundWhole(Number(calculations.costPerMeal) * Number(calculations.totalMeals))
    : roundWhole(calculations?.totalMealCost || 0);
  const groupFundBalance = roundWhole(calculations?.groupFundBalance || 0);
  const totalMealDeposited = roundWhole(calculations?.totalDeposits || 0);

  // Fixed Costs / Rent & Utilities (exact UI 1 math)
  const totalFixedCosts = roundWhole(fixedCosts.reduce((sum, fc) => sum + Number(fc.amount || 0), 0));
  const fixedExpensesPaid = roundWhole(
    expensesList
      .filter((e) => e.category === 'Account' || fixedCosts.some((f) => f.category.toLowerCase() === e.category?.toLowerCase()))
      .reduce((s, e) => s + Number(e.amount || 0), 0)
  );
  const fixedDueToPay = Math.max(0, totalFixedCosts - fixedExpensesPaid);
  const fixedCollected = Math.min(totalFixedCosts, fixedExpensesPaid);
  const fixedToBeCollected = Math.max(0, totalFixedCosts - fixedCollected);

  // Member specific metrics (exact UI 1 math)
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

  // Members Deposit rail (exact UI 1 content)
  const memberDepositList = (calculations?.indAccounts || []).map((a: any) => ({
    person: a.name,
    amount: roundWhole(Number(a.paid || 0)),
  }));
  const totalDepositRailSum = memberDepositList.reduce((s: number, d: any) => s + Number(d.amount), 0);

  // Filtered Expense History (exact UI 1 content)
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

  // Availability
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
      const el = document.getElementById('ui2-log-entry');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        onNavigate('expenses');
      }
    }, 60);
  };

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-white text-[#132a0a] pb-[108px]">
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
        bazarAlerts={bazarAlerts}
      />

      <main className="mx-auto w-[calc(100%-32px)] max-w-[1060px] pt-2 space-y-5">
        {/* Member Notice Popup */}
        {!isManager && showMemberNoticeBanner && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
            onClick={() => setShowMemberNoticeBanner(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[26px] bg-white border border-[#e4e7dc] p-5 shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-[#b4f000] text-[#132a0a] text-[10px] font-sf-black uppercase">
                  {tr('Hostel Announcement', 'হোস্টেল নোটিশ')}
                </span>
                <button
                  type="button"
                  onClick={() => setShowMemberNoticeBanner(false)}
                  className="text-xs font-sf-bold text-[#626262] cursor-pointer"
                >
                  {tr('Close', 'বন্ধ')}
                </button>
              </div>
              <p className="font-sf-medium text-sm text-[#132a0a] leading-relaxed">
                {broadcastNotice || tr('No active announcement.', 'কোনো নোটিশ নেই।')}
              </p>
            </div>
          </div>
        )}

        {/* 1. Volt Lime Hero Card — Exact UI 1 Content (Manager / Member) */}
        <section className="relative overflow-hidden rounded-[26px] ui2-dot-lime px-[22px] py-[19px] text-[#132a0a] shadow-lg shadow-[#b4f000]/25 border border-[#a8e200]">
          {/* Top Row: Avatar, Name, @username, Role, Hostel Name & Member count + Privacy Eye */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-[42px] w-[42px] rounded-full bg-[#132a0a] text-[#b4f000] font-sf-black text-sm flex items-center justify-center shrink-0">
                {(registeredName || 'A').charAt(0).toUpperCase()}
              </div>
              <div className="flex flex-col justify-center gap-[1px] min-w-0">
                <p className="text-[11px] font-sf-bold uppercase flex items-center gap-1.5 flex-wrap">
                  <span className="truncate">{registeredName}</span>
                  {registeredUsername && (
                    <span className="text-[10px] font-mono lowercase text-[#234d11]/80">@{registeredUsername}</span>
                  )}
                  {isManager && (
                    <span className="text-[9px] bg-[#132a0a] text-[#b4f000] px-2 py-0.5 rounded-full font-sf-bold">
                      {tr('Manager', 'ম্যানেজার')}
                    </span>
                  )}
                </p>
                <p className="font-sf-black text-[19px] leading-tight truncate">{hostelName}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 font-sf-bold text-[#132a0a]">
              <button
                type="button"
                onClick={() => setHideAmount((v) => !v)}
                aria-label={tr('Toggle balance visibility', 'ব্যালেন্স লুকান বা দেখুন')}
                className="p-1.5 rounded-full bg-white/45 hover:bg-white/70 transition-colors cursor-pointer"
              >
                {hideAmount ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#132a0a]/10 text-sm">
                <span>{n(roommates.length)}</span>
                <Users size={15} />
              </div>
            </div>
          </div>

          {/* Middle Right: Total Meal Deposited / Total Paid */}
          <div className="mt-4 flex flex-col items-end gap-[2px] text-right">
            <p className="font-sf-bold text-[9px] text-[#234d11]/75 uppercase tracking-wider">
              {isManager ? tr('TOTAL MEAL DEPOSITED', 'মোট মিল জমা') : tr('TOTAL PAID', 'মোট জমা')}
            </p>
            <p className="font-sf-bold text-sm text-[#132a0a]">
              + ৳{n((isManager ? totalMealDeposited : myTotalPaid).toLocaleString())}
            </p>
          </div>

          {/* Bottom Row: Month Name + Meal Balance / Balance */}
          <div className="mt-3 pt-2.5 border-t border-[#132a0a]/15 flex items-end justify-between gap-2">
            <div className="flex flex-col gap-[2px]">
              {monthName && (
                <span className="font-sf-black text-[15px] leading-tight text-[#132a0a] uppercase tracking-wide">
                  {monthName}
                </span>
              )}
              <span className="font-sf-semibold text-[13px] text-[#234d11]">
                {isManager ? tr('Meal Balance', 'মিল ব্যালেন্স') : tr('Balance', 'ব্যালেন্স')}
              </span>
            </div>
            <span className="font-sf-black text-[22px] sm:text-[26px] leading-none">
              {hideAmount ? (
                '৳ ••••'
              ) : (
                <span className={isHeroDue ? 'text-[#dc2626] ui-neg-text' : 'text-[#132a0a]'}>
                  {heroPrimaryAmount > 0
                    ? `+৳${n(heroPrimaryAmount.toLocaleString())}`
                    : heroPrimaryAmount < 0
                    ? `-৳${n(Math.abs(heroPrimaryAmount).toLocaleString())}`
                    : `৳${n(0)}`}
                </span>
              )}
            </span>
          </div>

          {isUi7 && (
            <div className="mt-3 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-sf-bold">
                <span>{tr('Fund Utilization', 'ফান্ড ব্যবহার')}</span>
                <span>
                  {n(
                    Math.min(
                      100,
                      Math.round(
                        ((isManager ? totalMealCost : myMealCost) /
                          Math.max(1, isManager ? totalMealDeposited : myTotalPaid)) *
                          100
                      )
                    )
                  )}%
                </span>
              </div>
              <div className="ui7-progress-track h-2 w-full rounded-full overflow-hidden">
                <div
                  className="ui7-progress-fill h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(
                        6,
                        Math.round(
                          ((isManager ? totalMealCost : myMealCost) /
                            Math.max(1, isManager ? totalMealDeposited : myTotalPaid)) *
                            100
                        )
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}
        </section>

        {/* Quick Action Pills: Today's Grocery -> Expense/Depo -> Meal Entry (inline scrollable, equal max-content width) */}
        <section className="w-full overflow-x-auto no-scrollbar pb-0.5">
          <div
            className="grid grid-flow-col gap-2"
            style={{ gridAutoColumns: 'minmax(auto, 1fr)', width: 'max-content', minWidth: '100%' }}
          >
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="w-full h-[42px] px-3.5 rounded-full bg-[#132a0a] hover:bg-[#1d3e11] text-white font-sf-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-97 cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag size={14} className="text-[#b4f000] shrink-0" />
              <span>{tr("Today's Grocery", 'আজকের বাজার')}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                allowMemberExpenseForm || isManager ? jumpToLogEntry('expense') : onNavigate('accounts')
              }
              className="w-full h-[42px] px-3.5 rounded-full bg-[#132a0a] hover:bg-[#1d3e11] text-white font-sf-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-97 cursor-pointer whitespace-nowrap"
            >
              <Plus size={14} className="text-[#b4f000] shrink-0" />
              <span>{isManager || allowMemberExpenseForm ? tr('Expense/Depo', 'খরচ/জমা') : tr('Accounts', 'হিসাব')}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                isManager || allowMemberExpenseForm ? jumpToLogEntry('meal') : onNavigate('meals')
              }
              className="w-full h-[42px] px-3.5 rounded-full bg-[#132a0a] hover:bg-[#1d3e11] text-white font-sf-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-97 cursor-pointer whitespace-nowrap"
            >
              <Utensils size={14} className="text-[#b4f000] shrink-0" />
              <span>{tr('Meal Entry', 'মিল যোগ')}</span>
            </button>
          </div>
        </section>

        {/* Responsive 2-Column Content Grid (Mobile: single stack; Desktop: balanced 2-col layout) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT / MAIN COLUMN (7 cols on PC): Meal -> Rent & Utilities -> Grocery Expense/Deposit */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Meal Cards Rail — Exact UI 1 Cards */}
            <section className="space-y-3">
              <SectionTitle>{tr('Meal', 'মিল')}</SectionTitle>
              <div className="card-rail flex gap-2.5 overflow-x-auto pb-1">
                {!isManager && (
                  <article
                    onClick={() => onNavigate('accounts')}
                    className="flex h-[128px] w-[160px] shrink-0 cursor-pointer flex-col justify-between rounded-[20px] bg-[#f5f6f2] ui2-dot-light border border-[#e4e7dc] px-3 py-2.5 hover:bg-[#ebf0dc] transition-colors"
                    tabIndex={0}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="h-5 w-5 rounded-[6px] bg-[#132a0a] text-[#b4f000] flex items-center justify-center text-[10px] font-sf-black">
                        ৳
                      </span>
                      <span className="font-sf-semibold text-[13px] text-[#132a0a]">{tr('Balance', 'ব্যালেন্স')}</span>
                    </div>
                    <div className="ml-auto flex flex-col items-end">
                      <p className="font-sf-regular text-[9px] text-[#607052]">
                        {tr('PAID', 'জমা')} ৳{n(myTotalPaid)}
                      </p>
                      <p className={`font-sf-bold text-[22px] leading-tight mt-0.5 ${myBalance < 0 ? 'text-[#dc2626] ui-neg-text' : 'text-[#132a0a]'}`}>
                        {myBalance < 0 ? `-৳${n(Math.abs(myBalance))}` : `৳${n(myBalance)}`}
                      </p>
                    </div>
                  </article>
                )}

                {/* Count & Cost */}
                <article
                  onClick={() => onNavigate('meals')}
                  className="flex h-[128px] w-[164px] shrink-0 cursor-pointer flex-col justify-between rounded-[20px] bg-[#f5f6f2] ui2-dot-light border border-[#e4e7dc] px-3 py-2.5 hover:bg-[#ebf0dc] transition-colors"
                  tabIndex={0}
                >
                  <div className="flex items-center gap-1.5">
                    <div className="flex h-[20px] w-[20px] items-center justify-center rounded-[6px] bg-[#132a0a] text-[#b4f000] shrink-0">
                      <TrendingUp className="h-[12px] w-[12px] stroke-[2.5]" />
                    </div>
                    <span className="font-sf-semibold text-[13px] text-[#132a0a]">{tr('Count & Cost', 'মিল ও খরচ')}</span>
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="font-sf-regular text-[8px] text-[#607052] uppercase tracking-wider">{tr('RATE', 'মিল রেট')}</p>
                      <p className="font-sf-bold text-[12px] text-[#132a0a]">৳{n(costPerMeal)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-sf-regular text-[9px] text-[#607052]">
                        {tr('BILL', 'মোট খরচ')} ৳{n((isManager ? totalMealCost : myMealCost).toLocaleString())}
                      </p>
                      <p className="font-sf-bold text-[22px] text-[#132a0a] leading-tight mt-0.5">
                        {n(isManager ? totalMeals : myMeals)}
                      </p>
                    </div>
                  </div>
                </article>

                {/* SheetCard (UI 1 Sheet preview card) */}
                <SheetCard
                  showPeople={true}
                  peopleCount={roommates?.length || 0}
                  total={String(totalMeals)}
                  roommates={roommates}
                  dailyMeals={dailyMeals}
                  onClick={() => onNavigate('meals')}
                />

                {/* Manager: Members Deposit Card */}
                {isManager && (
                  <article
                    onClick={() => onNavigate('accounts')}
                    className="flex h-[128px] w-[210px] shrink-0 cursor-pointer flex-col justify-between rounded-[20px] bg-[#f5f6f2] ui2-dot-light border border-[#e4e7dc] px-3 py-2.5 hover:bg-[#ebf0dc] transition-colors"
                    tabIndex={0}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-sf-semibold text-[13px] text-[#132a0a] whitespace-nowrap">
                        {tr('Members Deposit', 'সদস্যদের জমা')}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#b4f000] text-[#132a0a] text-[9px] font-sf-black">
                        {tr('TOTAL', 'মোট')} ৳{n(totalDepositRailSum.toLocaleString())}
                      </span>
                    </div>
                    <div className="flex flex-col gap-[3px] text-[10px] font-sf-medium">
                      {memberDepositList.length > 0 ? (
                        memberDepositList.slice(0, 3).map((d: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between text-[#132a0a]">
                            <span className="text-[#607052] text-[9.5px] uppercase truncate max-w-[110px]">
                              {d.person}
                            </span>
                            <span className="font-sf-bold text-[10px] shrink-0">
                              ৳{n(Number(d.amount).toLocaleString())}
                            </span>
                          </div>
                        ))
                      ) : (
                        <span className="text-[#8e8e8e] text-[9px] py-1 text-center">
                          {tr('No deposits yet', 'এখনো কোনো জমা নেই')}
                        </span>
                      )}
                    </div>
                  </article>
                )}
              </div>
            </section>

            {/* 2. Rent & Utilities — Exact UI 1 Cards */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <SectionTitle>{tr('Rent & Utilities', 'বাসা ভাড়া ও বিল')}</SectionTitle>
                <button
                  type="button"
                  onClick={() => onNavigate('fixed-costs')}
                  className="text-[11px] font-sf-bold text-[#234d11] hover:underline cursor-pointer"
                >
                  {isManager ? tr('Configure', 'পরিবর্তন করুন') : tr('Manage', 'দেখুন')}
                </button>
              </div>
              <div className="card-rail flex gap-2.5 overflow-x-auto pb-1">
                {isManager ? (
                  <>
                    <InfoCard due={fixedDueToPay > 0} title={tr('Due to Pay', 'বাকি পরিশোধ')} width="140px">
                      <div className="ml-auto flex w-full flex-col items-end font-sf-medium">
                        <p className="font-sf-regular text-[8px] text-[#607052]">
                          {tr('TOTAL', 'মোট')} ৳{n(totalFixedCosts.toLocaleString())}
                        </p>
                        <p className="font-sf-regular text-[8px] text-[#607052]">
                          {tr('PAID', 'পরিশোধিত')} ৳{n(fixedExpensesPaid.toLocaleString())}
                        </p>
                        <p className={`mt-1 text-[20px] font-sf-bold ${fixedDueToPay > 0 ? 'text-[#dc2626] ui-neg-text' : 'text-emerald-700'}`}>
                          ৳{n(fixedDueToPay.toLocaleString())}
                        </p>
                      </div>
                    </InfoCard>

                    <InfoCard title={tr('Fund Collection', 'টাকা সংগ্রহ')} width="185px">
                      <div className="ml-auto flex w-full flex-col gap-[4px] font-sf-medium text-[10px]">
                        <p className="flex justify-between text-[#607052]">
                          <span>{tr('Collected', 'সংগৃহীত')}</span>
                          <span className="font-sf-bold text-[#132a0a]">৳{n(fixedCollected.toLocaleString())}</span>
                        </p>
                        <p className="flex justify-between text-[#607052]">
                          <span>{tr('To be collected', 'বাকি সংগ্রহ')}</span>
                          <span className={`font-sf-bold ${fixedToBeCollected > 0 ? 'text-[#dc2626] ui-neg-text' : 'text-emerald-700'}`}>
                            ৳{n(fixedToBeCollected.toLocaleString())}
                          </span>
                        </p>
                        <p className="flex justify-between border-t border-[#dde2cf] pt-1">
                          <span>{tr('Target', 'লক্ষ্যমাত্রা')}</span>
                          <span className="font-sf-bold text-[#132a0a]">৳{n(totalFixedCosts.toLocaleString())}</span>
                        </p>
                      </div>
                    </InfoCard>

                    <InfoCard title={tr('Fixed Costs', 'ফিক্সড খরচ')} width="225px">
                      <div
                        onClick={() => onNavigate('fixed-costs')}
                        className="ml-auto flex w-full flex-col gap-[4px] font-sf-medium text-[10px] text-[#607052] cursor-pointer"
                      >
                        {fixedCosts.slice(0, 4).map((fc, idx) => (
                          <p key={fc.id ?? idx} className="flex justify-between">
                            <span>{fc.category}</span>
                            <span className="font-sf-bold text-[#132a0a]">৳{n(roundWhole(Number(fc.amount)).toLocaleString())}</span>
                          </p>
                        ))}
                        {fixedCosts.length === 0 && (
                          <p className="text-center py-2 text-[#8e8e8e]">{tr('Click to add fixed costs', 'ফিক্সড খরচ যোগ করুন')}</p>
                        )}
                      </div>
                    </InfoCard>
                  </>
                ) : (
                  <>
                    <InfoCard due={myBalance < 0} title={myBalance < 0 ? tr('Due', 'বাকি') : tr('Balance', 'ব্যালেন্স')} width="140px">
                      <div className="ml-auto flex w-full flex-col items-end gap-[4px] font-sf-medium">
                        <p className="font-sf-regular text-[8px] text-[#607052]">{tr('PAID', 'জমা')} ৳{n(myTotalPaid.toLocaleString())}</p>
                        <p className={`text-[20px] font-sf-bold ${myBalance < 0 ? 'text-[#dc2626] ui-neg-text' : 'text-emerald-700'}`}>
                          {myBalance < 0 ? `-৳${n(Math.abs(myBalance).toLocaleString())}` : `৳${n(myBalance.toLocaleString())}`}
                        </p>
                      </div>
                    </InfoCard>
                    <InfoCard title={tr('Expenses', 'খরচসমূহ')} width="233px">
                      <div
                        onClick={() => onNavigate('fixed-costs')}
                        className="ml-auto flex w-full flex-col gap-[5px] font-sf-medium text-[10px] text-[#607052] cursor-pointer"
                      >
                        {fixedCosts.length > 0 ? (
                          fixedCosts.slice(0, 3).map((fc, idx) => {
                            const share = myAccount?.expenses
                              ? Number(myAccount.expenses[fc.category] ?? 0)
                              : Number(fc.amount || 0) / roommateCount;
                            return (
                              <p key={fc.id ?? idx} className="flex justify-between">
                                <span>{fc.category}</span>
                                <span className="font-sf-semibold text-[#132a0a]">
                                  ৳{n(roundWhole(share).toLocaleString())}
                                </span>
                              </p>
                            );
                          })
                        ) : (
                          <p className="text-center py-2 text-[#8e8e8e]">{tr('No fixed costs added', 'কোনো ফিক্সড খরচ যোগ করা হয়নি')}</p>
                        )}
                      </div>
                    </InfoCard>
                  </>
                )}
              </div>
            </section>

            {/* 3. Grocery Expense / Quick Log Entry Card (exact UI 1 form) */}
            {(isManager || (allowMemberExpenseForm && onSubmitMemberTransaction && registeredName)) && (
              <section id="ui2-log-entry" className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <SectionTitle>{tr('Grocery Expense', 'বাজার খরচ')}</SectionTitle>
                  {isManager && (
                    <button
                      type="button"
                      onClick={() => setShowManageEntriesModal(true)}
                      className="text-[11px] font-sf-bold text-[#234d11] hover:underline cursor-pointer"
                    >
                      {tr('Manage / Delete', 'সম্পাদনা / মুছুন')}
                    </button>
                  )}
                </div>

                <div
                  className={`rounded-[24px] overflow-hidden border border-[#e4e7dc] bg-[#f5f6f2] ui2-dot-light transition-all ${
                    pulseLogCard ? 'ui2-highlight-pulse' : ''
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
                    prefillExpense={prefillExpense}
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
                      <p className="text-[11px] font-sf-bold text-amber-900 truncate">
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
          </div>

          {/* RIGHT COLUMN (5 cols on PC): Expense History / Recent Grocery + Availability + Meals To Cook */}
          <div className="lg:col-span-5 space-y-5">
            {/* Expense History (Manager) / Recent Grocery (Member) — Exact UI 1 Content */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <SectionTitle>
                  {isManager ? tr('Expense History', 'খরচের ইতিহাস') : tr('Recent Grocery', 'সাম্প্রতিক বাজার')}
                </SectionTitle>

                {isManager ? (
                  <div className="flex items-center gap-1.5">
                    {(['all', 'deposits', 'grocery'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setExpenseFilter(tab)}
                        className={`h-[26px] px-2.5 rounded-full text-[11px] font-sf-semibold transition-all cursor-pointer ${
                          expenseFilter === tab
                            ? 'bg-[#132a0a] text-[#b4f000]'
                            : 'bg-[#f5f6f2] text-[#607052] border border-[#e4e7dc]'
                        }`}
                      >
                        {tab === 'all' ? tr('All', 'সব') : tab === 'deposits' ? tr('Deposits', 'জমা') : tr('Grocery', 'বাজার')}
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('expenses')}
                    className="text-[11px] font-sf-bold text-[#234d11] hover:underline cursor-pointer"
                  >
                    {tr('View All', 'সব দেখুন')}
                  </button>
                )}
              </div>

              <div className="flex min-h-[190px] flex-col rounded-[24px] bg-[#f5f6f2] ui2-dot-light border border-[#e4e7dc] p-3">
                <div className="max-h-[190px] overflow-y-auto overscroll-contain pr-1 divide-y divide-[#e4e7dc] mini-card-scroll">
                  {(isManager ? displayedExpenses : recentGroceryItems).map((item) => (
                    <div
                      key={item.id}
                      className="flex h-[44px] items-center justify-between px-2"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate font-sf-semibold text-xs text-[#132a0a]">
                          {item.title === 'Food Fund Deposit' ? tr('Food Fund Deposit', 'মিল ফান্ড জমা') : item.title}
                        </p>
                        <p className="truncate text-[9px] text-[#607052]">
                          <span className="font-sf-bold text-[#132a0a]">{item.person}</span> • {item.category} • {item.dateFormatted}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 font-sf-bold text-xs ${
                          item.recordType === 'deposit'
                            ? 'text-emerald-700'
                            : 'text-[#dc2626] ui-neg-text'
                        }`}
                      >
                        {item.recordType === 'deposit' ? '+' : '-'}৳{n(item.amount.toLocaleString())}
                      </span>
                    </div>
                  ))}
                  {(isManager ? displayedExpenses : recentGroceryItems).length === 0 && (
                    <p className="py-8 text-center text-xs text-[#8e8e8e]">
                      {tr('No records found.', 'কোনো তথ্য পাওয়া যায়নি।')}
                    </p>
                  )}
                </div>
                <div className="mt-auto flex justify-between items-center pt-2 px-2 text-xs border-t border-[#e4e7dc]">
                  <span className="text-[#607052] font-sf-medium">
                    {isManager ? tr('Total', 'মোট') : tr('Month total', 'মাসের মোট')}
                  </span>
                  <span className="font-sf-black text-[#132a0a]">
                    ৳{n((isManager ? displayedTotalSum : monthGroceryTotal).toLocaleString())}
                  </span>
                </div>
              </div>
            </section>

            {/* Member Availability — Exact UI 1 Content */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <SectionTitle>
                  {tr('Member Availability', 'সদস্যদের মিল অবস্থা')}
                  {!isManager && mealCutoffTime && (
                    <span className="ml-2 inline-flex items-center gap-1 text-[9px] font-sf-bold text-[#607052] bg-[#f5f6f2] px-2 py-0.5 rounded-full align-middle">
                      <Clock size={9} />
                      {n(formatCutoffTime(mealCutoffTime))}
                    </span>
                  )}
                </SectionTitle>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={cutoffPassed}
                    onClick={() => onToggleAvailability?.('in')}
                    className={`h-[26px] px-2.5 rounded-full text-[11px] font-sf-semibold flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50 ${
                      myCurrentStatus === 'in'
                        ? 'bg-[#132a0a] text-[#b4f000]'
                        : 'bg-[#f5f6f2] text-[#132a0a] border border-[#e4e7dc]'
                    }`}
                  >
                    <UserCheck size={11} />
                    <span>{tr("I'm IN", "আমি আছি")}</span>
                  </button>
                  <button
                    type="button"
                    disabled={cutoffPassed}
                    onClick={() => onToggleAvailability?.('out')}
                    className={`h-[26px] px-2.5 rounded-full text-[11px] font-sf-semibold flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50 ${
                      myCurrentStatus === 'out'
                        ? 'bg-[#64748b] text-white'
                        : 'bg-[#f5f6f2] text-[#132a0a] border border-[#e4e7dc]'
                    }`}
                  >
                    <UserX size={11} />
                    <span>{tr("I'm OUT", "বন্ধ")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAvailabilityModal(true)}
                    className="h-[26px] w-[26px] rounded-[8px] bg-[#f5f6f2] border border-[#e4e7dc] text-[#132a0a] flex items-center justify-center cursor-pointer"
                    title={tr('View All Members', 'সকল সদস্য দেখুন')}
                  >
                    <Users size={13} />
                  </button>
                </div>
              </div>

              <div className="grid h-[60px] grid-cols-2 overflow-hidden rounded-[18px] border border-[#e4e7dc] bg-[#f5f6f2] ui2-dot-light">
                <button
                  type="button"
                  disabled={cutoffPassed}
                  onClick={() => onToggleAvailability?.('in')}
                  className="flex flex-col items-center justify-center gap-0.5 hover:bg-white transition-colors cursor-pointer"
                >
                  <span className="font-sf-semibold text-[9px] text-[#607052]">{tr('Total IN', 'মোট চালু (IN)')}</span>
                  <span className="font-sf-black text-[18px] text-emerald-700 leading-tight">{n(totalIn)}</span>
                </button>
                <button
                  type="button"
                  disabled={cutoffPassed}
                  onClick={() => onToggleAvailability?.('out')}
                  className="flex flex-col items-center justify-center gap-0.5 border-l border-[#e4e7dc] hover:bg-white transition-colors cursor-pointer"
                >
                  <span className="font-sf-semibold text-[9px] text-[#607052]">{tr('Total OUT', 'মোট বন্ধ (OUT)')}</span>
                  <span className="font-sf-black text-[18px] text-[#64748b] leading-tight">{n(totalOut)}</span>
                </button>
              </div>
            </section>

            {/* Meals To Cook — Exact UI 1 Content */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <SectionTitle>{tr('Meals To Cook', 'আজকের খাবারের মেনু')}</SectionTitle>
                {isManager && (
                  <span className="text-[10px] text-[#8e8e8e] font-sf-medium">
                    {tr('Tap meal to edit', 'মেনু পরিবর্তন করতে ট্যাপ করুন')}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2.5 rounded-[20px] bg-[#f5f6f2] ui2-dot-light border border-[#e4e7dc] p-3">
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
                    className={`flex min-w-0 flex-col items-center gap-1 ${isManager && onUpdateMealMenu ? 'cursor-pointer hover:scale-103 transition-transform' : 'cursor-default'}`}
                  >
                    <span className="font-sf-semibold text-[8px] text-[#607052] uppercase tracking-wider">
                      {label}
                    </span>
                    <span className="block h-[28px] w-full truncate rounded-[8px] bg-white px-2 text-center font-sf-bold text-[11px] leading-[26px] text-[#132a0a] border border-[#dde2cf]">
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          onClick={() => setEditingMealType(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl border border-[#e4e7dc] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-sf-bold text-base text-[#132a0a] uppercase">
                {editingMealType === 'breakfast'
                  ? tr('Update Breakfast Menu', 'সকালের মেনু হালনাগাদ')
                  : editingMealType === 'lunch'
                  ? tr('Update Lunch Menu', 'দুপুরের মেনু হালনাগাদ')
                  : tr('Update Dinner Menu', 'রাতের মেনু হালনাগাদ')}
              </h3>
              <button
                type="button"
                onClick={() => setEditingMealType(null)}
                className="p-1 rounded-full text-[#8e8e8e] hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              value={mealMenuInput}
              onChange={(e) => setMealMenuInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-[12px] border border-[#dde2cf] text-sm font-sf-medium outline-none focus:border-[#132a0a]"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditingMealType(null)}
                className="flex-1 py-2.5 rounded-[12px] bg-[#f5f6f2] font-sf-semibold text-xs text-[#607052] cursor-pointer"
              >
                {tr('Cancel', 'বাতিল')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateMealMenu?.(editingMealType, mealMenuInput);
                  setEditingMealType(null);
                }}
                className="flex-1 py-2.5 rounded-[12px] bg-[#132a0a] text-[#b4f000] font-sf-bold text-xs cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          onClick={() => setShowAvailabilityModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl border border-[#e4e7dc] space-y-4 max-h-[80dvh] flex flex-col"
          >
            <div className="flex items-center justify-between shrink-0">
              <h3 className="font-sf-bold text-base text-[#132a0a]">
                {tr('Flatmate Availability', 'ফ্ল্যাটমেটদের মিল অবস্থা')}
              </h3>
              <button
                type="button"
                onClick={() => setShowAvailabilityModal(false)}
                className="p-1 rounded-full text-[#8e8e8e] hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto flex-1 pr-1 divide-y divide-[#e4e7dc]">
              {roommates.map((name) => {
                const rec = availability.find((a) => a.name.toLowerCase() === name.toLowerCase());
                const status = rec?.status || 'in';
                return (
                  <div key={name} className="flex items-center justify-between py-2.5">
                    <span className="font-sf-bold text-xs text-[#132a0a] capitalize">{name}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-sf-bold uppercase ${
                        status === 'in'
                          ? 'bg-[#b4f000] text-[#132a0a]'
                          : 'bg-slate-200 text-slate-700'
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => setShowManageEntriesModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[26px] bg-white border border-[#e4e7dc] shadow-2xl overflow-hidden max-h-[82dvh] flex flex-col"
          >
            <div className="px-5 py-4 bg-[#132a0a] text-white flex items-center justify-between">
              <span className="font-sf-bold text-sm">
                {tr('Manage Recent Entries', 'সাম্প্রতিক এন্ট্রি পরিচালনা')}
              </span>
              <button
                type="button"
                onClick={() => setShowManageEntriesModal(false)}
                className="text-xs font-sf-bold text-[#b4f000] cursor-pointer"
              >
                {tr('Done', 'সম্পন্ন')}
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2">
              {expensesList.slice(0, 15).map((exp: any) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-[14px] bg-[#f5f6f2] border border-[#e4e7dc]"
                >
                  <div className="min-w-0">
                    <p className="font-sf-bold text-xs text-[#132a0a] truncate">{exp.description}</p>
                    <p className="text-[10px] text-[#6d7c5e]">
                      {exp.paidBy} • ৳{n(roundWhole(Number(exp.amount || 0)))}
                    </p>
                  </div>
                  {onDeleteExpense && (
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(exp.id)}
                      className="p-1.5 rounded-full text-[#dc2626] ui-neg-text hover:bg-red-50 cursor-pointer"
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
                  className="flex items-center justify-between gap-2 p-2.5 rounded-[14px] bg-[#f5f6f2] border border-[#e4e7dc]"
                >
                  <div className="min-w-0">
                    <p className="font-sf-bold text-xs text-[#132a0a] truncate">
                      {dep.person} ({tr('Deposit', 'জমা')})
                    </p>
                    <p className="text-[10px] text-emerald-700 font-sf-bold">
                      +৳{n(roundWhole(Number(dep.amount || 0)))}
                    </p>
                  </div>
                  {onDeleteDeposit && (
                    <button
                      type="button"
                      onClick={() => onDeleteDeposit(dep.id)}
                      className="p-1.5 rounded-full text-[#dc2626] ui-neg-text hover:bg-red-50 cursor-pointer"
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
