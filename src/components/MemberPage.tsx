import React, { useState, useEffect } from 'react';
import {
  DashboardHeader,
  Icon,
  InfoCard,
  SectionTitle,
  SheetCard,
  type DashboardView,
} from '@/components/DashboardShared';
import { Users, X, TrendingUp, Clock, Send, Utensils, Calendar } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { ExpenseForm } from '@/app/components/ExpenseForm';
import { BazarDutyStrip } from '@/components/BazarDutySection';
import {
  getLocalDateStr,
  isPastCutoffTime,
  formatCutoffTime,
  type BazarRotationConfig,
  type PendingTransaction,
  type HostelNoticeItem,
} from '@/lib/hostelFeatures';

interface MemberPageProps {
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
  dailyMeals?: any[];
  fixedCosts?: Array<{ id?: string | number; category: string; amount: number }>;
  broadcastNotice?: string;
  currentUserId?: string;
  onOpenInstallPwa?: () => void;
  onLogout?: () => void;
  isSuperAdmin?: boolean;
  onOpenSuperAdmin?: () => void;
  allowMemberExpenseForm?: boolean;
  onSubmitMemberTransaction?: (tx: {
    description: string;
    amount: number;
    category: string;
    paidBy: string;
    date: string;
    split_among?: string[] | null;
    meal_count?: number;
    guest_meal_count?: number;
  }) => Promise<void>;
  myPendingTransactions?: PendingTransaction[];
  memberRevisionTransactions?: PendingTransaction[];
  onOpenRevisionModal?: (tx: PendingTransaction) => void;
  hostelNotices?: HostelNoticeItem[];
  bazarRotation?: BazarRotationConfig | null;
  mealCutoffTime?: string | null;
}

