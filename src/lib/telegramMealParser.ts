export interface ParsedMealEntry {
  type: 'meal';
  dateStr: string; // YYYY-MM-DD
  displayDate: string; // "Sunday, November 5, 2026"
  meals: Record<string, number>;
  totalMeals: number;
  hasExplicitDate: boolean;
}

export interface ParsedExpenseEntry {
  type: 'expense';
  dateStr: string;
  displayDate: string;
  category: 'Account' | 'Meal' | 'Grocery';
  paidBy: string;
  amount: number;
  calculatedAmount: number;
  description: string;
  isAmountMismatch: boolean;
  statedAmount: number;
  hasExplicitDate: boolean;
}

export type ParsedTelegramEntry = ParsedMealEntry | ParsedExpenseEntry;

export function normalizeText(text: string): string {
  const banglaDigits: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
  };
  return text
    .replace(/[০-৯]/g, (d) => banglaDigits[d] || d)
    .trim();
}

/**
 * Transliterates Bengali letters to phonetic Latin representation
 * Allows matching Bangla script names (মেহেদী, আজমাইন, নুর, তানভীর, শাকিল)
 * directly against registered English flatmate names.
 */
export function banglaToLatin(str: string): string {
  const map: Record<string, string> = {
    'অ': 'o', 'আ': 'a', 'ই': 'i', 'ঈ': 'i', 'উ': 'u', 'ঊ': 'u', 'ঋ': 'ri', 'এ': 'e', 'ঐ': 'oi', 'ও': 'o', 'ঔ': 'ou',
    'ক': 'k', 'খ': 'kh', 'গ': 'g', 'ঘ': 'gh', 'ঙ': 'ng',
    'চ': 'c', 'ছ': 'ch', 'জ': 'j', 'ঝ': 'jh', 'ঞ': 'n',
    'ট': 't', 'ঠ': 'th', 'ড': 'd', 'ঢ': 'dh', 'ণ': 'n',
    'ত': 't', 'থ': 'th', 'দ': 'd', 'ধ': 'dh', 'ন': 'n',
    'প': 'p', 'ফ': 'f', 'ব': 'b', 'ভ': 'v', 'ম': 'm',
    'য': 'j', 'র': 'r', 'ল': 'l', 'শ': 'sh', 'ষ': 'sh', 'স': 's', 'হ': 'h',
    'ড়': 'r', 'ঢ়': 'rh', 'য়': 'y', 'ৎ': 't',
    'া': 'a', 'ি': 'i', 'ী': 'i', 'ু': 'u', 'ূ': 'u', 'ৃ': 'ri', 'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou',
    '্': '', 'ং': 'ng', 'ঃ': '', 'ঁ': ''
  };
  return str.split('').map((c) => (map[c] !== undefined ? map[c] : c)).join('');
}

export function formatDisplayDate(date: Date): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${days[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1];
      else dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

/**
 * Phonetic normalizer for Bengali transliteration variations:
 * - j <-> z (ajmain <-> azmain)
 * - e <-> a (mehedi <-> mahadi <-> mahedi)
 * - ee <-> i, oo <-> u
 * - sh <-> s (shakil <-> sakil)
 * - kh <-> k, ph <-> f
 */
export function phoneticKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/ph/g, 'f')
    .replace(/z/g, 'j')
    .replace(/sh/g, 's')
    .replace(/kh/g, 'k')
    .replace(/gh/g, 'g')
    .replace(/th/g, 't')
    .replace(/dh/g, 'd')
    .replace(/bh/g, 'b')
    .replace(/ch/g, 'c')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/y$/g, 'i')
    .replace(/e/g, 'a');
}

const RESERVED_KEYWORDS = new Set([
  'meal', 'meals', 'mil', 'baki', 'sobai', 'shobai', 'shob', 'sob', 'others', 'rest',
  'tarikh', 'traikh', 'tarik', 'tarike', 'date', 'today', 'aj', 'ajke', 'ajker', 'kal', 'kalke',
  'kalker', 'yesterday', 'off', 'bondho', 'nai', 'cancel', 'zero', 'half', 'ek', 'dui',
  'tin', 'char', 'total', 'mot', 'subtotal', 'bazar', 'deposit', 'expense', 'and', 'ebong',
  'ar', 'plus', 'er', 'ta', 'ti', 'taka', 'tk',
  'বাকি', 'সবাই', 'সব', 'মিল', 'খাবার', 'তারিখ', 'আজ', 'আজকে', 'কাল', 'কালকে', 'গতকাল'
]);

