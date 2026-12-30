import React, { useState, useEffect } from 'react';
import {
  Eye,
  EyeOff,
  Utensils,
  Plus,
  ShoppingBag,
  Users,
  Send,
  UserCheck,
  UserX,
  Clock,
  Trash2,
  ChevronDown,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/lib/i18n';
import { roundWhole } from '@/lib/monthCalculations';
import {
  DashboardHeader,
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

interface Ui6DashboardProps {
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

/**
 * UI 6 ("Zen Ledger") Dashboard:
 * Built around Fitts's Law (top 1-tap meal IN/OUT + thumb action row),
 * Hick's Law (progressive disclosure quick-log drawer + segmented Overview / Activity / Flatmates workspace),
 * and Swiss Editorial tabular hierarchy.
 */
export function Ui6Dashboard({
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
}: Ui6DashboardProps) {
  const { tr, n, lang } = useLanguage();
  const isManager = mode === 'admin';
  const [hideAmount, setHideAmount] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<'overview' | 'activity' | 'flatmates'>('overview');
  const [isQuickLogOpen, setIsQuickLogOpen] = useState(false);
  const [requestedLogTab, setRequestedLogTab] = useState<{ tab: 'expense' | 'meal'; seq: number }>({
    tab: 'expense',
    seq: 0,
  });
  const [expenseFilter, setExpenseFilter] = useState<'all' | 'deposits' | 'grocery'>('all');
  const [showManageEntriesModal, setShowManageEntriesModal] = useState(false);
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [editingMealType, setEditingMealType] = useState<'breakfast' | 'lunch' | 'dinner' | null>(null);
  const [mealMenuInput, setMealMenuInput] = useState('');

  useEffect(() => {
    if (prefillExpense?.seq) {
      setIsQuickLogOpen(true);
      setRequestedLogTab({ tab: 'expense', seq: prefillExpense.seq });
      setTimeout(() => {
        document.getElementById('ui6-log-entry')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 140);
    }
  }, [prefillExpense?.seq]);

  // Core rounded whole calculations (Per-Meal Rate stays 2 decimals)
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

  // Transactions feed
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
  const recentGroceryItems = allTransactionItems.filter((item) => item.category === 'Grocery');

  // Availability
  const totalIn = availability.filter((a) => a.status === 'in').length;
  const totalOut = availability.filter((a) => a.status === 'out').length;
  const myAvailRecord = availability.find(
    (a) => a.user_id === currentUserId || a.name.toLowerCase() === registeredName.toLowerCase()
  );
  const myCurrentStatus = myAvailRecord?.status || 'in';
  const cutoffPassed = !isManager && isPastCutoffTime(mealCutoffTime);

  const canUseForm = isManager || (allowMemberExpenseForm && Boolean(onSubmitMemberTransaction) && Boolean(registeredName));

  const openLogTab = (tab: 'expense' | 'meal') => {
    setIsQuickLogOpen(true);
    setRequestedLogTab((prev) => ({ tab, seq: prev.seq + 1 }));
    setTimeout(() => {
      document.getElementById('ui6-log-entry')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
  };

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-[#FAF8F5] text-[#161A18] pb-[96px]">
      <DashboardHeader
        current={isManager ? 'admin' : 'member'}
        activeView={activeView}
        onNavigate={onNavigate}
        onToggleRole={onToggleRole}
        registeredName={registeredName}
        hostelName={hostelName}
        broadcastNotice={broadcastNotice}
        onSendNotice={onSendNotice}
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
        bazarAlerts={bazarAlerts}
        hasAvailableUpdate={hasAvailableUpdate}
        onOpenUpdateModal={onOpenUpdateModal}
      />

      <main className="mx-auto w-[calc(100%-32px)] max-w-[980px] pt-2 space-y-4">
        {/* PRIORITY 1 TOP STRIP: Identity + 1-Tap Habit Meal Status (IN / OUT) right above the fold */}
        <section className="zen-card rounded-[20px] bg-white border border-[#E9E4DC] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <div className="min-w-0 flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full bg-[#0F5C4D] text-[#FAF8F5] font-sf-black text-xs flex items-center justify-center shrink-0">
              {(registeredName || 'A').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="font-sf-bold text-xs text-[#161A18] truncate flex items-center gap-1.5">
                <span>{registeredName}</span>
                {registeredUsername && (
                  <span className="font-mono text-[10px] text-[#6B726D]">@{registeredUsername}</span>
                )}
              </p>
              <p className="text-[10px] text-[#6B726D] truncate">
                {hostelName} • {n(roommates.length)} {tr('members', 'সদস্য')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            {!isManager && mealCutoffTime && (
              <span className="hidden sm:inline-flex items-center gap-1 text-[9px] font-sf-bold text-[#6B726D] bg-[#FAF8F5] zen-soft px-2 py-1 rounded-full border border-[#E9E4DC]">
                <Clock size={10} />
                {n(formatCutoffTime(mealCutoffTime))}
              </span>
            )}
            <button
              type="button"
              disabled={cutoffPassed}
              onClick={() => onToggleAvailability?.('in')}
              className={`h-[30px] px-2.5 rounded-full text-[11px] font-sf-bold flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50 ${
                myCurrentStatus === 'in'
                  ? 'bg-[#0F5C4D] text-white shadow-xs'
                  : 'zen-soft bg-[#FAF8F5] text-[#6B726D] border border-[#E9E4DC]'
              }`}
            >
              <UserCheck size={12} />
              <span>{tr('IN', 'চালু')} ({n(totalIn)})</span>
            </button>
            <button
              type="button"
              disabled={cutoffPassed}
              onClick={() => onToggleAvailability?.('out')}
              className={`h-[30px] px-2.5 rounded-full text-[11px] font-sf-bold flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50 ${
                myCurrentStatus === 'out'
                  ? 'bg-slate-600 text-white shadow-xs'
                  : 'zen-soft bg-[#FAF8F5] text-[#6B726D] border border-[#E9E4DC]'
              }`}
            >
              <UserX size={12} />
              <span>{tr('OUT', 'বন্ধ')} ({n(totalOut)})</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAvailabilityModal(true)}
              className="zen-soft h-[30px] w-[30px] rounded-full bg-[#FAF8F5] border border-[#E9E4DC] text-[#161A18] flex items-center justify-center cursor-pointer"
              title={tr('All Members', 'সকল সদস্য')}
            >
              <Users size={13} />
            </button>
          </div>
        </section>

        {/* PRIORITY 2: SWISS SPLIT LEDGER HERO CARD (3-Second Clarity) */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="zen-card rounded-[26px] bg-white border border-[#E9E4DC] p-5 sm:p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              {monthName && (
                <span className="px-2.5 py-1 rounded-lg bg-[#0F5C4D] text-[#FAF8F5] font-sf-bold text-[11px] uppercase tracking-wider">
                  {monthName}
                </span>
              )}
              <span className="px-2.5 py-1 rounded-lg bg-[#D6F3E9] text-[#0F5C4D] font-sf-bold text-[11px]">
                {tr('Rate:', 'রেট:')} ৳{n(costPerMeal)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setHideAmount((v) => !v)}
              className="zen-soft h-8 w-8 rounded-full bg-[#FAF8F5] border border-[#E9E4DC] text-[#6B726D] flex items-center justify-center cursor-pointer"
              aria-label={tr('Hide balance', 'ব্যালেন্স লুকান')}
            >
              {hideAmount ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-sf-bold uppercase tracking-widest text-[#6B726D]">
                {isManager ? tr('Net Hostel Meal Fund', 'মোট মিল ফান্ড ব্যালেন্স') : tr('Your Net Account Balance', 'আপনার নিট ব্যালেন্স')}
              </p>
              <p
                className={`font-sf-black text-[34px] sm:text-[40px] leading-none tracking-tight tabular-nums mt-1 ${
                  hideAmount
                    ? 'text-[#161A18]'
                    : isHeroDue
                    ? 'text-[#dc2626] ui-neg-text'
                    : 'text-[#0F5C4D]'
                }`}
              >
                {hideAmount
                  ? '৳ ••••'
                  : heroPrimaryAmount > 0
                  ? `+৳${n(heroPrimaryAmount.toLocaleString())}`
                  : heroPrimaryAmount < 0
                  ? `-৳${n(Math.abs(heroPrimaryAmount).toLocaleString())}`
                  : `৳${n(0)}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAF8F5] zen-soft border border-[#E9E4DC] text-[11px] font-sf-bold text-[#161A18] hover:brightness-97 cursor-pointer"
            >
              <span>{tr('Full Statement', 'বিস্তারিত হিসাব')}</span>
              <ArrowUpRight size={13} />
            </button>
          </div>

          {/* Clean Hairline Split KPI Row */}
          <div className="grid grid-cols-3 divide-x divide-[#E9E4DC] border-t border-[#E9E4DC] pt-3">
            <div className="pr-2">
              <p className="text-[10px] font-sf-medium text-[#6B726D]">
                {isManager ? tr('Deposited', 'মোট জমা') : tr('My Paid', 'আমার জমা')}
              </p>
              <p className="font-sf-bold text-sm text-[#161A18] tabular-nums mt-0.5">
                ৳{n((isManager ? totalMealDeposited : myTotalPaid).toLocaleString())}
              </p>
            </div>
            <div className="px-3">
              <p className="text-[10px] font-sf-medium text-[#6B726D]">
                {isManager ? tr('Total Meals', 'মোট মিল') : tr('My Meals', 'আমার মিল')}
              </p>
              <p className="font-sf-bold text-sm text-[#0F5C4D] tabular-nums mt-0.5">
                {n(isManager ? totalMeals : myMeals)}
              </p>
            </div>
            <div className="pl-3">
              <p className="text-[10px] font-sf-medium text-[#6B726D]">
                {isManager ? tr('Meal Spent', 'মিল খরচ') : tr('My Meal Bill', 'আমার মিল বিল')}
              </p>
              <p className="font-sf-bold text-sm text-[#161A18] tabular-nums mt-0.5">
                ৳{n((isManager ? totalMealCost : myMealCost).toLocaleString())}
              </p>
            </div>
          </div>
        </motion.section>

        {/* PRIORITY 3: THUMB-ZONE 3 QUICK ACTION DECK (inline scrollable, equal max-content width) */}
        <section className="w-full overflow-x-auto no-scrollbar pb-0.5">
          <div
            className="grid grid-flow-col gap-2"
            style={{ gridAutoColumns: 'minmax(auto, 1fr)', width: 'max-content', minWidth: '100%' }}
          >
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="w-full h-[44px] rounded-2xl bg-[#E05A47] hover:brightness-95 text-white font-sf-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-97 cursor-pointer px-3.5 whitespace-nowrap"
            >
              <ShoppingBag size={14} className="shrink-0" />
              <span>{tr("Today's Grocery", 'আজকের বাজার')}</span>
            </button>

            <button
              type="button"
              onClick={() => (canUseForm ? openLogTab('expense') : onNavigate('accounts'))}
              className="w-full h-[44px] rounded-2xl bg-[#0F5C4D] hover:bg-[#0A4338] text-white font-sf-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-97 cursor-pointer px-3.5 whitespace-nowrap"
            >
              <Plus size={15} className="shrink-0" />
              <span>{canUseForm ? tr('Expense/Depo', 'খরচ/জমা') : tr('Accounts', 'হিসাব')}</span>
            </button>

            <button
              type="button"
              onClick={() => (canUseForm ? openLogTab('meal') : onNavigate('meals'))}
              className="zen-card w-full h-[44px] rounded-2xl bg-white border border-[#E9E4DC] hover:bg-[#F3EFE8] text-[#161A18] font-sf-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-all active:scale-97 cursor-pointer px-3.5 whitespace-nowrap"
            >
              <Utensils size={14} className="text-[#0F5C4D] shrink-0" />
              <span>{tr('Meal Entry', 'মিল যোগ')}</span>
            </button>
          </div>
        </section>

        {/* Progressive Disclosure Inline Quick-Log Drawer */}
        {canUseForm && (
          <section id="ui6-log-entry" className="zen-card rounded-[22px] bg-white border border-[#E9E4DC] overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() => setIsQuickLogOpen((v) => !v)}
              className="w-full px-4 py-3 flex items-center justify-between text-left cursor-pointer hover:bg-[#FAF8F5]/60 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="h-6 w-6 rounded-lg bg-[#0F5C4D] text-white flex items-center justify-center">
                  <Plus size={13} />
                </span>
                <span className="font-sf-bold text-xs text-[#161A18]">
                  {isManager ? tr('Quick Add Expense, Deposit or Meal', 'দ্রুত খরচ, জমা বা মিল যোগ করুন') : tr('Submit Entry for Approval', 'অনুমোদনের জন্য হিসাব পাঠান')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {!isManager && myPendingTransactions.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-sf-bold">
                    {n(myPendingTransactions.length)} {tr('Pending', 'অপেক্ষমাণ')}
                  </span>
                )}
                <ChevronDown size={16} className={`text-[#6B726D] transition-transform ${isQuickLogOpen ? 'rotate-180' : ''}`} />
              </div>
            </button>

            <AnimatePresence initial={false}>
              {isQuickLogOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="overflow-hidden border-t border-[#E9E4DC]"
                >
                  {isManager && (
                    <div className="px-4 pt-2.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setShowManageEntriesModal(true)}
                        className="text-[11px] font-sf-bold text-[#0F5C4D] hover:underline cursor-pointer"
                      >
                        {tr('Manage / Delete Entries', 'এন্ট্রি সম্পাদনা / মুছুন')}
                      </button>
                    </div>
                  )}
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
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        )}

        {/* Active Broadcast Strip */}
        {broadcastNotice && !broadcastNotice.toLowerCase().includes('sunday evening') && (
          <div className="zen-card rounded-[16px] bg-white border border-[#E9E4DC] px-4 py-2.5 flex items-center gap-2.5">
            <Send size={13} className="text-[#E05A47] shrink-0" />
            <p className="text-xs font-sf-medium text-[#161A18] truncate flex-1">{broadcastNotice}</p>
          </div>
        )}

        {/* PRIORITY 4: ANIMATED SEGMENTED WORKSPACE (Overview | Activity | Flatmates) */}
        <section className="space-y-3">
          <div className="zen-soft grid grid-cols-3 p-1 rounded-2xl bg-[#EFECE5] border border-[#E9E4DC]">
            {(
              [
                { id: 'overview', label: tr('Overview', 'সংক্ষেপ') },
                { id: 'activity', label: tr('Activity', 'লেনদেন') },
                { id: 'flatmates', label: tr('Flatmates', 'সদস্যরা') },
              ] as const
            ).map((tab) => {
              const active = workspaceTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWorkspaceTab(tab.id)}
                  className={`relative h-[36px] rounded-xl text-xs font-sf-bold transition-colors cursor-pointer ${
                    active ? 'text-[#FAF8F5]' : 'text-[#6B726D] hover:text-[#161A18]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ui6-seg-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-[#0F5C4D] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {workspaceTab === 'overview' && (
              <motion.div
                key="tab-overview"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                {/* Meals To Cook Card */}
                <div className="zen-card rounded-[22px] bg-white border border-[#E9E4DC] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-sf-bold text-sm text-[#161A18]">{tr('Meals To Cook', 'আজকের খাবারের মেনু')}</h3>
                    {isManager && (
                      <span className="text-[10px] text-[#6B726D]">{tr('Tap to edit', 'পরিবর্তন করতে ট্যাপ')}</span>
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
                        className="zen-soft rounded-xl bg-[#FAF8F5] border border-[#E9E4DC] p-2 text-center cursor-pointer"
                      >
                        <span className="block text-[9px] font-sf-bold text-[#6B726D]">{label}</span>
                        <span className="block truncate font-sf-bold text-[11px] text-[#161A18] mt-0.5">{value}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rent & Utilities Card */}
                <div className="zen-card rounded-[22px] bg-white border border-[#E9E4DC] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-sf-bold text-sm text-[#161A18]">{tr('Rent & Utilities', 'বাসা ভাড়া ও বিল')}</h3>
                    <button
                      type="button"
                      onClick={() => onNavigate('fixed-costs')}
                      className="text-[11px] font-sf-bold text-[#0F5C4D] hover:underline cursor-pointer"
                    >
                      {isManager ? tr('Configure', 'পরিবর্তন') : tr('View', 'দেখুন')}
                    </button>
                  </div>
                  {isManager ? (
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="zen-soft rounded-xl bg-[#FAF8F5] border border-[#E9E4DC] p-2">
                        <span className="block text-[9px] text-[#6B726D]">{tr('Target', 'মোট')}</span>
                        <span className="font-sf-bold text-xs text-[#161A18]">৳{n(totalFixedCosts.toLocaleString())}</span>
                      </div>
                      <div className="zen-soft rounded-xl bg-[#FAF8F5] border border-[#E9E4DC] p-2">
                        <span className="block text-[9px] text-[#6B726D]">{tr('Paid', 'পরিশোধ')}</span>
                        <span className="font-sf-bold text-xs text-[#0F5C4D]">৳{n(fixedExpensesPaid.toLocaleString())}</span>
                      </div>
                      <div className="zen-soft rounded-xl bg-[#FAF8F5] border border-[#E9E4DC] p-2">
                        <span className="block text-[9px] text-[#6B726D]">{tr('Due', 'বাকি')}</span>
                        <span className={`font-sf-bold text-xs ${fixedDueToPay > 0 ? 'text-[#dc2626] ui-neg-text' : 'text-[#0F5C4D]'}`}>
                          ৳{n(fixedDueToPay.toLocaleString())}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5 text-xs">
                      {fixedCosts.slice(0, 3).map((fc, idx) => {
                        const share = myAccount?.expenses
                          ? Number(myAccount.expenses[fc.category] ?? 0)
                          : Number(fc.amount || 0) / roommateCount;
                        return (
                          <div key={fc.id ?? idx} className="flex justify-between">
                            <span className="text-[#6B726D]">{fc.category}</span>
                            <span className="font-sf-bold text-[#161A18]">৳{n(roundWhole(share).toLocaleString())}</span>
                          </div>
                        );
                      })}
                      {fixedCosts.length === 0 && (
                        <p className="text-center text-xs text-[#6B726D] py-2">{tr('No fixed costs added', 'কোনো ফিক্সড বিল নেই')}</p>
                      )}
                    </div>
                  )}
                  <div className="text-[10px] text-[#6B726D] flex justify-between border-t border-[#E9E4DC] pt-2">
                    <span>{tr('To collect:', 'বাকি সংগ্রহ:')} ৳{n(fixedToBeCollected.toLocaleString())}</span>
                    <span>{tr('Collected:', 'সংগৃহীত:')} ৳{n(fixedCollected.toLocaleString())}</span>
                  </div>
                </div>

                {/* Live Meal Sheet Preview */}
                <div className="md:col-span-2">
                  <SheetCard
                    showPeople={true}
                    peopleCount={roommates?.length || 0}
                    total={String(totalMeals)}
                    roommates={roommates}
                    dailyMeals={dailyMeals}
                    onClick={() => onNavigate('meals')}
                  />
                </div>
              </motion.div>
            )}

            {workspaceTab === 'activity' && (
              <motion.div
                key="tab-activity"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="zen-card rounded-[22px] bg-white border border-[#E9E4DC] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="font-sf-bold text-sm text-[#161A18]">
                    {isManager ? tr('Recent Ledger', 'সাম্প্রতিক লেনদেন') : tr('Recent Grocery', 'সাম্প্রতিক বাজার')}
                  </h3>
                  {isManager && (
                    <div className="flex items-center gap-1">
                      {(['all', 'deposits', 'grocery'] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setExpenseFilter(tab)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-sf-bold cursor-pointer ${
                            expenseFilter === tab ? 'bg-[#0F5C4D] text-white' : 'zen-soft bg-[#FAF8F5] text-[#6B726D]'
                          }`}
                        >
                          {tab === 'all' ? tr('All', 'সব') : tab === 'deposits' ? tr('Deposits', 'জমা') : tr('Grocery', 'বাজার')}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="divide-y divide-[#E9E4DC] max-h-[300px] overflow-y-auto">
                  {(isManager ? displayedExpenses : recentGroceryItems).slice(0, 20).map((item) => (
                    <div key={item.id} className="flex items-center justify-between py-2.5">
                      <div className="min-w-0 pr-2">
                        <p className="font-sf-semibold text-xs text-[#161A18] truncate">
                          {item.title === 'Food Fund Deposit' ? tr('Food Fund Deposit', 'মিল ফান্ড জমা') : item.title}
                        </p>
                        <p className="text-[10px] text-[#6B726D]">{item.person} • {item.category} • {item.dateFormatted}</p>
                      </div>
                      <span className={`font-sf-bold text-xs tabular-nums shrink-0 ${item.recordType === 'deposit' ? 'text-[#0F5C4D]' : 'text-[#dc2626] ui-neg-text'}`}>
                        {item.recordType === 'deposit' ? '+' : '-'}৳{n(item.amount.toLocaleString())}
                      </span>
                    </div>
                  ))}
                  {(isManager ? displayedExpenses : recentGroceryItems).length === 0 && (
                    <p className="py-6 text-center text-xs text-[#6B726D]">{tr('No records yet.', 'কোনো তথ্য পাওয়া যায়নি।')}</p>
                  )}
                </div>
              </motion.div>
            )}

            {workspaceTab === 'flatmates' && (
              <motion.div
                key="tab-flatmates"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="zen-card rounded-[22px] bg-white border border-[#E9E4DC] divide-y divide-[#E9E4DC] overflow-hidden"
              >
                {(calculations?.indAccounts || []).map((acc: any) => {
                  const bill = acc.expenses
                    ? roundWhole((Object.values(acc.expenses).reduce((a: number, b: any) => a + (Number(b) || 0), 0) as number) + (Number(acc.manualAdjustment) || 0))
                    : roundWhole(acc.totalBill || 0);
                  const paid = roundWhole(acc.paid || 0);
                  const bal = paid - bill;
                  return (
                    <div
                      key={acc.name}
                      onClick={() => onNavigate('accounts')}
                      className="flex items-center justify-between px-4 py-3 hover:bg-[#FAF8F5] cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="font-sf-bold text-xs text-[#161A18] capitalize">{acc.name}</p>
                        <p className="text-[10px] text-[#6B726D]">
                          {tr('Bill', 'বিল')} ৳{n(bill.toLocaleString())} • {tr('Paid', 'জমা')} ৳{n(paid.toLocaleString())}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-sf-bold tabular-nums shrink-0 ${
                          bal < 0
                            ? 'bg-red-50 text-[#dc2626] ui-neg-pill'
                            : 'bg-[#D6F3E9] text-[#0F5C4D]'
                        }`}
                      >
                        {bal < 0 ? `${tr('Due', 'বাকি')} ৳${n(Math.abs(bal))}` : bal > 0 ? `${tr('CR', 'জমা')} +৳${n(bal)}` : tr('Settled', 'পরিশোধিত')}
                      </span>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>

      {/* Edit Meal Menu Modal (Manager) */}
      {isManager && editingMealType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs" onClick={() => setEditingMealType(null)}>
          <div onClick={(e) => e.stopPropagation()} className="zen-card w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl border border-[#E9E4DC] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-sf-bold text-base text-[#161A18] uppercase">
                {editingMealType === 'breakfast' ? tr('Update Breakfast Menu', 'সকালের মেনু') : editingMealType === 'lunch' ? tr('Update Lunch Menu', 'দুপুরের মেনু') : tr('Update Dinner Menu', 'রাতের মেনু')}
              </h3>
              <button type="button" onClick={() => setEditingMealType(null)} className="p-1 text-[#6B726D] cursor-pointer"><X size={18} /></button>
            </div>
            <input
              type="text"
              autoFocus
              value={mealMenuInput}
              onChange={(e) => setMealMenuInput(e.target.value)}
              className="zen-soft w-full px-4 py-2.5 rounded-xl border border-[#E9E4DC] text-sm font-sf-medium outline-none"
            />
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditingMealType(null)} className="zen-soft flex-1 py-2.5 rounded-xl bg-[#FAF8F5] font-sf-semibold text-xs text-[#6B726D] cursor-pointer">
                {tr('Cancel', 'বাতিল')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateMealMenu?.(editingMealType, mealMenuInput);
                  setEditingMealType(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#0F5C4D] text-white font-sf-bold text-xs cursor-pointer"
              >
                {tr('Save', 'সংরক্ষণ করুন')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Availability Modal */}
      {showAvailabilityModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs" onClick={() => setShowAvailabilityModal(false)}>
          <div onClick={(e) => e.stopPropagation()} className="zen-card w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl border border-[#E9E4DC] space-y-4 max-h-[80dvh] flex flex-col">
            <div className="flex items-center justify-between shrink-0">
              <h3 className="font-sf-bold text-base text-[#161A18]">{tr('Flatmate Availability', 'ফ্ল্যাটমেটদের মিল অবস্থা')}</h3>
              <button type="button" onClick={() => setShowAvailabilityModal(false)} className="p-1 text-[#6B726D] cursor-pointer"><X size={18} /></button>
            </div>
            <div className="overflow-y-auto flex-1 pr-1 divide-y divide-[#E9E4DC]">
              {roommates.map((name) => {
                const rec = availability.find((a) => a.name.toLowerCase() === name.toLowerCase());
                const status = rec?.status || 'in';
                return (
                  <div key={name} className="flex items-center justify-between py-2.5">
                    <span className="font-sf-bold text-xs text-[#161A18] capitalize">{name}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-sf-bold uppercase ${status === 'in' ? 'bg-[#D6F3E9] text-[#0F5C4D]' : 'bg-slate-200 text-slate-700'}`}>
                      {status === 'in' ? tr('IN', 'চালু') : tr('OUT', 'বন্ধ')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Manage / Delete Recent Entries Modal */}
      {isManager && showManageEntriesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs" onClick={() => setShowManageEntriesModal(false)}>
          <div onClick={(e) => e.stopPropagation()} className="zen-card w-full max-w-md rounded-[24px] bg-white border border-[#E9E4DC] shadow-2xl overflow-hidden max-h-[82dvh] flex flex-col">
            <div className="px-5 py-4 bg-[#0F5C4D] text-white flex items-center justify-between">
              <span className="font-sf-bold text-sm">{tr('Manage Recent Entries', 'সাম্প্রতিক এন্ট্রি পরিচালনা')}</span>
              <button type="button" onClick={() => setShowManageEntriesModal(false)} className="text-xs font-sf-bold text-white cursor-pointer">{tr('Done', 'সম্পন্ন')}</button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2">
              {expensesList.slice(0, 15).map((exp: any) => (
                <div key={exp.id} className="zen-soft flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E9E4DC]">
                  <div className="min-w-0">
                    <p className="font-sf-bold text-xs text-[#161A18] truncate">{exp.description}</p>
                    <p className="text-[10px] text-[#6B726D]">{exp.paidBy} • ৳{n(roundWhole(Number(exp.amount || 0)))}</p>
                  </div>
                  {onDeleteExpense && (
                    <button type="button" onClick={() => onDeleteExpense(exp.id)} className="p-1.5 rounded-full text-[#dc2626] ui-neg-text hover:bg-red-50 cursor-pointer">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
              {foodDeposits.slice(0, 10).map((dep: any) => (
                <div key={`del-dep-${dep.id}`} className="zen-soft flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E9E4DC]">
                  <div className="min-w-0">
                    <p className="font-sf-bold text-xs text-[#161A18] truncate">{dep.person} ({tr('Deposit', 'জমা')})</p>
                    <p className="text-[10px] text-[#0F5C4D] font-sf-bold">+৳{n(roundWhole(Number(dep.amount || 0)))}</p>
                  </div>
                  {onDeleteDeposit && (
                    <button type="button" onClick={() => onDeleteDeposit(dep.id)} className="p-1.5 rounded-full text-[#dc2626] ui-neg-text hover:bg-red-50 cursor-pointer">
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