export default function MemberPage({
  onNavigate,
  activeView = 'dashboard',
  onToggleRole,
  registeredName = '',
  registeredUsername = '',
  hostelName = 'Workspace',
  roommates = [],
  calculations,
  mealSchedule = { breakfast: 'Roti + Dal', lunch: 'Rice + Fish', dinner: 'Rice + Chicken' },
  availability = [],
  onToggleAvailability,
  expensesList = [],
  dailyMeals = [],
  fixedCosts = [],
  broadcastNotice = '',
  currentUserId,
  onOpenInstallPwa,
  onLogout,
  isSuperAdmin = false,
  onOpenSuperAdmin,
  allowMemberExpenseForm = false,
  onSubmitMemberTransaction,
  myPendingTransactions = [],
  memberRevisionTransactions = [],
  onOpenRevisionModal,
  hostelNotices = [],
  bazarRotation,
  mealCutoffTime,
}: MemberPageProps) {
  const { tr, n, lang } = useLanguage();
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [memberSubmitTab, setMemberSubmitTab] = useState<'expense' | 'meal'>('expense');
  const [mealLogCount, setMealLogCount] = useState<number>(1);
  const [guestMealLogCount, setGuestMealLogCount] = useState<number>(0);
  const [mealLogDate, setMealLogDate] = useState<string>(getLocalDateStr());
  const [mealLogNote, setMealLogNote] = useState<string>('');
  const [submittingMealLog, setSubmittingMealLog] = useState(false);

  // Prevent background scrolling when modal overlays are active
  useEffect(() => {
    if (showAvailabilityModal) {
      const originalBodyOverflow = document.body.style.overflow;
      const originalHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalBodyOverflow;
        document.documentElement.style.overflow = originalHtmlOverflow;
      };
    }
  }, [showAvailabilityModal]);

  // Live calculation values or design defaults
  const myAccount = calculations?.indAccounts?.find(
    (a: any) => a.name.toLowerCase() === registeredName.toLowerCase()
  ) || calculations?.indAccounts?.[0];

  const totalPaid = myAccount ? Number(myAccount.paid || 0) : 0;
  const totalBill = myAccount?.expenses
    ? (Object.values(myAccount.expenses).reduce((sum: number, val: any) => sum + (Number(val) || 0), 0) as number) + (Number(myAccount.manualAdjustment) || 0)
    : (myAccount?.totalBill ?? 0);
  const rawBalance = totalPaid - totalBill;
  const balance = isNaN(rawBalance) ? 0 : rawBalance;
  const isDue = balance < 0;

  const costPerMeal = calculations?.costPerMeal && !isNaN(Number(calculations.costPerMeal))
    ? Number(calculations.costPerMeal).toFixed(2)
    : '0.00';

  const myMeals = calculations?.mealStats?.find(
    (s: any) => s.person?.toLowerCase() === registeredName.toLowerCase()
  )?.meals || myAccount?.mealsCount || 0;

  const myMealCost = (myAccount?.expenses?.['Meal'] !== undefined && !isNaN(Number(myAccount.expenses['Meal'])))
    ? Math.round(Number(myAccount.expenses['Meal']))
    : (myAccount?.mealCost || 0);

  // Availability
  const totalIn = availability.filter((a) => a.status === 'in').length;
  const totalOut = availability.filter((a) => a.status === 'out').length;
  const myAvailRecord = availability.find(
    (a) => a.user_id === currentUserId || a.name.toLowerCase() === registeredName.toLowerCase()
  );
  const myCurrentStatus = myAvailRecord?.status || 'in';

  // Recent Grocery
  const groceryExpenses = expensesList.filter(
    (e) => e.category === 'Grocery'
  );

  const recentExpenses = groceryExpenses.map((e) => [
    e.description,
    e.paidBy,
    n(new Date(e.date).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short' })),
    `৳ ${n(Number(e.amount).toLocaleString())}`,
  ]);

  const monthGroceryTotal = expensesList
    .filter((e) => e.category === 'Grocery')
    .reduce((s, e) => s + Number(e.amount || 0), 0);

  // Fixed Costs fallback divisor
  const roommateCount = roommates.length || 1;

  return (
    <div className="min-h-dvh overflow-x-clip bg-[#f3f3f1] text-[#141414]">
      <DashboardHeader
        current="member"
        activeView={activeView}
        onNavigate={onNavigate}
        onToggleRole={onToggleRole}
        registeredName={registeredName}
        hostelName={hostelName}
        broadcastNotice={broadcastNotice}
        onOpenInstallPwa={onOpenInstallPwa}
        onLogout={onLogout}
        isSuperAdmin={isSuperAdmin}
        onOpenSuperAdmin={onOpenSuperAdmin}
        memberRevisionTransactions={memberRevisionTransactions}
        onOpenRevisionModal={onOpenRevisionModal}
        hostelNotices={hostelNotices}
      />

      <main className="dashboard mx-auto flex w-[calc(100%-32px)] flex-col gap-[16px] pb-[32px] lg:max-w-[900px]">
        {/* Dark Hero Card */}
        <section className="flex h-[201px] flex-col justify-between rounded-[24px] bg-[linear-gradient(113.5deg,#212121_0.77%,#000_100%)] px-[23px] py-[19px] text-[#e5e6e1] shadow-xl">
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
              </p>
              <p className="text-[20px] leading-normal">{hostelName}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-[5px]">
            <p className="font-sf-regular text-[6px] text-[#8e8e8e] uppercase">{tr('TOTAL PAID', 'মোট জমা')}</p>
            <p className="font-sf-regular text-[14px] text-[#8e8e8e]">+ {n(totalPaid.toLocaleString())}</p>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-sf-regular text-[14px] text-[#8e8e8e]">{tr('Balance', 'ব্যালেন্স')}</span>
            <span className="font-sf-bold text-[18px]">
              ৳{' '}
              <span className={isDue ? 'text-red-600' : 'text-emerald-400'}>
                {balance > 0 ? `+${n(balance.toFixed(2))}` : n(balance.toFixed(2))}
              </span>
            </span>
          </div>
        </section>

        {/* Member Deposit / Expense / Daily Meal Submission Form (Shown only when Manager toggles ON in Settings; STRICTLY no pencil icon & Paid By locked) */}
        {allowMemberExpenseForm && onSubmitMemberTransaction && registeredName && (
          <section className="flex flex-col gap-[10px]">
            <div className="rounded-[24px] bg-[#e5e6e1] p-[18px] space-y-3">
              {/* Top Pill Tabs: Deposit / Expense [+] | Daily Meal [+] */}
              <div className="flex items-center justify-end gap-[6px]">
                <button
                  type="button"
                  onClick={() => setMemberSubmitTab('expense')}
                  className={`flex h-[26px] items-center rounded-full px-[10px] font-sf-medium text-[11px] leading-none transition-all whitespace-nowrap shadow-xs cursor-pointer ${
                    memberSubmitTab === 'expense'
                      ? 'bg-white text-[#141414]'
                      : 'bg-[#d8d9d4]/70 text-[#555] hover:bg-[#d0d1cc]'
                  }`}
                >
                  <span>{tr('Deposit / Expense', 'জমা / খরচ')}</span>
                  <span
                    className={`ml-1.5 flex h-[15px] w-[15px] items-center justify-center rounded-[3px] text-[10px] font-bold leading-none ${
                      memberSubmitTab === 'expense' ? 'bg-[#ff0000] text-white' : 'bg-black text-white'
                    }`}
                  >
                    +
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setMemberSubmitTab('meal')}
                  className={`flex h-[26px] items-center rounded-full px-[10px] font-sf-medium text-[11px] leading-none transition-all whitespace-nowrap shadow-xs cursor-pointer ${
                    memberSubmitTab === 'meal'
                      ? 'bg-white text-[#141414]'
                      : 'bg-[#d8d9d4]/70 text-[#555] hover:bg-[#d0d1cc]'
                  }`}
                >
                  <span>{tr('Daily Meal', 'দৈনিক মিল')}</span>
                  <span
                    className={`ml-1.5 flex h-[15px] w-[15px] items-center justify-center rounded-[3px] text-[10px] font-bold leading-none ${
                      memberSubmitTab === 'meal' ? 'bg-[#ff0000] text-white' : 'bg-black text-white'
                    }`}
                  >
                    +
                  </span>
                </button>
              </div>

              {memberSubmitTab === 'expense' ? (
                <ExpenseForm
                  roommates={roommates}
                  onAddExpense={onSubmitMemberTransaction}
                  hideEditButton={true}
                  lockPaidByTo={registeredName}
                  submitLabel={tr('Send for Approval', 'অনুমোদনের জন্য পাঠান')}
                />
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const total = mealLogCount + guestMealLogCount;
                    if (total <= 0) return;
                    setSubmittingMealLog(true);
                    try {
                      await onSubmitMemberTransaction({
                        category: 'Daily Meal',
                        amount: total,
                        meal_count: mealLogCount,
                        guest_meal_count: guestMealLogCount,
                        description:
                          mealLogNote.trim() ||
                          tr(
                            `${mealLogCount} meal${guestMealLogCount > 0 ? ` + ${guestMealLogCount} guest` : ''}`,
                            `${n(mealLogCount)} মিল${guestMealLogCount > 0 ? ` + ${n(guestMealLogCount)} অতিথি` : ''}`
                          ),
                        paidBy: registeredName,
                        date: mealLogDate,
                      });
                      setMealLogCount(1);
                      setGuestMealLogCount(0);
                      setMealLogNote('');
                    } finally {
                      setSubmittingMealLog(false);
                    }
                  }}
                  className="space-y-3 text-[#141414]"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="bg-red-50 p-2.5 rounded-xl text-red-600 border border-red-100">
                        <Utensils size={20} />
                      </div>
                      <div>
                        <h3 className="font-sf-bold text-base text-[#141414]">{tr('Submit Daily Meal', 'দৈনিক মিল পাঠান')}</h3>
                        <p className="font-sf-regular text-[10px] text-[#626262] uppercase tracking-wider">
                          {tr('Manager Approval Required', 'ম্যানেজারের অনুমোদন প্রয়োজন')}
                        </p>
                      </div>
                    </div>
                    <div className="relative flex items-center justify-center w-9 h-9 bg-white text-[#626262] rounded-[10px] border border-[#d6d6d6] cursor-pointer">
                      <Calendar size={15} />
                      <input
                        type="date"
                        value={mealLogDate}
                        onChange={(e) => setMealLogDate(e.target.value)}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-sf-medium text-[10px] text-[#626262] uppercase mb-1">
                        {tr('Member (Locked)', 'সদস্য (লকড)')}
                      </label>
                      <div className="w-full px-3 py-2.5 bg-[#f3f3f1] border border-[#d6d6d6] rounded-[12px] font-sf-bold text-xs text-[#626262] capitalize">
                        {registeredName}
                      </div>
                    </div>
                    <div>
                      <label className="block font-sf-medium text-[10px] text-[#626262] uppercase mb-1">
                        {tr('Date', 'তারিখ')}
                      </label>
                      <div className="w-full px-3 py-2.5 bg-white border border-[#d6d6d6] rounded-[12px] font-sf-bold text-xs text-[#141414]">
                        {n(mealLogDate)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-sf-medium text-[10px] text-[#626262] uppercase mb-1">
                        {tr('My Meals', 'আমার মিল')}
                      </label>
                      <div className="grid grid-cols-[34px_1fr_34px] gap-1.5">
                        <button
                          type="button"
                          onClick={() => setMealLogCount((c) => Math.max(0, c - 1))}
                          className="h-[38px] rounded-[10px] bg-white border border-[#d6d6d6] font-sf-bold text-base text-[#141414] cursor-pointer"
                        >
                          -
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={mealLogCount}
                          onChange={(e) => setMealLogCount(Math.max(0, parseInt(e.target.value.replace(/\D/g, '') || '0', 10) || 0))}
                          className="h-[38px] w-full text-center rounded-[10px] bg-white border border-[#d6d6d6] font-sf-bold text-sm text-[#141414] outline-none focus:border-red-500"
                        />
                        <button
                          type="button"
                          onClick={() => setMealLogCount((c) => c + 1)}
                          className="h-[38px] rounded-[10px] bg-white border border-[#d6d6d6] font-sf-bold text-base text-[#141414] cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block font-sf-medium text-[10px] text-[#626262] uppercase mb-1">
                        {tr('Guest Meals', 'অতিথি মিল')}
                      </label>
                      <div className="grid grid-cols-[34px_1fr_34px] gap-1.5">
                        <button
                          type="button"
                          onClick={() => setGuestMealLogCount((c) => Math.max(0, c - 1))}
                          className="h-[38px] rounded-[10px] bg-white border border-[#d6d6d6] font-sf-bold text-base text-[#141414] cursor-pointer"
                        >
                          -
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={guestMealLogCount}
                          onChange={(e) => setGuestMealLogCount(Math.max(0, parseInt(e.target.value.replace(/\D/g, '') || '0', 10) || 0))}
                          className="h-[38px] w-full text-center rounded-[10px] bg-white border border-[#d6d6d6] font-sf-bold text-sm text-[#141414] outline-none focus:border-red-500"
                        />
                        <button
                          type="button"
                          onClick={() => setGuestMealLogCount((c) => c + 1)}
                          className="h-[38px] rounded-[10px] bg-white border border-[#d6d6d6] font-sf-bold text-base text-[#141414] cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block font-sf-medium text-[10px] text-[#626262] uppercase mb-1">
                      {tr('Note (Optional)', 'নোট (ঐচ্ছিক)')}
                    </label>
                    <input
                      type="text"
                      value={mealLogNote}
                      onChange={(e) => setMealLogNote(e.target.value)}
                      placeholder={tr('e.g. Lunch + Dinner', 'যেমন: দুপুর + রাত')}
                      className="w-full p-2.5 bg-white border border-[#d6d6d6] rounded-[12px] font-sf-medium text-xs text-[#141414] outline-none focus:border-red-500 placeholder-[#8e8e8e]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingMealLog || mealLogCount + guestMealLogCount <= 0}
                    className="w-full py-2.5 px-4 bg-[#ff0000] hover:bg-red-700 disabled:opacity-50 text-white rounded-[12px] font-sf-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md shadow-red-600/20 cursor-pointer"
                  >
                    <Send size={13} />
                    <span>{tr('Send Meal for Approval', 'অনুমোদনের জন্য মিল পাঠান')}</span>
                  </button>
                </form>
              )}
            </div>

            {myPendingTransactions.length > 0 && (
              <div className="rounded-[16px] bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Send size={13} className="text-amber-700 shrink-0" />
                  <p className="text-[11px] font-sf-bold text-amber-900 truncate">
                    {tr(
                      `${myPendingTransactions.length} entry waiting for manager approval`,
                      `${n(myPendingTransactions.length)}টি হিসাব ম্যানেজারের অনুমোদনের অপেক্ষায়`
                    )}
                  </p>
                </div>
                <span className="text-[10px] font-sf-black text-amber-700 shrink-0">
                  {tr('Pending', 'অপেক্ষমাণ')}
                </span>
              </div>
            )}
          </section>
        )}

        {/* Meal Cards Rail (Figma Frame 141-3114) */}
        <section className="flex flex-col gap-[14px]">
          <div className="flex items-center justify-between">
            <SectionTitle>{tr('Meal', 'মিল')}</SectionTitle>
          </div>
          <div className="card-rail flex gap-[8px] overflow-x-auto pb-1">
            {/* Card 1: Balance */}
            <article
              onClick={() => onNavigate('meals')}
              className="flex h-[128px] w-[160px] shrink-0 cursor-pointer flex-col justify-between rounded-[16px] bg-[#e5e6e1] px-[10px] py-[8px] hover:bg-[#dedfd9] transition-colors"
              tabIndex={0}
            >
              <div className="flex items-center gap-[6px]">
                <div className="relative flex h-[20px] w-[20px] items-center justify-center shrink-0">
                  <svg className="h-[18px] w-[18px]" viewBox="0 0 18 18" fill="none">
                    {/* Fork */}
                    <path
                      d="M3 2v4a2 2 0 0 0 2 2v8h1.5V8a2 2 0 0 0 2-2V2H7v3.5h-.75V2h-1v3.5H4.5V2H3z"
                      fill="#ff0000"
                    />
                    {/* Knife */}
                    <path
                      d="M12.5 2c0 0-2 2-2 6 0 1.5 1 2 2 2v6h1.5V2h-1.5z"
                      fill="#ff0000"
                    />
                  </svg>
                  <span className="absolute -top-1 -right-1 flex h-[10px] w-[10px] items-center justify-center rounded-full bg-white text-[#ff0000] text-[7.5px] font-bold shadow-xs">
                    ৳
                  </span>
                </div>
                <span className="font-sf-medium text-[13px] text-[#141414]">{tr('Balance', 'ব্যালেন্স')}</span>
              </div>
              <div className="ml-auto flex flex-col items-end">
                <p className="font-sf-regular text-[9px] text-[#626262]">
                  {tr('PAID', 'জমা')} <span className="text-[7.5px] align-super">৳</span>{n(totalPaid)}
                </p>
                <p className="font-sf-bold text-[22px] text-[#141414] leading-tight mt-0.5">
                  <span className="text-[17px] font-sf-medium mr-0.5">৳</span>{n(Math.abs(balance).toFixed(0))}
                </p>
              </div>
            </article>

            {/* Card 2: Sheet */}
            <SheetCard
              showPeople={true}
              peopleCount={roommates?.length || 0}
              roommates={roommates}
              dailyMeals={dailyMeals}
              onClick={() => onNavigate('meals')}
              total={String(calculations?.totalMeals || '0')}
            />

            {/* Card 3: Count & Cost */}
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
                    {tr('BILL', 'মোট খরচ')} <span className="text-[7.5px] align-super">৳</span>{n(Number(myMealCost).toFixed(0))}
                  </p>
                  <p className="font-sf-bold text-[22px] text-[#141414] leading-tight mt-0.5">
                    {n(myMeals)}
                  </p>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* Recent Grocery */}
        <section className="flex flex-col gap-[14px]">
          <div className="flex items-center justify-between">
            <SectionTitle>{tr('Recent Grocery', 'সাম্প্রতিক বাজার')}</SectionTitle>
            <button
              onClick={() => onNavigate('expenses')}
              className="text-[10px] font-sf-semibold text-red-600 hover:underline"
            >
              {tr('View All', 'সব দেখুন')}
            </button>
          </div>
          <BazarDutyStrip
            config={bazarRotation}
            roommates={roommates}
            targetDate={getLocalDateStr()}
            isManager={false}
          />

          <div className="flex min-h-[186px] flex-col rounded-[24px] bg-[#e5e6e1] px-[12px] py-[12px]">
            <div className="max-h-[152px] overflow-y-auto overscroll-contain pr-1 divide-y divide-[#d6d6d6]/70 mini-card-scroll">
              {recentExpenses.map(([title, person, date, amount], idx) => (
                <div
                  className="flex h-[42px] items-center justify-between px-[6px] text-left hover:bg-black/5 transition-colors"
                  key={title + idx}
                >
                  <span className="min-w-0 font-sf-semibold">
                    <span className="block truncate text-[11px] text-[#141414]">{title}</span>
                    <span className="block truncate text-[8px] text-[#6d6d6d]">
                      <span className="text-black font-sf-bold">{person}</span> • {tr('Grocery', 'বাজার')} • {date}
                    </span>
                  </span>
                  <span className="w-[74px] shrink-0 text-right font-sf-semibold text-[11px]">
                    {amount}
                  </span>
                </div>
              ))}
              {recentExpenses.length === 0 && (
                <p className="py-6 text-center text-xs text-[#8e8e8e]">{tr('No grocery records found.', 'কোনো বাজারের হিসাব পাওয়া যায়নি।')}</p>
              )}
            </div>
            <div className="mt-auto flex justify-end gap-[16px] pr-[6px] pt-2 font-sf-semibold text-[12px] border-t border-[#d6d6d6]/60">
              <span className="text-[#626262]">{tr('Month total', 'মাসের মোট')}</span>
              <span className="text-black font-sf-bold">৳ {n(monthGroceryTotal.toLocaleString())}</span>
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
              {tr('Manage', 'দেখুন')}
            </button>
          </div>
          <div className="card-rail flex gap-[8px] overflow-x-auto pb-1">
            <InfoCard due={isDue} title={isDue ? tr('Due', 'বাকি') : tr('Balance', 'ব্যালেন্স')} width="130px">
              <div className="ml-auto flex w-full flex-col items-end gap-[4px] font-sf-medium">
                <p className="font-sf-regular text-[8px] text-[#626262]">{tr('PAID', 'জমা')} ৳ {n(totalPaid.toLocaleString())}</p>
                <p className={`text-[20px] font-sf-bold ${isDue ? 'text-red-600' : 'text-emerald-600'}`}>
                  ৳ {n(Math.abs(balance).toLocaleString())}
                </p>
              </div>
            </InfoCard>
            <InfoCard title={tr('Expenses', 'খরচসমূহ')} width="233px">
              <div
                onClick={() => onNavigate('fixed-costs')}
                className="ml-auto flex w-full flex-col gap-[5px] font-sf-medium text-[10px] text-[#626262] cursor-pointer"
              >
                {fixedCosts.length > 0 ? (
                  fixedCosts.slice(0, 3).map((fc) => {
                    const share = myAccount?.expenses
                      ? Number(myAccount.expenses[fc.category] ?? 0)
                      : Number(fc.amount || 0) / roommateCount;
                    return (
                      <p key={fc.id} className="flex justify-between">
                        <span>{fc.category}</span>
                        <span className="font-sf-semibold text-black">
                          ৳ {n(Math.round(share).toLocaleString())}
                        </span>
                      </p>
                    );
                  })
                ) : (
                  <p className="text-center py-2 text-[#8e8e8e]">{tr('No fixed costs added', 'কোনো ফিক্সড খরচ যোগ করা হয়নি')}</p>
                )}
              </div>
            </InfoCard>
          </div>
        </section>

        {/* Member Availability */}
        <section className="flex flex-col gap-[14px]">
          <div className="flex items-center justify-between">
            <SectionTitle>
              {tr('Member Availability', 'সদস্যদের মিল অবস্থা')}
              {mealCutoffTime && (
                <span className="ml-2 inline-flex items-center gap-1 text-[9px] font-sf-bold text-[#626262] bg-[#e5e6e1] px-2 py-0.5 rounded-full align-middle">
                  <Clock size={9} />
                  {n(formatCutoffTime(mealCutoffTime))}
                  {isPastCutoffTime(mealCutoffTime) ? ` (${tr('Locked', 'লক')})` : ''}
                </span>
              )}
            </SectionTitle>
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
          <SectionTitle>{tr('Meals To Cook', 'আজকের খাবারের মেনু')}</SectionTitle>
          <div className="flex h-[76px] items-center justify-center gap-[24px] rounded-[16px] bg-[#e5e6e1] p-[10px]">
            {[
              [tr('BREAKFAST', 'সকাল'), mealSchedule.breakfast && mealSchedule.breakfast !== '0' ? mealSchedule.breakfast : tr('Roti + Dal', 'রুটি + ডাল')],
              [tr('LUNCH', 'দুপুর'), mealSchedule.lunch && mealSchedule.lunch !== '0' ? mealSchedule.lunch : tr('Rice + Fish', 'ভাত + মাছ')],
              [tr('DINNER', 'রাত'), mealSchedule.dinner && mealSchedule.dinner !== '0' ? mealSchedule.dinner : tr('Rice + Chicken', 'ভাত + মুরগি')],
            ].map(([label, value]) => (
              <div
                className="flex w-[80px] flex-col items-center gap-[4px]"
                key={label}
              >
                <span className="font-sf-semibold text-[8px] text-[#626262] uppercase tracking-wider">
                  {label}
                </span>
                <span className="flex h-[28px] w-full items-center justify-center rounded-[6px] bg-[#f3f3f1] font-sf-bold text-[11px] text-red-600 border border-[#d6d6d6] px-1 truncate">
                  {value}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* MODAL: Member Availability Overview */}
      {showAvailabilityModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overscroll-contain select-none"
          onClick={() => setShowAvailabilityModal(false)}
          onTouchMove={(e) => {
            if (e.target === e.currentTarget) {
              e.preventDefault();
            }
          }}
        >
          <div
            className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl border border-[#d6d6d6] space-y-4 max-h-[80dvh] flex flex-col overscroll-contain select-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Users size={18} className="text-red-600" />
                <h3 className="font-sf-bold text-base text-[#141414]">{tr('Flatmate Availability', 'ফ্ল্যাটমেটদের মিল অবস্থা')}</h3>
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
                const isMe = name.toLowerCase() === registeredName.toLowerCase();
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