export function extractDateFromText(text: string, referenceDate: Date = new Date()): { date: Date; textWithoutDate: string; hasExplicitDate: boolean } {
  const normalized = normalizeText(text);
  const now = new Date(referenceDate);

  // Check yesterday
  const yesterdayPat = /(?:^|\s|[.,;:!?-])(yesterday|kal|kalke|kaler|gothokal|goto\s*kal|গতকাল|কালকে|কাল)(?=\s|[.,;:!?-]|$)/iu;
  if (yesterdayPat.test(normalized)) {
    const yDay = new Date(now);
    yDay.setDate(yDay.getDate() - 1);
    const cleaned = normalized.replace(yesterdayPat, ' ');
    return { date: yDay, textWithoutDate: cleaned, hasExplicitDate: true };
  }

  // Check today
  const todayPat = /(?:^|\s|[.,;:!?-])(today|aj|ajke|ajker|আজ|আজকে|আজকের)(?=\s|[.,;:!?-]|$)/iu;
  if (todayPat.test(normalized)) {
    const cleaned = normalized.replace(todayPat, ' ');
    return { date: now, textWithoutDate: cleaned, hasExplicitDate: true };
  }

  // Check explicit ISO YYYY-MM-DD
  const isoMatch = normalized.match(/\b(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})\b/);
  if (isoMatch) {
    const parsed = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    const cleaned = normalized.replace(isoMatch[0], ' ');
    return { date: parsed, textWithoutDate: cleaned, hasExplicitDate: true };
  }

  // Check full English dates: "Monday, November 2, 2026", "November 2, 2026", "2 November 2026", "Nov 2, 2026"
  const monthMap: Record<string, number> = {
    january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2, april: 3, apr: 3,
    may: 4, june: 5, jun: 5, july: 6, jul: 6, august: 7, aug: 7,
    september: 8, sep: 8, october: 9, oct: 9, november: 10, nov: 10, december: 11, dec: 11
  };
  const monthNames = 'january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec';
  const fullDateRegex = new RegExp(`(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)?,?\\s*(?:(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s*(\\d{4})?|(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames}),?\\s*(\\d{4})?)`, 'i');
  const fullDateMatch = normalized.match(fullDateRegex);
  if (fullDateMatch) {
    const mName = (fullDateMatch[1] || fullDateMatch[5]).toLowerCase();
    const day = Number(fullDateMatch[2] || fullDateMatch[4]);
    const yearStr = fullDateMatch[3] || fullDateMatch[6];
    const year = yearStr ? Number(yearStr) : now.getFullYear();
    const month = monthMap[mName];
    if (month !== undefined && day >= 1 && day <= 31) {
      const parsed = new Date(year, month, day);
      const cleaned = normalized.replace(fullDateMatch[0], ' ');
      return { date: parsed, textWithoutDate: cleaned, hasExplicitDate: true };
    }
  }

  // Check short date: DD/MM or DD-MM
  const shortDateMatch = normalized.match(/\b(\d{1,2})[-\/](\d{1,2})\b/);
  if (shortDateMatch && !normalized.match(/(?:meal|mil)\s*\d+[-\/]\d+/i)) {
    const day = Number(shortDateMatch[1]);
    const month = Number(shortDateMatch[2]) - 1;
    if (day >= 1 && day <= 31 && month >= 0 && month <= 11) {
      const parsed = new Date(now.getFullYear(), month, day);
      const cleaned = normalized.replace(shortDateMatch[0], ' ');
      return { date: parsed, textWithoutDate: cleaned, hasExplicitDate: true };
    }
  }

  // Check day patterns: "Meal 2-", "Meal 2", "5 traikh", "2 tarikh", "2nd", "2th", "^2-"
  const dayPatterns = [
    /(?:meal|mil|tarikh|traikh|tarik|tarike|date|তারিখ|মিল)\s*[:-]?\s*(\d{1,2})\s*(?:tarikh|traikh|tarik|tarike|th|st|nd|rd|তারিখ)?\s*[:-]?/i,
    /(\d{1,2})\s*(?:tarikh|traikh|tarik|tarike|th|st|nd|rd|তারিখ)\b/i,
    /^\s*(\d{1,2})\s*[:-]\s*(?=[a-zA-Z\u0980-\u09FF])/i
  ];

  for (const pat of dayPatterns) {
    const match = normalized.match(pat);
    if (match && match[1]) {
      const dayNum = parseInt(match[1], 10);
      if (dayNum >= 1 && dayNum <= 31) {
        const target = new Date(now.getFullYear(), now.getMonth(), dayNum);
        const cleaned = normalized.replace(match[0], ' ');
        return { date: target, textWithoutDate: cleaned, hasExplicitDate: true };
      }
    }
  }

  // Default: current date (today)
  return { date: now, textWithoutDate: normalized, hasExplicitDate: false };
}

