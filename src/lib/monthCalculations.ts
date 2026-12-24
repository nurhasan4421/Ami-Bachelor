export interface CalcRoommate {
  id: string;
  name: string;
  user_id?: string | null;
  role?: string;
  plan?: 'both' | 'meal' | 'flat';
}

export interface CalcExpense {
  id: string;
  description: string;
  amount: number;
  category: string;
  paidBy: string;
  date: string;
  split_among?: string[] | null;
}

export interface CalcDailyMeal {
  id?: string;
  date: string;
  meals: { [person: string]: number };
  guest_meals?: { [person: string]: number };
}

export interface CalcFixedCost {
  id?: string | number;
  category: string;
  amount: number;
}

export interface CalcFoodDeposit {
  id: string;
  person: string;
  amount: number;
  date: string;
}

export interface CalcMonthMeta {
  id: string;
  name: string;
  carryover_enabled?: boolean;
  carryover_balances?: Record<string, number>;
  carryover_source_month_id?: string | null;
}

export type BalanceStatus = 'credited' | 'debited' | 'settled';

export interface AccountTransactionItem {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'deposit' | 'expense';
}

export interface MemberAccountSummary {
  name: string;
  userId: string | null;
  plan: 'both' | 'meal' | 'flat';
  expenses: Record<string, number>;
  paid: number;
  manualAdjustment: number;
  totalBill: number;
  /** Positive = Credited (in credit), Negative = Debited (payment due) */
  netBalance: number;
  status: BalanceStatus;
  transactions: AccountTransactionItem[];
}

export interface MonthMealStat {
  person: string;
  meals: number;
  guestMeals: number;
  mealCost: number;
  groceryPaid: number;
  depositsMade: number;
  totalContribution: number;
  balance: number;
  plan: 'both' | 'meal' | 'flat';
}

export interface MonthCalculationResult {
  groupFundBalance: number;
  totalDeposits: number;
  totalMealCost: number;
  costPerMeal: number;
  totalMeals: number;
  mealStats: MonthMealStat[];
  indAccounts: MemberAccountSummary[];
}

const safeNum = (v: unknown): number => parseFloat(String(v ?? '0')) || 0;

/**
 * Rounds currency/hostel calculation values to the nearest whole integer
 * symmetrically around zero (normalizing -0 to 0).
 */
export function roundWhole(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round(Math.abs(value));
  if (rounded === 0) return 0;
  return value < 0 ? -rounded : rounded;
}

export function getBalanceStatus(netBalance: number): BalanceStatus {
  const whole = roundWhole(netBalance);
  if (whole === 0) return 'settled';
  return whole > 0 ? 'credited' : 'debited';
}

export function canonicalMemberKey(userId?: string | null, name?: string): string {
  if (userId) return `uid:${userId}`;
  return `name:${String(name || '').trim().toLowerCase()}`;
}

