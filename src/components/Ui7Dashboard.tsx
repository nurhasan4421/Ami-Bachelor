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
  X,
  Check,
  MoreHorizontal,
  ArrowUpRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/lib/i18n';
import { roundWhole } from '@/lib/monthCalculations';
import {
  DashboardHeader,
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

interface Ui7DashboardProps {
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
 * UI 7 ("Tangerine Mono") Dashboard inspired directly by the Nuvora Bento layout:
 * - Canvas #F2F3F0, Cards #FDFDFD, Pills #F7F7F7, Muted #5C5C5A
 * - Dark cards/buttons #141414 & #38373E -> #1C1C1E
 * - Strong orange accent #F6671E, warm gradient #FC8748 -> #DF5816 -> #CE521E,
 *   peach #F6BB9D, track #F3DDCE, selected row tint #FFF2F0.
 */
export function Ui7Dashboard({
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
}: Ui7DashboardProps) {
  const { tr, n, lang } = useLanguage();
  const isManager = mode === 'admin';
  const [hideAmount, setHideAmount] = useState(false);
  const [donutMode, setDonutMode] = useState<'today' | 'month'>('today');
  const [tableTab, setTableTab] = useState<'all' | 'flatmates' | 'grocery' | 'deposits'>('all');
  const [selectedTableIds, setSelectedTableIds] = useState<string[]>([]);
  const [isLogOpen, setIsLogOpen] = useState(false);
  const [requestedLogTab, setRequestedLogTab] = useState<{ tab: 'expense' | 'meal'; seq: number }>({
    tab: 'expense',
    seq: 0,
  });
  const [showManageEntriesModal, setShowManageEntriesModal] = useState(false);
  const [editingMealType, setEditingMealType] = useState<'breakfast' | 'lunch' | 'dinner' | null>(null);
  const [mealMenuInput, setMealMenuInput] = useState('');

  useEffect(() => {
    if (prefillExpense?.seq) {
      setIsLogOpen(true);
      setRequestedLogTab({ tab: 'expense', seq: prefillExpense.seq });
      setTimeout(() => {
        document.getElementById('ui7-log-entry')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 140);
    }
  }, [prefillExpense?.seq]);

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

  const heroPrimaryAmount = isManager ? groupFundBalance : myBalance;
  const isHeroDue = heroPrimaryAmount < 0;

  // Availability & Readiness
  const totalIn = availability.filter((a) => a.status === 'in').length;
  const totalOut = availability.filter((a) => a.status === 'out').length;
  const memberTotalCount = Math.max(1, roommates.length || availability.length || 1);
  const inPct = Math.round((totalIn / memberTotalCount) * 100);
  const myAvailRecord = availability.find(
    (a) => a.user_id === currentUserId || a.name.toLowerCase() === registeredName.toLowerCase()
  );
  const myCurrentStatus = myAvailRecord?.status || 'in';
  const cutoffPassed = !isManager && isPastCutoffTime(mealCutoffTime);

  const canUseForm = isManager || (allowMemberExpenseForm && Boolean(onSubmitMemberTransaction) && Boolean(registeredName));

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

  // Donut breakdown values
  const groceryTotal = allTransactionItems.filter((x) => x.category === 'Grocery').reduce((s, x) => s + x.amount, 0);
  const depositsTotal = allTransactionItems.filter((x) => x.recordType === 'deposit').reduce((s, x) => s + x.amount, 0);
  const donutCenterVal = donutMode === 'today' ? `${n(inPct)}%` : `৳${n(roundWhole(totalMealCost))}`;
  const donutCenterSub = donutMode === 'today' ? tr('in today', 'আজ চালু') : tr('meal cost', 'মিল খরচ');

  // Top 5 member bars for Card 1 ("By department" histogram style)
  const mealBarMembers = (calculations?.mealStats || [])
    .slice(0, 5)
    .map((m: any) => ({ name: String(m.person || ''), meals: roundWhole(Number(m.meals || 0)) }));
  const maxBarMeals = Math.max(1, ...mealBarMembers.map((m: any) => m.meals));

  // Build 7-day calendar strip centered around today for Orange Bento Card 3
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + (i - 3));
    return {
      dayNum: d.getDate(),
      dayShort: d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', { weekday: 'narrow' }),
      isToday: i === 3,
    };
  });

  // Filtered Table Rows
  const tableRows = (() => {
    if (tableTab === 'flatmates') {
      return (calculations?.indAccounts || []).map((acc: any) => {
        const bill = acc.expenses
          ? roundWhole((Object.values(acc.expenses).reduce((a: number, b: any) => a + (Number(b) || 0), 0) as number) + (Number(acc.manualAdjustment) || 0))
          : roundWhole(acc.totalBill || 0);
        const paid = roundWhole(acc.paid || 0);
        const bal = paid - bill;
        const av = availability.find((a) => a.name.toLowerCase() === String(acc.name).toLowerCase());
        return {
          id: `mem-${acc.name}`,
          primary: acc.name,
          sub: `${tr('Paid', 'জমা')} ৳${n(paid)} • ${tr('Bill', 'বিল')} ৳${n(bill)}`,
          col2: tr('Member', 'সদস্য'),
          col3: av?.status === 'out' ? tr('OUT', 'বন্ধ') : tr('IN', 'চালু'),
          isPeachPill: bal < 0,
          amountStr: bal < 0 ? `-৳${n(Math.abs(bal))}` : `+৳${n(bal)}`,
          isNeg: bal < 0,
          dateStr: monthName || tr('Active', 'চলতি'),
        };
      });
    }
    const filtered = allTransactionItems.filter((item) => {
      if (tableTab === 'grocery') return item.category === 'Grocery';
      if (tableTab === 'deposits') return item.recordType === 'deposit' || item.category === 'Meal' || item.category === 'Account';
      return true;
    });
    return filtered.slice(0, 8).map((item) => ({
      id: item.id,
      primary: item.title === 'Food Fund Deposit' ? tr('Food Fund Deposit', 'মিল ফান্ড জমা') : item.title,
      sub: `${item.person} • ${item.dateFormatted}`,
      col2: item.person,
      col3: item.category,
      isPeachPill: item.recordType !== 'deposit',
      amountStr: `${item.recordType === 'deposit' ? '+' : '-'}৳${n(item.amount.toLocaleString())}`,
      isNeg: item.recordType !== 'deposit',
      dateStr: item.dateFormatted,
    }));
  })();

  const toggleTableSelect = (id: string) => {
    setSelectedTableIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const openLogTab = (tab: 'expense' | 'meal') => {
    setIsLogOpen(true);
    setRequestedLogTab((prev) => ({ tab, seq: prev.seq + 1 }));
    setTimeout(() => {
      document.getElementById('ui7-log-entry')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
  };

  // Segmented readiness ticks (20 slots just like Nuvora "Onboarding readiness")
  const totalSlots = 20;
  const filledSlots = Math.round((inPct / 100) * totalSlots);

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-[#F2F3F0] text-[#141414] pb-[108px]">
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

      <main className="mx-auto w-[calc(100%-28px)] max-w-[1140px] pt-2 space-y-4">
        {/* NUVORA HEADER STRIP: Directory Headline + Filter/Action Pills */}
        <section className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="min-w-0">
            <h1 className="font-sf-black text-xl sm:text-2xl tracking-tight text-[#141414] flex items-center gap-2">
              <span className="truncate">{hostelName}</span>
              <span className="inline-block h-2 w-2 rounded-full bg-[#F6671E] shrink-0" />
            </h1>
            <p className="text-[11px] font-sf-medium text-[#5C5C5A]">
              {n(roommates.length)} {tr('members', 'সদস্য')} • {monthName || tr('Current Month', 'চলতি মাস')} • {tr('Rate:', 'রেট:')} ৳{n(costPerMeal)}
            </p>
          </div>

          <div className="w-full sm:w-auto overflow-x-auto no-scrollbar pb-0.5">
            <div
              className="grid grid-flow-col gap-2 w-max min-w-full sm:min-w-0"
              style={{ gridAutoColumns: 'minmax(auto, 1fr)' }}
            >
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="ui7-card w-full h-[38px] px-3.5 rounded-full bg-[#FDFDFD] hover:bg-[#FFF2F0] text-[#141414] font-sf-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <ShoppingBag size={13} className="text-[#F6671E] shrink-0" />
                <span>{tr("Today's Grocery", 'আজকের বাজার')}</span>
              </button>

              <button
                type="button"
                onClick={() => (canUseForm ? openLogTab('meal') : onNavigate('meals'))}
                className="ui7-card w-full h-[38px] px-3.5 rounded-full bg-[#FDFDFD] hover:bg-[#FFF2F0] text-[#141414] font-sf-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <Utensils size={13} className="text-[#F6671E] shrink-0" />
                <span>{tr('Meal Entry', 'মিল যোগ')}</span>
              </button>

              <button
                type="button"
                onClick={() => (canUseForm ? openLogTab('expense') : onNavigate('accounts'))}
                className="w-full h-[38px] px-3.5 rounded-full bg-[#141414] hover:bg-[#38373E] text-[#FDFDFD] font-sf-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-97 cursor-pointer whitespace-nowrap"
              >
                <Plus size={14} className="text-[#FC8748] shrink-0" />
                <span>{canUseForm ? tr('Expense/Depo', 'খরচ/জমা') : tr('Accounts', 'হিসাব')}</span>
              </button>
            </div>
          </div>
        </section>

        {/* ROW 1: NUVORA 3-COLUMN BENTO TRIO */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Card 1 (Dark Gradient #38373E -> #1C1C1E -> #141414): Net Fund + Member Bar Histogram */}
          <div className="lg:col-span-5 ui7-dark-card rounded-[24px] p-5 flex flex-col justify-between min-h-[218px] shadow-md">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-sf-bold text-xs text-[#FDFDFD]">{tr('Meal Fund & Volume', 'মিল ফান্ড ও বিবরণ')}</p>
                <div className="flex items-center gap-4 mt-2 text-[10px]">
                  <div>
                    <span className="text-[#CBCBCB] block">{tr('Deposited', 'জমা')}</span>
                    <span className="font-sf-bold text-xs text-[#FDFDFD]">+৳{n((isManager ? totalMealDeposited : myTotalPaid).toLocaleString())}</span>
                  </div>
                  <div>
                    <span className="text-[#CBCBCB] block">{tr('Meals', 'মিল')}</span>
                    <span className="font-sf-bold text-xs text-[#F6BB9D]">{n(isManager ? totalMeals : myMeals)}</span>
                  </div>
                  <div>
                    <span className="text-[#CBCBCB] block">{tr('Rate', 'রেট')}</span>
                    <span className="font-sf-bold text-xs text-[#FDFDFD]">৳{n(costPerMeal)}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHideAmount((v) => !v)}
                className="px-2.5 py-1 rounded-full bg-[#38373E] border border-[#5C5C5A]/40 text-[#FDFDFD] text-[10px] font-sf-bold flex items-center gap-1 cursor-pointer"
              >
                {hideAmount ? <EyeOff size={11} /> : <Eye size={11} />}
                <span>{monthName || tr('Live', 'লাইভ')}</span>
              </button>
            </div>

            <div className="flex items-end justify-between gap-3 pt-4">
              <div>
                <p className="text-[9px] uppercase tracking-widest text-[#CBCBCB] font-sf-bold">
                  {isManager ? tr('Meal Balance', 'মিল ব্যালেন্স') : tr('My Balance', 'আমার ব্যালেন্স')}
                </p>
                <p className={`font-mono font-black text-3xl sm:text-[34px] tracking-tight tabular-nums leading-none mt-1 ${isHeroDue ? 'text-[#FC8748]' : 'text-[#FDFDFD]'}`}>
                  {hideAmount
                    ? '৳••••'
                    : heroPrimaryAmount > 0
                    ? `+৳${n(heroPrimaryAmount)}`
                    : heroPrimaryAmount < 0
                    ? `-৳${n(Math.abs(heroPrimaryAmount))}`
                    : `৳${n(0)}`}
                </p>
              </div>

              {/* Nuvora Vertical White + Muted Gray Histogram */}
              <div className="flex items-end gap-1.5 h-[76px]">
                {(mealBarMembers.length > 0 ? mealBarMembers : [
                  { name: tr('Nur', 'নূর'), meals: 38 },
                  { name: tr('Anas', 'আনাস'), meals: 26 },
                  { name: tr('Didar', 'দিদার'), meals: 22 },
                ]).map((m: any, idx: number) => {
                  const hPct = Math.max(20, Math.round((m.meals / maxBarMeals) * 62));
                  const isTop = idx === 0;
                  return (
                    <div key={m.name} className="flex flex-col items-center gap-1">
                      <div
                        style={{ height: `${hPct}px` }}
                        className={`w-6 rounded-t-[6px] rounded-b-[2px] transition-all ${
                          isTop
                            ? 'bg-[#FDFDFD] shadow-sm'
                            : idx === 1
                            ? 'bg-[#848480]'
                            : 'bg-[#5C5C5A]'
                        }`}
                        title={`${m.name}: ${n(m.meals)}`}
                      />
                      <span className="text-[8px] text-[#CBCBCB] truncate max-w-[26px]">{m.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Card 2 (White #FDFDFD): Nuvora "Status mix" Donut Card */}
          <div className="lg:col-span-4 ui7-card rounded-[24px] p-5 flex flex-col justify-between min-h-[218px]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-sf-bold text-sm text-[#141414]">{tr('Status Mix', 'অবস্থার অনুপাত')}</h3>
              <div className="inline-flex p-0.5 rounded-full bg-[#F7F7F7] ui7-pill">
                <button
                  type="button"
                  onClick={() => setDonutMode('today')}
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-sf-bold cursor-pointer ${
                    donutMode === 'today' ? 'bg-[#FDFDFD] text-[#141414] shadow-2xs' : 'text-[#5C5C5A]'
                  }`}
                >
                  {tr('Today', 'আজ')}
                </button>
                <button
                  type="button"
                  onClick={() => setDonutMode('month')}
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-sf-bold cursor-pointer ${
                    donutMode === 'month' ? 'bg-[#FDFDFD] text-[#141414] shadow-2xs' : 'text-[#5C5C5A]'
                  }`}
                >
                  {tr('Month', 'মাস')}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 my-2">
              {/* SVG Multi-Segment Donut */}
              <div className="relative w-[108px] h-[108px] shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle cx="50" cy="50" r="38" fill="none" stroke="#CBCBCB" strokeWidth="11" />
                  <circle cx="50" cy="50" r="38" fill="none" stroke="#F6BB9D" strokeWidth="11" strokeDasharray="70 240" strokeDashoffset="-15" />
                  <circle cx="50" cy="50" r="38" fill="none" stroke="#F6671E" strokeWidth="11" strokeDasharray="55 240" strokeDashoffset="-85" />
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="#141414"
                    strokeWidth="11"
                    strokeDasharray={`${Math.max(40, Math.round((inPct / 100) * 140))} 240`}
                    strokeDashoffset="-140"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-sf-black text-lg text-[#141414] leading-none tabular-nums">{donutCenterVal}</span>
                  <span className="text-[9px] text-[#5C5C5A] mt-0.5">{donutCenterSub}</span>
                </div>
              </div>

              {/* Clean Legend */}
              <div className="flex-1 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[#5C5C5A]">
                    <span className="w-1 h-2.5 rounded-full bg-[#141414]" />
                    {tr('Meals IN', 'চালু (IN)')}
                  </span>
                  <span className="font-sf-bold text-[#141414] tabular-nums">{n(totalIn)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[#5C5C5A]">
                    <span className="w-1 h-2.5 rounded-full bg-[#F6671E]" />
                    {tr('Grocery', 'বাজার')}
                  </span>
                  <span className="font-sf-bold text-[#141414] tabular-nums">৳{n(roundWhole(groceryTotal))}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[#5C5C5A]">
                    <span className="w-1 h-2.5 rounded-full bg-[#F6BB9D]" />
                    {tr('Fixed Bills', 'ফিক্সড বিল')}
                  </span>
                  <span className="font-sf-bold text-[#141414] tabular-nums">৳{n(totalFixedCosts)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[#5C5C5A]">
                    <span className="w-1 h-2.5 rounded-full bg-[#CBCBCB]" />
                    {tr('Meals OUT', 'বন্ধ (OUT)')}
                  </span>
                  <span className="font-sf-bold text-[#141414] tabular-nums">{n(totalOut)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#E5E5E0] text-[10px]">
              <span className="text-[#5C5C5A] truncate">{tr('Deposits collected:', 'মোট জমা:')} ৳{n(roundWhole(depositsTotal))}</span>
              <button
                type="button"
                onClick={() => onNavigate('accounts')}
                className="font-sf-bold text-[#141414] hover:underline cursor-pointer shrink-0"
              >
                {tr('Details →', 'বিস্তারিত →')}
              </button>
            </div>
          </div>

          {/* Card 3 (Warm Orange Gradient #FC8748 -> #DF5816 -> #CE521E): Weekly Strip + Quick CTA */}
          <div className="lg:col-span-3 ui7-orange-card rounded-[24px] p-5 flex flex-col justify-between min-h-[218px] shadow-md relative overflow-hidden">
            <div className="flex items-center justify-between gap-2 relative z-10">
              <span className="font-sf-bold text-xs text-[#141414]">{tr('Weekly Pulse', 'সাপ্তাহিক চিত্র')}</span>
              <span className="px-2 py-0.5 rounded-full bg-[#FFF2F0] text-[#141414] text-[9px] font-sf-bold">
                {monthName || tr('This Week', 'এই সপ্তাহ')}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 my-2 relative z-10">
              <div>
                <p className="font-sf-black text-base text-[#141414] leading-tight truncate">{registeredName}</p>
                <p className="text-[11px] font-sf-bold text-[#141414]/80">
                  {myCurrentStatus === 'in' ? tr('Meals Active Today', 'আজ মিল চালু আছে') : tr('Meals Paused (OUT)', 'আজ মিল বন্ধ (OUT)')}
                </p>
              </div>
              <span className="font-sf-black text-2xl text-[#141414] leading-none tabular-nums">
                {n(isManager ? totalMeals : myMeals)}
              </span>
            </div>

            {/* 7-Day Strip (Today Highlighted in #FDFDFD white vertical capsule with #141414 text) */}
            <div className="grid grid-cols-7 gap-1 items-center my-1 relative z-10">
              {weekDays.map((d, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-center ${
                    d.isToday
                      ? 'bg-[#FDFDFD] text-[#141414] shadow-sm font-sf-black'
                      : 'text-[#141414]/80 font-sf-semibold'
                  }`}
                >
                  <span className="text-[8px] uppercase">{d.dayShort}</span>
                  <span className="text-[11px] mt-0.5">{n(d.dayNum)}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 relative z-10">
              <span className="text-[10px] font-sf-bold text-[#141414] truncate">
                {tr('Fixed:', 'বিল:')} ৳{n(totalFixedCosts)}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="px-3 py-1 rounded-full bg-[#FDFDFD] hover:bg-[#FFF2F0] text-[#141414] font-sf-bold text-[10px] shadow-xs cursor-pointer shrink-0"
              >
                {tr('Bazar List', 'বাজার')}
              </button>
            </div>
          </div>
        </section>

        {/* Optional Collapsible Inline Logger Drawer */}
        {canUseForm && isLogOpen && (
          <section id="ui7-log-entry" className="ui7-card rounded-[24px] overflow-hidden shadow-sm">
            <div className="px-4 py-2.5 border-b border-[#E5E5E0] flex items-center justify-between bg-[#F7F7F7]">
              <span className="font-sf-bold text-xs text-[#141414]">
                {isManager ? tr('Quick Log Entry', 'দ্রুত হিসাব যোগ') : tr('Submit Entry for Manager Approval', 'অনুমোদনের জন্য হিসাব পাঠান')}
              </span>
              <div className="flex items-center gap-3">
                {isManager && (
                  <button
                    type="button"
                    onClick={() => setShowManageEntriesModal(true)}
                    className="text-[11px] font-sf-bold text-[#CE521E] hover:underline cursor-pointer"
                  >
                    {tr('Manage / Delete', 'সম্পাদনা / মুছুন')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsLogOpen(false)}
                  className="p-1 text-[#5C5C5A] hover:text-[#141414] cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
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
          </section>
        )}

        {/* ROW 2: NUVORA MONOCHROME TABLE + FLOATING BLACK BATCH BAR + #FFF2F0 SELECTED TINT */}
        <section className="ui7-card rounded-[24px] p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="font-sf-bold text-sm text-[#141414]">{tr('Ledger & Flatmates', 'লেনদেন ও সদস্য তালিকা')}</h2>
              <span className="text-xs font-sf-medium text-[#5C5C5A]">{n(tableRows.length)}</span>
            </div>

            {/* Nuvora Floating Black Selection Pill when rows checked */}
            {selectedTableIds.length > 0 && (
              <div className="flex items-center gap-2 rounded-full bg-[#141414] text-[#FDFDFD] px-3 py-1 text-[11px] font-sf-bold shadow-md">
                <span className="px-1.5 py-0.5 rounded-full bg-[#F6671E] text-[#141414] text-[10px] font-sf-black">
                  {n(selectedTableIds.length)}
                </span>
                <span>{tr('selected', 'চিহ্নিত')}</span>
                <button
                  type="button"
                  onClick={() => onNavigate(tableTab === 'flatmates' ? 'accounts' : 'expenses')}
                  className="px-2 py-0.5 rounded-full bg-[#38373E] hover:bg-[#5C5C5A] text-[10px] cursor-pointer"
                >
                  {tr('Open View', 'বিস্তারিত')}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTableIds([])}
                  className="text-[#CBCBCB] hover:text-white cursor-pointer"
                >
                  <X size={13} />
                </button>
              </div>
            )}

            {/* Segmented Filter Chips */}
            <div className="inline-flex rounded-full bg-[#F7F7F7] ui7-pill p-0.5">
              {(
                [
                  { id: 'all', label: tr('All', 'সব') },
                  { id: 'flatmates', label: tr('Members', 'সদস্য') },
                  { id: 'grocery', label: tr('Grocery', 'বাজার') },
                  { id: 'deposits', label: tr('Deposits', 'জমা') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => { setTableTab(tab.id); setSelectedTableIds([]); }}
                  className={`px-3 py-1 rounded-full text-[10px] font-sf-bold transition-all cursor-pointer ${
                    tableTab === tab.id ? 'bg-[#FDFDFD] text-[#141414] shadow-2xs' : 'text-[#5C5C5A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Crisp Hairline Table Rows */}
          <div className="divide-y divide-[#E5E5E0] border-t border-[#E5E5E0]">
            {tableRows.length > 0 ? (
              tableRows.map((row: any) => {
                const isSelected = selectedTableIds.includes(row.id);
                return (
                  <div
                    key={row.id}
                    onClick={() => toggleTableSelect(row.id)}
                    className={`flex items-center justify-between gap-3 py-2.5 px-2 rounded-xl transition-colors cursor-pointer ${
                      isSelected ? 'ui7-selected-tint bg-[#FFF2F0]' : 'hover:bg-[#F7F7F7]/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span
                        className={`h-4 w-4 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[#141414] border-[#141414] text-[#FDFDFD]'
                            : 'border-[#CBCBCB] bg-transparent'
                        }`}
                      >
                        {isSelected && <Check size={10} strokeWidth={3} />}
                      </span>
                      <div className="h-8 w-8 rounded-full bg-[#141414] text-[#FDFDFD] font-sf-bold text-xs flex items-center justify-center shrink-0">
                        {String(row.primary || 'A').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-sf-bold text-xs text-[#141414] truncate">{row.primary}</p>
                        <p className="text-[10px] text-[#5C5C5A] truncate">{row.sub}</p>
                      </div>
                    </div>

                    <div className="hidden sm:block text-[11px] font-sf-medium text-[#5C5C5A] shrink-0">
                      {row.col2}
                    </div>

                    {/* Status Pill (#F7F7F7 default, #FFF2F0 peach tint with #CE521E text) */}
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-sf-bold shrink-0 ${
                        row.isPeachPill
                          ? 'bg-[#FFF2F0] text-[#CE521E]'
                          : 'bg-[#F7F7F7] ui7-pill text-[#5C5C5A]'
                      }`}
                    >
                      {row.col3}
                    </span>

                    <span className={`font-mono font-bold text-xs tabular-nums shrink-0 ${row.isNeg ? 'text-[#CE521E]' : 'text-[#141414]'}`}>
                      {row.amountStr}
                    </span>
                  </div>
                );
              })
            ) : (
              <p className="py-8 text-center text-xs text-[#5C5C5A]">{tr('No records yet.', 'কোনো রেকর্ড পাওয়া যায়নি।')}</p>
            )}
          </div>
        </section>

        {/* ROW 3: NUVORA BOTTOM 3-COLUMN BENTO TRIO */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Card 1 ("Reporting line" style): Daily Menu Connector Tree + 4 KPI Tiles */}
          <div className="lg:col-span-4 ui7-card rounded-[24px] p-5 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-sf-bold text-sm text-[#141414]">{tr('Daily Menu Tree', 'আজকের খাবারের তালিকা')}</h3>
              {isManager && <span className="text-[10px] text-[#5C5C5A]">{tr('Tap to edit', 'ট্যাপ করে বদলান')}</span>}
            </div>

            <div className="flex flex-col items-center space-y-2.5">
              <div className="px-4 py-1.5 rounded-full bg-[#141414] text-[#FDFDFD] text-[11px] font-sf-bold">
                {tr('Meals To Cook', 'খাবারের মেনু')}
              </div>
              <div className="h-3 w-px bg-[#CBCBCB]" />
              <div className="w-full grid grid-cols-3 gap-2 pt-1 border-t border-[#CBCBCB]">
                {[
                  { type: 'breakfast' as const, label: tr('Breakfast', 'সকাল'), val: mealSchedule.breakfast && mealSchedule.breakfast !== '0' ? mealSchedule.breakfast : tr('Roti + Dal', 'রুটি + ডাল') },
                  { type: 'lunch' as const, label: tr('Lunch', 'দুপুর'), val: mealSchedule.lunch && mealSchedule.lunch !== '0' ? mealSchedule.lunch : tr('Rice + Fish', 'ভাত + মাছ') },
                  { type: 'dinner' as const, label: tr('Dinner', 'রাত'), val: mealSchedule.dinner && mealSchedule.dinner !== '0' ? mealSchedule.dinner : tr('Rice + Chicken', 'ভাত + মুরগি') },
                ].map((m) => (
                  <button
                    key={m.label}
                    type="button"
                    disabled={!isManager || !onUpdateMealMenu}
                    onClick={() => {
                      if (!isManager || !onUpdateMealMenu) return;
                      setEditingMealType(m.type);
                      setMealMenuInput(m.val);
                    }}
                    className="ui7-pill rounded-xl bg-[#F7F7F7] p-2 text-center cursor-pointer"
                  >
                    <span className="block text-[9px] text-[#5C5C5A]">{m.label}</span>
                    <span className="block truncate text-[10px] font-sf-bold text-[#141414] mt-0.5">{m.val}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-[#E5E5E0] text-center">
              <div className="ui7-pill rounded-lg bg-[#F7F7F7] py-1.5 px-1">
                <span className="block text-[8px] text-[#5C5C5A]">{tr('Total IN', 'মোট চালু')}</span>
                <span className="font-sf-bold text-xs text-[#141414]">{n(totalIn)}</span>
              </div>
              <div className="ui7-pill rounded-lg bg-[#F7F7F7] py-1.5 px-1">
                <span className="block text-[8px] text-[#5C5C5A]">{tr('OUT', 'বন্ধ')}</span>
                <span className="font-sf-bold text-xs text-[#5C5C5A]">{n(totalOut)}</span>
              </div>
              <div className="ui7-pill rounded-lg bg-[#F7F7F7] py-1.5 px-1">
                <span className="block text-[8px] text-[#5C5C5A]">{tr('Rate', 'রেট')}</span>
                <span className="font-sf-bold text-xs text-[#141414]">৳{n(costPerMeal)}</span>
              </div>
              <div className="ui7-pill rounded-lg bg-[#F7F7F7] py-1.5 px-1">
                <span className="block text-[8px] text-[#5C5C5A]">{tr('Share', 'অংশ')}</span>
                <span className="font-sf-bold text-xs text-[#CE521E]">{n(inPct)}%</span>
              </div>
            </div>
          </div>

          {/* Card 2 ("Joining this month" Dark Card): 1-Tap Availability + Segmented Orange Readiness Track */}
          <div className="lg:col-span-4 ui7-dark-card rounded-[24px] p-5 flex flex-col justify-between space-y-3 shadow-md">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-sf-bold text-sm text-[#FDFDFD]">{tr('Member Check-in', 'মিল উপস্থিতি')}</h3>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={cutoffPassed}
                  onClick={() => onToggleAvailability?.('in')}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-sf-bold cursor-pointer ${
                    myCurrentStatus === 'in'
                      ? 'bg-[#FC8748] text-[#141414]'
                      : 'bg-[#38373E] text-[#FDFDFD]'
                  }`}
                >
                  {tr('IN', 'চালু')}
                </button>
                <button
                  type="button"
                  disabled={cutoffPassed}
                  onClick={() => onToggleAvailability?.('out')}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-sf-bold cursor-pointer ${
                    myCurrentStatus === 'out'
                      ? 'bg-[#FDFDFD] text-[#141414]'
                      : 'bg-[#38373E] text-[#CBCBCB]'
                  }`}
                >
                  {tr('OUT', 'বন্ধ')}
                </button>
              </div>
            </div>

            <div className="space-y-2 max-h-[128px] overflow-y-auto pr-1">
              {roommates.slice(0, 4).map((name) => {
                const rec = availability.find((a) => a.name.toLowerCase() === name.toLowerCase());
                const st = rec?.status || 'in';
                return (
                  <div key={name} className="flex items-center justify-between py-1 border-b border-white/10 last:border-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-6 w-6 rounded-md bg-[#38373E] text-[#FC8748] text-[9px] font-sf-bold flex items-center justify-center shrink-0">
                        {name.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="text-xs font-sf-medium text-[#FDFDFD] truncate capitalize">{name}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-sf-bold ${
                      st === 'in' ? 'bg-[#38373E] text-[#F6BB9D]' : 'bg-white/5 text-[#848480]'
                    }`}>
                      {st === 'in' ? tr('Meal ON', 'চালু') : tr('OUT', 'বন্ধ')}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Segmented Orange Dotted Readiness Track */}
            <div className="pt-2 space-y-1.5 border-t border-white/10">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-[#CBCBCB]">{tr('Meal readiness', 'মিল প্রস্তুতি')}</span>
                <span className="font-sf-bold text-[#FDFDFD]">{n(totalIn)} / {n(memberTotalCount)} {tr('ready', 'চালু')}</span>
              </div>
              <div
                className="grid gap-[3px]"
                style={{ gridTemplateColumns: 'repeat(20, minmax(0, 1fr))' }}
              >
                {Array.from({ length: totalSlots }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2 rounded-[2px] ${
                      idx < filledSlots
                        ? idx > filledSlots - 4
                          ? 'bg-[#F6BB9D]'
                          : 'bg-[#F6671E]'
                        : 'bg-[#38373E]'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Card 3 ("Skills coverage" White Card): Fixed Cost Bars + Target Dashed Marker + Action Footer */}
          <div className="lg:col-span-4 ui7-card rounded-[24px] p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-sf-bold text-sm text-[#141414]">{tr('Fixed & Cost Share', 'ফিক্সড খরচ ও ভাগ')}</h3>
              <span className="text-[10px] text-[#5C5C5A]">{tr('Target 70%', 'লক্ষ্য ৭০%')}</span>
            </div>

            <div className="space-y-2.5">
              {(fixedCosts.length > 0 ? fixedCosts.slice(0, 4) : [
                { category: tr('Chef', 'শেফ'), amount: 0 },
                { category: tr('Rent', 'ভাড়া'), amount: 0 },
              ]).map((fc, idx) => {
                const amt = roundWhole(Number(fc.amount || 0));
                const maxFc = Math.max(1, ...fixedCosts.map((f) => Number(f.amount || 0)), amt);
                const pct = Math.max(12, Math.round((amt / maxFc) * 100));
                const isOrangeBar = idx === 0;
                return (
                  <div key={fc.category + idx} className="flex items-center gap-2 text-[11px]">
                    <span className="w-16 truncate text-[#5C5C5A] font-sf-medium">{fc.category}</span>
                    <div className={`flex-1 h-2.5 rounded-full overflow-hidden relative ${isOrangeBar ? 'bg-[#F3DDCE]' : 'bg-[#F2F3F0]'}`}>
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full ${
                          isOrangeBar
                            ? 'bg-gradient-to-r from-[#FC8748] to-[#F6671E]'
                            : idx === 1
                            ? 'bg-[#141414]'
                            : 'bg-[#848480]'
                        }`}
                      />
                    </div>
                    <span className="w-12 text-right font-mono font-bold text-[10px] text-[#141414] shrink-0">
                      ৳{n(amt)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5E5E0]">
              <div className="min-w-0">
                <p className="text-[11px] font-sf-bold text-[#141414] truncate">
                  {tr('Fixed due:', 'বাকি বিল:')} ৳{n(fixedDueToPay.toLocaleString())}
                </p>
                <p className="text-[9px] text-[#5C5C5A] truncate">
                  {tr('Collected:', 'সংগৃহীত:')} ৳{n(fixedCollected.toLocaleString())}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('fixed-costs')}
                className="px-3.5 py-1.5 rounded-full bg-[#141414] hover:bg-[#38373E] text-[#FDFDFD] text-[10px] font-sf-bold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>{tr('View plan', 'সব দেখুন')}</span>
                <ArrowUpRight size={11} className="text-[#FC8748]" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Edit Meal Menu Modal (Manager) */}
      {isManager && editingMealType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs" onClick={() => setEditingMealType(null)}>
          <div onClick={(e) => e.stopPropagation()} className="ui7-card w-full max-w-sm rounded-[24px] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-sf-bold text-base uppercase">{tr('Update Meal Menu', 'খাবারের মেনু হালনাগাদ')}</h3>
              <button type="button" onClick={() => setEditingMealType(null)} className="p-1 text-[#5C5C5A] cursor-pointer"><X size={18} /></button>
            </div>
            <input
              type="text"
              autoFocus
              value={mealMenuInput}
              onChange={(e) => setMealMenuInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#F7F7F7] border border-[#E5E5E0] text-sm font-sf-medium outline-none"
            />
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditingMealType(null)} className="ui7-pill flex-1 py-2.5 rounded-xl font-sf-semibold text-xs cursor-pointer">
                {tr('Cancel', 'বাতিল')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateMealMenu?.(editingMealType, mealMenuInput);
                  setEditingMealType(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#141414] text-[#FDFDFD] font-sf-bold text-xs cursor-pointer"
              >
                {tr('Save', 'সংরক্ষণ')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage / Delete Recent Entries Modal */}
      {isManager && showManageEntriesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs" onClick={() => setShowManageEntriesModal(false)}>
          <div onClick={(e) => e.stopPropagation()} className="ui7-card w-full max-w-md rounded-[24px] shadow-2xl overflow-hidden max-h-[82dvh] flex flex-col">
            <div className="px-5 py-4 bg-[#141414] text-[#FDFDFD] flex items-center justify-between">
              <span className="font-sf-bold text-sm">{tr('Manage Recent Entries', 'সাম্প্রতিক এন্ট্রি পরিচালনা')}</span>
              <button type="button" onClick={() => setShowManageEntriesModal(false)} className="text-xs font-sf-bold text-[#FC8748] cursor-pointer">{tr('Done', 'সম্পন্ন')}</button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2">
              {expensesList.slice(0, 15).map((exp: any) => (
                <div key={exp.id} className="ui7-pill flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#E5E5E0]">
                  <div className="min-w-0">
                    <p className="font-sf-bold text-xs truncate">{exp.description}</p>
                    <p className="text-[10px] text-[#5C5C5A]">{exp.paidBy} • ৳{n(roundWhole(Number(exp.amount || 0)))}</p>
                  </div>
                  {onDeleteExpense && (
                    <button type="button" onClick={() => onDeleteExpense(exp.id)} className="p-1.5 rounded-full text-[#CE521E] hover:bg-[#FFF2F0] cursor-pointer">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
              {foodDeposits.slice(0, 10).map((dep: any) => (
                <div key={`del-dep-${dep.id}`} className="ui7-pill flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#E5E5E0]">
                  <div className="min-w-0">
                    <p className="font-sf-bold text-xs truncate">{dep.person} ({tr('Deposit', 'জমা')})</p>
                    <p className="text-[10px] text-[#141414] font-sf-bold">+৳{n(roundWhole(Number(dep.amount || 0)))}</p>
                  </div>
                  {onDeleteDeposit && (
                    <button type="button" onClick={() => onDeleteDeposit(dep.id)} className="p-1.5 rounded-full text-[#CE521E] hover:bg-[#FFF2F0] cursor-pointer">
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