export function matchRoommateName(rawToken: string, registeredNames: string[]): string | null {
  let clean = rawToken.trim().toLowerCase();
  if (/[\u0980-\u09FF]/.test(clean)) {
    clean = banglaToLatin(clean);
  }
  clean = clean.replace(/[^a-z0-9]/g, '');
  if (!clean || clean.length < 2 || RESERVED_KEYWORDS.has(clean)) return null;

  // 1. Exact match (case insensitive)
  for (const name of registeredNames) {
    if (name.toLowerCase() === clean) return name;
  }

  // 2. Phonetic equivalence (handles mehedi/mahadi, azmain/ajmain, sakil/shakil, noor/nur, tanveer/tanvir)
  const pToken = phoneticKey(clean);
  for (const name of registeredNames) {
    if (phoneticKey(name) === pToken) return name;
  }

  // 3. Prefix match (minimum 3 characters)
  if (clean.length >= 3) {
    for (const name of registeredNames) {
      const nClean = name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (nClean.startsWith(clean) || (clean.startsWith(nClean) && nClean.length >= 3)) {
        return name;
      }
    }
  }

  // 4. Levenshtein edit distance for typos
  let bestName: string | null = null;
  let bestDist = Infinity;
  for (const name of registeredNames) {
    const nClean = name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const d = levenshteinDistance(clean, nClean);
    const maxLen = Math.max(clean.length, nClean.length);
    // Allow distance 1 for length >= 4, distance 2 for length >= 6
    if ((d <= 1 && maxLen >= 4) || (d <= 2 && maxLen >= 6)) {
      if (d < bestDist) {
        bestDist = d;
        bestName = name;
      }
    }
  }

  return bestName;
}

export function parseMealCountToken(token: string): number | null {
  const clean = token.toLowerCase().trim();

  // 0 / off tokens
  if (/^(0|off|bondho|bondh|cancel|nai|zero|shunno|shunya|no|none|nei|অফ|বন্ধ|নাই|শূন্য)$/i.test(clean)) {
    return 0;
  }

  // Half tokens (0.5)
  if (/^(half|adha|0\.5|\.5|আধা|হাফ)$/i.test(clean)) {
    return 0.5;
  }

  // 1.5 tokens
  if (/^(1\.5|der|derta|দেড়)$/i.test(clean)) {
    return 1.5;
  }

  // 2.5 tokens
  if (/^(2\.5|arhai|আড়াই)$/i.test(clean)) {
    return 2.5;
  }

  // Banglish word numbers
  if (/^(ek|ekta|ekti|এক|একটা|একটি)$/i.test(clean)) return 1;
  if (/^(dui|duta|duto|duti|দুই|দুটা|দুটো|দুটি)$/i.test(clean)) return 2;
  if (/^(tin|tinta|tinti|তিন|তিনটা)$/i.test(clean)) return 3;
  if (/^(char|charta|charti|চার|চারটা)$/i.test(clean)) return 4;
  if (/^(paach|pach|pachta|পাঁচ)$/i.test(clean)) return 5;

  // Number with suffix like 1ta, 2ta, 1meal, 2meals, 1টি, ২টা
  const matchWithSuffix = clean.match(/^(\d+(?:\.\d+)?)\s*(?:ta|ti|meal|meals|mil|টি|টা)?$/i);
  if (matchWithSuffix) {
    const val = parseFloat(matchWithSuffix[1]);
    if (!isNaN(val) && val >= 0 && val <= 20) {
      return val;
    }
  }

  const directNum = parseFloat(clean);
  if (!isNaN(directNum) && directNum >= 0 && directNum <= 20) {
    return directNum;
  }

  return null;
}