export function calculateMonthAccounts(params: {
  monthId: string;
  monthMeta?: CalcMonthMeta | null;
  roommatesData: CalcRoommate[];
  expenses: CalcExpense[];
  dailyMeals: CalcDailyMeal[];
  fixedCosts: CalcFixedCost[];
  foodDeposits: CalcFoodDeposit[];
  manualAdjustments: Record<string, number>;
  excludeCarryover?: boolean;
}): MonthCalculationResult {
  const {
    monthId,
    monthMeta,
    roommatesData,
    expenses,
    dailyMeals,
    fixedCosts,
    foodDeposits,
    manualAdjustments,
    excludeCarryover = false,
  } = params;

  const roommates = roommatesData.map((r) => r.name);

  // 1. Deposits to Meal fund: food_deposits, expenses with category 'Meal', or legacy 'Deposit'
  const mealDepositsFromExpenses = expenses.filter(
    (e) => e.category === 'Meal' || e.category === 'Deposit'
  );
  const unifiedMealDeposits = [
    ...foodDeposits,
    ...mealDepositsFromExpenses.map((e) => ({
      id: e.id,
      person: e.paidBy,
      amount: e.amount,
      date: e.date,
      category: 'Meal',
    })),
  ];

  // 2. Deposits to Account (Fixed Costs)
  const accountDeposits = expenses.filter(
    (e) => e.category === 'Account' || e.category === 'Fixed Cost'
  );

  const totalDeposits = unifiedMealDeposits.reduce((sum, d) => sum + safeNum(d.amount), 0);
  const groupFundSpent = expenses
    .filter((e) => e.paidBy === 'Meal')
    .reduce((sum, e) => sum + safeNum(e.amount), 0);
  const groupFundBalance = roundWhole(totalDeposits - groupFundSpent);

  const totalMealCost = expenses
    .filter((e) => e.category !== 'Special' && (e.paidBy === 'Meal' || e.category === 'Grocery'))
    .reduce((sum, e) => sum + safeNum(e.amount), 0);

  const totalMeals = dailyMeals.reduce((sum, day) => {
    const reg = Object.values(day.meals || {}).reduce((s, c) => s + safeNum(c), 0);
    const gst = Object.values(day.guest_meals || {}).reduce((s, c) => s + safeNum(c), 0);
    return sum + reg + gst;
  }, 0);

  const costPerMeal = totalMeals > 0 ? totalMealCost / totalMeals : 0;

  const getRoommatePlan = (personName: string): 'both' | 'meal' | 'flat' => {
    try {
      const rm = roommatesData.find((r) => r.name.toLowerCase() === personName.toLowerCase());
      if (rm?.plan === 'meal' || rm?.plan === 'flat' || rm?.plan === 'both') {
        return rm.plan;
      }
      if (typeof localStorage !== 'undefined') {
        const mapKey = `ami_member_plans_${monthId || 'default'}`;
        const savedMap = JSON.parse(localStorage.getItem(mapKey) || '{}');
        return savedMap[personName.toLowerCase()] || (rm ? savedMap[rm.id] : undefined) || 'both';
      }
      return 'both';
    } catch {
      return 'both';
    }
  };

  const flatEligibleCount = Math.max(
    1,
    roommates.filter((p) => {
      const plan = getRoommatePlan(p);
      return plan === 'flat' || plan === 'both';
    }).length
  );

  const mealEligibleCount = Math.max(
    1,
    roommates.filter((p) => {
      const plan = getRoommatePlan(p);
      return plan === 'meal' || plan === 'both';
    }).length
  );

  const mealStats: MonthMealStat[] = roommates.map((person) => {
    const plan = getRoommatePlan(person);
    const isMealMember = plan === 'meal' || plan === 'both';
    const regularMeals = isMealMember
      ? dailyMeals.reduce((sum, day) => sum + Number(day.meals?.[person] || 0), 0)
      : 0;
    const guestMeals = isMealMember
      ? dailyMeals.reduce((sum, day) => sum + Number((day.guest_meals || {})[person] || 0), 0)
      : 0;
    const meals = regularMeals + guestMeals;
    const mealCost = roundWhole(meals * costPerMeal);
    const groceryPaid = expenses
      .filter((e) => e.paidBy === person && e.category === 'Grocery')
      .reduce((s, e) => s + Number(e.amount), 0);
    const depositsMade = unifiedMealDeposits
      .filter((d) => d.person === person)
      .reduce((s, d) => s + Number(d.amount), 0);
    const totalCont = roundWhole(groceryPaid + depositsMade);
    return {
      person,
      meals,
      guestMeals,
      mealCost,
      groceryPaid: roundWhole(groceryPaid),
      depositsMade: roundWhole(depositsMade),
      totalContribution: totalCont,
      balance: roundWhole(totalCont - mealCost),
      plan,
    };
  });

  const indAccounts: MemberAccountSummary[] = roommates.map((person) => {
    const rm = roommatesData.find((r) => r.name.toLowerCase() === person.toLowerCase());
    const plan = getRoommatePlan(person);
    const isMealMember = plan === 'meal' || plan === 'both';
    const isFlatMember = plan === 'flat' || plan === 'both';

    const mealDepositsMade = unifiedMealDeposits
      .filter((d) => d.person === person)
      .reduce((s, d) => s + safeNum(d.amount), 0);
    const accountDepositsMade = accountDeposits
      .filter((e) => e.paidBy === person)
      .reduce((s, e) => s + safeNum(e.amount), 0);
    const groceryPaid = expenses
      .filter((e) => e.paidBy === person && e.category === 'Grocery')
      .reduce((s, e) => s + safeNum(e.amount), 0);
    const otherDirectPaid = expenses
      .filter(
        (e) =>
          e.paidBy === person &&
          !['Meal', 'Account', 'Grocery', 'Deposit'].includes(e.category)
      )
      .reduce((s, e) => s + safeNum(e.amount), 0);

    const dynamicExpenses: Record<string, number> = {};
    fixedCosts.forEach((fc) => {
      const isChef = fc.category.trim().toLowerCase() === 'chef';
      if (isChef) {
        if (isMealMember) {
          dynamicExpenses[fc.category] = roundWhole(safeNum(fc.amount) / mealEligibleCount);
        }
      } else if (isFlatMember) {
        dynamicExpenses[fc.category] = roundWhole(safeNum(fc.amount) / flatEligibleCount);
      }
    });

    if (isMealMember) {
      const myRegMeals = dailyMeals.reduce((s, d) => s + Number(d.meals?.[person] || 0), 0);
      const myGuestMeals = dailyMeals.reduce(
        (s, d) => s + Number((d.guest_meals || {})[person] || 0),
        0
      );
      dynamicExpenses['Meal'] = roundWhole((myRegMeals + myGuestMeals) * costPerMeal);
    }

    const specialSplitTotal = expenses
      .filter((e) => e.category === 'Special')
      .reduce((sum, e) => {
        const participants =
          Array.isArray(e.split_among) && e.split_among.length > 0 ? e.split_among : roommates;
        const isIncluded = participants.some(
          (p) => p.trim().toLowerCase() === person.trim().toLowerCase()
        );
        if (!isIncluded || participants.length === 0) return sum;
        return sum + safeNum(e.amount) / participants.length;
      }, 0);
    if (roundWhole(specialSplitTotal) > 0) {
      dynamicExpenses['Special Feast'] = roundWhole(specialSplitTotal);
    }

    const pMealDeposits: AccountTransactionItem[] = unifiedMealDeposits
      .filter((d) => d.person === person)
      .map((d) => ({
        id: d.id,
        date: d.date,
        description: 'Meal Fund Deposit',
        amount: safeNum(d.amount),
        type: 'deposit',
      }));
    const pAccountDeposits: AccountTransactionItem[] = accountDeposits
      .filter((e) => e.paidBy === person)
      .map((e) => ({
        id: e.id,
        date: e.date,
        description: e.description || 'Account / Fixed Cost Deposit',
        amount: safeNum(e.amount),
        type: 'deposit',
      }));
    const pGrocery: AccountTransactionItem[] = expenses
      .filter((e) => e.paidBy === person && e.category === 'Grocery')
      .map((e) => ({
        id: e.id,
        date: e.date,
        description: e.description,
        amount: safeNum(e.amount),
        type: 'expense',
      }));
    const pOtherExps: AccountTransactionItem[] = expenses
      .filter(
        (e) =>
          e.paidBy === person &&
          !['Meal', 'Account', 'Grocery', 'Deposit'].includes(e.category)
      )
      .map((e) => ({
        id: e.id,
        date: e.date,
        description: e.description,
        amount: safeNum(e.amount),
        type: 'expense',
      }));

    const pTransactions = [...pMealDeposits, ...pAccountDeposits, ...pGrocery, ...pOtherExps].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    const totalPaid = roundWhole(mealDepositsMade + accountDepositsMade + groceryPaid + otherDirectPaid);
    const carryoverAdj =
      !excludeCarryover && monthMeta?.carryover_enabled
        ? safeNum(monthMeta?.carryover_balances?.[person])
        : 0;
    const manualAdjustment = roundWhole(safeNum(manualAdjustments[person]) + carryoverAdj);
    const totalBill = roundWhole(
      Object.values(dynamicExpenses).reduce((a, b) => a + b, 0) + manualAdjustment
    );
    const netBalance = roundWhole(totalPaid - totalBill);

    return {
      name: person,
      userId: rm?.user_id || null,
      plan,
      expenses: dynamicExpenses,
      paid: totalPaid,
      manualAdjustment,
      totalBill,
      netBalance,
      status: getBalanceStatus(netBalance),
      transactions: pTransactions,
    };
  });

  return {
    groupFundBalance,
    totalDeposits,
    totalMealCost,
    costPerMeal,
    totalMeals,
    mealStats,
    indAccounts,
  };
}

