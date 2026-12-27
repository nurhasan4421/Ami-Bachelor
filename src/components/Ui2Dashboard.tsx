import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Utensils,
  Plus,
  LayoutGrid,
  ChevronRight,
  ReceiptText,
  Users,
  Wallet,
  Calendar,
  Send,
  UserCheck,
  UserX,
  Clock,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { roundWhole } from '@/lib/monthCalculations';
import {
  DashboardHeader,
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
  availability = [],
  onToggleAvailability,
  expensesList = [],
  foodDeposits = [],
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
}: Ui2DashboardProps) {
  const { tr, n, lang } = useLanguage();
  const isManager = mode === 'admin';
  const [hideAmount, setHideAmount] = useState(false);
  const [showManageEntriesModal, setShowManageEntriesModal] = useState(false);
  const [showMemberNoticeBanner, setShowMemberNoticeBanner] = useState(false);
  const [requestedLogTab, setRequestedLogTab] = useState<{ tab: 'expense' | 'meal'; seq: number }>({
    tab: 'expense',
    seq: 0,
  });
  const [pulseLogCard, setPulseLogCard] = useState(false);

  // Member & Manager calculations (whole integer currency, fractional Meal Rate only)
  const costPerMeal = calculations?.costPerMeal
    ? Number(calculations.costPerMeal).toFixed(2)
    : '0.00';
  const totalMeals = roundWhole(calculations?.totalMeals || 0);
  const groupFundBalance = roundWhole(calculations?.groupFundBalance || 0);
  const totalMealDeposited = roundWhole(calculations?.totalDeposits || 0);
  const totalFixedCost = roundWhole(
    fixedCosts.reduce((sum, c) => sum + Number(c.amount || 0), 0)
  );

  const myAccount =
    calculations?.indAccounts?.find(
      (a: any) =>
        (currentUserId && a.userId === currentUserId) ||
        a.name.toLowerCase() === registeredName.toLowerCase()
    ) || calculations?.indAccounts?.[0];

  const myTotalPaid = myAccount ? roundWhole(myAccount.paid || 0) : 0;
  const myBalance = myAccount ? roundWhole(myAccount.netBalance ?? (myTotalPaid - (myAccount.totalBill || 0))) : 0;
  const myMeals =
    calculations?.mealStats?.find(
      (s: any) => s.person?.toLowerCase() === registeredName.toLowerCase()
    )?.meals || 0;

  const heroPrimaryAmount = isManager ? groupFundBalance : myBalance;
  const isHeroDue = heroPrimaryAmount < 0;

  const totalIn = availability.filter((a) => a.status === 'in').length;
  const totalOut = availability.filter((a) => a.status === 'out').length;
  const myAvailRecord = availability.find(
    (a) => a.user_id === currentUserId || a.name.toLowerCase() === registeredName.toLowerCase()
  );
  const myCurrentStatus = myAvailRecord?.status || 'in';
  const cutoffPassed = !isManager && isPastCutoffTime(mealCutoffTime);

  const recentFeed = [...expensesList]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 6);

  const recentDeposits = [...foodDeposits]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 4);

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
      />

      {/* Responsive Desktop/Tablet Grid Wrapper */}
      <main className="mx-auto w-[calc(100%-32px)] max-w-[1060px] pt-2 space-y-5">
        {/* Member Broadcast Modal if triggered via Bell */}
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN (Mobile: top stacked; Desktop: 7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* 1. Volt Lime Hero Balance Card (inspired by right phone screen) */}
            <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#c6ff1a] via-[#b4f000] to-[#9cd600] p-5 sm:p-6 text-[#132a0a] shadow-lg shadow-[#b4f000]/25 border border-[#a8e200]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1.5 font-sf-bold text-xs text-[#132a0a]/85">
                    <span>{isManager ? tr('Meal Fund Balance', 'মিল ফান্ড ব্যালেন্স') : tr('Total Net Balance', 'মোট নিট ব্যালেন্স')}</span>
                    <button
                      type="button"
                      onClick={() => setHideAmount((v) => !v)}
                      aria-label={tr('Toggle balance visibility', 'ব্যালেন্স লুকান বা দেখুন')}
                      className="p-1 rounded-full hover:bg-[#132a0a]/10 transition-colors cursor-pointer"
                    >
                      {hideAmount ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {monthName && (
                    <span className="px-2.5 py-1 rounded-full bg-white/75 backdrop-blur-xs text-[#132a0a] font-sf-black text-[10px] uppercase tracking-wider">
                      {monthName}
                    </span>
                  )}
                  <span className="px-2.5 py-1 rounded-full bg-[#132a0a] text-[#b4f000] font-sf-black text-[10px] uppercase">
                    {isManager ? tr('Manager', 'ম্যানেজার') : tr('Member', 'সদস্য')}
                  </span>
                </div>
              </div>

              {/* Giant Clean Whole Balance */}
              <div className="my-1">
                <p className={`font-sf-black text-[34px] sm:text-[40px] tracking-tight leading-none ${isHeroDue ? 'text-[#dc2626] ui-neg-text' : 'text-[#132a0a]'}`}>
                  {hideAmount
                    ? '৳ •••••'
                    : heroPrimaryAmount > 0
                    ? `+৳${n(heroPrimaryAmount.toLocaleString())}`
                    : heroPrimaryAmount < 0
                    ? `-৳${n(Math.abs(heroPrimaryAmount).toLocaleString())}`
                    : `৳${n(0)}`}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#132a0a]/15 flex items-center justify-between gap-2 text-xs">
                <span className="font-sf-semibold text-[#132a0a]/80 truncate">
                  {hostelName}
                  {registeredUsername ? ` • @${registeredUsername}` : ''}
                </span>
                <span className="font-sf-bold text-[#132a0a] shrink-0">
                  {isManager
                    ? `${tr('Deposited', 'মোট জমা')}: +৳${n(totalMealDeposited.toLocaleString())}`
                    : `${tr('Paid', 'মোট জমা')}: +৳${n(myTotalPaid.toLocaleString())}`}
                </span>
              </div>
            </section>

            {/* 2. Quick Action Pill Buttons (matching Send / + Add Money / More) */}
            <section className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  isManager || allowMemberExpenseForm ? jumpToLogEntry('meal') : onNavigate('meals')
                }
                className="h-[46px] rounded-full bg-[#132a0a] hover:bg-[#1d3e11] text-white font-sf-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-97 cursor-pointer px-2"
              >
                <Utensils size={14} className="text-[#b4f000] shrink-0" />
                <span className="truncate">{isManager || allowMemberExpenseForm ? tr('Add Meal', 'মিল যোগ') : tr('Meal Sheet', 'মিল শিট')}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  allowMemberExpenseForm || isManager ? jumpToLogEntry('expense') : onNavigate('accounts')
                }
                className="h-[46px] rounded-full bg-[#132a0a] hover:bg-[#1d3e11] text-white font-sf-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-97 cursor-pointer px-2"
              >
                <Plus size={15} className="text-[#b4f000] shrink-0" />
                <span className="truncate">{isManager ? tr('Add Log', 'খরচ/জমা') : allowMemberExpenseForm ? tr('Submit Log', 'হিসাব পাঠান') : tr('Accounts', 'হিসাব')}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('fixed-costs')}
                className="h-[46px] rounded-full bg-[#132a0a] hover:bg-[#1d3e11] text-white font-sf-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-97 cursor-pointer px-2"
              >
                <LayoutGrid size={14} className="text-[#b4f000] shrink-0" />
                <span className="truncate">{tr('Fixed Cost', 'ফিক্সড বিল')}</span>
              </button>
            </section>

            {/* 3. Dark Forest Live Strip (matching "Get 5% Cashback >" banner) */}
            <button
              type="button"
              onClick={() => onNavigate('meals')}
              className="w-full rounded-[22px] bg-[#132a0a] hover:bg-[#19380e] text-white p-4 flex items-center justify-between gap-3 text-left transition-colors shadow-md cursor-pointer"
            >
              <div className="min-w-0">
                <p className="font-sf-bold text-xs sm:text-sm text-white flex items-center gap-2 flex-wrap">
                  <span>{tr('Per Meal Rate', 'মিল প্রতি খরচ')}:</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#b4f000] text-[#132a0a] font-sf-black text-xs">
                    ৳{n(costPerMeal)}
                  </span>
                </p>
                <p className="text-[11px] text-white/70 mt-1 truncate">
                  {isManager
                    ? `${n(totalMeals)} ${tr('Total Meals', 'মোট মিল')} • ${n(roommates.length)} ${tr('Members', 'জন সদস্য')}`
                    : `${tr('My Meals', 'আমার মিল')}: ${n(myMeals)} • ${tr('Hostel Meals', 'হোস্টেল মিল')}: ${n(totalMeals)}`}
                </p>
              </div>
              <ChevronRight size={20} className="text-[#b4f000] shrink-0" />
            </button>

            {/* 4. Member Availability Quick Toggle (for Members & Managers cleanly!) */}
            {onToggleAvailability && (
              <div className="rounded-[24px] bg-[#f5f6f2] border border-[#e4e7dc] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-sf-bold text-sm text-[#132a0a]">
                      {tr('My Meal Status', 'আমার আজকের মিল')}
                    </span>
                    <span className="text-[10px] font-sf-bold px-2 py-0.5 rounded-full bg-white border border-[#dce1d0] text-[#4d623b]">
                      {n(totalIn)} IN • {n(totalOut)} OUT
                    </span>
                  </div>
                  <p className="text-[11px] text-[#607052] mt-0.5">
                    {cutoffPassed && mealCutoffTime
                      ? tr(`Locked after ${formatCutoffTime(mealCutoffTime)}`, `${n(formatCutoffTime(mealCutoffTime))}-এর পর লক`)
                      : tr('Tap IN or OUT for today', 'আজ মিল খাবেন কি না নির্বাচন করুন')}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={cutoffPassed}
                    onClick={() => onToggleAvailability('in')}
                    className={`px-3.5 py-2 rounded-full text-xs font-sf-bold flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50 ${
                      myCurrentStatus !== 'out'
                        ? 'bg-[#132a0a] text-[#b4f000] shadow-xs'
                        : 'bg-white text-[#132a0a] border border-[#dde2cf]'
                    }`}
                  >
                    <UserCheck size={13} />
                    <span>{tr("I'm IN", 'আছি')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={cutoffPassed}
                    onClick={() => onToggleAvailability('out')}
                    className={`px-3.5 py-2 rounded-full text-xs font-sf-bold flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50 ${
                      myCurrentStatus === 'out'
                        ? 'bg-[#b45309] text-white shadow-xs'
                        : 'bg-white text-[#132a0a] border border-[#dde2cf]'
                    }`}
                  >
                    <UserX size={13} />
                    <span>{tr("I'm OUT", 'বন্ধ')}</span>
                  </button>
                </div>
              </div>
            )}

            {/* 5. Log Entry Card (Manager OR Member when allowed) */}
            {(isManager || (allowMemberExpenseForm && onSubmitMemberTransaction && registeredName)) && (
              <div id="ui2-log-entry" className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h2 className="font-sf-bold text-sm text-[#132a0a]">
                    {isManager ? tr('Quick Grocery, Deposit & Meal Log', 'দ্রুত বাজার, জমা ও মিল লগ') : tr('Submit Entry for Approval', 'অনুমোদনের জন্য হিসাব পাঠান')}
                  </h2>
                  {isManager && (
                    <button
                      type="button"
                      onClick={() => setShowManageEntriesModal(true)}
                      className="text-[11px] font-sf-bold text-[#3f5e24] hover:underline cursor-pointer"
                    >
                      {tr('Manage / Delete', 'সম্পাদনা / মুছুন')}
                    </button>
                  )}
                </div>

                <div
                  className={`rounded-[24px] overflow-hidden border border-[#e4e7dc] bg-[#f5f6f2] transition-all ${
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
              </div>
            )}
          </div>

          {/* RIGHT COLUMN (Mobile: below; Desktop: 5 cols — Stacked Hostel Cards + Transactions) */}
          <div className="lg:col-span-5 space-y-5">
            {/* Stacked Wallet-Style Hostel Overview Cards (inspired by middle screenshot) */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-sf-bold text-sm text-[#132a0a]">
                  {tr('Hostel Wallet Cards', 'হোস্টেল ওয়ালেট কার্ড')}
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('timeline')}
                  className="text-[11px] font-sf-bold text-[#4a6239] hover:text-[#132a0a] flex items-center gap-1 cursor-pointer"
                >
                  <Calendar size={12} />
                  <span>{tr('Months', 'মাসসমূহ')}</span>
                </button>
              </div>

              <div className="space-y-[-14px]">
                {/* Top Card Strip: Meals & Rate (Volt Lime) */}
                <button
                  type="button"
                  onClick={() => onNavigate('meals')}
                  className="w-full rounded-t-[24px] rounded-b-[14px] bg-[#b4f000] text-[#132a0a] px-4 pt-3.5 pb-6 flex items-center justify-between shadow-sm hover:brightness-97 transition-all text-left cursor-pointer"
                >
                  <span className="font-sf-bold text-xs uppercase tracking-wider">
                    {tr('Meals & Rate', 'মিল ও রেট')}
                  </span>
                  <span className="font-sf-black text-sm">
                    {n(totalMeals)} {tr('Meals', 'মিল')} • ৳{n(costPerMeal)}
                  </span>
                </button>

                {/* Middle Card Strip: Fixed Monthly Cost (Soft Cream) */}
                <button
                  type="button"
                  onClick={() => onNavigate('fixed-costs')}
                  className="w-full relative z-10 rounded-t-[24px] rounded-b-[14px] bg-[#f1f4e5] border border-[#dce2cb] text-[#132a0a] px-4 pt-3.5 pb-6 flex items-center justify-between shadow-sm hover:bg-[#eaefe0] transition-all text-left cursor-pointer"
                >
                  <span className="font-sf-bold text-xs uppercase tracking-wider">
                    {tr('Fixed Monthly Cost', 'মাসিক ফিক্সড খরচ')}
                  </span>
                  <span className="font-sf-black text-sm">৳{n(totalFixedCost.toLocaleString())}</span>
                </button>

                {/* Front Main Card: Accounts & MMC (Deep Forest with subtle watermark like screenshot "cillo") */}
                <button
                  type="button"
                  onClick={() => onNavigate('accounts')}
                  className="w-full relative z-20 overflow-hidden rounded-[24px] bg-[#132a0a] text-white p-5 flex flex-col justify-between min-h-[126px] shadow-xl hover:bg-[#19370e] transition-all text-left cursor-pointer border border-[#244816]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-sf-bold text-[#b4f000] uppercase tracking-widest">
                      {tr('Accounts & MMC', 'অ্যাকাউন্টস ও MMC')}
                    </span>
                    <div className="flex -space-x-1.5">
                      <span className="w-4 h-4 rounded-full bg-[#b4f000]" />
                      <span className="w-4 h-4 rounded-full bg-white/80" />
                    </div>
                  </div>
                  <div className="mt-4 flex items-end justify-between relative z-10">
                    <div>
                      <p className="text-[10px] text-white/60 uppercase">
                        {isManager ? tr('Active Members', 'সক্রিয় সদস্য') : tr('Your Statement', 'আপনার হিসাব')}
                      </p>
                      <p className={`font-sf-black text-lg mt-0.5 ${!isManager && myBalance < 0 ? 'text-[#fca5a5]' : 'text-white'}`}>
                        {isManager
                          ? `${n(roommates.length)} ${tr('Flatmates', 'জন ফ্ল্যাটমেট')}`
                          : myBalance > 0
                          ? `+৳${n(myBalance)}`
                          : myBalance < 0
                          ? `-৳${n(Math.abs(myBalance))}`
                          : tr('Settled', 'পরিশোধিত')}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#b4f000] text-[#132a0a] font-sf-black text-[10px] uppercase">
                      <Wallet size={11} />
                      <span>{tr('Open MMC', 'হিসাব দেখুন')}</span>
                    </span>
                  </div>
                  {/* Subtle oversized decorative watermark matching screenshot */}
                  <span className="pointer-events-none select-none absolute -bottom-5 right-3 font-sf-black text-[58px] tracking-tighter text-white/[0.05] leading-none">
                    bachelor
                  </span>
                </button>
              </div>
            </section>

            {/* Recent Grocery & Transactions Feed (matching "Transactions ... See All") */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-sf-bold text-sm text-[#132a0a]">
                  {tr('Transactions', 'সাম্প্রতিক লেনদেন')}
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('expenses')}
                  className="text-[11px] font-sf-bold text-[#4a6239] hover:text-[#132a0a] cursor-pointer"
                >
                  {tr('See All', 'সব দেখুন')}
                </button>
              </div>

              <div className="space-y-2">
                {recentFeed.length === 0 && recentDeposits.length === 0 ? (
                  <div className="rounded-[20px] bg-[#f5f6f2] border border-[#e4e7dc] p-6 text-center text-xs text-[#6d7c5e]">
                    {tr('No transactions logged yet.', 'এখনো কোনো লেনদেন নেই।')}
                  </div>
                ) : (
                  <>
                    {recentFeed.map((exp: any) => {
                      const amt = roundWhole(Number(exp.amount || 0));
                      return (
                        <div
                          key={`exp-${exp.id}`}
                          className="rounded-[18px] bg-[#f5f6f2] border border-[#e7eadf] px-3.5 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-9 w-9 rounded-full bg-[#132a0a] text-[#b4f000] flex items-center justify-center shrink-0">
                              <ReceiptText size={16} />
                            </div>
                            <div className="min-w-0">
                              <p className="font-sf-bold text-xs text-[#132a0a] truncate">
                                {exp.description}
                              </p>
                              <p className="text-[10px] text-[#6d7c5e] truncate">
                                {exp.paidBy} • {exp.category} •{' '}
                                {n(
                                  new Date(exp.date).toLocaleDateString(
                                    lang === 'bn' ? 'bn-BD' : 'en-GB',
                                    { day: '2-digit', month: 'short' }
                                  )
                                )}
                              </p>
                            </div>
                          </div>
                          <span className="font-sf-black text-xs text-[#dc2626] ui-neg-text shrink-0">
                            -৳{n(amt.toLocaleString())}
                          </span>
                        </div>
                      );
                    })}

                    {recentDeposits.slice(0, 2).map((dep: any) => {
                      const amt = roundWhole(Number(dep.amount || 0));
                      return (
                        <div
                          key={`dep-${dep.id}`}
                          className="rounded-[18px] bg-[#f5f6f2] border border-[#e7eadf] px-3.5 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-9 w-9 rounded-full bg-[#b4f000] text-[#132a0a] flex items-center justify-center shrink-0 font-sf-black text-xs">
                              +৳
                            </div>
                            <div className="min-w-0">
                              <p className="font-sf-bold text-xs text-[#132a0a] truncate">
                                {dep.person} ({tr('Deposit', 'জমা')})
                              </p>
                              <p className="text-[10px] text-[#6d7c5e] truncate">
                                {n(
                                  new Date(dep.date).toLocaleDateString(
                                    lang === 'bn' ? 'bn-BD' : 'en-GB',
                                    { day: '2-digit', month: 'short' }
                                  )
                                )}
                              </p>
                            </div>
                          </div>
                          <span className="font-sf-black text-xs text-emerald-700 shrink-0">
                            +৳{n(amt.toLocaleString())}
                          </span>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            </section>

            {/* Quick Hostel Links Footer Pills */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onNavigate('manage-hostel')}
                className="rounded-[16px] bg-[#f5f6f2] hover:bg-[#eaede2] border border-[#e4e7dc] p-3 flex items-center gap-2 text-xs font-sf-bold text-[#132a0a] cursor-pointer"
              >
                <Users size={15} className="text-[#3f5e24]" />
                <span className="truncate">{tr('Flatmates', 'ফ্ল্যাটমেট')}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="rounded-[16px] bg-[#f5f6f2] hover:bg-[#eaede2] border border-[#e4e7dc] p-3 flex items-center gap-2 text-xs font-sf-bold text-[#132a0a] cursor-pointer"
              >
                <ShieldCheck size={15} className="text-[#3f5e24]" />
                <span className="truncate">{tr('UI & Settings', 'সেটিংস ও UI')}</span>
              </button>
            </div>
          </div>
        </div>
      </main>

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
                      className="p-1.5 rounded-full text-[#132a0a] hover:bg-[#e5f2bd] cursor-pointer"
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
                      className="p-1.5 rounded-full text-[#132a0a] hover:bg-[#e5f2bd] cursor-pointer"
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