export function parseMealMessage(
  rawText: string,
  knownRoommates: string[],
  referenceDate: Date = new Date()
): ParsedMealEntry | null {
  const { date, textWithoutDate, hasExplicitDate } = extractDateFromText(rawText, referenceDate);

  // Strip conversational noise while keeping names, numbers, and baki
  let cleaned = textWithoutDate
    .replace(/(?:^|\s|[.,;:!?-])(meal|meals|mil|khabar|kheyeche|khelo|মিল|খাবার|খেয়েছে|er|ta)(?=\s|[.,;:!?-]|$)/giu, ' ')
    .trim();

  // Extract 'baki' (others / rest) and its assigned number
  let hasBaki = false;
  let bakiValue = 0;
  const bakiRegex = /(?:^|\s|[.,;:!?-])(?:(?:baki|others|rest|বাকি)\s*(?:sobai|shobai|shob|sob|all|members?|সবাই|সব)?|(?:sobai|shobai|shob|sob|all|সবাই|সব))\s*(?:meal|mil|hobe|er|ta|khaoar)?\s*([0-9]+(?:\.[0-9]+)?|off|bondho|nai|cancel|zero|shunno|ek|dui|tin|half)?(?=\s|[.,;:!?-]|$)/iu;
  const bakiMatch = cleaned.match(bakiRegex);
  if (bakiMatch) {
    hasBaki = true;
    if (bakiMatch[1]) {
      const parsedCount = parseMealCountToken(bakiMatch[1]);
      bakiValue = parsedCount !== null ? parsedCount : 0;
    } else {
      bakiValue = 0;
    }
    cleaned = cleaned.replace(bakiMatch[0], ' ');
  }

  // Tokenize words
  const rawTokens = cleaned
    .replace(/[:\-_,;+]/g, ' ')
    .split(/\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const mealMap: Record<string, number> = {};
  let pendingRoommates: string[] = [];

  for (let i = 0; i < rawTokens.length; i++) {
    const token = rawTokens[i];

    // Skip conjunctions
    if (/^(and|ebong|ar|o|plus|\+|এবং|ও|আর)$/i.test(token)) continue;

    // Check if token matches a flatmate
    const matchedName = matchRoommateName(token, knownRoommates);
    if (matchedName) {
      if (!pendingRoommates.includes(matchedName)) {
        pendingRoommates.push(matchedName);
      }
      continue;
    }

    // Check if token is a meal count number or status (e.g. 2, 1, 0, off, half)
    const count = parseMealCountToken(token);
    if (count !== null) {
      if (pendingRoommates.length > 0) {
        // Assign this count to ALL accumulated pending flatmates (e.g. "mehedi ajmain 2")
        for (const r of pendingRoommates) {
          mealMap[r] = count;
        }
        pendingRoommates = [];
      } else if (i + 1 < rawTokens.length) {
        // Inverted order: number before name (e.g. "2 mehedi")
        const nextName = matchRoommateName(rawTokens[i + 1], knownRoommates);
        if (nextName) {
          mealMap[nextName] = count;
          i++;
        }
      }
    }
  }

  // If any roommates remained pending without an explicit count
  if (pendingRoommates.length > 0) {
    for (const r of pendingRoommates) {
      mealMap[r] = hasBaki ? bakiValue : 1;
    }
  }

  // If no specific roommates and no baki were identified, return null
  if (Object.keys(mealMap).length === 0 && !hasBaki) {
    return null;
  }

  // If baki was specified, fill in any other flatmates not explicitly mentioned
  if (hasBaki) {
    for (const r of knownRoommates) {
      if (mealMap[r] === undefined) {
        mealMap[r] = bakiValue;
      }
    }
  }

  const totalMeals = Object.values(mealMap).reduce((sum, val) => sum + val, 0);

  return {
    type: 'meal',
    dateStr: formatDateISO(date),
    displayDate: formatDisplayDate(date),
    meals: mealMap,
    totalMeals,
    hasExplicitDate
  };
}

/**
 * Parses multi-line or single-line deposit / expense messages (like bazar list)
 */
export function parseBazarExpenseMessage(
  rawText: string,
  knownRoommates: string[],
  selectedCategory: 'Account' | 'Meal' | 'Grocery' = 'Grocery',
  referenceDate: Date = new Date()
): ParsedExpenseEntry | null {
  const normText = normalizeText(rawText);
  const lines = normText.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return null;

  const { date, hasExplicitDate } = extractDateFromText(normText, referenceDate);

  let detectedPayer: string | null = null;
  const allowedPayers = selectedCategory === 'Grocery' ? [...knownRoommates, 'Meal'] : knownRoommates;

  const firstLine = lines[0];
  const firstDash = firstLine.split(/[-:]/);
  if (firstDash.length > 1) {
    const candidate = matchRoommateName(firstDash[0].trim(), allowedPayers);
    if (candidate) {
      detectedPayer = candidate;
    }
  }

  if (!detectedPayer) {
    const firstWords = firstLine.split(/\s+/);
    for (const w of firstWords) {
      const candidate = matchRoommateName(w, allowedPayers);
      if (candidate) {
        detectedPayer = candidate;
        break;
      }
    }
  }

  if (!detectedPayer) {
    for (const line of lines) {
      for (const w of line.split(/[\s\-:]+/)) {
        const candidate = matchRoommateName(w, allowedPayers);
        if (candidate) {
          detectedPayer = candidate;
          break;
        }
      }
      if (detectedPayer) break;
    }
  }

  if (!detectedPayer) {
    detectedPayer = knownRoommates[0] || 'Manager';
  }

  let calculatedSum = 0;
  let statedTotal: number | null = null;
  const itemLines: string[] = [];

  for (const line of lines) {
    const totalMatch = line.match(/\b(total|mot|subtotal|all|মোট)\s*[:=\-]?\s*(\d+(?:\.\d+)?)/i);
    if (totalMatch) {
      statedTotal = parseFloat(totalMatch[2]);
      continue;
    }

    const lineWithoutDates = line
      .replace(/\b\d{1,2}[-\/](?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2})(?:[-\/]\d{2,4})?\b/gi, ' ')
      .replace(/\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s*\d{1,2}\b/gi, ' ')
      .replace(/\b\d{4}[-\/]\d{1,2}[-\/]\d{1,2}\b/g, ' ')
      .replace(/\b\d{1,2}\s*(?:tarikh|traikh|tarik|tarike|th|st|nd|rd|তারিখ)\b/gi, ' ');

    const numMatches = [...lineWithoutDates.matchAll(/\b(\d+(?:\.\d+)?)\b/g)];
    if (numMatches.length > 0) {
      const lastMatch = numMatches[numMatches.length - 1];
      const amt = parseFloat(lastMatch[1]);
      if (!isNaN(amt) && amt > 0) {
        calculatedSum += amt;
      }
    }
    itemLines.push(line);
  }

  const finalAmount = statedTotal !== null ? statedTotal : calculatedSum;
  if (finalAmount <= 0) return null;

  const isAmountMismatch = statedTotal !== null && Math.abs(statedTotal - calculatedSum) > 0.01;
  const description = rawText.trim();

  return {
    type: 'expense',
    dateStr: formatDateISO(date),
    displayDate: formatDisplayDate(date),
    category: selectedCategory,
    paidBy: detectedPayer,
    amount: finalAmount,
    calculatedAmount: calculatedSum,
    statedAmount: statedTotal !== null ? statedTotal : calculatedSum,
    isAmountMismatch,
    description,
    hasExplicitDate
  };
}