export interface MonthDataset {
  month: CalcMonthMeta;
  roommatesData: CalcRoommate[];
  expenses: CalcExpense[];
  dailyMeals: CalcDailyMeal[];
  fixedCosts: CalcFixedCost[];
  foodDeposits: CalcFoodDeposit[];
  manualAdjustments: Record<string, number>;
}

export interface MmcMemberMonthEntry {
  monthId: string;
  monthName: string;
  totalBill: number;
  paid: number;
  netBalance: number;
  status: BalanceStatus;
  carryoverExcluded: boolean;
}

export interface MmcMemberAggregate {
  key: string;
  name: string;
  userId: string | null;
  totalBill: number;
  totalPaid: number;
  netBalance: number;
  status: BalanceStatus;
  months: MmcMemberMonthEntry[];
}

export interface MmcAggregateResult {
  includedMonths: Array<{ id: string; name: string; carryoverExcluded: boolean }>;
  members: MmcMemberAggregate[];
  totalCredited: number;
  totalDebited: number;
  netCombined: number;
}

export function computeMultiMonthCalculation(params: {
  datasets: MonthDataset[];
  selectedMonthIds: string[];
  /** Optional per-month selected member canonical keys; if omitted for a month, all members in that month are included */
  selectedMembersByMonth?: Record<string, string[]>;
  excludeInterMonthCarryover?: boolean;
}): MmcAggregateResult {
  const {
    datasets,
    selectedMonthIds,
    selectedMembersByMonth,
    excludeInterMonthCarryover = true,
  } = params;

  const selectedSet = new Set(selectedMonthIds);
  const includedMonths: Array<{ id: string; name: string; carryoverExcluded: boolean }> = [];
  const memberMap = new Map<string, MmcMemberAggregate>();

  for (const ds of datasets) {
    if (!selectedSet.has(ds.month.id)) continue;

    const carryoverExcluded = Boolean(
      excludeInterMonthCarryover &&
        ds.month.carryover_enabled &&
        ds.month.carryover_source_month_id &&
        selectedSet.has(ds.month.carryover_source_month_id)
    );

    const calc = calculateMonthAccounts({
      monthId: ds.month.id,
      monthMeta: ds.month,
      roommatesData: ds.roommatesData,
      expenses: ds.expenses,
      dailyMeals: ds.dailyMeals,
      fixedCosts: ds.fixedCosts,
      foodDeposits: ds.foodDeposits,
      manualAdjustments: ds.manualAdjustments,
      excludeCarryover: carryoverExcluded,
    });

    const allowedKeys = selectedMembersByMonth?.[ds.month.id]
      ? new Set(selectedMembersByMonth[ds.month.id])
      : null;

    let anyIncludedInMonth = false;

    for (const acc of calc.indAccounts) {
      const key = canonicalMemberKey(acc.userId, acc.name);
      if (allowedKeys && !allowedKeys.has(key)) continue;

      anyIncludedInMonth = true;
      const existing = memberMap.get(key);
      const monthEntry: MmcMemberMonthEntry = {
        monthId: ds.month.id,
        monthName: ds.month.name,
        totalBill: acc.totalBill,
        paid: acc.paid,
        netBalance: acc.netBalance,
        status: acc.status,
        carryoverExcluded,
      };

      if (existing) {
        existing.totalBill += acc.totalBill;
        existing.totalPaid += acc.paid;
        existing.netBalance += acc.netBalance;
        existing.status = getBalanceStatus(existing.netBalance);
        existing.months.push(monthEntry);
      } else {
        memberMap.set(key, {
          key,
          name: acc.name,
          userId: acc.userId,
          totalBill: acc.totalBill,
          totalPaid: acc.paid,
          netBalance: acc.netBalance,
          status: acc.status,
          months: [monthEntry],
        });
      }
    }

    if (anyIncludedInMonth || !allowedKeys || allowedKeys.size > 0) {
      includedMonths.push({
        id: ds.month.id,
        name: ds.month.name,
        carryoverExcluded,
      });
    }
  }

  const members = Array.from(memberMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  let totalCredited = 0;
  let totalDebited = 0;
  for (const m of members) {
    const net = roundWhole(m.netBalance);
    if (net > 0) totalCredited += net;
    else if (net < 0) totalDebited += Math.abs(net);
  }

  return {
    includedMonths,
    members,
    totalCredited: roundWhole(totalCredited),
    totalDebited: roundWhole(totalDebited),
    netCombined: roundWhole(totalCredited - totalDebited),
  };
}

function sanitizeFileSlug(value: string): string {
  return String(value ?? '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Builds a concise, filesystem-safe PDF report filename dynamically reflecting
 * selected month names, selected member name(s), and hostel name.
 */
export function buildMmcReportFilename(
  res: MmcAggregateResult,
  hostelName: string
): string {
  const monthSlugs = res.includedMonths
    .map((m) => sanitizeFileSlug(m.name))
    .filter(Boolean);

  let monthsPart = 'All_Months';
  if (monthSlugs.length > 0 && monthSlugs.length <= 3) {
    monthsPart = monthSlugs.join('_');
  } else if (monthSlugs.length > 3) {
    monthsPart = `${monthSlugs.slice(0, 2).join('_')}_+${monthSlugs.length - 2}_Months`;
  }

  const memberSlugs = res.members
    .map((m) => sanitizeFileSlug(m.name))
    .filter(Boolean);

  let membersPart = '';
  if (memberSlugs.length === 1) {
    membersPart = memberSlugs[0];
  } else if (memberSlugs.length === 2 || memberSlugs.length === 3) {
    membersPart = memberSlugs.join('_');
  } else if (memberSlugs.length > 3) {
    membersPart = `${memberSlugs[0]}_+${memberSlugs.length - 1}_Members`;
  }

  const hostelPart = sanitizeFileSlug(hostelName);

  const raw = ['MMC_Report', monthsPart, membersPart, hostelPart]
    .filter(Boolean)
    .join('_');

  return raw.length > 120 ? raw.slice(0, 120).replace(/_+$/g, '') : raw;
}
