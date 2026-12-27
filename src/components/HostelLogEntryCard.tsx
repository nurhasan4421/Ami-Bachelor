import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronDown, Edit2, Sparkles } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { getLocalDateStr } from '@/lib/hostelFeatures';

interface HostelLogEntryCardProps {
  roommates: string[];
  lockPaidByTo?: string;
  hideEditButton?: boolean;
  onOpenEditModal?: () => void;
  defaultDailyWeight?: number;
  showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  // Direct manager callbacks
  onAddDeposit?: (person: string, amount: number, date: string) => Promise<void>;
  onAddExpense?: (ed: any) => Promise<void>;
  onAddDailyMeal?: (date: string, person: string, count: number) => void;
  onAddGuestMeal?: (date: string, person: string, count: number) => void;
  onAutoFillTodayMeals?: () => void;
  // Pending submission callback (used in Member mode)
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
  submitButtonLabel?: string;
  requestedTab?: { tab: 'expense' | 'meal'; seq: number };
  prefillExpense?: {
    description: string;
    paidBy?: string;
    category?: 'Account' | 'Meal' | 'Grocery' | 'Special';
    seq: number;
  } | null;
}

export function HostelLogEntryCard({
  roommates,
  lockPaidByTo,
  hideEditButton = false,
  onOpenEditModal,
  defaultDailyWeight = 3,
  showToast,
  onAddDeposit,
  onAddExpense,
  onAddDailyMeal,
  onAddGuestMeal,
  onAutoFillTodayMeals,
  onSubmitMemberTransaction,
  submitButtonLabel,
  requestedTab,
  prefillExpense,
}: HostelLogEntryCardProps) {
  const { tr, n } = useLanguage();
  const todayStr = getLocalDateStr();

  const [activeLogTab, setActiveLogTab] = useState<'expense' | 'meal'>('expense');

  useEffect(() => {
    if (requestedTab?.seq) {
      setActiveLogTab(requestedTab.tab);
    }
  }, [requestedTab?.seq, requestedTab?.tab]);
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Meal Log state
  const [selectedMember, setSelectedMember] = useState(lockPaidByTo || roommates[0] || '');
  const [mealCount, setMealCount] = useState(1);
  const [isGuestMeal, setIsGuestMeal] = useState(false);

  // Deposit / Expense state
  const [expenseCategory, setExpenseCategory] = useState<'Account' | 'Meal' | 'Grocery' | 'Special'>('Grocery');
  const [expensePayer, setExpensePayer] = useState(lockPaidByTo || roommates[0] || '');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDesc, setExpenseDesc] = useState('');
  const [specialSplitMembers, setSpecialSplitMembers] = useState<string[]>(roommates);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (prefillExpense?.seq) {
      setActiveLogTab('expense');
      if (prefillExpense.category) setExpenseCategory(prefillExpense.category);
      if (prefillExpense.description !== undefined) setExpenseDesc(prefillExpense.description);
      if (prefillExpense.paidBy) setExpensePayer(prefillExpense.paidBy);
    }
  }, [prefillExpense?.seq, prefillExpense?.description, prefillExpense?.paidBy, prefillExpense?.category]);

  useEffect(() => {
    setSpecialSplitMembers(roommates);
  }, [roommates]);

  useEffect(() => {
    if (lockPaidByTo) {
      setExpensePayer((prev) => (prev === 'Meal' && expenseCategory === 'Grocery' ? 'Meal' : lockPaidByTo));
      setSelectedMember(lockPaidByTo);
    } else {
      if (!expensePayer && roommates[0]) setExpensePayer(roommates[0]);
      if (!selectedMember && roommates[0]) setSelectedMember(roommates[0]);
    }
  }, [lockPaidByTo, roommates]);

  useEffect(() => {
    if (expenseCategory !== 'Grocery' && expensePayer === 'Meal') {
      setExpensePayer(lockPaidByTo || roommates[0] || '');
    }
  }, [expenseCategory, expensePayer, roommates, lockPaidByTo]);

  // Member can choose their own name OR 'Meal' for Grocery expenses (or their own name for Deposits)
  const effectivePayer = lockPaidByTo
    ? expenseCategory === 'Grocery' && expensePayer === 'Meal'
      ? 'Meal'
      : lockPaidByTo
    : expensePayer;
  const effectiveMealMember = lockPaidByTo || selectedMember;

  const handleSaveTransaction = async () => {
    const numericAmount = parseInt(expenseAmount.replace(/\D/g, '') || '0', 10) || 0;
    if (!numericAmount || numericAmount <= 0) {
      showToast?.(tr('Please enter a valid amount', 'সঠিক টাকার পরিমাণ লিখুন'), 'error');
      return;
    }

    if (!effectivePayer) {
      showToast?.(tr('Please select who paid', 'কে পরিশোধ করেছেন তা নির্বাচন করুন'), 'error');
      return;
    }

    if (expenseCategory === 'Meal' && effectivePayer === 'Meal') {
      showToast?.(
        tr('Meal fund cannot deposit to Meal fund. Select a member.', 'মিল ফান্ড থেকে মিল ফান্ডে জমা দেওয়া যাবে না। একজন সদস্য নির্বাচন করুন।'),
        'error'
      );
      return;
    }

    if (expenseCategory === 'Account' && effectivePayer === 'Meal') {
      showToast?.(tr('Select a member for Account deposit', 'অ্যাকাউন্ট জমার জন্য একজন সদস্য নির্বাচন করুন'), 'error');
      return;
    }

    if (expenseCategory === 'Special' && specialSplitMembers.length === 0) {
      showToast?.(tr('Select at least one member to split', 'ভাগ করার জন্য অন্তত একজন সদস্য নির্বাচন করুন'), 'error');
      return;
    }

    if (onSubmitMemberTransaction) {
      setSubmitting(true);
      try {
        const defaultDesc =
          expenseCategory === 'Meal'
            ? 'Meal Fund Deposit'
            : expenseCategory === 'Account'
            ? 'Account / Fixed Cost Deposit'
            : expenseCategory === 'Special'
            ? 'Special Feast Split'
            : 'Grocery';
        await onSubmitMemberTransaction({
          description: expenseDesc.trim() || defaultDesc,
          amount: numericAmount,
          paidBy: effectivePayer,
          category: expenseCategory,
          date: selectedDate,
          split_among: expenseCategory === 'Special' ? specialSplitMembers : null,
        });
        setExpenseAmount('');
        setExpenseDesc('');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (expenseCategory === 'Meal') {
      if (onAddDeposit) {
        await onAddDeposit(effectivePayer, numericAmount, selectedDate);
        showToast?.(
          tr(`Meal deposit of ৳${numericAmount} added for ${effectivePayer}`, `${effectivePayer}-এর জন্য ৳${n(numericAmount)} মিল জমা হয়েছে`),
          'success'
        );
        setExpenseAmount('');
        setExpenseDesc('');
      } else {
        showToast?.(tr(`Saved meal deposit for ${effectivePayer}`, `${effectivePayer}-এর মিল জমা সংরক্ষিত হয়েছে`));
      }
    } else if (expenseCategory === 'Account') {
      if (onAddExpense) {
        await onAddExpense({
          description: expenseDesc.trim() || 'Account / Fixed Cost Deposit',
          amount: numericAmount,
          paidBy: effectivePayer,
          category: 'Account',
          date: selectedDate,
        });
        showToast?.(
          tr(`Account deposit of ৳${numericAmount} added for ${effectivePayer}`, `${effectivePayer}-এর জন্য ৳${n(numericAmount)} অ্যাকাউন্ট জমা হয়েছে`),
          'success'
        );
        setExpenseAmount('');
        setExpenseDesc('');
      } else {
        showToast?.(tr(`Saved account deposit for ${effectivePayer}`, `${effectivePayer}-এর অ্যাকাউন্ট জমা সংরক্ষিত হয়েছে`));
      }
    } else if (expenseCategory === 'Special') {
      if (onAddExpense) {
        await onAddExpense({
          description: expenseDesc.trim() || 'Special Feast Split',
          amount: numericAmount,
          paidBy: effectivePayer,
          category: 'Special',
          date: selectedDate,
          split_among: specialSplitMembers,
        });
        setExpenseAmount('');
        setExpenseDesc('');
      }
    } else if (onAddExpense) {
      await onAddExpense({
        description: expenseDesc.trim() || 'Grocery',
        amount: numericAmount,
        paidBy: effectivePayer,
        category: 'Grocery',
        date: selectedDate,
      });
      showToast?.(tr(`Grocery expense of ৳${numericAmount} added`, `৳${n(numericAmount)} বাজার খরচ যোগ হয়েছে`), 'success');
      setExpenseAmount('');
      setExpenseDesc('');
    } else {
      showToast?.(tr(`Saved grocery expense of ৳${numericAmount}`, `৳${n(numericAmount)} বাজার খরচ সংরক্ষিত হয়েছে`));
    }
  };

  const handleSaveMeal = async () => {
    if (!effectiveMealMember) {
      showToast?.(tr('Please select a member', 'অনুগ্রহ করে একজন সদস্য নির্বাচন করুন'), 'error');
      return;
    }
    if (mealCount <= 0) {
      showToast?.(tr('Meal count must be at least 1', 'মিল সংখ্যা কমপক্ষে ১ হতে হবে'), 'error');
      return;
    }

    if (onSubmitMemberTransaction) {
      setSubmitting(true);
      try {
        await onSubmitMemberTransaction({
          category: 'Daily Meal',
          amount: mealCount,
          meal_count: isGuestMeal ? 0 : mealCount,
          guest_meal_count: isGuestMeal ? mealCount : 0,
          description: isGuestMeal
            ? tr(`${mealCount} guest meal(s)`, `${n(mealCount)}টি অতিথি মিল`)
            : tr(`${mealCount} meal(s)`, `${n(mealCount)}টি মিল`),
          paidBy: effectiveMealMember,
          date: selectedDate,
        });
        setMealCount(1);
        setIsGuestMeal(false);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (isGuestMeal && onAddGuestMeal) {
      onAddGuestMeal(selectedDate, effectiveMealMember, mealCount);
      setIsGuestMeal(false);
    } else if (onAddDailyMeal) {
      onAddDailyMeal(selectedDate, effectiveMealMember, mealCount);
      showToast?.(
        tr(`Logged ${mealCount} meal(s) for ${effectiveMealMember}`, `${effectiveMealMember}-এর জন্য ${n(mealCount)}টি মিল যোগ হয়েছে`),
        'success'
      );
    } else {
      showToast?.(tr(`Saved ${mealCount} meal(s) for ${effectiveMealMember}`, `${effectiveMealMember}-এর জন্য ${n(mealCount)}টি মিল সংরক্ষিত হয়েছে`));
    }
  };

  const payerOptions = lockPaidByTo
    ? expenseCategory === 'Grocery'
      ? [lockPaidByTo, 'Meal']
      : [lockPaidByTo]
    : expenseCategory === 'Grocery'
    ? [...roommates, 'Meal']
    : roommates;

  const isPaidByLocked = Boolean(lockPaidByTo && payerOptions.length <= 1);

  const memberOptions = lockPaidByTo ? [lockPaidByTo] : roommates;

  return (
    <div className="rounded-[20px] bg-[#e5e6e1] p-[16px] shadow-sm flex flex-col gap-[16px]">
      {/* Top controls: Deposit / Expense [+] | Meal Log [+] | (optional Pencil) | Calendar */}
      <div className="flex items-center justify-end gap-[6px]">
        <button
          type="button"
          onClick={() => setActiveLogTab('expense')}
          className={`flex h-[26px] items-center rounded-full px-[10px] font-sf-medium text-[11px] leading-none transition-all whitespace-nowrap shadow-xs cursor-pointer ${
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
          className={`flex h-[26px] items-center rounded-full px-[10px] font-sf-medium text-[11px] leading-none transition-all whitespace-nowrap shadow-xs cursor-pointer ${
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

        {!hideEditButton && onOpenEditModal && (
          <button
            type="button"
            onClick={onOpenEditModal}
            title={tr('Delete Logged Entries', 'লিপিবদ্ধ এন্ট্রি মুছুন')}
            className="flex h-[26px] w-[26px] items-center justify-center rounded-[8px] bg-white text-[#333] shadow-xs hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Edit2 size={13} />
          </button>
        )}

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
        <div className="flex flex-col gap-[14px]">
          <div className="grid grid-cols-2 gap-x-[12px] gap-y-[12px]">
            {/* Category */}
            <div className="flex flex-col gap-[6px]">
              <label className="font-sf-medium text-[12px] text-[#141414]">{tr('Category', 'খাত')}</label>
              <div className="relative">
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value as any)}
                  className="h-[38px] w-full appearance-none rounded-[10px] bg-[#f5f5f5] px-[12px] font-sf-bold text-[13px] text-red-600 outline-none border border-transparent focus:border-red-500 cursor-pointer"
                >
                  <option value="Account" className="text-black font-sf-medium">
                    {tr('Account (Fixed Cost)', 'অ্যাকাউন্ট (ফিক্সড খরচ)')}
                  </option>
                  <option value="Meal" className="text-black font-sf-medium">
                    {tr('Meal [ personal ]', 'মিল [ ব্যক্তিগত ]')}
                  </option>
                  <option value="Grocery" className="text-black font-sf-medium">
                    {tr('Grocery', 'বাজার')}
                  </option>
                  <option value="Special" className="text-black font-sf-medium">
                    {tr('Special / Feast Split', 'বিশেষ / ফিস্ট ভাগ')}
                  </option>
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
                  value={effectivePayer}
                  disabled={isPaidByLocked}
                  onChange={(e) => setExpensePayer(e.target.value)}
                  className={`h-[38px] w-full appearance-none rounded-[10px] bg-[#f5f5f5] px-[12px] font-sf-medium text-[13px] text-[#141414] outline-none border border-transparent focus:border-red-500 capitalize ${
                    isPaidByLocked ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'
                  }`}
                >
                  {payerOptions.map((r) => (
                    <option key={r} value={r}>
                      {r === 'Meal'
                        ? lockPaidByTo
                          ? `${lockPaidByTo} | ${tr('Meal', 'মিল')}`
                          : tr('Meal (Group Fund)', 'মিল (গ্রুপ ফান্ড)')
                        : r}
                    </option>
                  ))}
                </select>
                {!isPaidByLocked && (
                  <ChevronDown
                    size={14}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8e8e8e]"
                  />
                )}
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
                <span>
                  {tr('Split Among', 'যাদের মধ্যে ভাগ হবে')} ({n(specialSplitMembers.length)})
                </span>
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
            disabled={submitting}
            onClick={handleSaveTransaction}
            className="h-[40px] w-full rounded-[10px] bg-[#ff0000] font-sf-semibold text-[14px] text-white hover:bg-red-700 active:scale-[0.99] transition-all shadow-md shadow-red-600/20 disabled:opacity-50 cursor-pointer"
          >
            {submitButtonLabel || tr('Save', 'সংরক্ষণ করুন')}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-[14px]">
          <div className="grid grid-cols-2 gap-[12px] items-end">
            {/* Member */}
            <div className="flex flex-col gap-[6px]">
              <label className="font-sf-medium text-[12px] text-[#141414]">{tr('Member', 'সদস্য')}</label>
              <div className="relative">
                <select
                  value={effectiveMealMember}
                  disabled={Boolean(lockPaidByTo)}
                  onChange={(e) => setSelectedMember(e.target.value)}
                  className={`h-[38px] w-full appearance-none rounded-[10px] bg-[#f5f5f5] px-[12px] font-sf-medium text-[13px] text-[#141414] outline-none border border-transparent focus:border-red-500 capitalize ${
                    lockPaidByTo ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'
                  }`}
                >
                  {!lockPaidByTo && (
                    <option value="" disabled>
                      {tr('Select Member...', 'সদস্য নির্বাচন করুন...')}
                    </option>
                  )}
                  {memberOptions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                {!lockPaidByTo && (
                  <ChevronDown
                    size={14}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8e8e8e]"
                  />
                )}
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
                  onChange={(e) =>
                    setMealCount(Math.max(0, parseInt(e.target.value.replace(/\D/g, '') || '0', 10) || 0))
                  }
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
                title={tr(
                  `Fill ${defaultDailyWeight} meals for IN members`,
                  `চালু সদস্যদের জন্য ${n(defaultDailyWeight)} মিল যোগ করুন`
                )}
              >
                <Sparkles size={12} className="text-red-600" />
                <span>{tr('Auto-Fill IN', 'অটো-মিল (IN)')}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleSaveMeal}
            className="h-[40px] w-full rounded-[10px] bg-[#ff0000] font-sf-semibold text-[14px] text-white hover:bg-red-700 active:scale-[0.99] transition-all shadow-md shadow-red-600/20 disabled:opacity-50 cursor-pointer"
          >
            {submitButtonLabel || tr('Save', 'সংরক্ষণ করুন')}
          </button>
        </div>
      )}
    </div>
  );
}
