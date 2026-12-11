import React, { useState, useEffect } from 'react';
import {
  DashboardHeader,
  Icon,
  InfoCard,
  SectionTitle,
  SheetCard,
  type DashboardView,
  type PendingJoinRequest,
} from '@/components/DashboardShared';
import {
  ChevronDown,
  Calendar as CalendarIcon,
  Check,
  Plus,
  Trash2,
  X,
  Edit2,
  Users,
  Send,
  Eye,
  TrendingUp,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { BazarDutyStrip } from '@/components/BazarDutySection';
import {
  getLocalDateStr,
  type BazarRotationConfig,
  type PendingTransaction,
  type HostelNoticeItem,
} from '@/lib/hostelFeatures';

interface AdminPageProps {
  onNavigate: (view: DashboardView) => void;
  activeView?: DashboardView;
  onToggleRole?: () => void;
  registeredName?: string;
  registeredUsername?: string;
  hostelName?: string;
  roommates?: string[];
  calculations?: any;
  mealSchedule?: { breakfast: string; lunch: string; dinner: string };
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
  onUpdateMealMenu?: (type: 'breakfast' | 'lunch' | 'dinner', value: string) => void;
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
  hostelNotices?: HostelNoticeItem[];
  bazarRotation?: BazarRotationConfig | null;
  onSaveBazarRotation?: (cfg: BazarRotationConfig) => Promise<void>;
  onAddGuestMeal?: (date: string, person: string, count: number) => void;
  onAutoFillTodayMeals?: () => void;
  defaultDailyWeight?: number;
}

export default function AdminPage({
  onNavigate,
  activeView = 'dashboard',
  onToggleRole,
  registeredName = 'NUR H.',
  registeredUsername = '',
  hostelName = 'AREA 51',
  roommates = [],
  calculations,
  mealSchedule = { breakfast: '0', lunch: '0', dinner: '0' },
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
  onUpdateMealMenu,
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
  hostelNotices = [],
  bazarRotation,
  onSaveBazarRotation,
  onAddGuestMeal,
  onAutoFillTodayMeals,
  defaultDailyWeight = 3,
}: AdminPageProps) {
  const { tr, n, lang } = useLanguage();
  const todayStr = getLocalDateStr();

  // Notice Bar State
  const [notificationText, setNotificationText] = useState('');
  const [sentNotice, setSentNotice] = useState(false);

  // Recent Expenses Section State
  const [activeLogTab, setActiveLogTab] = useState<'expense' | 'meal'>('expense');
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Meal Log sub-state
  const [selectedMember, setSelectedMember] = useState(roommates[0] || 'Nur Hasan');
  const [mealCount, setMealCount] = useState(1);
  const [isGuestMeal, setIsGuestMeal] = useState(false);

  // Deposit / Expense sub-state: Account, Meal, Grocery, Special
  const [expenseCategory, setExpenseCategory] = useState<'Account' | 'Meal' | 'Grocery' | 'Special'>('Grocery');
  const [expensePayer, setExpensePayer] = useState(roommates[0] || 'Nur Hasan');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDesc, setExpenseDesc] = useState('');
  const [specialSplitMembers, setSpecialSplitMembers] = useState<string[]>(roommates);

  useEffect(() => {
    setSpecialSplitMembers(roommates);
  }, [roommates]);

  // If category is not Grocery, 'Meal' is not allowed as paidBy
  useEffect(() => {
    if (expenseCategory !== 'Grocery' && expensePayer === 'Meal') {
      setExpensePayer(roommates[0] || '');
    }
  }, [expenseCategory, expensePayer, roommates]);

  // Expenses Filter State: all, grocery, deposits
  const [expenseFilter, setExpenseFilter] = useState<'all' | 'grocery' | 'deposits'>('all');

  // Modals state
  const [selectedExpenseDetail, setSelectedExpenseDetail] = useState<any | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [editingMealType, setEditingMealType] = useState<'breakfast' | 'lunch' | 'dinner' | null>(null);
  const [mealMenuInput, setMealMenuInput] = useState('');

  // Prevent background scrolling when any modal overlay is active
  useEffect(() => {
    const isAnyModalOpen = showAvailabilityModal || isDeleteModalOpen || !!editingMealType || !!selectedExpenseDetail;
    if (isAnyModalOpen) {
      const originalBodyOverflow = document.body.style.overflow;
      const originalHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalBodyOverflow;
        document.documentElement.style.overflow = originalHtmlOverflow;
      };
    }
  }, [showAvailabilityModal, isDeleteModalOpen, editingMealType, selectedExpenseDetail]);

  // Handle Save Meal
  const handleSaveMeal = () => {
    if (!selectedMember) {
      showToast?.(tr('Please select a member', 'অনুগ্রহ করে একজন সদস্য নির্বাচন করুন'), 'error');
      return;
    }
    if (isGuestMeal && onAddGuestMeal) {
      onAddGuestMeal(selectedDate, selectedMember, mealCount);
      setIsGuestMeal(false);
    } else if (onAddDailyMeal) {
      onAddDailyMeal(selectedDate, selectedMember, mealCount);
      showToast?.(tr(`Logged ${mealCount} meal(s) for ${selectedMember}`, `${selectedMember}-এর জন্য ${n(mealCount)}টি মিল যোগ হয়েছে`), 'success');
    } else {
      showToast?.(tr(`Saved ${mealCount} meal(s) for ${selectedMember}`, `${selectedMember}-এর জন্য ${n(mealCount)}টি মিল সংরক্ষিত হয়েছে`));
    }
  };

  // Handle Save Expense or Deposit:
  // - 'Meal': individual personal meal fund deposit
  // - 'Account': fixed cost deposit by member
  // - 'Grocery': individual random expense or meal group fund expense
  const handleSaveTransaction = async () => {
    if (!expenseAmount || Number(expenseAmount) <= 0) {
      showToast?.(tr('Please enter a valid amount', 'সঠিক টাকার পরিমাণ লিখুন'), 'error');
      return;
    }

    if (!expensePayer) {
      showToast?.(tr('Please select who paid', 'কে পরিশোধ করেছেন তা নির্বাচন করুন'), 'error');
      return;
    }

    if (expenseCategory === 'Meal' && expensePayer === 'Meal') {
      showToast?.(tr('Meal fund cannot deposit to Meal fund. Select a member.', 'মিল ফান্ড থেকে মিল ফান্ডে জমা দেওয়া যাবে না। একজন সদস্য নির্বাচন করুন।'), 'error');
      return;
    }

    if (expenseCategory === 'Account' && expensePayer === 'Meal') {
      showToast?.(tr('Select a member for Account deposit', 'অ্যাকাউন্ট জমার জন্য একজন সদস্য নির্বাচন করুন'), 'error');
      return;
    }

    if (expenseCategory === 'Meal') {
      if (onAddDeposit) {
        await onAddDeposit(expensePayer, parseFloat(expenseAmount), selectedDate);
        showToast?.(tr(`Meal deposit of ৳${expenseAmount} added for ${expensePayer}`, `${expensePayer}-এর জন্য ৳${n(expenseAmount)} মিল জমা হয়েছে`), 'success');
        setExpenseAmount('');
        setExpenseDesc('');
      } else {
        showToast?.(tr(`Saved meal deposit for ${expensePayer}`, `${expensePayer}-এর মিল জমা সংরক্ষিত হয়েছে`));
      }
    } else if (expenseCategory === 'Account') {
      if (onAddExpense) {
        await onAddExpense({
          description: expenseDesc.trim() || 'Account / Fixed Cost Deposit',
          amount: parseFloat(expenseAmount),
          paidBy: expensePayer,
          category: 'Account',
          date: selectedDate,
        });
        showToast?.(tr(`Account deposit of ৳${expenseAmount} added for ${expensePayer}`, `${expensePayer}-এর জন্য ৳${n(expenseAmount)} অ্যাকাউন্ট জমা হয়েছে`), 'success');
        setExpenseAmount('');
        setExpenseDesc('');
      } else {
        showToast?.(tr(`Saved account deposit for ${expensePayer}`, `${expensePayer}-এর অ্যাকাউন্ট জমা সংরক্ষিত হয়েছে`));
      }
    } else if (expenseCategory === 'Special') {
      if (specialSplitMembers.length === 0) {
        showToast?.(tr('Select at least one member to split', 'ভাগ করার জন্য অন্তত একজন সদস্য নির্বাচন করুন'), 'error');
        return;
      }
      if (onAddExpense) {
        await onAddExpense({
          description: expenseDesc.trim() || 'Special Feast Split',
          amount: parseFloat(expenseAmount),
          paidBy: expensePayer,
          category: 'Special',
          date: selectedDate,
          split_among: specialSplitMembers,
        });
        setExpenseAmount('');
        setExpenseDesc('');
      }
    } else {
      // Grocery category
      if (onAddExpense) {
        await onAddExpense({
          description: expenseDesc.trim() || 'Grocery',
          amount: parseFloat(expenseAmount),
          paidBy: expensePayer,
          category: 'Grocery',
          date: selectedDate,
        });
        showToast?.(tr(`Grocery expense of ৳${expenseAmount} added`, `৳${n(expenseAmount)} বাজার খরচ যোগ হয়েছে`), 'success');
        setExpenseAmount('');
        setExpenseDesc('');
      } else {
        showToast?.(tr(`Saved grocery expense of ৳${expenseAmount}`, `৳${n(expenseAmount)} বাজার খরচ সংরক্ষিত হয়েছে`));
      }
    }
  };

  // Handle Send Notice
  const handleSendNotice = () => {
    const trimmed = notificationText.trim();
    if (!trimmed) return;
    if (onSendNotice) {
      onSendNotice(trimmed);
    } else {
      showToast?.(tr(`Notification sent to flatmates: "${trimmed}"`, `ফ্ল্যাটমেটদের কাছে নোটিশ পাঠানো হয়েছে: "${trimmed}"`));
    }
    setSentNotice(true);
    setTimeout(() => {
      setSentNotice(false);
      setNotificationText('');
    }, 1500);
  };

  // Dynamic calculations from real Supabase data
  const totalMealDeposited = calculations?.totalDeposits || 0;
  const groupFundBalance = calculations?.groupFundBalance !== undefined ? calculations.groupFundBalance : 0;
  const isDue = groupFundBalance < 0;

  const costPerMeal = calculations?.costPerMeal ? Number(calculations.costPerMeal).toFixed(2) : '0.00';
  const totalMeals = calculations?.totalMeals || 0;
  const totalMealCost = (calculations?.costPerMeal && calculations?.totalMeals)
    ? Math.round(Number(calculations.costPerMeal) * Number(calculations.totalMeals))
    : (calculations?.totalMealCost || 0);

  // Availability calculations
  const totalIn = availability.filter((a) => a.status === 'in').length;
  const totalOut = availability.filter((a) => a.status === 'out').length;
  const myAvailRecord = availability.find((a) => a.user_id === currentUserId || a.name.toLowerCase() === registeredName.toLowerCase());
  const myCurrentStatus = myAvailRecord?.status || 'in';

  // Filtered Expenses List
  const allTransactionItems = [
    ...expensesList.map((e) => ({
      id: e.id,
      title: e.description,
      person: e.paidBy,
      category: e.category || 'Expense',
      date: e.date,
      dateFormatted: n(new Date(e.date).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short' })),
      amount: Number(e.amount),
      isDeposit: false,
    })),
    ...foodDeposits.map((d) => ({
      id: d.id,
      title: 'Food Fund Deposit',
      person: d.person,
      category: 'Deposit',
      date: d.date,
      dateFormatted: n(new Date(d.date).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short' })),
      amount: Number(d.amount),
      isDeposit: true,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const displayedExpenses = allTransactionItems.filter((item) => {
    if (expenseFilter === 'grocery') return item.category === 'Grocery';
    if (expenseFilter === 'deposits') return item.isDeposit || item.category === 'Deposit' || item.category === 'Account' || item.category === 'Meal';
    return true;
  });

  const displayedTotalSum = displayedExpenses.reduce((s, item) => s + item.amount, 0);

  // Dynamic Members Deposit Rail Data
  const memberDepositList = (calculations?.indAccounts || []).map((a: any) => ({
    person: a.name,
    amount: Number(a.paid || 0),
  }));

  const totalDepositRailSum = memberDepositList.reduce((s: number, d: any) => s + Number(d.amount), 0);

  // Dynamic Rent & Utilities calculations
  const totalFixedCosts = fixedCosts.reduce((s, fc) => s + Number(fc.amount || 0), 0);
  const fixedExpensesPaid = expensesList
    .filter((e) => e.category === 'Account' || fixedCosts.some((f) => f.category.toLowerCase() === e.category?.toLowerCase()))
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const fixedDueToPay = Math.max(0, totalFixedCosts - fixedExpensesPaid);
  const fixedCollected = Math.min(totalFixedCosts, fixedExpensesPaid);
  const fixedToBeCollected = Math.max(0, totalFixedCosts - fixedCollected);

  return (
    <div className="min-h-dvh overflow-x-clip bg-[#f3f3f1] text-[#141414]">
      <DashboardHeader
        current="admin"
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
        pendingJoinRequests={pendingJoinRequests}
        onApproveJoinRequest={onApproveJoinRequest}
        onRejectJoinRequest={onRejectJoinRequest}
        pendingTransactions={pendingTransactions}
        onReviewPendingTransaction={onReviewPendingTransaction}
        hostelNotices={hostelNotices}
      />

      <main className="dashboard mx-auto flex w-[calc(100%-32px)] flex-col gap-[16px] pb-[32px] lg:max-w-[900px]">
        {/* Dark Hero Card */}
        <section className="flex h-[201px] flex-col justify-between rounded-[24px] bg-[linear-gradient(112.83deg,#212121_0.77%,#000_100%)] px-[23px] py-[19px] text-[#e5e6e1] shadow-xl">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-[8px]">
              <Icon
                className="h-[42px] w-[42px] rounded-full"
                name="65557.png"
                alt={registeredName}
              />
              <div className="flex h-[42px] flex-col justify-center gap-[2px] font-sf-medium">
                <p className="text-[12px] uppercase flex items-center gap-1.5 flex-wrap">
                  <span>{registeredName}</span>
                  {registeredUsername && (
                    <span className="text-[10px] font-mono lowercase text-[#8e8e8e]">@{registeredUsername}</span>
                  )}
                  <span className="text-[9px] bg-red-600/80 px-1.5 py-0.5 rounded-full font-sf-bold text-white">
                    {tr('Manager', 'ম্যানেজার')}
                  </span>
                </p>
                <p className="text-[20px] leading-normal">{hostelName}</p>
              </div>
            </div>
            <div className="flex h-[42px] items-start font-sf-semibold text-[20px] text-[#8e8e8e] gap-1">
              <span>{n(roommates.length)}</span>
              <Icon className="h-[24px] w-[26px]" name="149c5.svg" />
            </div>
          </div>

          <div className="flex flex-col gap-[5px] text-right">
            <p className="font-sf-regular text-[6px] text-[#8e8e8e] uppercase">
              {tr('TOTAL MEAL DEPOSITED', 'মোট মিল জমা')}
            </p>
            <p className="font-sf-regular text-[14px] text-[#8e8e8e]">
              + {n(totalMealDeposited.toLocaleString())}
            </p>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-sf-regular text-[14px] text-[#8e8e8e]">
              {tr('Meal Balance', 'মিল ব্যালেন্স')}
            </span>
            <span className="font-sf-bold text-[18px]">
              ৳{' '}
              <span className={isDue ? 'text-red-600' : 'text-emerald-400'}>
                {groupFundBalance > 0 ? `+${n(groupFundBalance.toFixed(2))}` : n(groupFundBalance.toFixed(2))}
              </span>
            </span>
          </div>
        </section>

        {/* Recent Expenses Section */}
        <section className="flex flex-col gap-2.5">
          <SectionTitle>{tr('Recent Expenses', 'সাম্প্রতিক খরচ')}</SectionTitle>

          <div className="rounded-[20px] bg-[#e5e6e1] p-[16px] shadow-sm flex flex-col gap-[16px]">
            {/* Top controls: Deposit / Expense [+] | Meal Log [+] | ✏ | 📅 */}
            <div className="flex items-center justify-end gap-[6px]">
              <button
                type="button"
                onClick={() => setActiveLogTab('expense')}
                className={`flex h-[26px] items-center rounded-full px-[10px] font-sf-medium text-[11px] leading-none transition-all whitespace-nowrap shadow-xs ${
                  activeLogTab === 'expense'
                    ? 'bg-white text-[#141414]'
                    : 'bg-[#d8d9d4]/70 text-[#555] hover:bg-[#d0d1cc]'
                }`}
              >
                <span>{tr('Deposit / Expense', 'জমা / খরচ')}</span>
                <span
                  className={`ml-1.5 flex h-[15px] w-[15px] items-center justify-center rounded-[3px] text-[10px] font-bold leading-none ${
                    activeLogTab === 'expense' ? 'bg-[#ff0000] text-white' : 'bg-black text-white'
                  }`}
                >
                  +
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveLogTab('meal')}
                className={`flex h-[26px] items-center rounded-full px-[10px] font-sf-medium text-[11px] leading-none transition-all whitespace-nowrap shadow-xs ${
                  activeLogTab === 'meal'
                    ? 'bg-white text-[#141414]'
                    : 'bg-[#d8d9d4]/70 text-[#555] hover:bg-[#d0d1cc]'
                }`}
              >
                <span>{tr('Meal Log', 'মিল এন্ট্রি')}</span>
                <span
                  className={`ml-1.5 flex h-[15px] w-[15px] items-center justify-center rounded-[3px] text-[10px] font-bold leading-none ${
                    activeLogTab === 'meal' ? 'bg-[#ff0000] text-white' : 'bg-black text-white'
                  }`}
                >
                  +
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(true)}
                title={tr('Delete Logged Entries', 'লিপিবদ্ধ এন্ট্রি মুছুন')}
                className="flex h-[26px] w-[26px] items-center justify-center rounded-[8px] bg-white text-[#333] shadow-xs hover:bg-slate-50 transition-colors"
              >
                <Edit2 size={13} />
              </button>

              <div
                title={`${tr('Date:', 'তারিখ:')} ${selectedDate}`}
                className="relative flex h-[26px] w-[26px] items-center justify-center rounded-[8px] bg-white text-[#333] shadow-xs hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <CalendarIcon size={14} />
                {selectedDate !== todayStr && (
                  <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-red-600 ring-2 ring-[#e5e6e1]" />
                )}
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="absolute inset-0 h-full w-full opacity-0 cursor-pointer"
                />
              </div>
            </div>

            {activeLogTab === 'expense' ? (
              /* Frame 621: DEPOSIT / EXPENSE FORM */
              <div className="flex flex-col gap-[14px]">
                <div className="grid grid-cols-2 gap-x-[12px] gap-y-[12px]">
                  {/* Category: exactly 3 items: Account, Meal, Grocery */}
                  <div className="flex flex-col gap-[6px]">
                    <label className="font-sf-medium text-[12px] text-[#141414]">{tr('Category', 'খাত')}</label>
                    <div className="relative">
                      <select
                        value={expenseCategory}
                        onChange={(e) => setExpenseCategory(e.target.value as any)}
                        className="h-[38px] w-full appearance-none rounded-[10px] bg-[#f5f5f5] px-[12px] font-sf-medium text-[13px] text-[#141414] outline-none border border-transparent focus:border-red-500 cursor-pointer font-sf-bold text-red-600"
                      >
                        <option value="Account" className="text-black font-sf-medium">{tr('Account (Fixed Cost)', 'অ্যাকাউন্ট (ফিক্সড খরচ)')}</option>
                        <option value="Meal" className="text-black font-sf-medium">{tr('Meal [ personal ]', 'মিল [ ব্যক্তিগত ]')}</option>
                        <option value="Grocery" className="text-black font-sf-medium">{tr('Grocery', 'বাজার')}</option>
                        <option value="Special" className="text-black font-sf-medium">{tr('Special / Feast Split', 'বিশেষ / ফিস্ট ভাগ')}</option>
                      </select>
                      <ChevronDown
                        size={14}
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8e8e8e]"
                      />
                    </div>
                  </div>

                  {/* Paid By */}
                  <div className="flex flex-col gap-[6px]">
                    <label className="font-sf-medium text-[12px] text-[#141414]">{tr('Paid By', 'পরিশোধকারী')}</label>
                    <div className="relative">
                      <select
                        value={expensePayer}
                        onChange={(e) => setExpensePayer(e.target.value)}
                        className="h-[38px] w-full appearance-none rounded-[10px] bg-[#f5f5f5] px-[12px] font-sf-medium text-[13px] text-[#141414] outline-none border border-transparent focus:border-red-500 cursor-pointer"
                      >
                        {roommates.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                        {/* Only category 'Grocery' allows 'Meal' (fund) as paid by */}
                        {expenseCategory === 'Grocery' && (
                          <option value="Meal">{tr('Meal (Group Fund)', 'মিল (গ্রুপ ফান্ড)')}</option>
                        )}
                      </select>
                      <ChevronDown
                        size={14}
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8e8e8e]"
                      />
                    </div>
                  </div>

                  {/* Amount */}
                  <div className="flex flex-col gap-[6px]">
                    <label className="font-sf-medium text-[12px] text-[#141414]">{tr('Amount', 'টাকা')}</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder={tr('500', '৫০০')}
                      value={expenseAmount}
                      onChange={(e) => setExpenseAmount(e.target.value.replace(/\D/g, ''))}
                      className="h-[38px] w-full rounded-[10px] bg-[#f5f5f5] px-[12px] font-sf-medium text-[13px] text-[#141414] placeholder:text-[#8e8e8e] outline-none border border-transparent focus:border-red-500"
                    />
                  </div>

                  {/* Description */}
                  <div className="flex flex-col gap-[6px]">
                    <label className="font-sf-medium text-[12px] text-[#141414]">{tr('Description', 'বিবরণ')}</label>
                    <input
                      type="text"
                      placeholder={tr('Potato, tomato, rice', 'আলু, টমেটো, চাল')}
                      value={expenseDesc}
                      onChange={(e) => setExpenseDesc(e.target.value)}
                      className="h-[38px] w-full rounded-[10px] bg-[#f5f5f5] px-[12px] font-sf-medium text-[13px] text-[#141414] placeholder:text-[#8e8e8e] outline-none border border-transparent focus:border-red-500"
                    />
                  </div>
                </div>

                {expenseCategory === 'Special' && roommates.length > 0 && (
                  <div className="rounded-[12px] bg-[#f5f5f5] border border-[#d6d6d6] p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-sf-bold text-[#626262] uppercase">
                      <span>{tr('Split Among', 'যাদের মধ্যে ভাগ হবে')} ({n(specialSplitMembers.length)})</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSpecialSplitMembers(
                            specialSplitMembers.length === roommates.length ? [] : [...roommates]
                          )
                        }
                        className="text-red-600 hover:underline cursor-pointer"
                      >
                        {specialSplitMembers.length === roommates.length ? tr('Clear', 'মুছুন') : tr('All', 'সবাই')}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {roommates.map((rm) => {
                        const selected = specialSplitMembers.includes(rm);
                        return (
                          <button
                            key={rm}
                            type="button"
                            onClick={() =>
                              setSpecialSplitMembers((prev) =>
                                prev.includes(rm) ? prev.filter((x) => x !== rm) : [...prev, rm]
                              )
                            }
                            className={`px-2 py-1 rounded-full text-[10px] font-sf-bold border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-red-600 text-white border-red-600'
                                : 'bg-white text-[#626262] border-[#d6d6d6]'
                            }`}
                          >
                            {rm}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleSaveTransaction}
                  className="h-[40px] w-full rounded-[10px] bg-[#ff0000] font-sf-semibold text-[14px] text-white hover:bg-red-700 active:scale-[0.99] transition-all shadow-md shadow-red-600/20"
                >
                  {tr('Save', 'সংরক্ষণ করুন')}
                </button>
              </div>
            ) : (
              /* Frame 2147228100: MEAL LOG FORM */
              <div className="flex flex-col gap-[14px]">
                <div className="grid grid-cols-2 gap-[12px] items-end">
                  {/* Member */}
                  <div className="flex flex-col gap-[6px]">
                    <label className="font-sf-medium text-[12px] text-[#141414]">{tr('Member', 'সদস্য')}</label>
                    <div className="relative">
                      <select
                        value={selectedMember}
                        onChange={(e) => setSelectedMember(e.target.value)}
                        className="h-[38px] w-full appearance-none rounded-[10px] bg-[#f5f5f5] px-[12px] font-sf-medium text-[13px] text-[#141414] outline-none border border-transparent focus:border-red-500 cursor-pointer"
                      >
                        <option value="" disabled>{tr('Select Member...', 'সদস্য নির্বাচন করুন...')}</option>
                        {roommates.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={14}
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8e8e8e]"
                      />
                    </div>
                  </div>

                  {/* Meal Count */}
                  <div className="flex flex-col gap-[6px]">
                    <label className="font-sf-medium text-[12px] text-[#141414]">{tr('Meal Count', 'মিল সংখ্যা')}</label>
                    <div className="grid grid-cols-[38px_1fr_38px] gap-[8px]">
                      <button
                        type="button"
                        onClick={() => setMealCount(Math.max(0, Math.round(mealCount) - 1))}
                        className="flex h-[38px] items-center justify-center rounded-[10px] bg-[#f5f5f5] font-sf-bold text-[16px] text-[#141414] hover:bg-[#eaeaea] active:scale-95 transition-all cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={mealCount}
                        onChange={(e) => setMealCount(Math.max(0, parseInt(e.target.value.replace(/\D/g, '') || '0', 10) || 0))}
                        className="h-[38px] w-full text-center rounded-[10px] bg-[#f5f5f5] font-sf-bold text-[14px] text-[#141414] outline-none border border-transparent focus:border-red-500"
                      />
                      <button
                        type="button"
                        onClick={() => setMealCount(Math.round(mealCount) + 1)}
                        className="flex h-[38px] items-center justify-center rounded-[10px] bg-[#f5f5f5] font-sf-bold text-[16px] text-[#141414] hover:bg-[#eaeaea] active:scale-95 transition-all cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setIsGuestMeal(!isGuestMeal)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-sf-bold border transition-colors cursor-pointer ${
                      isGuestMeal
                        ? 'bg-amber-100 text-amber-800 border-amber-300'
                        : 'bg-[#f5f5f5] text-[#626262] border-[#d6d6d6]'
                    }`}
                  >
                    {isGuestMeal ? tr('✓ Guest Meal Mode', '✓ অতিথি মিল মোড') : tr('+ Guest Meal?', '+ অতিথি মিল?')}
                  </button>

                  {onAutoFillTodayMeals && (
                    <button
                      type="button"
                      onClick={onAutoFillTodayMeals}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#d6d6d6] hover:bg-slate-50 text-[11px] font-sf-bold text-[#141414] cursor-pointer"
                      title={tr(`Fill ${defaultDailyWeight} meals for IN members`, `চালু সদস্যদের জন্য ${n(defaultDailyWeight)} মিল যোগ করুন`)}
                    >
                      <Sparkles size={12} className="text-red-600" />
                      <span>{tr('Auto-Fill IN', 'অটো-মিল (IN)')}</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSaveMeal}
                  className="h-[40px] w-full rounded-[10px] bg-[#ff0000] font-sf-semibold text-[14px] text-white hover:bg-red-700 active:scale-[0.99] transition-all shadow-md shadow-red-600/20"
                >
                  {tr('Save', 'সংরক্ষণ করুন')}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Meal Cards Rail (Figma Frame 141-3406) */}
        <section className="flex flex-col gap-[14px]">
          <div className="flex items-center justify-between">
            <SectionTitle>{tr('Meal', 'মিল')}</SectionTitle>
          </div>
          <div className="card-rail flex gap-[8px] overflow-x-auto pb-1">
            {/* Card 1: Count & Cost */}
            <article
              onClick={() => onNavigate('meals')}
              className="flex h-[128px] w-[160px] shrink-0 cursor-pointer flex-col justify-between rounded-[16px] bg-[#e5e6e1] px-[10px] py-[8px] hover:bg-[#dedfd9] transition-colors"
              tabIndex={0}
            >
              <div className="flex items-center gap-[6px]">
                <div className="relative flex h-[20px] w-[20px] items-center justify-center rounded-[5px] bg-[#ff0000] text-white shrink-0 shadow-xs">
                  <TrendingUp className="h-[13px] w-[13px] stroke-[2.5]" />
                  <span className="absolute -top-1 -right-1 flex h-[10px] w-[10px] items-center justify-center rounded-full bg-white text-[#ff0000] text-[7.5px] font-bold shadow-xs">
                    ৳
                  </span>
                </div>
                <span className="font-sf-medium text-[13px] text-[#141414]">{tr('Count & Cost', 'মিল ও খরচ')}</span>
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <p className="font-sf-regular text-[8px] text-[#626262] uppercase tracking-wider">{tr('RATE', 'মিল রেট')}</p>
                  <p className="font-sf-bold text-[11px] text-[#141414]">{n(costPerMeal)}</p>
                </div>
                <div className="text-right">
                  <p className="font-sf-regular text-[9px] text-[#626262]">
                    {tr('BILL', 'মোট খরচ')} <span className="text-[7.5px] align-super">৳</span>{n(Number(totalMealCost).toLocaleString())}
                  </p>
                  <p className="font-sf-bold text-[22px] text-[#141414] leading-tight mt-0.5">
                    {n(totalMeals)}
                  </p>
                </div>
              </div>
            </article>

            {/* Card 2: Sheet */}
            <SheetCard
              showPeople={true}
              peopleCount={roommates?.length || 0}
              total={String(totalMeals)}
              roommates={roommates}
              dailyMeals={dailyMeals}
              onClick={() => onNavigate('meals')}
            />

            {/* Card 3: Members Deposit */}
            <article
              onClick={() => onNavigate('accounts')}
              className="flex h-[128px] w-[205px] shrink-0 cursor-pointer flex-col justify-between rounded-[16px] bg-[#e5e6e1] px-[10px] py-[8px] hover:bg-[#dedfd9] transition-colors"
              tabIndex={0}
            >
              {/* Header row: Icon + Title */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-[6px]">
                  <div className="flex h-[19px] w-[17px] items-center justify-center shrink-0">
                    <svg className="h-[19px] w-[17px]" viewBox="0 0 17 20" fill="none">
                      <path d="M0 3.5C0 1.567 1.567 0 3.5 0H11L17 6V16.5C17 18.433 15.433 20 13.5 20H3.5C1.567 20 0 18.433 0 16.5V3.5Z" fill="#ff0000" />
                      <path d="M11 0V4.5C11 5.328 11.672 6 12.5 6H17L11 0Z" fill="#ff3333" opacity="0.8" />
                      <rect x="2.5" y="6" width="3.5" height="2.2" rx="0.8" fill="white" />
                      <rect x="7" y="6" width="3.5" height="2.2" rx="0.8" fill="white" />
                      <rect x="2.5" y="10" width="3.5" height="2.2" rx="0.8" fill="white" />
                      <rect x="7" y="10" width="3.5" height="2.2" rx="0.8" fill="white" />
                      <rect x="2.5" y="14" width="3.5" height="2.2" rx="0.8" fill="white" />
                      <rect x="7" y="14" width="3.5" height="2.2" rx="0.8" fill="white" />
                    </svg>
                  </div>
                  <span className="font-sf-medium text-[13px] text-[#141414] whitespace-nowrap">{tr('Members Deposit', 'সদস্যদের জমা')}</span>
                </div>
              </div>

              {/* Sub-header & list */}
              <div className="flex flex-col gap-1">
                <div className="flex justify-end text-[10px] font-sf-bold text-[#141414]">
                  <span>{tr('TOTAL', 'মোট')}&nbsp;&nbsp;{n(totalDepositRailSum.toLocaleString())}</span>
                </div>
                <div className="flex flex-col gap-[3px] text-[10px] font-sf-medium">
                  {memberDepositList.length > 0 ? (
                    memberDepositList.slice(0, 3).map((d: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between text-[#141414]">
                        <span className="text-[#626262] text-[9.5px] font-sf-medium tracking-wide uppercase truncate max-w-[105px]">
                          {d.person}
                        </span>
                        <span className="font-sf-bold text-[10px] shrink-0">
                          ৳ {n(Number(d.amount).toLocaleString())}
                        </span>
                      </div>
                    ))
                  ) : (
                    <span className="text-[#8e8e8e] text-[9px] py-1 text-center">{tr('No deposits yet', 'এখনো কোনো জমা নেই')}</span>
                  )}
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* Expense History */}
        <section className="flex flex-col gap-[14px]">
          <div className="flex items-center justify-between">
            <SectionTitle>{tr('Expense History', 'খরচের ইতিহাস')}</SectionTitle>
            <div className="flex items-center gap-[6px]">
              <button
                type="button"
                onClick={() => setExpenseFilter('all')}
                className={`flex h-[26px] items-center justify-center rounded-full px-[10px] font-sf-medium text-[11px] leading-none transition-all whitespace-nowrap shadow-xs ${
                  expenseFilter === 'all'
                    ? 'bg-red-600 text-white'
                    : 'bg-white text-[#626262] border border-[#d6d6d6] hover:bg-slate-50'
                }`}
              >
                {tr('All', 'সব')}
              </button>
              <button
                type="button"
                onClick={() => setExpenseFilter('deposits')}
                className={`flex h-[26px] items-center justify-center rounded-full px-[10px] font-sf-medium text-[11px] leading-none transition-all whitespace-nowrap shadow-xs ${
                  expenseFilter === 'deposits'
                    ? 'bg-red-600 text-white'
                    : 'bg-white text-[#626262] border border-[#d6d6d6] hover:bg-slate-50'
                }`}
              >
                {tr('Deposits', 'জমা')}
              </button>
              <button
                type="button"
                onClick={() => setExpenseFilter('grocery')}
                className={`flex h-[26px] items-center justify-center rounded-full px-[10px] font-sf-medium text-[11px] leading-none transition-all whitespace-nowrap shadow-xs ${
                  expenseFilter === 'grocery'
                    ? 'bg-red-600 text-white'
                    : 'bg-white text-[#626262] border border-[#d6d6d6] hover:bg-slate-50'
                }`}
              >
                {tr('Grocery', 'বাজার')}
              </button>
            </div>
          </div>

          <BazarDutyStrip
            config={bazarRotation}
            roommates={roommates}
            targetDate={todayStr}
            isManager={true}
            onSaveConfig={onSaveBazarRotation}
          />

          <div className="flex min-h-[186px] flex-col rounded-[24px] bg-[#e5e6e1] px-[12px] py-[12px]">
            <div className="max-h-[152px] overflow-y-auto overscroll-contain pr-1 divide-y divide-[#d6d6d6]/70 mini-card-scroll">
              {displayedExpenses.map((item) => (
                <div
                  onClick={() => setSelectedExpenseDetail(item)}
                  className="flex h-[42px] cursor-pointer items-center justify-between px-[6px] hover:bg-black/5 transition-colors"
                  key={item.id + item.title}
                >
                  <div className="min-w-0 font-sf-semibold">
                    <p className="truncate text-[11px] text-[#141414]">{item.title === 'Food Fund Deposit' ? tr('Food Fund Deposit', 'মিল ফান্ড জমা') : item.title}</p>
                    <p className="truncate text-[8px] text-[#6d6d6d]">
                      <span className="text-black font-sf-bold">{item.person}</span> • {item.category === 'Grocery' ? tr('Grocery', 'বাজার') : item.category === 'Deposit' ? tr('Deposit', 'জমা') : item.category === 'Account' ? tr('Account', 'অ্যাকাউন্ট') : item.category === 'Meal' ? tr('Meal', 'মিল') : item.category} • {item.dateFormatted}
                    </p>
                  </div>
                  <span className="w-[74px] shrink-0 text-right font-sf-semibold text-[11px] text-black">
                    ৳ {n(item.amount.toLocaleString())}
                  </span>
                </div>
              ))}
              {displayedExpenses.length === 0 && (
                <p className="py-6 text-center text-xs text-[#8e8e8e]">{tr('No records found for this filter.', 'এই ফিল্টারে কোনো তথ্য পাওয়া যায়নি।')}</p>
              )}
            </div>
            <div className="mt-auto flex justify-end items-center pt-2 font-sf-semibold text-[12px] border-t border-[#d6d6d6]/60">
              <div className="flex gap-[16px] pr-[6px]">
                <span className="text-[#626262]">{tr('Total', 'মোট')}</span>
                <span className="text-black font-sf-bold">৳ {n(displayedTotalSum.toLocaleString())}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Rent & Utilities */}
        <section className="flex flex-col gap-[14px]">
          <div className="flex items-center justify-between">
            <SectionTitle>{tr('Rent & Utilities', 'বাসা ভাড়া ও বিল')}</SectionTitle>
            <button
              onClick={() => onNavigate('fixed-costs')}
              className="text-[10px] font-sf-semibold text-red-600 hover:underline"
            >
              {tr('Configure', 'পরিবর্তন করুন')}
            </button>
          </div>
          <div className="card-rail flex gap-[8px] overflow-x-auto pb-1">
            <InfoCard due title={tr('Due to Pay', 'বাকি পরিশোধ')} width="130px">
              <div className="ml-auto flex w-full flex-col items-end font-sf-medium">
                <p className="font-sf-regular text-[8px] text-[#626262]">
                  {tr('TOTAL', 'মোট')}&nbsp;&nbsp;৳ {n(totalFixedCosts.toLocaleString())}
                </p>
                <p className="font-sf-regular text-[8px] text-[#626262]">
                  {tr('PAID', 'পরিশোধিত')}&nbsp;&nbsp;৳ {n(fixedExpensesPaid.toLocaleString())}
                </p>
                <p className="mt-[4px] text-[20px] text-red-600 font-sf-bold">৳ {n(fixedDueToPay.toLocaleString())}</p>
              </div>
            </InfoCard>

            <InfoCard title={tr('Fund Collection', 'টাকা সংগ্রহ')} width="180px">
              <div className="ml-auto flex w-full flex-col gap-[4px] font-sf-medium text-[10px]">
                <p className="flex justify-between text-[#626262]">
                  <span>{tr('Collected', 'সংগৃহীত')}</span>
                  <span className="font-sf-bold text-black">৳ {n(fixedCollected.toLocaleString())}</span>
                </p>
                <p className="flex justify-between text-[#626262]">
                  <span>{tr('To be collected', 'বাকি সংগ্রহ')}</span>
                  <span>
                    ৳ <b className="text-red-600">{n(fixedToBeCollected.toLocaleString())}</b>
                  </span>
                </p>
                <p className="flex justify-between border-t border-[#d6d6d6]/60 pt-1">
                  <span>{tr('Target', 'লক্ষ্যমাত্রা')}</span>
                  <span className="font-sf-bold text-black">৳ {n(totalFixedCosts.toLocaleString())}</span>
                </p>
              </div>
            </InfoCard>

            <InfoCard title={tr('Fixed Costs', 'ফিক্সড খরচ')} width="233px">
              <div
                onClick={() => onNavigate('fixed-costs')}
                className="ml-auto flex w-full flex-col gap-[4px] font-sf-medium text-[10px] text-[#626262] cursor-pointer"
              >
                {fixedCosts.slice(0, 4).map((fc) => (
                  <p key={fc.id} className="flex justify-between">
                    <span>{fc.category}</span>
                    <span className="font-sf-bold text-black">৳ {n(Number(fc.amount).toLocaleString())}</span>
                  </p>
                ))}
                {fixedCosts.length === 0 && (
                  <p className="text-center py-2 text-[#8e8e8e]">{tr('Click to add fixed costs', 'ফিক্সড খরচ যোগ করতে ক্লিক করুন')}</p>
                )}
              </div>
            </InfoCard>
          </div>
        </section>

        {/* Member Availability */}
        <section className="flex flex-col gap-[14px]">
          <div className="flex items-center justify-between">
            <SectionTitle>{tr('Member Availability', 'সদস্যদের মিল অবস্থা')}</SectionTitle>
            <div className="flex items-center gap-[6px]">
              <button
                type="button"
                onClick={() => onToggleAvailability?.('in')}
                className={`flex h-[26px] items-center rounded-full px-[10px] font-sf-medium text-[11px] leading-none transition-all whitespace-nowrap shadow-xs cursor-pointer ${
                  myCurrentStatus === 'in'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-[#141414] hover:bg-slate-50'
                }`}
              >
                {tr("I'm IN", "আমি আছি (IN)")}
              </button>
              <button
                type="button"
                onClick={() => onToggleAvailability?.('out')}
                className={`flex h-[26px] items-center rounded-full px-[10px] font-sf-medium text-[11px] leading-none transition-all whitespace-nowrap shadow-xs cursor-pointer ${
                  myCurrentStatus === 'out'
                    ? 'bg-red-600 text-white'
                    : 'bg-white text-[#141414] hover:bg-slate-50'
                }`}
              >
                {tr("I'm OUT", "বন্ধ (OUT)")}
              </button>
              <button
                type="button"
                onClick={() => setShowAvailabilityModal(true)}
                className="flex h-[26px] w-[26px] items-center justify-center rounded-[8px] bg-white text-[#333] shadow-xs hover:bg-slate-50 transition-colors cursor-pointer"
                title={tr('View All Members', 'সকল সদস্য দেখুন')}
              >
                <Users size={13} />
              </button>
            </div>
          </div>
          <div className="grid h-[60px] grid-cols-2 overflow-hidden rounded-[16px] border border-[#d6d6d6]">
            <button
              type="button"
              onClick={() => onToggleAvailability?.('in')}
              className={`flex flex-col items-center justify-center gap-[2px] transition-colors cursor-pointer ${
                myCurrentStatus === 'in' ? 'bg-white ring-1 ring-emerald-500/50' : 'bg-white hover:bg-slate-50'
              }`}
            >
              <span className="font-sf-semibold text-[9px] text-[#626262]">
                {tr('Total IN', 'মোট চালু (IN)')}
              </span>
              <span className="font-sf-bold text-[18px] text-emerald-600 leading-tight">{n(totalIn)}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleAvailability?.('out')}
              className={`flex flex-col items-center justify-center gap-[2px] border-l border-[#d6d6d6] transition-colors cursor-pointer ${
                myCurrentStatus === 'out' ? 'bg-[#ebebeb] ring-1 ring-red-500/50' : 'bg-[#ebebeb] hover:bg-[#e2e2e2]'
              }`}
            >
              <span className="font-sf-semibold text-[9px] text-[#626262]">
                {tr('Total OUT', 'মোট বন্ধ (OUT)')}
              </span>
              <span className="font-sf-bold text-[18px] text-red-600 leading-tight">{n(totalOut)}</span>
            </button>
          </div>
        </section>

        {/* Meals To Cook */}
        <section className="flex flex-col gap-[14px]">
          <div className="flex items-center justify-between">
            <SectionTitle>{tr('Meals To Cook', 'আজকের খাবারের মেনু')}</SectionTitle>
            <span className="text-[10px] text-[#8e8e8e] font-sf-medium">{tr("Tap meal to edit today's menu", "মেনু পরিবর্তন করতে ট্যাপ করুন")}</span>
          </div>
          <div className="flex h-[76px] items-center justify-center gap-[24px] rounded-[16px] bg-[#e5e6e1] p-[10px]">
            {[
              { type: 'breakfast' as const, label: tr('BREAKFAST', 'সকাল'), value: mealSchedule.breakfast && mealSchedule.breakfast !== '0' ? mealSchedule.breakfast : tr('Roti + Dal', 'রুটি + ডাল') },
              { type: 'lunch' as const, label: tr('LUNCH', 'দুপুর'), value: mealSchedule.lunch && mealSchedule.lunch !== '0' ? mealSchedule.lunch : tr('Rice + Fish', 'ভাত + মাছ') },
              { type: 'dinner' as const, label: tr('DINNER', 'রাত'), value: mealSchedule.dinner && mealSchedule.dinner !== '0' ? mealSchedule.dinner : tr('Rice + Chicken', 'ভাত + মুরগি') },
            ].map(({ type, label, value }) => (
              <button
                type="button"
                onClick={() => {
                  setEditingMealType(type);
                  setMealMenuInput(value);
                }}
                className="flex w-[80px] flex-col items-center gap-[4px] hover:scale-105 transition-transform"
                key={label}
              >
                <span className="font-sf-semibold text-[8px] text-[#626262] uppercase tracking-wider">
                  {label}
                </span>
                <span className="flex h-[28px] w-full items-center justify-center rounded-[6px] bg-[#f3f3f1] font-sf-bold text-[11px] text-red-600 border border-[#d6d6d6] px-1 truncate">
                  {value}
                </span>
              </button>
            ))}
          </div>
        </section>
      </main>

      {/* MODAL: Edit Meal Menu Slot */}
      {editingMealType && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overscroll-contain select-none"
          onClick={() => setEditingMealType(null)}
          onTouchMove={(e) => {
            if (e.target === e.currentTarget) e.preventDefault();
          }}
        >
          <div
            className="w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl border border-[#d6d6d6] space-y-4 overscroll-contain select-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-sf-bold text-base text-[#141414] uppercase">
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
              placeholder={tr('e.g. Khichuri + Egg, Rice + Fish...', 'যেমন: খিচুড়ি + ডিম, ভাত + মাছ...')}
              value={mealMenuInput}
              onChange={(e) => setMealMenuInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-[12px] border border-[#d6d6d6] text-sm font-sf-medium outline-none focus:border-red-500"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditingMealType(null)}
                className="flex-1 py-2.5 rounded-[12px] bg-slate-100 font-sf-semibold text-xs text-[#626262] cursor-pointer hover:bg-slate-200"
              >
                {tr('Cancel', 'বাতিল')}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onUpdateMealMenu && editingMealType) {
                    onUpdateMealMenu(editingMealType, mealMenuInput.trim() || 'Standard');
                    showToast?.(tr(`Updated ${editingMealType} menu`, 'মেনু আপডেট হয়েছে'));
                  }
                  setEditingMealType(null);
                }}
                className="flex-1 py-2.5 rounded-[12px] bg-red-600 font-sf-semibold text-xs text-white shadow-md shadow-red-600/20 cursor-pointer hover:bg-red-700"
              >
                {tr('Save', 'সংরক্ষণ করুন')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: View/Delete Expense Detail */}
      {selectedExpenseDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overscroll-contain select-none"
          onClick={() => setSelectedExpenseDetail(null)}
          onTouchMove={(e) => {
            if (e.target === e.currentTarget) e.preventDefault();
          }}
        >
          <div
            className="w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl border border-[#d6d6d6] space-y-4 overscroll-contain select-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-sf-bold uppercase tracking-wider text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                {selectedExpenseDetail.category}
              </span>
              <button
                type="button"
                onClick={() => setSelectedExpenseDetail(null)}
                className="p-1 rounded-full text-[#8e8e8e] hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div>
              <h3 className="font-sf-bold text-lg text-[#141414]">{selectedExpenseDetail.title}</h3>
              <p className="font-sf-regular text-xs text-[#626262] mt-1">
                {tr('Paid by', 'পরিশোধকারী:')} <b className="text-black">{selectedExpenseDetail.person}</b> • {selectedExpenseDetail.dateFormatted}
              </p>
              <p className="font-sf-bold text-2xl text-red-600 mt-3">
                ৳ {n(selectedExpenseDetail.amount.toLocaleString())}
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              {((!selectedExpenseDetail.isDeposit && onDeleteExpense) || (selectedExpenseDetail.isDeposit && onDeleteDeposit)) && (
                <button
                  type="button"
                  onClick={async () => {
                    if (selectedExpenseDetail.isDeposit) {
                      if (onDeleteDeposit) await onDeleteDeposit(selectedExpenseDetail.id);
                    } else {
                      if (onDeleteExpense) await onDeleteExpense(selectedExpenseDetail.id);
                    }
                    setSelectedExpenseDetail(null);
                  }}
                  className="flex-1 py-2.5 rounded-[12px] bg-red-50 text-red-600 border border-red-200 font-sf-semibold text-xs hover:bg-red-100 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 size={14} /> {tr('Delete Entry', 'এন্ট্রি মুছুন')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedExpenseDetail(null)}
                className="flex-1 py-2.5 rounded-[12px] bg-slate-100 font-sf-semibold text-xs text-[#141414] cursor-pointer hover:bg-slate-200"
              >
                {tr('Close', 'বন্ধ করুন')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Delete Logged Entries (Opened by Pencil Icon) */}
      {isDeleteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overscroll-contain select-none"
          onClick={() => setIsDeleteModalOpen(false)}
          onTouchMove={(e) => {
            if (e.target === e.currentTarget) e.preventDefault();
          }}
        >
          <div
            className="w-full max-w-sm rounded-[24px] bg-white p-5 shadow-2xl border border-[#d6d6d6] space-y-4 max-h-[80dvh] flex flex-col overscroll-contain select-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#d6d6d6]/60 shrink-0">
              <div className="flex items-center gap-2">
                <Trash2 size={16} className="text-red-600" />
                <h3 className="font-sf-bold text-sm text-[#141414]">{tr('Delete Logged Entries', 'লিপিবদ্ধ এন্ট্রি মুছুন')}</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="p-1 rounded-full text-[#8e8e8e] hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1 divide-y divide-[#d6d6d6]/50 overscroll-contain touch-pan-y mini-card-scroll">
              {allTransactionItems.map((item) => (
                <div
                  key={item.id + item.title}
                  className="flex items-center justify-between pt-2 pb-1 gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-sf-bold text-xs text-[#141414]">{item.title}</p>
                    <p className="truncate text-[9px] text-[#626262]">
                      <span className="font-sf-bold text-black">{item.person}</span> • {item.category} • ৳{n(item.amount.toLocaleString())}
                    </p>
                  </div>
                  <button
                    type="button"
                    title={tr('Delete this entry', 'এই এন্ট্রি মুছুন')}
                    onClick={async () => {
                      if (item.isDeposit) {
                        if (onDeleteDeposit) await onDeleteDeposit(item.id);
                      } else {
                        if (onDeleteExpense) await onDeleteExpense(item.id);
                      }
                    }}
                    className="p-2 text-[#8e8e8e] hover:text-red-600 hover:bg-red-50 rounded-[8px] transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              {allTransactionItems.length === 0 && (
                <p className="py-8 text-center text-xs text-[#8e8e8e]">{tr('No logged entries found.', 'কোনো এন্ট্রি পাওয়া যায়নি।')}</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(false)}
              className="w-full py-2.5 rounded-[12px] bg-slate-100 font-sf-semibold text-xs text-[#141414] hover:bg-slate-200 transition-colors shrink-0 cursor-pointer"
            >
              {tr('Done', 'সম্পন্ন')}
            </button>
          </div>
        </div>
      )}

      {/* MODAL: Member Availability Overview */}
      {showAvailabilityModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overscroll-contain select-none"
          onClick={() => setShowAvailabilityModal(false)}
          onTouchMove={(e) => {
            if (e.target === e.currentTarget) e.preventDefault();
          }}
        >
          <div
            className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl border border-[#d6d6d6] space-y-4 max-h-[80dvh] flex flex-col overscroll-contain select-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Users size={18} className="text-red-600" />
                <h3 className="font-sf-bold text-base text-[#141414]">{tr('Member Availability', 'সদস্যদের মিল অবস্থা')}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAvailabilityModal(false)}
                className="p-1 rounded-full text-[#8e8e8e] hover:bg-slate-100 cursor-pointer"
                title={tr('Close', 'বন্ধ করুন')}
              >
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto flex-1 pr-1 flex flex-col overscroll-contain touch-pan-y mini-card-scroll">
              {roommates.map((name, idx) => {
                const rec = availability.find((a) => a.name.toLowerCase() === name.toLowerCase());
                const status = rec?.status || 'in';
                const isMe = registeredName && name.toLowerCase() === registeredName.toLowerCase();
                const isLast = idx === roommates.length - 1;
                return (
                  <div
                    key={name}
                    className={`flex items-center justify-between py-3 px-1 ${
                      !isLast ? 'border-b border-[#d6d6d6]' : ''
                    }`}
                  >
                    <span className="font-sf-semibold text-xs text-[#141414]">
                      {name} {isMe && <b className="text-red-600 font-bold">{tr('(You)', '(আপনি)')}</b>}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full font-sf-bold text-[10px] uppercase ${
                        status === 'in'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {status === 'in' ? tr('IN', 'চালু') : tr('OUT', 'বন্ধ')}
                    </span>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setShowAvailabilityModal(false);
                onNavigate('availability');
              }}
              className="w-full py-2.5 rounded-[12px] bg-red-600 text-white font-sf-semibold text-xs shadow-md shadow-red-600/20 shrink-0 cursor-pointer hover:bg-red-700 transition-colors"
            >
              {tr('Open Full Availability Page', 'সম্পূর্ণ তালিকা দেখুন')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
