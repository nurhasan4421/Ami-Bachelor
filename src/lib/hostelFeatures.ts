export interface MealWeights {
  breakfast: number;
  lunch: number;
  dinner: number;
}

export const DEFAULT_MEAL_WEIGHTS: MealWeights = {
  breakfast: 1,
  lunch: 1,
  dinner: 1,
};

export interface BazarCustomWeek {
  start_date: string; // YYYY-MM-DD
  end_date: string;   // YYYY-MM-DD
  member: string;
}

export interface BazarRotationConfig {
  enabled: boolean;
  mode: 'daily' | 'weekly';
  start_date: string; // YYYY-MM-DD
  members: string[];
  overrides?: Record<string, string>;
  custom_weeks?: BazarCustomWeek[];
}

export interface PendingTransaction {
  id: string;
  hostel_id: number;
  month_id: string;
  submitted_by_user_id: string;
  submitted_by_name: string;
  category: 'Account' | 'Meal' | 'Grocery' | 'Special' | 'Daily Meal';
  paid_by: string;
  amount: number;
  meal_count?: number;
  guest_meal_count?: number;
  description: string;
  date: string;
  split_among?: string[] | null;
  status: 'pending' | 'needs_revision' | 'approved' | 'rejected';
  manager_comment?: string | null;
  reviewed_by_name?: string | null;
  created_at: string;
  updated_at?: string;
}

/** Formats summary amount or meal count cleanly for PendingTransaction badges. */
export function formatPendingTxValue(
  tx: PendingTransaction,
  tr: (en: string, bn: string) => string,
  n: (v: string | number) => string | number
): string {
  if (tx.category === 'Daily Meal') {
    const m = Math.max(0, Math.round(Number(tx.meal_count || 0)));
    const g = Math.max(0, Math.round(Number(tx.guest_meal_count || 0)));
    if (m > 0 && g > 0) return `${n(m)} ${tr('Meal', 'মিল')} + ${n(g)} ${tr('Guest', 'অতিথি')}`;
    if (g > 0) return `${n(g)} ${tr('Guest Meal', 'অতিথি মিল')}`;
    return `${n(m || tx.amount)} ${tr('Meal', 'মিল')}`;
  }
  return `৳${n(Number(tx.amount).toLocaleString())}`;
}

export interface HostelNoticeItem {
  id: string;
  month_id?: string;
  message: string;
  target_member_id?: string | null;
  category?: string;
  silent?: boolean;
  created_at: string;
}

/** Returns local calendar YYYY-MM-DD (avoids UTC midnight date drift in BST/Asia/Dhaka). */
export function getLocalDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses YYYY-MM-DD into a UTC midnight timestamp for exact calendar-day arithmetic. */
function parseDateKeyUtc(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map((v) => parseInt(v, 10));
  if (!y || !m || !d) return NaN;
  return Date.UTC(y, m - 1, d);
}

/** Adds deltaDays to a YYYY-MM-DD string safely. */
export function addDaysToDateStr(dateStr: string, deltaDays: number): string {
  const ms = parseDateKeyUtc(dateStr);
  if (isNaN(ms)) return getLocalDateStr();
  const dt = new Date(ms + deltaDays * 86400000);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Returns true if current local time is strictly past the configured HH:MM cutoff. */
export function isPastCutoffTime(cutoffTime?: string | null, now: Date = new Date()): boolean {
  if (!cutoffTime || !/^\d{2}:\d{2}$/.test(cutoffTime)) return false;
  const [ch, cm] = cutoffTime.split(':').map(Number);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const cutoffMinutes = ch * 60 + cm;
  return nowMinutes >= cutoffMinutes;
}

/** Formats 24h HH:MM into user-friendly 12h string like 09:30 AM. */
export function formatCutoffTime(cutoffTime?: string | null): string {
  if (!cutoffTime || !/^\d{2}:\d{2}$/.test(cutoffTime)) return '';
  const [h, m] = cutoffTime.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function getMealWeightTotal(weights?: MealWeights | null): number {
  const w = weights || DEFAULT_MEAL_WEIGHTS;
  const total = Number(w.breakfast || 0) + Number(w.lunch || 0) + Number(w.dinner || 0);
  return Math.round(total * 100) / 100;
}

export interface BazarDutySlot {
  date: string;
  endDate: string;
  member: string;
  isOverride: boolean;
}

/** Generates default consecutive 7-day weekly ranges starting from startDate for each member. */
export function buildDefaultWeeklyRanges(startDate: string, members: string[]): BazarCustomWeek[] {
  const base = startDate || getLocalDateStr();
  return members.map((member, idx) => {
    const start = addDaysToDateStr(base, idx * 7);
    const end = addDaysToDateStr(start, 6);
    return { start_date: start, end_date: end, member };
  });
}

/** Computes assigned bazar duty member for targetDateStr plus upcoming turns and week date ranges. */
export function getBazarDutyForDate(
  config: BazarRotationConfig | null | undefined,
  targetDateStr: string = getLocalDateStr(),
  availableMembers: string[] = []
): {
  currentMember: string | null;
  nextMember: string | null;
  currentRange: { start: string; end: string } | null;
  nextRange: { start: string; end: string } | null;
  isOverride: boolean;
  upcoming: BazarDutySlot[];
} {
  if (!config || !config.enabled || !Array.isArray(config.members) || config.members.length === 0) {
    return { currentMember: null, nextMember: null, currentRange: null, nextRange: null, isOverride: false, upcoming: [] };
  }

  // Keep only members that are still active if availableMembers provided
  const activePool =
    availableMembers.length > 0
      ? config.members.filter((m) => availableMembers.some((am) => am.toLowerCase() === m.toLowerCase()))
      : config.members;
  const pool = activePool.length > 0 ? activePool : config.members;
  if (pool.length === 0) {
    return { currentMember: null, nextMember: null, currentRange: null, nextRange: null, isOverride: false, upcoming: [] };
  }

  const startDateKey = config.start_date || targetDateStr;
  const startMs = parseDateKeyUtc(startDateKey);
  const upcoming: BazarDutySlot[] = [];

  if (config.mode === 'weekly') {
    const validCustomWeeks = Array.isArray(config.custom_weeks)
      ? config.custom_weeks.filter((w) => w.start_date && w.end_date && w.member)
      : [];

    if (validCustomWeeks.length > 0) {
      const sortedWeeks = [...validCustomWeeks].sort((a, b) => a.start_date.localeCompare(b.start_date));
      let matchIdx = sortedWeeks.findIndex((w) => w.start_date <= targetDateStr && targetDateStr <= w.end_date);
      if (matchIdx === -1 && targetDateStr < sortedWeeks[0].start_date) {
        // Before first scheduled custom range: show from first configured range onward
        matchIdx = 0;
      }

      if (matchIdx >= 0) {
        for (let i = matchIdx; i < sortedWeeks.length && upcoming.length < 5; i++) {
          const w = sortedWeeks[i];
          const override = config.overrides?.[w.start_date] || (i === matchIdx ? config.overrides?.[targetDateStr] : undefined);
          upcoming.push({
            date: w.start_date,
            endDate: w.end_date,
            member: override || w.member,
            isOverride: Boolean(override),
          });
        }
        // Extend smoothly past the last configured custom week using 7-day cadence
        let cursorStart = addDaysToDateStr(sortedWeeks[sortedWeeks.length - 1].end_date, 1);
        let extIdx = sortedWeeks.length;
        while (upcoming.length < 5) {
          const endD = addDaysToDateStr(cursorStart, 6);
          const override = config.overrides?.[cursorStart];
          const member = override || pool[extIdx % pool.length];
          upcoming.push({ date: cursorStart, endDate: endD, member, isOverride: Boolean(override) });
          cursorStart = addDaysToDateStr(endD, 1);
          extIdx++;
        }
      }
    }

    if (upcoming.length === 0) {
      const baseDate =
        validCustomWeeks.length > 0
          ? addDaysToDateStr(
              [...validCustomWeeks].sort((a, b) => a.end_date.localeCompare(b.end_date)).slice(-1)[0].end_date,
              1
            )
          : startDateKey;
      const baseMs = parseDateKeyUtc(baseDate);
      const targetMs = parseDateKeyUtc(targetDateStr);
      const diffDays = isNaN(baseMs) || isNaN(targetMs) ? 0 : Math.floor((targetMs - baseMs) / 86400000);
      const currentSlot = diffDays >= 0 ? Math.floor(diffDays / 7) : Math.floor((diffDays - 6) / 7);

      for (let i = 0; i < 5; i++) {
        const s = currentSlot + i;
        const slotStart = addDaysToDateStr(baseDate, s * 7);
        const slotEnd = addDaysToDateStr(slotStart, 6);
        const override = config.overrides?.[slotStart] || (i === 0 ? config.overrides?.[targetDateStr] : undefined);
        const idx = ((s % pool.length) + pool.length) % pool.length;
        upcoming.push({
          date: slotStart,
          endDate: slotEnd,
          member: override || pool[idx],
          isOverride: Boolean(override),
        });
      }
    }
  } else {
    const resolveForDay = (dateStr: string): { member: string; isOverride: boolean } => {
      const override = config.overrides?.[dateStr];
      if (override) return { member: override, isOverride: true };
      const targetMs = parseDateKeyUtc(dateStr);
      const diffDays = isNaN(startMs) || isNaN(targetMs) ? 0 : Math.floor((targetMs - startMs) / 86400000);
      const idx = ((diffDays % pool.length) + pool.length) % pool.length;
      return { member: pool[idx], isOverride: false };
    };

    for (let i = 0; i < 7; i++) {
      const dStr = addDaysToDateStr(targetDateStr, i);
      const resolved = resolveForDay(dStr);
      upcoming.push({ date: dStr, endDate: dStr, member: resolved.member, isOverride: resolved.isOverride });
    }
  }

  const first = upcoming[0] || null;
  const second = upcoming[1] || null;

  return {
    currentMember: first?.member || null,
    nextMember: second?.member || null,
    currentRange: first ? { start: first.date, end: first.endDate } : null,
    nextRange: second ? { start: second.date, end: second.endDate } : null,
    isOverride: Boolean(first?.isOverride),
    upcoming,
  };
}
