import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { supabase } from '../supabaseClient';
import { HostelOnboarding } from './components/HostelOnboarding';
import { RoommateManager } from './components/RoommateManager';
import { ExpenseForm } from './components/ExpenseForm';
import { IndividualAccount } from './components/IndividualAccount';
import { MealSpreadsheet } from './components/MealSpreadsheet';
import { FoodFundTracker } from './components/FoodFundTracker';
import { FixedCostsManager } from './components/FixedCostsManager';
import { motion, AnimatePresence } from 'framer-motion';
import MemberPage from '@/components/MemberPage';
import AdminPage from '@/components/AdminPage';
import { DashboardHeader, type DashboardView, type PendingJoinRequest, type BazarAlertItem } from '@/components/DashboardShared';
import { InstallPwaPrompt } from '@/components/InstallPwaPrompt';
import { SoftwareUpdateModal } from '@/components/SoftwareUpdateModal';
import SuperAdminPage from '@/components/SuperAdminPage';
import {
  CURRENT_APP_VERSION,
  DISMISSED_UPDATE_KEY,
  JUST_UPDATED_KEY,
  fetchLatestRelease,
  isNewerVersion,
  type AppReleaseInfo,
} from '@/lib/appVersion';
import { AboutPage } from '@/components/AboutPage';
import { BazarDutyStrip } from '@/components/BazarDutySection';
import { MultiMonthCalculation } from '@/components/MultiMonthCalculation';
import { calculateMonthAccounts, roundWhole } from '@/lib/monthCalculations';
import { useUiTheme, getBrandLogoSrc } from '@/lib/uiTheme';
import { Ui2BottomNav } from '@/components/Ui2BottomNav';
import { Ui2OnboardingShowcase } from '@/components/Ui2OnboardingShowcase';
import { Ui6BottomNav } from '@/components/Ui6BottomNav';
import { Ui6OnboardingShowcase } from '@/components/Ui6OnboardingShowcase';
import { Ui7OnboardingShowcase } from '@/components/Ui7OnboardingShowcase';
import { TimelineStatsCard } from '@/components/TimelineStatsCard';
import { HostelLogEntryCard } from '@/components/HostelLogEntryCard';
import { showPhonePushNotification } from '@/lib/pushNotifications';
import { generatePrintableDoc, openPrintableWindow, escapeHtml } from '@/lib/pdfReportTemplate';
import { useLanguage, LanguageDualSwitch } from '@/lib/i18n';
import {
  getLocalDateStr,
  isPastCutoffTime,
  formatCutoffTime,
  getMealWeightTotal,
  formatPendingTxValue,
  DEFAULT_MEAL_WEIGHTS,
  type MealWeights,
  type BazarRotationConfig,
  type PendingTransaction,
  type HostelNoticeItem,
} from '@/lib/hostelFeatures';

import { KeyRound, LogOut, Plus, History, ReceiptText, Home, Utensils, RotateCcw, ChevronDown, X, Eye, ShieldCheck, Users, Wallet, UserCircle, ClipboardList, Copy, Check, ShoppingBag, CheckCircle2, XCircle, Circle, Settings, Banknote, Trash2, UserCheck, UserX, UserPlus, Pencil, MessageSquare, Sparkles, Download, ArrowRight, ArrowLeft, Calendar, MoreVertical, Bell, Clock, Power, Bot, Info, AtSign, Loader2, AlertCircle } from 'lucide-react';

interface HostelData { 
  id: number; 
  name: string; 
  security_code: string; 
  telegram_link_code?: string;
  bot_enabled?: boolean;
  role: 'manager' | 'member'; 
  latestMonthId: string;
  status?: 'active' | 'pending' | 'deactivated' | 'rejected';
  deleted_at?: string | null;
  deleted_by_role?: string | null;
  rejection_reason?: string;
  transaction_id?: string;
}
interface MonthSheet {
  id: string;
  name: string;
  owner_id?: string;
  security_code?: string;
  hostel_id?: number;
  show_actions_to_members?: boolean;
  carryover_enabled?: boolean;
  carryover_balances?: Record<string, number>;
  carryover_source_month_id?: string | null;
  hostels?: {
    id: number;
    name: string;
    security_code: string;
    telegram_link_code?: string;
    bot_enabled?: boolean;
    status?: string;
    deleted_at?: string | null;
    allow_member_expense_form?: boolean;
    meal_cutoff_time?: string | null;
    meal_weights?: MealWeights;
    bazar_rotation?: BazarRotationConfig | null;
  };
}
interface Roommate { id: string; name: string; username?: string; user_code?: string; user_id: string | null; month_id: string; role?: string; plan?: 'both' | 'meal' | 'flat'; email?: string; phone?: string; address?: string; joined_date?: string; }
interface Expense { id: string; description: string; amount: number; category: string; paidBy: string; date: string; split_among?: string[] | null; }
interface DailyMeal { id?: string; date: string; meals: { [person: string]: number }; guest_meals?: { [person: string]: number }; }
interface FoodDeposit { id: string; person: string; amount: number; date: string; }
interface ManualAdjustments { [person: string]: number; }
interface FixedCost { category: string; amount: number; }
interface AuditLog { id: string; person: string; action: string; created_at: string; }
interface BazarItem { id: number; date: string; item_name: string; is_completed: boolean; completed_by?: string; }
interface MealSchedule { id?: number; date: string; breakfast: string; lunch: string; dinner: string; }
interface MemberAvail { id: number; user_id: string; name: string; status: 'in'|'out'; }

type ViewState = 'dashboard' | 'timeline' | 'fixed-costs' | 'meals' | 'expenses' | 'accounts' | 'manage-hostel' | 'settings' | 'availability' | 'super-admin' | 'about';
const StatusBadge = ({ balance }: { balance: number }) => {
  const { tr, n } = useLanguage();
  const whole = roundWhole(balance);
  if (whole === 0) return <span className="bg-emerald-50 text-emerald-600 px-2 py-1 rounded-md text-[9px] font-black uppercase">{tr('Paid', 'পরিশোধিত')}</span>;
  if (whole > 0) return <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded-md text-[9px] font-black uppercase">{tr('CR', 'জমা')} ৳{n(whole)}</span>;
  return <span className="bg-red-50 text-red-600 ui-neg-pill px-2 py-1 rounded-md text-[9px] font-black uppercase">{tr('Due', 'বাকি')} ৳{n(Math.abs(whole))}</span>;
};
export default function App() {
  const { tr, lang, n } = useLanguage();
  const { uiVersion, isUi2, isUi6, isUi7, isDark, globalBotDeactivated, globalBotHidden } = useUiTheme();
  const [showUi2TourOverlay, setShowUi2TourOverlay] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [months, setMonths] = useState<MonthSheet[]>([]);
  const [activeMonthId, setActiveMonthId] = useState<string | null>(() => localStorage.getItem('activeMonthId'));
  const [isInitialSyncing, setIsInitialSyncing] = useState(true);
  
  const [activeView, setActiveView] = useState<ViewState>(() => {
    try {
      // Clean up legacy localStorage so fresh app launches always go to dashboard
      localStorage.removeItem('ami_active_view');
      const saved = sessionStorage.getItem('ami_active_view') as ViewState;
      const validViews: ViewState[] = ['dashboard', 'timeline', 'fixed-costs', 'meals', 'expenses', 'accounts', 'manage-hostel', 'settings', 'availability', 'super-admin', 'about'];
      return (saved && validViews.includes(saved)) ? saved : 'dashboard';
    } catch {
      return 'dashboard';
    }
  });

  const [managedHostels, setManagedHostels] = useState<HostelData[]>([]);
  const [joinedHostels, setJoinedHostels] = useState<HostelData[]>([]);
  const [roommatesData, setRoommatesData] = useState<Roommate[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [dailyMeals, setDailyMeals] = useState<DailyMeal[]>([]);
  const [foodDeposits, setFoodDeposits] = useState<FoodDeposit[]>([]);
  const [manualAdjustments, setManualAdjustments] = useState<ManualAdjustments>({});
  const [fixedCosts, setFixedCosts] = useState<FixedCost[]>(() => {
    const currentM = localStorage.getItem('activeMonthId') || 'month-current';
    try {
      const saved = localStorage.getItem(`ami_fixed_costs_${currentM}`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [bazarItems, setBazarItems] = useState<BazarItem[]>([]);
  const [newBazarItem, setNewBazarItem] = useState('');
  const [showAllBazar, setShowAllBazar] = useState(false);
  const [mealSchedule, setMealSchedule] = useState<MealSchedule>({ date: getLocalDateStr(), breakfast: '0', lunch: '0', dinner: '0' });
  const [scheduleDate, setScheduleDate] = useState(getLocalDateStr());
  const [availability, setAvailability] = useState<MemberAvail[]>([]);
  const [showFlatmatesModal, setShowFlatmatesModal] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedTelegramCode, setCopiedTelegramCode] = useState(false);
  const [regeneratingTelegram, setRegeneratingTelegram] = useState(false);
  const [showTelegramInfoOverlay, setShowTelegramInfoOverlay] = useState(false);
  const [viewMode, setViewMode] = useState<'manager' | 'member'>('manager');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  
  const [showAllAccounts, setShowAllAccounts] = useState(false); 
  const [showAllAvail, setShowAllAvail] = useState(false);
  const [openTimelineMenuId, setOpenTimelineMenuId] = useState<string | null>(null);
  const [showInstallPwa, setShowInstallPwa] = useState(false);
  const [isDangerZoneOpen, setIsDangerZoneOpen] = useState(false);
  const [isActivityLogOpen, setIsActivityLogOpen] = useState(false);
  const [bazarPrefillRequest, setBazarPrefillRequest] = useState<{
    description: string;
    paidBy?: string;
    category?: 'Account' | 'Meal' | 'Grocery' | 'Special';
    seq: number;
  } | null>(null);
  const [selectedBazarIds, setSelectedBazarIds] = useState<number[]>([]);
  const bazarLongPressTimerRef = useRef<any>(null);
  const bazarPointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const bazarLongPressedRef = useRef(false);
  const [showActiveMonthRedirectDialog, setShowActiveMonthRedirectDialog] = useState(false);
  const activeMonthRedirectTimerRef = useRef<NodeJS.Timeout | null>(null);
  const activeMonthGraceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Global user @username + 8-char user_code profile (mandatory popup for existing users without one)
  const [userProfile, setUserProfile] = useState<{ username: string; user_code: string } | null>(null);
  const [loadingUserProfile, setLoadingUserProfile] = useState<boolean>(true);
  const [claimInput, setClaimInput] = useState('');
  const [claimStatus, setClaimStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [claimError, setClaimError] = useState('');
  const [claimingUsername, setClaimingUsername] = useState(false);

  // Pending Hostel Join Requests (live popup + notification bar + bell badge for managers)
  const [pendingJoinRequests, setPendingJoinRequests] = useState<PendingJoinRequest[]>([]);
  const [dismissedJoinReqIds, setDismissedJoinReqIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('ami_dismissed_join_requests');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [popupEditingReqId, setPopupEditingReqId] = useState<string | null>(null);
  const [popupEditingReqName, setPopupEditingReqName] = useState('');
  const [popupEditedReqNames, setPopupEditedReqNames] = useState<Record<string, string>>({});
  const [processingPopupReqId, setProcessingPopupReqId] = useState<string | null>(null);

  // Build 2.0.0: Carry-Over New Month Modal + Pending Transactions + Comment Loop + Meal Settings
  const [showNewMonthModal, setShowNewMonthModal] = useState(false);
  const [newMonthNameInput, setNewMonthNameInput] = useState('');
  const [newMonthCarryoverChecked, setNewMonthCarryoverChecked] = useState(true);

  const [pendingTransactions, setPendingTransactions] = useState<PendingTransaction[]>([]);
  const [hostelNotices, setHostelNotices] = useState<HostelNoticeItem[]>([]);
  const [dismissedTxPopupIds, setDismissedTxPopupIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('ami_dismissed_tx_popups');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [txCommentTargetId, setTxCommentTargetId] = useState<string | null>(null);
  const [txCommentDraft, setTxCommentDraft] = useState('');
  const [processingTxPopupId, setProcessingTxPopupId] = useState<string | null>(null);

  // Member Revision Modal (when Manager sends back with a comment)
  const [editingRevisionTx, setEditingRevisionTx] = useState<PendingTransaction | null>(null);
  const [revCategory, setRevCategory] = useState<'Account' | 'Meal' | 'Grocery' | 'Special' | 'Daily Meal'>('Grocery');
  const [revAmount, setRevAmount] = useState('');
  const [revMealCount, setRevMealCount] = useState<number>(1);
  const [revGuestMealCount, setRevGuestMealCount] = useState<number>(0);
  const [revDesc, setRevDesc] = useState('');
  const [revDate, setRevDate] = useState(getLocalDateStr());
  const [revSplitAmong, setRevSplitAmong] = useState<string[]>([]);
  const [savingRevision, setSavingRevision] = useState(false);

  // Refs to prevent stale closures in Realtime / polling callbacks
  const isManagerRef = useRef(false);
  const sessionUidRef = useRef<string | undefined>(undefined);
  const hasLoadedPendingTxRef = useRef(false);
  const knownPendingTxSigRef = useRef<Map<string, string>>(new Map());
  const alertedTxSigRef = useRef<Set<string>>(new Set());
  const recentLocalBazarKeysRef = useRef<Set<string>>(new Set());

  // Manager Settings drafts (Meal Cutoff & Meal Weights)
  const [cutoffDraft, setCutoffDraft] = useState('');
  const [weightsDraft, setWeightsDraft] = useState<MealWeights>(DEFAULT_MEAL_WEIGHTS);
  const [savingMealSettings, setSavingMealSettings] = useState(false);

  // 🌟 NEW: Apple-Style Notification Banner & Dialog States
  const [staySignedIn, setStaySignedIn] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem('ami_stay_signed_in');
      return stored !== null ? stored === 'true' : true;
    } catch {
      return true;
    }
  });
  const [signingInDesktop, setSigningInDesktop] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' | 'bazar-add' | 'bazar-check' } | null>(null);
  const [dialog, setDialog] = useState<{
    isOpen: boolean;
    type: 'confirm' | 'prompt';
    title: string;
    message?: string;
    defaultValue?: string;
    placeholder?: string;
    isDanger?: boolean;
    onConfirm: (val?: string) => void;
  } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' | 'bazar-add' | 'bazar-check' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Software Update checker & post-reload confirmation state
  const [latestRelease, setLatestRelease] = useState<AppReleaseInfo | null>(null);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [justUpdatedVersion, setJustUpdatedVersion] = useState<string | null>(() => {
    try {
      const completed = sessionStorage.getItem(JUST_UPDATED_KEY);
      if (completed) {
        sessionStorage.removeItem(JUST_UPDATED_KEY);
        return completed;
      }
    } catch {}
    return null;
  });
  const lastVersionCheckRef = useRef<number>(0);

  const sessionRef = useRef<any>(null);
  const activeMonthIdRef = useRef<string | null>(null);
  const isInsideHostel = Boolean(session && activeMonthId && activeView !== 'super-admin');

  sessionRef.current = session;
  activeMonthIdRef.current = activeMonthId;

  const hasAvailableUpdate = Boolean(
    isInsideHostel && latestRelease && isNewerVersion(latestRelease.version, CURRENT_APP_VERSION)
  );

  const checkForAppUpdate = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastVersionCheckRef.current < 120_000) return;
    lastVersionCheckRef.current = now;
    const rel = await fetchLatestRelease();
    if (!rel) return;

    if (isNewerVersion(rel.version, CURRENT_APP_VERSION)) {
      const currentlyInHostel = Boolean(sessionRef.current && activeMonthIdRef.current);
      if (!currentlyInHostel) {
        // Outside hostel (Onboarding, Language, Setup): update automatically & silently so visitors always see latest design
        try {
          const alreadyReloadedFor = sessionStorage.getItem('ami_auto_reloaded_ver');
          if (alreadyReloadedFor !== rel.version) {
            sessionStorage.setItem('ami_auto_reloaded_ver', rel.version);
            if ('serviceWorker' in navigator) {
              const regs = await navigator.serviceWorker.getRegistrations();
              await Promise.all(regs.map((r) => r.update().catch(() => {})));
            }
            if ('caches' in window) {
              const keys = await caches.keys();
              await Promise.all(keys.map((k) => caches.delete(k)));
            }
            window.location.reload();
            return;
          }
        } catch {}
        return;
      }

      // Inside hostel: show manual update popup + navbar update icon
      setLatestRelease(rel);
      try {
        const dismissed = localStorage.getItem(DISMISSED_UPDATE_KEY);
        if (dismissed !== rel.version) {
          setIsUpdateModalOpen(true);
        }
      } catch {
        setIsUpdateModalOpen(true);
      }
    } else {
      setLatestRelease(null);
    }
  }, []);

  useEffect(() => {
    checkForAppUpdate(true);
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        checkForAppUpdate(false);
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [checkForAppUpdate]);

  const handleLaterUpdate = () => {
    if (latestRelease?.version) {
      try {
        localStorage.setItem(DISMISSED_UPDATE_KEY, latestRelease.version);
      } catch {}
    }
    setIsUpdateModalOpen(false);
  };

  const roommates = useMemo(() => roommatesData.map(r => r.name), [roommatesData]);

  const isManager = useMemo(() => {
    if (!activeMonthId || months.length === 0) return false;
    const currentMonth = months.find(m => m.id === activeMonthId);
    const myRoommateRecord = roommatesData.find(r => r.user_id === session?.user?.id);
    const isOwner = session?.user?.id === currentMonth?.owner_id;
    const isSupervisor = myRoommateRecord?.role === 'supervisor';
    return isOwner || isSupervisor;
  }, [session, months, activeMonthId, roommatesData]);

  isManagerRef.current = isManager;
  sessionUidRef.current = session?.user?.id;

  const registeredName = useMemo(() => {
    const myRecord = roommatesData.find(r => r.user_id === session?.user?.id);
    return myRecord ? myRecord.name : (isManager ? 'Manager' : '');
  }, [roommatesData, session, isManager]);

  const registeredUsername = useMemo(() => {
    const myRecord = roommatesData.find(r => r.user_id === session?.user?.id);
    return userProfile?.username || myRecord?.username || '';
  }, [userProfile, roommatesData, session]);

  const fetchUserProfile = useCallback(async () => {
    if (!session?.user?.id) {
      setUserProfile(null);
      setLoadingUserProfile(false);
      return;
    }
    setLoadingUserProfile(true);
    try {
      const { data } = await supabase
        .from('user_profiles')
        .select('username, user_code')
        .eq('user_id', session.user.id)
        .maybeSingle();
      if (data?.username) {
        setUserProfile({ username: data.username, user_code: data.user_code || '' });
      } else {
        setUserProfile(null);
      }
    } catch {
      setUserProfile(null);
    } finally {
      setLoadingUserProfile(false);
    }
  }, [session?.user?.id]);

  useEffect(() => {
    fetchUserProfile();
  }, [fetchUserProfile]);

  const isExistingUserMissingUsername = Boolean(
    session &&
    !loadingUserProfile &&
    !isInitialSyncing &&
    !userProfile?.username &&
    (Boolean(activeMonthId) || managedHostels.length > 0 || joinedHostels.length > 0)
  );

  // Live debounced availability check for the mandatory Claim Username popup
  useEffect(() => {
    if (!isExistingUserMissingUsername) return;
    const clean = claimInput.trim().replace(/^@+/, '').toLowerCase();
    if (!clean) {
      setClaimStatus('idle');
      return;
    }
    if (!/^[a-z0-9._]{3,24}$/.test(clean)) {
      setClaimStatus('invalid');
      return;
    }
    setClaimStatus('checking');
    const timer = setTimeout(async () => {
      try {
        const { data: avail, error: err } = await supabase.rpc('check_username_available', { p_username: clean });
        if (err) setClaimStatus('idle');
        else setClaimStatus(avail ? 'available' : 'taken');
      } catch {
        setClaimStatus('idle');
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [claimInput, isExistingUserMissingUsername]);

  const handleMandatoryClaimUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = claimInput.trim().replace(/^@+/, '').toLowerCase();
    if (!/^[a-z0-9._]{3,24}$/.test(clean)) {
      setClaimError(tr(
        'Username must be 3–24 characters using lowercase letters, numbers, dots (.), or underscores (_).',
        'ইউজারনেম ৩–২৪ অক্ষরের হতে হবে (ছোট হাতের ইংরেজি অক্ষর, সংখ্যা, ডট বা আন্ডারস্কোর)।'
      ));
      return;
    }
    if (claimStatus === 'taken') {
      setClaimError(tr(`@${clean} is already taken. Please choose another.`, `@${clean} আগেই নেওয়া হয়েছে। অন্য একটি বেছে নিন।`));
      return;
    }
    setClaimingUsername(true);
    setClaimError('');
    try {
      const { error: claimErr } = await supabase.rpc('claim_or_set_username', { p_username: clean });
      if (claimErr) throw new Error(claimErr.message || tr('Could not claim username.', 'ইউজারনেম নেওয়া সম্ভব হয়নি।'));
      await fetchUserProfile();
      await fetchSheetData();
      setClaimInput('');
      showToast(tr(`Username @${clean} claimed!`, `ইউজারনেম @${clean} সংরক্ষণ হয়েছে!`));
    } catch (err: any) {
      setClaimError(err?.message || tr('Could not claim username.', 'ইউজারনেম নেওয়া সম্ভব হয়নি।'));
    } finally {
      setClaimingUsername(false);
    }
  };

  const SUPER_ADMIN_EMAIL = 'nurhasan4421@gmail.com';

  const isSuperAdmin = useMemo(() => {
    const email = session?.user?.email?.trim().toLowerCase();
    return email === SUPER_ADMIN_EMAIL || email === 'nurhasan@gmail.com';
  }, [session]);

  const effectiveIsManager = isManager && viewMode === 'manager';

  useEffect(() => {
    if (activeMonthId) localStorage.setItem('activeMonthId', activeMonthId);
    else localStorage.removeItem('activeMonthId');
  }, [activeMonthId]);

  useEffect(() => {
    try {
      if (activeView) sessionStorage.setItem('ami_active_view', activeView);
    } catch {}
  }, [activeView]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => { 
      if (isMenuOpen && menuRef.current && !menuRef.current.contains(event.target as Node)) setIsMenuOpen(false); 
      if (openTimelineMenuId && !(event.target as Element).closest('.timeline-menu-container')) {
        setOpenTimelineMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMenuOpen, openTimelineMenuId]);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.error("Error signing out:", e);
    }
    setSession(null);
    try {
      sessionStorage.removeItem('ami_session_active');
      sessionStorage.removeItem('ami_active_view');
      localStorage.removeItem('activeMonthId');
      localStorage.removeItem('ami_active_view');
    } catch (e) {
      console.warn("Storage cleanup error:", e);
    }
  };

  useEffect(() => {
    // If user explicitly unchecked "Stay signed in", check if this is a fresh launch
    try {
      const staySignedInPref = localStorage.getItem('ami_stay_signed_in');
      if (staySignedInPref === 'false') {
        const isSessionActive = sessionStorage.getItem('ami_session_active');
        if (!isSessionActive) {
          // User closed tab/app earlier and chose not to stay signed in -> auto logout
          handleLogout();
          setLoadingAuth(false);
          return;
        }
      }
    } catch (e) {
      console.warn("Auth persistence check warning:", e);
    }

    supabase.auth.getSession().then(({ data, error }: any) => {
      if (!error && data?.session) {
        setSession(data.session);
        try {
          sessionStorage.setItem('ami_session_active', 'true');
        } catch {}
      }
      setLoadingAuth(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event: string, session: any) => {
      if (event === 'SIGNED_OUT' || event === 'USER_DELETED') {
        setSession(null);
      } else if (event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN') {
        setSession(session);
        try {
          sessionStorage.setItem('ami_session_active', 'true');
        } catch {}
      } else if (event === 'PASSWORD_RECOVERY') {
        // If password is being reset, log out current session for security
        handleLogout();
      } else {
        setSession(session);
      }
      setLoadingAuth(false);
    });

    // In case user changed their password or revoked access on another device/tab
    // listen for cross-tab storage changes to automatically log out
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key && e.key.includes('auth-token') && !e.newValue) {
        handleLogout();
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Auto-logout if user chose NOT to stay signed in and becomes inactive
  useEffect(() => {
    if (!session) return;
    try {
      const staySignedInPref = localStorage.getItem('ami_stay_signed_in');
      if (staySignedInPref === 'true') return; // User opted to stay signed in permanently
    } catch {
      return;
    }

    const INACTIVITY_LIMIT_MS = 15 * 60 * 1000; // 15 minutes
    let timeoutId: any;
    let lastActive = Date.now();

    const resetInactivity = () => {
      lastActive = Date.now();
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        handleLogout();
      }, INACTIVITY_LIMIT_MS);
    };

    const handleVisibility = () => {
      if (!document.hidden) {
        if (Date.now() - lastActive > INACTIVITY_LIMIT_MS) {
          handleLogout();
        } else {
          resetInactivity();
        }
      }
    };

    resetInactivity();
    const activeEvents = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    activeEvents.forEach(evt => window.addEventListener(evt, resetInactivity, { passive: true }));
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearTimeout(timeoutId);
      activeEvents.forEach(evt => window.removeEventListener(evt, resetInactivity));
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [session]);

  const logAction = async (action: string) => {
    if (!activeMonthId) return;
    try { await supabase.from('history_logs').insert([{ month_id: activeMonthId, person: registeredName || 'Manager', action }]); fetchSheetData(); } 
    catch (e) { console.error("Logging error", e); }
  };

  const fetchMonthsAndHostels = useCallback(async () => {
    if (!session) return;
    const { data: managedRes } = await supabase
      .from('months')
      .select('*, hostels(id, name, security_code, telegram_link_code, bot_enabled, status, deleted_at, deleted_by_role, transaction_id, rejection_reason, allow_member_expense_form, meal_cutoff_time, meal_weights, bazar_rotation)')
      .eq('owner_id', session.user.id)
      .order('created_at', { ascending: false });
      
    const { data: myRooms } = await supabase.from('roommates').select('month_id').eq('user_id', session.user.id);
    let joinedRes: MonthSheet[] = [];
    if (myRooms && myRooms.length > 0) {
      const monthIds = [...new Set(myRooms.map(r => r.month_id))];
      const { data } = await supabase
        .from('months')
        .select('*, hostels(id, name, security_code, telegram_link_code, bot_enabled, status, deleted_at, deleted_by_role, transaction_id, rejection_reason, allow_member_expense_form, meal_cutoff_time, meal_weights, bazar_rotation)')
        .in('id', monthIds)
        .order('created_at', { ascending: false });
      if (data) joinedRes = data;
    }
    const managedM = (managedRes || []).filter((m: any) => m.hostels && !m.hostels.deleted_at);
    const joinedM = (joinedRes || []).filter((m: any) => m.hostels && !m.hostels.deleted_at);
    const allAccessibleMonths = [...managedM, ...joinedM].filter((v, i, a) => a.findIndex(t => t.id === v.id) === i);
    setMonths(allAccessibleMonths);

    // Find the month configured as active for the workspace
    const hostelActiveMonth = allAccessibleMonths.find(m => m.show_actions_to_members === true);

    const savedMonthId = localStorage.getItem('activeMonthId');
    if (savedMonthId && allAccessibleMonths.some(m => m.id === savedMonthId)) {
      setActiveMonthId(savedMonthId);
    } else if (savedMonthId) {
      // Previously selected hostel was deleted or removed
      localStorage.removeItem('activeMonthId');
      setActiveMonthId(null);
    } else if (savedMonthId === null) {
      // User explicitly exited to Setup Screen - do NOT auto-redirect!
      setActiveMonthId(null);
    } else if (activeMonthId && !allAccessibleMonths.some(m => m.id === activeMonthId)) {
      setActiveMonthId(hostelActiveMonth?.id || allAccessibleMonths[0]?.id || null);
    } else if (!activeMonthId && allAccessibleMonths.length > 0) {
      // Only initial load if no explicit exit
      setActiveMonthId(hostelActiveMonth?.id || allAccessibleMonths[0].id);
    }
    const mHostelsMap = new Map<number, HostelData>();
    managedM.forEach(m => { 
      if (m.hostels && !mHostelsMap.has(m.hostels.id)) {
        mHostelsMap.set(m.hostels.id, { 
          ...m.hostels, 
          status: (m.hostels.status as any) || 'active',
          role: 'manager', 
          latestMonthId: m.id 
        }); 
      }
    });

    const jHostelsMap = new Map<number, HostelData>();
    joinedM.forEach(m => { 
      if (m.hostels && !mHostelsMap.has(m.hostels.id) && !jHostelsMap.has(m.hostels.id)) {
        jHostelsMap.set(m.hostels.id, { 
          ...m.hostels, 
          status: (m.hostels.status as any) || 'active',
          role: 'member', 
          latestMonthId: m.id 
        }); 
      }
    });
    setManagedHostels(Array.from(mHostelsMap.values()));
    setJoinedHostels(Array.from(jHostelsMap.values()));
    setIsInitialSyncing(false);
  }, [session, activeMonthId]);

  useEffect(() => { fetchMonthsAndHostels(); }, [fetchMonthsAndHostels]);

  const activeHostelId = months.find(m => m.id === activeMonthId)?.hostels?.id;
  const visibleMonthsInHostel = months.filter(m => m.hostels?.id === activeHostelId);
  const hostelActiveMonth = useMemo(() => {
    const active = visibleMonthsInHostel.find(m => m.show_actions_to_members === true);
    return active || visibleMonthsInHostel[0] || null;
  }, [visibleMonthsInHostel]);
  const currentMonthObj = months.find(m => m.id === activeMonthId);
  const currentHostel = currentMonthObj?.hostels;
  const currentHostelStatus = (currentHostel as any)?.status || 'active';
  const isHostelLocked = currentHostelStatus === 'deactivated' || currentHostelStatus === 'pending' || currentHostelStatus === 'rejected';

  // Monitor when a member is browsing a non-active month (auto redirect after 5m or wait 3m)
  useEffect(() => {
    if (activeMonthRedirectTimerRef.current) {
      clearTimeout(activeMonthRedirectTimerRef.current);
      activeMonthRedirectTimerRef.current = null;
    }
    if (activeMonthGraceTimerRef.current) {
      clearTimeout(activeMonthGraceTimerRef.current);
      activeMonthGraceTimerRef.current = null;
    }
    setShowActiveMonthRedirectDialog(false);

    // Only apply to members when viewing another month in the hostel
    if (viewMode === 'member' && hostelActiveMonth && activeMonthId && activeMonthId !== hostelActiveMonth.id) {
      // 5 minutes timer
      activeMonthRedirectTimerRef.current = setTimeout(() => {
        setShowActiveMonthRedirectDialog(true);
      }, 5 * 60 * 1000);
    }

    return () => {
      if (activeMonthRedirectTimerRef.current) clearTimeout(activeMonthRedirectTimerRef.current);
      if (activeMonthGraceTimerRef.current) clearTimeout(activeMonthGraceTimerRef.current);
    };
  }, [activeMonthId, hostelActiveMonth?.id, viewMode]);

  const handleConfirmActiveMonthRedirect = () => {
    if (hostelActiveMonth) {
      setActiveMonthId(hostelActiveMonth.id);
      showToast(tr(`Switched to active month: ${hostelActiveMonth.name}`, `চলতি মাসে যাওয়া হয়েছে: ${hostelActiveMonth.name}`));
    }
    setShowActiveMonthRedirectDialog(false);
  };

  const handleWaitActiveMonthRedirect = () => {
    setShowActiveMonthRedirectDialog(false);
    showToast(tr("Waiting 3 minutes before auto-switching to active month", "৩ মিনিট পর স্বয়ংক্রিয়ভাবে চলতি মাসে নেওয়া হবে"), "info");
    if (activeMonthGraceTimerRef.current) clearTimeout(activeMonthGraceTimerRef.current);
    activeMonthGraceTimerRef.current = setTimeout(() => {
      if (hostelActiveMonth) {
        setActiveMonthId(hostelActiveMonth.id);
        showToast(tr(`Auto-switched to active month (${hostelActiveMonth.name})`, `স্বয়ংক্রিয়ভাবে চলতি মাসে নেওয়া হয়েছে (${hostelActiveMonth.name})`));
      }
    }, 3 * 60 * 1000);
  };

  const monthsByYear = useMemo(() => {
    return visibleMonthsInHostel.reduce((acc, m) => {
      const yearMatch = m.name.match(/\d{4}/);
      const year = yearMatch ? yearMatch[0] : 'Other';
      if (!acc[year]) acc[year] = [];
      acc[year].push(m);
      return acc;
    }, {} as Record<string, MonthSheet[]>);
  }, [visibleMonthsInHostel]);

  const fetchSheetData = useCallback(async () => {
    if (!session || !activeMonthId) return;
    const today = scheduleDate;
    const [rooms, exps, meals, deposits, adjustments, fixed, logs, bazar, schedules, avail] = await Promise.all([
      supabase.from('roommates').select('*').eq('month_id', activeMonthId).order('name'),
      supabase.from('expenses').select('*').eq('month_id', activeMonthId).order('date', { ascending: false }),
      supabase.from('daily_meals').select('*').eq('month_id', activeMonthId),
      supabase.from('food_deposits').select('*').eq('month_id', activeMonthId),
      supabase.from('manual_adjustments').select('*').eq('month_id', activeMonthId),
      supabase.from('fixed_costs').select('*').eq('month_id', activeMonthId),
      supabase.from('history_logs').select('*').eq('month_id', activeMonthId).order('created_at', { ascending: false }),
      supabase.from('bazar_list').select('*').eq('month_id', activeMonthId).eq('date', today).order('id', { ascending: true }),
      supabase.from('meal_schedules').select('*').eq('month_id', activeMonthId).eq('date', today).maybeSingle(),
      supabase.from('member_availability').select('*').eq('month_id', activeMonthId)
    ]);

    setRoommatesData(rooms.data || []); setExpenses(exps.data?.map(e => ({ ...e, amount: parseFloat(e.amount) })) || []);
    setDailyMeals(meals.data || []); setFoodDeposits(deposits.data?.map(d => ({ ...d, amount: parseFloat(d.amount) })) || []);

    // Fixed Costs persistence: sync Supabase data with local fallback
    let resolvedFixed = fixed.data || [];
    if (resolvedFixed.length > 0) {
      localStorage.setItem(`ami_fixed_costs_${activeMonthId}`, JSON.stringify(resolvedFixed));
    } else {
      try {
        const cached = localStorage.getItem(`ami_fixed_costs_${activeMonthId}`);
        if (cached) resolvedFixed = JSON.parse(cached);
      } catch {}
    }
    setFixedCosts(resolvedFixed); setAuditLogs(logs.data || []); setBazarItems(bazar.data || []); setAvailability(avail.data || []);
    if (schedules.data) setMealSchedule(schedules.data); else setMealSchedule({ date: today, breakfast: '0', lunch: '0', dinner: '0' });
    const adjObject: Record<string, number> = {};
    adjustments.data?.forEach(item => { adjObject[item.person] = Number(item.amount) });
    setManualAdjustments(adjObject);
  }, [session, activeMonthId, scheduleDate]);

  useEffect(() => { fetchSheetData(); }, [fetchSheetData]);

  // Reset per-month pending tx alert tracking when switching months
  useEffect(() => {
    hasLoadedPendingTxRef.current = false;
    knownPendingTxSigRef.current = new Map();
    alertedTxSigRef.current = new Set();
  }, [activeMonthId]);

  const notifyAndUndismissPendingTx = useCallback((row: PendingTransaction, allowAlert: boolean) => {
    const rowId = String(row.id);
    const sig = `${rowId}:${row.status}:${row.updated_at || row.created_at || ''}`;
    const alreadyAlerted = alertedTxSigRef.current.has(sig);
    if (alreadyAlerted) return;

    const mgr = isManagerRef.current;
    const myUid = sessionUidRef.current;

    if (row.status === 'pending' && mgr) {
      alertedTxSigRef.current.add(sig);
      setDismissedTxPopupIds((prev) => {
        if (!prev.some((id) => String(id) === rowId)) return prev;
        const next = prev.filter((id) => String(id) !== rowId);
        try { localStorage.setItem('ami_dismissed_tx_popups', JSON.stringify(next)); } catch {}
        return next;
      });
      if (allowAlert) {
        const valText = formatPendingTxValue(row, tr, n);
        showToast(tr(`New entry from ${row.submitted_by_name} (${valText})`, `${row.submitted_by_name} একটি হিসাব পাঠিয়েছেন (${valText})`), 'info');
        showPhonePushNotification(
          tr('New Member Entry', 'সদস্যের নতুন হিসাব'),
          tr(`${row.submitted_by_name}: ${row.category} ${valText}`, `${row.submitted_by_name}: ${row.category} ${valText}`)
        );
      }
    } else if (row.status === 'needs_revision' && row.submitted_by_user_id === myUid) {
      alertedTxSigRef.current.add(sig);
      setDismissedTxPopupIds((prev) => {
        if (!prev.some((id) => String(id) === rowId)) return prev;
        const next = prev.filter((id) => String(id) !== rowId);
        try { localStorage.setItem('ami_dismissed_tx_popups', JSON.stringify(next)); } catch {}
        return next;
      });
      if (allowAlert) {
        showToast(tr('Manager commented on your entry', 'ম্যানেজার আপনার হিসাবে মন্তব্য করেছেন'), 'info');
        showPhonePushNotification(
          tr('Correction Requested', 'সংশোধন প্রয়োজন'),
          row.manager_comment || row.description || ''
        );
      }
    }
  }, []);

  // Realtime Live Data Synchronization & System Notifications
  // Fetch & Live-Sync Hostel Notices (including silent Transaction approvals) + Pending Member Submissions
  const fetchPendingTransactions = useCallback(async () => {
    if (!session || !activeMonthId) {
      setPendingTransactions([]);
      return;
    }
    const { data, error } = await supabase
      .from('pending_transactions')
      .select('*')
      .eq('month_id', activeMonthId)
      .in('status', ['pending', 'needs_revision'])
      .order('created_at', { ascending: false });
    if (!error && data) {
      const normalized = data.map((row: any) => ({
        ...row,
        amount: Number(row.amount || 0),
        meal_count: Number(row.meal_count || 0),
        guest_meal_count: Number(row.guest_meal_count || 0),
      })) as PendingTransaction[];

      const prevKnown = knownPendingTxSigRef.current;
      const nextKnown = new Map<string, string>();
      normalized.forEach((row) => {
        const sig = `${row.status}:${row.updated_at || row.created_at || ''}`;
        nextKnown.set(String(row.id), sig);
        if (hasLoadedPendingTxRef.current && prevKnown.get(String(row.id)) !== sig) {
          notifyAndUndismissPendingTx(row, true);
        } else if (!hasLoadedPendingTxRef.current) {
          // On initial mount/reload, mark initial snapshot signatures so initial open still respects dismissed state cleanly
          alertedTxSigRef.current.add(`${row.id}:${sig}`);
        }
      });
      knownPendingTxSigRef.current = nextKnown;
      hasLoadedPendingTxRef.current = true;
      setPendingTransactions(normalized);
    }
  }, [session, activeMonthId, notifyAndUndismissPendingTx]);

  const fetchHostelNotices = useCallback(async () => {
    if (!session || !activeMonthId) return;
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('month_id', activeMonthId)
      .order('created_at', { ascending: false })
      .limit(30);
    if (data) {
      setHostelNotices(data as HostelNoticeItem[]);
      const firstAnnouncement = (data as HostelNoticeItem[]).find(
        (item) => !item.silent && (!item.target_member_id || item.target_member_id === session?.user?.id)
      );
      if (firstAnnouncement?.message) {
        setBroadcastNotice(firstAnnouncement.message);
      }
    }
  }, [session, activeMonthId]);

  useEffect(() => {
    fetchPendingTransactions();
  }, [fetchPendingTransactions]);

  useEffect(() => {
    setCutoffDraft(currentHostel?.meal_cutoff_time || '');
    setWeightsDraft(currentHostel?.meal_weights || DEFAULT_MEAL_WEIGHTS);
  }, [currentHostel?.meal_cutoff_time, currentHostel?.meal_weights]);

  useEffect(() => {
    if (!session || !activeMonthId) return;

    fetchHostelNotices();

    let syncTimer: any = null;
    const triggerSilentSync = (msg?: string) => {
      if (syncTimer) clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        fetchSheetData();
        showToast(msg || tr("Data updated live", "ডেটা লাইভ আপডেট হয়েছে"), "info");
      }, 350);
    };

    const channel = supabase
      .channel(`live-sync-month-${activeMonthId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
        },
        (payload: any) => {
          const newNoti = payload.new as HostelNoticeItem;
          if (!newNoti || String(newNoti.month_id) !== String(activeMonthId)) return;

          if (!newNoti.target_member_id || newNoti.target_member_id === sessionUidRef.current) {
            setHostelNotices((prev) => [newNoti, ...prev.filter((x) => x.id !== newNoti.id)].slice(0, 30));
            // Silent notices appear inside Bell bar only — NO popup or toast
            if (!newNoti.silent) {
              setBroadcastNotice(newNoti.message);
              showToast(tr(`New Announcement: ${newNoti.message}`, `নতুন ঘোষণা: ${newNoti.message}`));
              showPhonePushNotification(tr('Ami Bachelor - Notice', 'আমি ব্যাচেলর - নোটিশ'), newNoti.message);
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'pending_transactions',
        },
        (payload: any) => {
          const rawRow = (payload.new || payload.old) as PendingTransaction | undefined;
          if (!rawRow || String(rawRow.month_id) !== String(activeMonthId)) return;

          if (payload.eventType === 'DELETE') {
            setPendingTransactions((prev) => prev.filter((t) => String(t.id) !== String(rawRow.id)));
            return;
          }

          const row: PendingTransaction = {
            ...rawRow,
            amount: Number(rawRow.amount || 0),
            meal_count: Number(rawRow.meal_count || 0),
            guest_meal_count: Number(rawRow.guest_meal_count || 0),
          };

          if (row.status === 'pending' || row.status === 'needs_revision') {
            knownPendingTxSigRef.current.set(
              String(row.id),
              `${row.status}:${row.updated_at || row.created_at || ''}`
            );
            setPendingTransactions((prev) => [row, ...prev.filter((t) => String(t.id) !== String(row.id))]);
            notifyAndUndismissPendingTx(row, true);
          } else {
            knownPendingTxSigRef.current.delete(String(row.id));
            setPendingTransactions((prev) => prev.filter((t) => String(t.id) !== String(row.id)));
          }
          fetchPendingTransactions();
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'hostels' },
        (payload: any) => {
          if (Number(payload.new?.id) === Number(activeHostelId)) {
            fetchMonthsAndHostels();
          }
        }
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'roommates', filter: `month_id=eq.${activeMonthId}` }, () => {
        triggerSilentSync(tr("Flatmates updated live", "ফ্ল্যাটমেট তথ্য আপডেট হয়েছে"));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses', filter: `month_id=eq.${activeMonthId}` }, () => {
        triggerSilentSync(tr("Expenses updated live", "খরচের হিসাব আপডেট হয়েছে"));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'daily_meals', filter: `month_id=eq.${activeMonthId}` }, () => {
        triggerSilentSync(tr("Meals updated live", "মিলের হিসাব আপডেট হয়েছে"));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'food_deposits', filter: `month_id=eq.${activeMonthId}` }, () => {
        triggerSilentSync(tr("Deposits updated live", "জমার হিসাব আপডেট হয়েছে"));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fixed_costs', filter: `month_id=eq.${activeMonthId}` }, () => {
        triggerSilentSync(tr("Fixed costs updated live", "ফিক্সড খরচ আপডেট হয়েছে"));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bazar_list', filter: `month_id=eq.${activeMonthId}` }, () => {
        fetchSheetData();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'history_logs', filter: `month_id=eq.${activeMonthId}` }, (payload: any) => {
        const logRow = payload.new as AuditLog | undefined;
        if (!logRow?.action) return;
        const act = String(logRow.action);
        const addMatch = act.match(/^\[BAZAR_ADD:#(\d+)\]\s*(.+?)\s+added\s+"([^"]+)"$/);
        const checkMatch = act.match(/^\[BAZAR_CHECK:#(\d+)\]\s*(.+?)\s+checked\s+"([^"]+)"$/);
        if (!addMatch && !checkMatch) return;

        setAuditLogs((prev) => [logRow, ...prev.filter((x) => x.id !== logRow.id)]);
        fetchSheetData();

        if (recentLocalBazarKeysRef.current.has(act)) return;

        if (addMatch) {
          const [, , actor, itemName] = addMatch;
          const msg = tr(`${actor} entered '${itemName}'`, `${actor} '${itemName}' তালিকায় যোগ করেছেন`);
          showToast(msg, 'bazar-add');
          showPhonePushNotification(tr("New Bazar Item", "নতুন বাজারের তালিকা"), msg);
        } else if (checkMatch) {
          const [, , actor, itemName] = checkMatch;
          const msg = tr(`${actor} checked '${itemName}'`, `${actor} '${itemName}' বাজার সম্পন্ন করেছেন`);
          showToast(msg, 'bazar-check');
          showPhonePushNotification(tr("Bazar Completed", "বাজার সম্পন্ন"), msg);
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meal_schedules', filter: `month_id=eq.${activeMonthId}` }, () => {
        triggerSilentSync(tr("Meal schedule updated live", "খাবারের মেনু আপডেট হয়েছে"));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'months', filter: `id=eq.${activeMonthId}` }, () => {
        triggerSilentSync(tr("Month updated live", "মাসের তথ্য আপডেট হয়েছে"));
      })
      .subscribe();

    const syncLiveQueues = () => {
      if (document.visibilityState === 'visible') {
        fetchPendingTransactions();
        fetchHostelNotices();
      }
    };
    window.addEventListener('focus', syncLiveQueues);
    window.addEventListener('online', syncLiveQueues);
    document.addEventListener('visibilitychange', syncLiveQueues);
    const liveQueuePoll = setInterval(syncLiveQueues, 4000);

    return () => {
      if (syncTimer) clearTimeout(syncTimer);
      clearInterval(liveQueuePoll);
      window.removeEventListener('focus', syncLiveQueues);
      window.removeEventListener('online', syncLiveQueues);
      document.removeEventListener('visibilitychange', syncLiveQueues);
      supabase.removeChannel(channel);
    };
  }, [session, activeMonthId, activeHostelId, fetchSheetData, fetchPendingTransactions, fetchHostelNotices, notifyAndUndismissPendingTx]);

  // Fetch & Live-Sync Pending Join Requests for Hostel Managers
  const fetchPendingJoinRequests = useCallback(async () => {
    if (!session || !activeHostelId || !isManager) {
      setPendingJoinRequests([]);
      return;
    }
    const { data, error } = await supabase
      .from('join_requests')
      .select('*')
      .eq('hostel_id', activeHostelId)
      .order('created_at', { ascending: false });
    if (!error && data) {
      setPendingJoinRequests(data as PendingJoinRequest[]);
    }
  }, [session, activeHostelId, isManager]);

  useEffect(() => {
    fetchPendingJoinRequests();
  }, [fetchPendingJoinRequests]);

  useEffect(() => {
    if (!session || !activeHostelId || !isManager) return;

    const reqChannel = supabase
      .channel(`live-join-requests-${activeHostelId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'join_requests',
        },
        (payload: any) => {
          if (payload.eventType === 'INSERT' && Number(payload.new?.hostel_id) === Number(activeHostelId)) {
            const reqName = payload.new?.name || tr('Someone', 'একজন');
            showToast(tr(`New join request from ${reqName}`, `${reqName} যোগদানের রিকোয়েস্ট পাঠিয়েছেন`), 'info');
            showPhonePushNotification(
              tr('New Join Request', 'নতুন যোগদানের রিকোয়েস্ট'),
              tr(`${reqName} wants to join your hostel.`, `${reqName} আপনার হোস্টেলে যোগ দিতে চান।`)
            );
          }
          fetchPendingJoinRequests();
        }
      )
      .subscribe();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchPendingJoinRequests();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('online', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    const joinPoll = setInterval(handleVisibilityOrFocus, 6000);

    return () => {
      clearInterval(joinPoll);
      supabase.removeChannel(reqChannel);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('online', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [session, activeHostelId, isManager, fetchPendingJoinRequests]);

  const unacknowledgedJoinRequests = useMemo(() => {
    const dismissedSet = new Set(dismissedJoinReqIds.map(String));
    return pendingJoinRequests.filter((r) => !dismissedSet.has(String(r.id)));
  }, [pendingJoinRequests, dismissedJoinReqIds]);

  const managerPendingTxs = useMemo(() => {
    return pendingTransactions.filter((t) => t.status === 'pending');
  }, [pendingTransactions]);

  const unacknowledgedManagerTxs = useMemo(() => {
    const dismissedSet = new Set(dismissedTxPopupIds.map(String));
    return managerPendingTxs.filter((t) => !dismissedSet.has(String(t.id)));
  }, [managerPendingTxs, dismissedTxPopupIds]);

  const myPendingTxs = useMemo(() => {
    if (!session?.user?.id) return [];
    return pendingTransactions.filter(
      (t) => t.submitted_by_user_id === session.user.id && t.status === 'pending'
    );
  }, [pendingTransactions, session?.user?.id]);

  const myRevisionTxs = useMemo(() => {
    if (!session?.user?.id) return [];
    return pendingTransactions.filter(
      (t) => t.submitted_by_user_id === session.user.id && t.status === 'needs_revision'
    );
  }, [pendingTransactions, session?.user?.id]);

  const unacknowledgedMemberRevisions = useMemo(() => {
    const dismissedSet = new Set(dismissedTxPopupIds.map(String));
    return myRevisionTxs.filter((t) => !dismissedSet.has(String(t.id)));
  }, [myRevisionTxs, dismissedTxPopupIds]);

  const handleAddBazarItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBazarItem.trim() || !activeMonthId) return;
    const itemName = newBazarItem.trim();
    const actor = registeredName || userProfile?.username || 'Member';
    const { data } = await supabase
      .from('bazar_list')
      .insert([{ month_id: activeMonthId, date: scheduleDate, item_name: itemName }])
      .select();
    if (data && data[0]) {
      const created = data[0];
      setBazarItems((prev) => [...prev, created]);
      setNewBazarItem('');
      const actionStr = `[BAZAR_ADD:#${created.id}] ${actor} added "${itemName}"`;
      recentLocalBazarKeysRef.current.add(actionStr);
      setTimeout(() => recentLocalBazarKeysRef.current.delete(actionStr), 8000);
      const { data: logData } = await supabase
        .from('history_logs')
        .insert([{ month_id: activeMonthId, person: actor, action: actionStr }])
        .select();
      if (logData && logData[0]) {
        setAuditLogs((prev) => [logData[0], ...prev]);
      }
      showToast(
        tr(`${actor} entered '${itemName}'`, `${actor} '${itemName}' তালিকায় যোগ করেছেন`),
        'bazar-add'
      );
    }
  };

  const handleToggleBazarItem = async (id: number, currentStatus: boolean) => {
    const newlyChecked = !currentStatus;
    const actor = registeredName || userProfile?.username || 'Member';
    const completedBy = newlyChecked ? actor : null;
    const itemName = bazarItems.find((i) => i.id === id)?.item_name || '';

    setBazarItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, is_completed: newlyChecked, completed_by: completedBy || undefined } : item
      )
    );
    const { error } = await supabase
      .from('bazar_list')
      .update({ is_completed: newlyChecked, completed_by: completedBy })
      .eq('id', id);

    if (!error && newlyChecked && activeMonthId && itemName) {
      const actionStr = `[BAZAR_CHECK:#${id}] ${actor} checked "${itemName}"`;
      recentLocalBazarKeysRef.current.add(actionStr);
      setTimeout(() => recentLocalBazarKeysRef.current.delete(actionStr), 8000);
      const { data: logData } = await supabase
        .from('history_logs')
        .insert([{ month_id: activeMonthId, person: actor, action: actionStr }])
        .select();
      if (logData && logData[0]) {
        setAuditLogs((prev) => [logData[0], ...prev]);
      }
      showToast(
        tr(`${actor} checked '${itemName}'`, `${actor} '${itemName}' বাজার সম্পন্ন করেছেন`),
        'bazar-check'
      );
    }
  };

  const handleLogBazarItemToExpense = (item: BazarItem) => {
    let descriptionText = item.item_name;
    if (selectedBazarIds.length > 0 && selectedBazarIds.includes(item.id)) {
      const selectedItems = visibleBazarItems.filter((b) => selectedBazarIds.includes(b.id));
      if (selectedItems.length > 0) {
        descriptionText = selectedItems.map((b) => b.item_name).join(', ');
      }
      setSelectedBazarIds([]);
    }
    setBazarPrefillRequest({
      description: descriptionText,
      category: 'Grocery',
      paidBy: effectiveIsManager ? roommates[0] || registeredName : registeredName,
      seq: Date.now(),
    });
    handleNavClick('dashboard');
  };

  const clearBazarLongPress = () => {
    if (bazarLongPressTimerRef.current) {
      clearTimeout(bazarLongPressTimerRef.current);
      bazarLongPressTimerRef.current = null;
    }
    bazarPointerStartRef.current = null;
  };

  const toggleSelectBazarId = (id: number) => {
    setSelectedBazarIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleDeleteBazarItem = async (id: number) => {
    if (!effectiveIsManager) return;
    setBazarItems(prev => prev.filter(item => item.id !== id));
    await supabase.from('bazar_list').delete().eq('id', id);
  };

  const handleUpdateMealMenu = async (type: 'breakfast'|'lunch'|'dinner', value: string) => {
    if (!activeMonthId) return;
    const updatedSchedule = { ...mealSchedule, [type]: value, date: scheduleDate, month_id: activeMonthId };
    setMealSchedule(updatedSchedule);
    if (mealSchedule.id) await supabase.from('meal_schedules').update({ [type]: value }).eq('id', mealSchedule.id);
    else { const { data } = await supabase.from('meal_schedules').insert([updatedSchedule]).select(); if (data) setMealSchedule(data[0]); }
  };

  const handleToggleAvailability = async (status: 'in' | 'out') => {
    if (!activeMonthId || !session?.user?.id || !registeredName) return;
    if (!effectiveIsManager && isPastCutoffTime(currentHostel?.meal_cutoff_time)) {
      showToast(
        tr(
          `Meal toggle cutoff (${formatCutoffTime(currentHostel?.meal_cutoff_time)}) has passed. Contact your manager.`,
          `মিল অন/অফ করার শেষ সময় (${n(formatCutoffTime(currentHostel?.meal_cutoff_time))}) পার হয়ে গেছে। ম্যানেজারকে জানান।`
        ),
        'error'
      );
      return;
    }
    const existing = availability.find(a => a.user_id === session.user.id);
    if (existing) {
      setAvailability(availability.map(a => a.id === existing.id ? { ...a, status } : a));
      await supabase.from('member_availability').update({ status }).eq('id', existing.id);
    } else {
      const { data } = await supabase.from('member_availability').insert([{ month_id: activeMonthId, user_id: session.user.id, name: registeredName, status }]).select();
      if (data) setAvailability([...availability, data[0]]);
    }
  };

  const handleNavClick = (view: ViewState) => {
    setActiveView(view);
    setIsMenuOpen(false);
    if (view !== 'expenses') {
      setSelectedBazarIds([]);
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };
  
  const handlePrintMasterTransaction = () => {
    const totalExp = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const sortedExpenses = [...expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const contentHtml = `
      <div style="text-align: center; margin-bottom: 30px;">
        <img src="${window.location.origin}${getBrandLogoSrc(uiVersion, false)}" style="height: 52px; object-fit: contain; margin-bottom: 8px;" />
        <h1 style="margin: 0; font-size: 22px;">${tr('Master Transaction Register', 'সম্মিলিত লেনদেন তালিকা')}</h1>
        <p style="color: #64748b; font-size: 13px; margin: 4px 0 0 0;">${escapeHtml(currentMonthObj?.hostels?.name || tr('Hostel Workspace', 'হোস্টেল ওয়ার্কস্পেস'))} • ${escapeHtml(currentMonthObj?.name || tr('Current Month', 'চলতি মাস'))}</p>
        <p style="color: #94a3b8; font-size: 11px; margin: 2px 0 0 0;">${tr('Total Logged:', 'মোট লিপিবদ্ধ:')} <b>৳${n(totalExp.toLocaleString())}</b> (${n(expenses.length)} ${tr('records', 'টি রেকর্ড')})</p>
      </div>

      <h2>${tr('Transaction Details', 'লেনদেনের বিবরণ')}</h2>
      <table>
        <thead>
          <tr>
            <th style="width: 100px;">${tr('Date', 'তারিখ')}</th>
            <th>${tr('Description', 'বিবরণ')}</th>
            <th>${tr('Category', 'খাত')}</th>
            <th>${tr('Paid By', 'পরিশোধকারী')}</th>
            <th class="text-right" style="width: 120px;">${tr('Amount', 'টাকা')}</th>
          </tr>
        </thead>
        <tbody>
          ${sortedExpenses.map(e => `
            <tr>
              <td>${escapeHtml(n(new Date(e.date).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short' })))}</td>
              <td><b>${escapeHtml(e.description)}</b></td>
              <td><span style="font-size: 11px; background: #f1f5f9; padding: 2px 6px; border-radius: 4px;">${escapeHtml(e.category)}</span></td>
              <td>${escapeHtml(e.paidBy)}</td>
              <td class="text-right font-mono">৳${n(roundWhole(Number(e.amount || 0)))}</td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr style="background: #f8fafc; font-weight: bold;">
            <td colspan="4" class="text-right">${tr('TOTAL EXPENSES:', 'মোট খরচ:')}</td>
            <td class="text-right font-mono" style="color: #ff0000; font-size: 15px;">৳${n(roundWhole(totalExp))}</td>
          </tr>
        </tfoot>
      </table>
    `;

    const html = generatePrintableDoc({
      defaultFilename: `Master_Transactions_${(currentMonthObj?.name || 'CurrentMonth').replace(/\s+/g, '_')}`,
      contentHtml
    });

    openPrintableWindow(html);
  };

  // Set month as the workspace active month (visible to all members on home page)
  const handleSetGlobalActiveMonth = async (targetMonth: MonthSheet) => {
    try {
      setActiveMonthId(targetMonth.id);
      // Set show_actions_to_members = true on selected month, and false on other months in this hostel
      await supabase
        .from('months')
        .update({ show_actions_to_members: false })
        .eq('hostel_id', targetMonth.hostel_id);

      await supabase
        .from('months')
        .update({ show_actions_to_members: true })
        .eq('id', targetMonth.id);

      // Update local months state
      setMonths(prev =>
        prev.map(m =>
          m.hostel_id === targetMonth.hostel_id
            ? { ...m, show_actions_to_members: m.id === targetMonth.id }
            : m
        )
      );

      logAction(`Set "${targetMonth.name}" as current active month for all members`);
      showToast(tr(`Set "${targetMonth.name}" as active month for all members!`, `সকল সদস্যের জন্য "${targetMonth.name}" সক্রিয় মাস হিসেবে নির্ধারিত হয়েছে!`));
      await fetchMonthsAndHostels();
    } catch (err) {
      console.error('Failed setting active month:', err);
      showToast(tr('Failed to set active month', 'সক্রিয় মাস নির্ধারণ ব্যর্থ হয়েছে'), 'error');
    }
  };

  // 🌟 NEW: Custom Modal Handlers
  const handleRenameMonth = (m: MonthSheet) => {
    setDialog({ isOpen: true, type: 'prompt', title: tr('Rename Month', 'মাসের নাম পরিবর্তন'), defaultValue: m.name, onConfirm: async (newName: string | undefined) => {
      if (!newName || newName === m.name) return;
      await supabase.from('months').update({ name: newName }).eq('id', m.id);
      setMonths(months.map(mon => mon.id === m.id ? { ...mon, name: newName } : mon));
      logAction(`Renamed month to: ${newName}`);
      showToast(tr("Month renamed successfully", "মাসের নাম সফলভাবে পরিবর্তিত হয়েছে"));
    }});
  };

  const copyMemberPlansToMonth = (fromMonthId: string, toMonthId: string) => {
    try {
      const oldPlans = localStorage.getItem(`ami_member_plans_${fromMonthId}`);
      if (oldPlans) {
        localStorage.setItem(`ami_member_plans_${toMonthId}`, oldPlans);
      }
    } catch {}
  };

  const handleCloneMonth = (m: MonthSheet) => {
    setDialog({ isOpen: true, type: 'prompt', title: tr('Clone Month', 'মাস ক্লোন করুন'), defaultValue: `${m.name} (Copy)`, onConfirm: async (newName: string | undefined) => {
      if (!newName) return;
      const { data: newMonth } = await supabase.from('months').insert([{ name: newName, owner_id: session?.user.id, hostel_id: m.hostel_id, security_code: m.security_code }]).select('*, hostels(id, name, security_code)');
      if (newMonth) { 
        const { data: oldRooms } = await supabase.from('roommates').select('*').eq('month_id', m.id);
        if (oldRooms) {
          await supabase.from('roommates').insert(
            oldRooms.map(r => ({
              name: r.name,
              username: r.username || null,
              user_code: r.user_code || null,
              month_id: newMonth[0].id,
              user_id: r.user_id,
              role: r.role || 'member',
              plan: r.plan || 'both',
              email: r.email || null,
              phone: r.phone || null,
              address: r.address || null,
              joined_date: r.joined_date || null,
            }))
          );
        }
        const { data: oldFixed } = await supabase.from('fixed_costs').select('*').eq('month_id', m.id);
        if (oldFixed) await supabase.from('fixed_costs').insert(oldFixed.map(f => ({ category: f.category, amount: f.amount, month_id: newMonth[0].id })));
        copyMemberPlansToMonth(m.id, newMonth[0].id);
        setMonths([...months, newMonth[0]]); setActiveMonthId(newMonth[0].id); logAction(`Cloned month: ${newName}`); 
        showToast(tr("Month cloned successfully", "মাস সফলভাবে ক্লোন করা হয়েছে"));
      }
    }});
  };

  const handleAddMonth = () => {
    setNewMonthNameInput('');
    setNewMonthCarryoverChecked(true);
    setShowNewMonthModal(true);
  };

  const handleConfirmCreateNewMonth = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newMonthNameInput.trim();
    if (!name) return;
    const currentHostel = months.find(m => m.id === activeMonthId);
    const { data: oldRooms } = await supabase.from('roommates').select('*').eq('month_id', activeMonthId);

    // Snapshot previous month closing balances (+Due / -Credit) so carry-over can be toggled anytime
    const carryBalances: Record<string, number> = {};
    calculations.indAccounts.forEach((acc) => {
      const totalBill = roundWhole(Object.values(acc.expenses).reduce((s, v) => s + v, 0) + acc.manualAdjustment);
      const closingDue = roundWhole(totalBill - roundWhole(acc.paid));
      if (closingDue !== 0) {
        carryBalances[acc.name] = closingDue;
      }
    });

    const { data: newMonth, error: insErr } = await supabase
      .from('months')
      .insert([{
        name,
        owner_id: session?.user.id,
        hostel_id: currentHostel?.hostel_id,
        security_code: currentHostel?.hostels?.security_code,
        carryover_enabled: newMonthCarryoverChecked,
        carryover_balances: carryBalances,
        carryover_source_month_id: activeMonthId || null,
      }])
      .select('*, hostels(id, name, security_code, telegram_link_code, bot_enabled, status, deleted_at, allow_member_expense_form, meal_cutoff_time, meal_weights, bazar_rotation)');

    if (insErr) {
      showToast(insErr.message || tr('Failed to create month', 'নতুন মাস তৈরি হয়নি'), 'error');
      return;
    }

    if (newMonth && oldRooms) {
      const roomsToInsert = oldRooms.map(r => ({
        name: r.name,
        username: r.username || null,
        user_code: r.user_code || null,
        month_id: newMonth[0].id,
        user_id: r.user_id,
        role: r.role || 'member',
        plan: r.plan || 'both',
        email: r.email || null,
        phone: r.phone || null,
        address: r.address || null,
        joined_date: r.joined_date || null,
      }));
      await supabase.from('roommates').insert(roomsToInsert);
      if (activeMonthId) copyMemberPlansToMonth(activeMonthId, newMonth[0].id);
      setMonths([...months, newMonth[0]]);
      setActiveMonthId(newMonth[0].id);
      setShowNewMonthModal(false);
      logAction(`Added new month: ${name}${newMonthCarryoverChecked ? ' (Carry-over ON)' : ''}`);
      showToast(tr("New month created!", "নতুন মাস তৈরি হয়েছে!"));
    }
  };

  const handleToggleMonthCarryover = async (m: MonthSheet) => {
    const nextVal = !Boolean(m.carryover_enabled);
    const { error } = await supabase
      .from('months')
      .update({ carryover_enabled: nextVal })
      .eq('id', m.id);
    if (error) {
      showToast(error.message || tr('Failed to update carry-over', 'ক্যারি-ওভার পরিবর্তন ব্যর্থ'), 'error');
      return;
    }
    setMonths((prev) => prev.map((mon) => (mon.id === m.id ? { ...mon, carryover_enabled: nextVal } : mon)));
    logAction(`${nextVal ? 'Enabled' : 'Disabled'} previous balance carry-over for ${m.name}`);
    showToast(
      nextVal
        ? tr('Carry-over balances enabled', 'পূর্বের ব্যালেন্স ক্যারি-ওভার চালু হয়েছে')
        : tr('Carry-over balances unchecked', 'পূর্বের ব্যালেন্স ক্যারি-ওভার বন্ধ হয়েছে'),
      'info'
    );
  };

  const handleAddRoommate = async (
    n: string,
    userId?: string,
    requestId?: string,
    email?: string,
    username?: string,
    claimRoommateId?: string | null
  ): Promise<boolean> => {
    if (!activeMonthId) return false;
    const cleanName = n.trim().replace(/\s+/g, ' ');
    if (!cleanName) return false;

    if (claimRoommateId) {
      const target = roommatesData.find((r) => r.id === claimRoommateId);
      if (!target || target.user_id !== null) {
        showToast(tr('This flatmate profile is already linked to an account. Rename or reject this request.', 'এই ফ্ল্যাটমেট প্রোফাইলটি ইতোমধ্যে অন্য অ্যাকাউন্টের সাথে যুক্ত। রিকোয়েস্টটির নাম বদলান বা বাতিল করুন।'), 'error');
        return false;
      }
      const { data: claimedRow, error: claimErr } = await supabase
        .from('roommates')
        .update({
          user_id: userId || null,
          email: email || null,
          username: username || null,
        })
        .eq('id', claimRoommateId)
        .eq('month_id', activeMonthId)
        .is('user_id', null)
        .select('id')
        .maybeSingle();
      if (claimErr || !claimedRow) {
        showToast(claimErr?.message || tr('Failed to link flatmate profile', 'ফ্ল্যাটমেট প্রোফাইল যুক্ত করা যায়নি'), 'error');
        return false;
      }
      if (target && target.name.trim().toLowerCase() !== cleanName.toLowerCase()) {
        await supabase.rpc('rename_roommate_in_month', {
          p_month_id: activeMonthId,
          p_roommate_id: claimRoommateId,
          p_new_name: cleanName,
        });
      }
      if (requestId) await supabase.from('join_requests').delete().eq('id', requestId);
      logAction(`Linked account to flatmate: ${cleanName}${username ? ` (@${username})` : ''}`);
      fetchSheetData();
      showToast(tr(`Profile linked for ${cleanName}`, `${cleanName}-এর প্রোফাইল যুক্ত হয়েছে`));
      return true;
    }

    if (roommates.map((r) => r.trim().toLowerCase()).includes(cleanName.toLowerCase())) {
      showToast(tr(`"${cleanName}" already exists in this month! Edit the name before approving.`, `এই মাসে "${cleanName}" ইতোমধ্যেই আছেন! অনুমোদনের আগে নাম সম্পাদনা করুন।`), 'error');
      return false;
    }

    const today = new Date().toISOString().split('T')[0];
    const { error: insErr } = await supabase.from('roommates').insert([
      {
        name: cleanName,
        username: username || null,
        month_id: activeMonthId,
        user_id: userId || null,
        email: email || null,
        joined_date: today,
      },
    ]);
    if (insErr) {
      showToast(insErr.message || tr('Could not add flatmate', 'ফ্ল্যাটমেট যোগ করা যায়নি'), 'error');
      return false;
    }
    if (requestId) await supabase.from('join_requests').delete().eq('id', requestId);
    logAction(`Added flatmate: ${cleanName}${username ? ` (@${username})` : ''}`);
    fetchSheetData();
    showToast(tr('Flatmate added', 'ফ্ল্যাটমেট যোগ হয়েছে'));
    return true;
  };

  const handleRemoveRoommate = async (n: string) => {
    if (!activeMonthId) return;
    await supabase.from('roommates').delete().eq('name', n).eq('month_id', activeMonthId);
    logAction(`Removed flatmate: ${n}`);
    fetchSheetData();
    showToast(tr('Flatmate removed', 'ফ্ল্যাটমেট সরানো হয়েছে'));
  };

  const handleRenamedRoommate = (oldName: string, newName: string) => {
    logAction(`Renamed flatmate: ${oldName} → ${newName}`);
    fetchSheetData();
    showToast(tr(`Renamed ${oldName} to ${newName}`, `${oldName}-এর নাম ${newName} করা হয়েছে`));
  };

  const removeDismissedReqId = useCallback((reqId: string | number) => {
    const strId = String(reqId);
    setDismissedJoinReqIds((prev) => {
      const next = prev.filter((id) => String(id) !== strId);
      try {
        localStorage.setItem('ami_dismissed_join_requests', JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const handleApproveJoinRequest = async (req: PendingJoinRequest, editedName?: string): Promise<boolean> => {
    const finalName = (editedName || req.name).trim().replace(/\s+/g, ' ') || req.name;
    const ok = await handleAddRoommate(
      finalName,
      req.user_id,
      req.id,
      req.email,
      req.username,
      req.claim_roommate_id
    );
    if (ok) {
      setPendingJoinRequests((prev) => prev.filter((r) => String(r.id) !== String(req.id)));
      removeDismissedReqId(req.id);
    }
    return ok;
  };

  const handleRejectJoinRequest = async (reqId: string): Promise<void> => {
    const { error } = await supabase.from('join_requests').delete().eq('id', reqId);
    if (error) {
      showToast(error.message || tr('Could not deny request', 'রিকোয়েস্ট বাতিল করা যায়নি'), 'error');
      return;
    }
    setPendingJoinRequests((prev) => prev.filter((r) => String(r.id) !== String(reqId)));
    removeDismissedReqId(reqId);
    logAction('Denied a hostel join request');
    showToast(tr('Join request denied', 'যোগদানের রিকোয়েস্ট বাতিল করা হয়েছে'), 'info');
  };

  const handleDismissJoinRequestPopup = () => {
    const idsToDismiss = unacknowledgedJoinRequests.map((r) => String(r.id));
    if (idsToDismiss.length > 0) {
      setDismissedJoinReqIds((prev) => {
        const merged = Array.from(new Set([...prev.map(String), ...idsToDismiss]));
        try {
          localStorage.setItem('ami_dismissed_join_requests', JSON.stringify(merged));
        } catch {}
        return merged;
      });
    }
    setPopupEditingReqId(null);
    showToast(tr('Moved to notification bell', 'নোটিফিকেশন বারে রাখা হয়েছে'), 'info');
  };

  const handleDeleteTimelineMonth = (mId: string) => {
    const monthToDelete = months.find(m => m.id === mId);
    const remainingInHostel = months.filter(m => m.hostels?.id === monthToDelete?.hostels?.id);
    if (remainingInHostel.length <= 1) { showToast(tr("Cannot delete the last remaining month! Create a new one first.", "সর্বশেষ অবশিষ্ট মাসটি মুছা যাবে না! আগে নতুন একটি তৈরি করুন।"), "error"); return; }
    
    setDialog({ isOpen: true, type: 'confirm', title: tr('Delete Month', 'মাস মুছুন'), message: tr(`Are you sure you want to permanently delete "${monthToDelete?.name}"?`, `আপনি কি নিশ্চিত যে "${monthToDelete?.name}" স্থায়ীভাবে মুছে ফেলতে চান?`), isDanger: true, onConfirm: async () => {
      const { error } = await supabase.from('months').delete().eq('id', mId);
      if (!error) {
        const updated = months.filter(m => m.id !== mId);
        setMonths(updated); 
        if (activeMonthId === mId) {
          const freshRemaining = updated.filter(m => m.hostels?.id === monthToDelete?.hostels?.id);
          setActiveMonthId(freshRemaining[freshRemaining.length - 1].id); 
        }
        showToast(tr("Month deleted permanently", "মাস স্থায়ীভাবে মুছে ফেলা হয়েছে"));
      }
    }});
  };

  const handleDeleteCurrentMonth = () => {
    if (!activeMonthId) return;
    const currentMonth = months.find(m => m.id === activeMonthId);
    const remainingInHostel = months.filter(m => m.hostels?.id === currentMonth?.hostels?.id);
    if (remainingInHostel.length <= 1) { showToast(tr("Cannot delete the last remaining month! Create a new one first.", "সর্বশেষ অবশিষ্ট মাসটি মুছা যাবে না! আগে নতুন একটি তৈরি করুন।"), "error"); return; }
    
    setDialog({ isOpen: true, type: 'confirm', title: tr('Delete Month', 'মাস মুছুন'), message: tr(`Delete "${currentMonth?.name}"?`, `"${currentMonth?.name}" মুছে ফেলবেন?`), isDanger: true, onConfirm: async () => {
      const { error } = await supabase.from('months').delete().eq('id', activeMonthId);
      if (!error) {
        const updated = months.filter(m => m.id !== activeMonthId);
        setMonths(updated); const freshRemaining = updated.filter(m => m.hostels?.id === currentMonth?.hostels?.id);
        setActiveMonthId(freshRemaining[freshRemaining.length - 1].id); setIsMenuOpen(false);
        showToast(tr("Month deleted", "মাস মুছে ফেলা হয়েছে"));
      }
    }});
  };

  const handleDeleteHostel = () => {
    const correctCode = currentMonthObj?.hostels?.security_code;
    setDialog({ isOpen: true, type: 'confirm', title: tr('DELETE WORKSPACE?', 'হোস্টেল মুছে ফেলবেন?'), message: tr('Your hostel and its data will be archived and removed from your active list. Super Admin can restore it later if needed.', 'আপনার হোস্টেল ও তথ্য আর্কাইভ হবে এবং আপনার সক্রিয় তালিকা থেকে সরে যাবে। প্রয়োজনে সুপার অ্যাডমিন এটি ফিরিয়ে আনতে পারবেন।'), isDanger: true, onConfirm: () => {
       setTimeout(() => {
         setDialog({ isOpen: true, type: 'prompt', title: tr('Confirm Deletion', 'মুছে ফেলা নিশ্চিত করুন'), message: tr(`Enter Code (${correctCode}) to confirm:`, `নিশ্চিত করতে কোড (${correctCode}) লিখুন:`), isDanger: true, onConfirm: async (val: string | undefined) => {
           if (val !== correctCode) { showToast(tr("Incorrect code.", "ভুল কোড।"), "error"); return; }
           try {
              setLoadingAuth(true);
              if (currentMonthObj?.hostel_id) {
                const { error: delErr } = await supabase.rpc('soft_delete_hostel', {
                  p_hostel_id: currentMonthObj.hostel_id,
                  p_actor_role: 'M',
                });
                if (delErr) throw delErr;
              }
              try { localStorage.removeItem('activeMonthId'); } catch {}
              setActiveMonthId(null);
              await fetchMonthsAndHostels();
              setLoadingAuth(false);
              showToast(tr("Workspace deleted", "হোস্টেল মুছে ফেলা হয়েছে"));
           } catch (e: any) { showToast(tr("Failed: ", "ব্যর্থ: ") + e.message, "error"); setLoadingAuth(false); }
         }});
       }, 300);
    }});
  };

  const handleResetData = () => {
    if (!activeMonthId) return;
    setDialog({ isOpen: true, type: 'confirm', title: tr('Reset Month Data', 'মাসের ডেটা রিসেট করুন'), message: tr('WARNING: Will delete all expenses/meals/deposits for this month. Proceed?', 'সতর্কতা: এই মাসের সকল খরচ/মিল/জমা মুছে যাবে। এগিয়ে যাবেন?'), isDanger: true, onConfirm: async () => {
      try {
        await Promise.all(['expenses', 'daily_meals', 'food_deposits', 'manual_adjustments', 'fixed_costs', 'history_logs', 'bazar_list', 'meal_schedules', 'member_availability'].map(t => supabase.from(t).delete().eq('month_id', activeMonthId)));
        fetchSheetData(); setIsMenuOpen(false);
        showToast(tr("Sheet data reset to zero", "এই মাসের হিসাব শূন্য করা হয়েছে"));
      } catch (e) { console.error(e); }
    }});
  };

  const handleCopyCode = () => {
    const code = currentMonthObj?.hostels?.security_code || '';
    if (code) { navigator.clipboard.writeText(code); setCopiedCode(true); setTimeout(() => setCopiedCode(false), 2000); showToast(tr("Code Copied!", "কোড কপি হয়েছে!")); }
  };

  const handleCopyTelegramCode = () => {
    const code = currentMonthObj?.hostels?.telegram_link_code || '';
    if (code) { navigator.clipboard.writeText(`/link ${code}`); setCopiedTelegramCode(true); setTimeout(() => setCopiedTelegramCode(false), 2000); showToast(tr("Telegram command copied! Paste into bot", "টেলিগ্রাম কমান্ড কপি হয়েছে! বটে পেস্ট করুন")); }
  };

  const handleRegenerateTelegramCode = async () => {
    const hostelId = currentMonthObj?.hostels?.id;
    if (!hostelId) return;
    setRegeneratingTelegram(true);
    try {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let rand = '';
      for (let i = 0; i < 6; i++) rand += chars.charAt(Math.floor(Math.random() * chars.length));
      const newCode = `TG-${rand}`;

      const { error } = await supabase
        .from('hostels')
        .update({ telegram_link_code: newCode })
        .eq('id', hostelId);

      if (error) throw error;

      // Disconnect all previous telegram chats linked to this hostel so old connections cannot post
      await supabase
        .from('telegram_connections')
        .delete()
        .eq('hostel_id', hostelId);

      showToast(tr("Telegram Connect Code regenerated! Previous bot connections disconnected.", "নতুন টেলিগ্রাম কানেক্ট কোড তৈরি হয়েছে! আগের বট সংযোগগুলো বিচ্ছিন্ন হয়েছে।"));
      fetchMonthsAndHostels();
    } catch (e: any) {
      console.error(e);
      showToast(tr("Failed to regenerate code", "কোড পরিবর্তন ব্যর্থ হয়েছে"), "error");
    } finally {
      setRegeneratingTelegram(false);
    }
  };

  const handleAddExpense = async (ed: Omit<Expense, 'id'>) => {
    if (!activeMonthId) return;
    const { data, error } = await supabase.from('expenses').insert([{ ...ed, amount: Number(ed.amount), month_id: activeMonthId }]).select();
    if (error) {
      showToast(error.message || tr("Failed to save entry", "এন্ট্রি সংরক্ষণ ব্যর্থ হয়েছে"), "error");
      return;
    }
    if (data) { 
      setExpenses(prev => [{ ...data[0], amount: Number(data[0].amount) }, ...prev]); 
      logAction(`Logged expense: ${ed.description} (৳${ed.amount})`); 
      fetchSheetData();
      showToast(tr("Saved successfully", "সফলভাবে সংরক্ষিত হয়েছে"));
    }
  };
  const handleDeleteExpense = async (id: string) => {
    if (!activeMonthId) return;
    try {
      const { error } = await supabase
        .from('expenses')
        .delete()
        .eq('id', id);

      if (!error) {
        setExpenses((prev) => prev.filter((ex) => ex.id !== id));
        fetchSheetData();
        showToast(tr("Entry deleted successfully", "এন্ট্রি সফলভাবে মুছে ফেলা হয়েছে"));
      } else {
        console.error("Error deleting:", error.message);
        showToast(tr("Failed to delete entry", "এন্ট্রি মোছা যায়নি"), "error");
      }
    } catch (e) {
      console.error("Error:", e);
    }
  };

  const handleDeleteDeposit = async (id: string | number) => {
    if (!activeMonthId) return;
    try {
      const { error } = await supabase
        .from('food_deposits')
        .delete()
        .eq('id', id);

      if (!error) {
        setFoodDeposits((prev) => prev.filter((d) => d.id !== id));
        fetchSheetData();
        showToast(tr("Deposit deleted successfully", "জমা সফলভাবে মুছে ফেলা হয়েছে"));
      } else {
        console.error("Error deleting deposit:", error.message);
        showToast(tr("Failed to delete deposit", "জমা মোছা যায়নি"), "error");
      }
    } catch (e) {
      console.error("Error:", e);
    }
  };
  const handleAddDailyMeal = async (date: string, person: string, meals: number) => {
    if (!activeMonthId) return;
    const { data: existing } = await supabase.from('daily_meals').select('*').eq('date', date).eq('month_id', activeMonthId);
    if (existing?.length) {
      const upJSON = { ...existing[0].meals, [person]: (Number(existing[0].meals[person]) || 0) + meals };
      await supabase.from('daily_meals').update({ meals: upJSON }).eq('id', existing[0].id);
    } else {
      await supabase.from('daily_meals').insert([{ date, meals: { [person]: meals }, month_id: activeMonthId }]);
    }
    logAction(`Logged ${meals} meal(s) for ${person}`); fetchSheetData();
    showToast(tr("Meal added!", "মিল যোগ হয়েছে!"));
  };

  const handleAddGuestMeal = async (date: string, person: string, count: number) => {
    if (!activeMonthId || count <= 0) return;
    const { data: existing } = await supabase.from('daily_meals').select('*').eq('date', date).eq('month_id', activeMonthId);
    if (existing?.length) {
      const currentGuests = existing[0].guest_meals || {};
      const upGuest = { ...currentGuests, [person]: (Number(currentGuests[person]) || 0) + count };
      await supabase.from('daily_meals').update({ guest_meals: upGuest }).eq('id', existing[0].id);
    } else {
      await supabase.from('daily_meals').insert([{ date, meals: {}, guest_meals: { [person]: count }, month_id: activeMonthId }]);
    }
    logAction(`Logged ${count} guest meal(s) hosted by ${person}`);
    fetchSheetData();
    showToast(tr(`Logged +${count} guest meal(s) for ${person}`, `${person}-এর জন্য +${n(count)}টি অতিথি মিল যোগ হয়েছে`), 'success');
  };

  const handleAutoFillTodayMeals = async () => {
    if (!activeMonthId || !effectiveIsManager) return;
    const today = getLocalDateStr();
    const defaultCount = getMealWeightTotal(currentHostel?.meal_weights);
    const mealMembers = roommates.filter((person) => {
      const rm = roommatesData.find((r) => r.name.toLowerCase() === person.toLowerCase());
      const plan = rm?.plan || 'both';
      if (plan === 'flat') return false;
      const avail = availability.find((a) => a.name.toLowerCase() === person.toLowerCase());
      return !avail || avail.status === 'in';
    });

    if (mealMembers.length === 0) {
      showToast(tr('No IN members found to auto-fill.', 'অটো-মিল করার মতো কোনো চালু সদস্য নেই।'), 'info');
      return;
    }

    const { data: existing } = await supabase.from('daily_meals').select('*').eq('date', today).eq('month_id', activeMonthId);
    const nextMeals: Record<string, number> = { ...(existing?.[0]?.meals || {}) };
    mealMembers.forEach((p) => {
      nextMeals[p] = defaultCount;
    });

    if (existing?.length) {
      await supabase.from('daily_meals').update({ meals: nextMeals }).eq('id', existing[0].id);
    } else {
      await supabase.from('daily_meals').insert([{ date: today, meals: nextMeals, month_id: activeMonthId }]);
    }
    logAction(`Auto-filled today's (${today}) meals (${defaultCount}) for ${mealMembers.length} IN members`);
    fetchSheetData();
    showToast(
      tr(
        `Filled ${defaultCount} meals for ${mealMembers.length} IN members`,
        `${n(mealMembers.length)} জন চালু সদস্যের জন্য ${n(defaultCount)} মিল যোগ হয়েছে`
      ),
      'success'
    );
  };

  const handleSaveFeatureSettings = async (updates: {
    allowMemberExpenseForm?: boolean;
    mealCutoffTime?: string | null;
    clearCutoff?: boolean;
    mealWeights?: MealWeights;
    bazarRotation?: BazarRotationConfig;
  }) => {
    if (!activeHostelId) return;
    const { error } = await supabase.rpc('update_hostel_feature_settings', {
      p_hostel_id: activeHostelId,
      p_allow_member_expense_form: updates.allowMemberExpenseForm ?? null,
      p_meal_cutoff_time: updates.mealCutoffTime ?? null,
      p_clear_cutoff: Boolean(updates.clearCutoff),
      p_meal_weights: updates.mealWeights ?? null,
      p_bazar_rotation: updates.bazarRotation ?? null,
    });
    if (error) {
      showToast(error.message || tr('Failed to save setting', 'সেটিংস সংরক্ষণ ব্যর্থ হয়েছে'), 'error');
      return;
    }
    if (updates.bazarRotation) {
      setMonths(prev => prev.map(m =>
        m.hostels?.id === activeHostelId
          ? { ...m, hostels: { ...m.hostels!, bazar_rotation: updates.bazarRotation } }
          : m
      ));
    }
    await fetchMonthsAndHostels();
    showToast(tr('Settings updated', 'সেটিংস আপডেট হয়েছে'), 'success');
  };

  const handleMemberSubmitTransaction = async (tx: {
    description: string;
    amount: number;
    category: string;
    paidBy: string;
    date: string;
    split_among?: string[] | null;
    meal_count?: number;
    guest_meal_count?: number;
  }) => {
    if (!activeMonthId || !activeHostelId || !session?.user?.id || !registeredName) return;
    const isMealLog = tx.category === 'Daily Meal';
    const mealCountVal = isMealLog ? Math.max(0, Math.round(Number(tx.meal_count || 0))) : 0;
    const guestMealCountVal = isMealLog ? Math.max(0, Math.round(Number(tx.guest_meal_count || 0))) : 0;
    const effectiveAmount = isMealLog
      ? Math.max(1, mealCountVal + guestMealCountVal)
      : Math.max(1, Math.round(Number(tx.amount || 0)));

    const { error } = await supabase.from('pending_transactions').insert([{
      hostel_id: activeHostelId,
      month_id: activeMonthId,
      submitted_by_user_id: session.user.id,
      submitted_by_name: registeredName,
      category: tx.category,
      paid_by: tx.category === 'Grocery' && tx.paidBy === 'Meal' ? 'Meal' : registeredName,
      amount: effectiveAmount,
      meal_count: mealCountVal,
      guest_meal_count: guestMealCountVal,
      description: tx.description,
      date: tx.date,
      split_among: tx.category === 'Special' ? tx.split_among : null,
      status: 'pending',
    }]);
    if (error) {
      showToast(error.message || tr('Failed to send submission', 'হিসাব পাঠানো যায়নি'), 'error');
      return;
    }
    await fetchPendingTransactions();
    showToast(tr('Sent to manager for approval', 'অনুমোদনের জন্য ম্যানেজারের কাছে পাঠানো হয়েছে'), 'success');
  };

  const handleReviewPendingTransaction = async (
    id: string,
    action: 'approve' | 'reject' | 'comment',
    comment?: string
  ) => {
    const { error } = await supabase.rpc('review_pending_transaction', {
      p_id: id,
      p_action: action,
      p_comment: comment || null,
      p_reviewer_name: registeredName || 'Manager',
    });
    if (error) {
      showToast(error.message || tr('Action failed', 'সম্পন্ন করা যায়নি'), 'error');
      return;
    }
    setPendingTransactions((prev) => prev.filter((t) => String(t.id) !== String(id)));
    setDismissedTxPopupIds((prev) => {
      const next = prev.filter((x) => String(x) !== String(id));
      try { localStorage.setItem('ami_dismissed_tx_popups', JSON.stringify(next)); } catch {}
      return next;
    });
    await fetchPendingTransactions();
    if (action === 'approve') {
      await fetchSheetData();
      logAction('Approved a member submitted entry');
      showToast(tr('Entry approved & calculated!', 'হিসাব অনুমোদিত ও যুক্ত হয়েছে!'), 'success');
    } else if (action === 'reject') {
      logAction('Denied a member submitted entry');
      showToast(tr('Entry denied', 'হিসাব বাতিল করা হয়েছে'), 'info');
    } else {
      logAction('Sent comment to member for correction');
      showToast(tr('Comment sent back to member', 'মন্তব্যসহ সদস্যের কাছে ফেরত পাঠানো হয়েছে'), 'info');
    }
  };

  const openRevisionModal = (tx: PendingTransaction) => {
    setEditingRevisionTx(tx);
    setRevCategory((tx.category as any) || 'Grocery');
    setRevAmount(String(Math.round(Number(tx.amount || 0)) || ''));
    setRevMealCount(Math.max(0, Math.round(Number(tx.meal_count ?? 1))));
    setRevGuestMealCount(Math.max(0, Math.round(Number(tx.guest_meal_count ?? 0))));
    setRevDesc(tx.description || '');
    setRevDate(tx.date || getLocalDateStr());
    setRevSplitAmong(Array.isArray(tx.split_among) && tx.split_among.length > 0 ? tx.split_among : roommates);
  };

  const handleResubmitRevisionTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRevisionTx) return;
    const isMealLog = revCategory === 'Daily Meal';
    const amt = isMealLog
      ? Math.max(0, revMealCount + revGuestMealCount)
      : Math.max(0, parseInt(revAmount.replace(/\D/g, '') || '0', 10) || 0);
    if (amt <= 0) return;
    if (!isMealLog && !revDesc.trim()) return;
    const isAutoMealDesc =
      !revDesc.trim() ||
      /^\d+\s*(guest\s*)?meal(\(s\))?(\s*\+\s*\d+\s*guest)?$/i.test(revDesc.trim()) ||
      /^[\d০-৯]+(টি)?\s*(অতিথি\s*)?মিল/.test(revDesc.trim());
    const finalDesc =
      isMealLog && isAutoMealDesc
        ? tr(
            `${revMealCount} meal${revGuestMealCount > 0 ? ` + ${revGuestMealCount} guest` : ''}`,
            `${n(revMealCount)} মিল${revGuestMealCount > 0 ? ` + ${n(revGuestMealCount)} অতিথি` : ''}`
          )
        : revDesc.trim() ||
          tr(
            `${revMealCount} meal${revGuestMealCount > 0 ? ` + ${revGuestMealCount} guest` : ''}`,
            `${n(revMealCount)} মিল${revGuestMealCount > 0 ? ` + ${n(revGuestMealCount)} অতিথি` : ''}`
          );
    setSavingRevision(true);
    try {
      const { error } = await supabase.rpc('resubmit_pending_transaction', {
        p_id: editingRevisionTx.id,
        p_category: revCategory,
        p_amount: amt,
        p_description: finalDesc,
        p_date: revDate,
        p_split_among: revCategory === 'Special' ? revSplitAmong : null,
        p_meal_count: isMealLog ? revMealCount : 0,
        p_guest_meal_count: isMealLog ? revGuestMealCount : 0,
      });
      if (error) throw error;
      const doneId = editingRevisionTx.id;
      setEditingRevisionTx(null);
      setDismissedTxPopupIds((prev) => {
        const next = prev.filter((x) => String(x) !== String(doneId));
        try { localStorage.setItem('ami_dismissed_tx_popups', JSON.stringify(next)); } catch {}
        return next;
      });
      await fetchPendingTransactions();
      showToast(tr('Resubmitted to manager!', 'সংশোধিত হিসাব পুনরায় পাঠানো হয়েছে!'), 'success');
    } catch (err: any) {
      showToast(err?.message || tr('Resubmit failed', 'পুনরায় পাঠানো যায়নি'), 'error');
    } finally {
      setSavingRevision(false);
    }
  };

  const handleDismissTxPopups = (ids: string[]) => {
    if (ids.length === 0) return;
    setDismissedTxPopupIds((prev) => {
      const merged = Array.from(new Set([...prev.map(String), ...ids.map(String)]));
      try { localStorage.setItem('ami_dismissed_tx_popups', JSON.stringify(merged)); } catch {}
      return merged;
    });
    setTxCommentTargetId(null);
    setTxCommentDraft('');
    showToast(tr('Moved to notification bell', 'নোটিফিকেশন বারে রাখা হয়েছে'), 'info');
  };

  const [broadcastNotice, setBroadcastNotice] = useState<string>(() => {
    return localStorage.getItem('ami_hostel_notice') || '';
  });

  const handleSendNotice = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setBroadcastNotice(trimmed);
    localStorage.setItem('ami_hostel_notice', trimmed);
    logAction(`Notice sent: ${trimmed}`);
    showToast(tr(`Notification sent to flatmates!`, `ফ্ল্যাটমেটদের কাছে নোটিশ পাঠানো হয়েছে!`));

    if (activeMonthId) {
      try {
        await supabase.from('notifications').insert([{
          month_id: activeMonthId,
          message: trimmed,
          target_member_id: null,
        }]);
      } catch (err) {
        console.error('Failed to sync notification to database:', err);
      }
    }
  };

  const handleAddDeposit = async (person: string, amount: number, date: string) => {
    if (!activeMonthId) return;
    const { data, error } = await supabase.from('food_deposits').insert([
      { month_id: activeMonthId, person, amount: Number(amount), date }
    ]).select();
    if (!error && data) {
      setFoodDeposits(prev => [...prev, { ...data[0], amount: Number(data[0].amount) }]);
      logAction(`Logged deposit: ৳${amount} for ${person}`);
      fetchSheetData();
      showToast(tr(`Deposit of ৳${amount} saved for ${person}`, `${person}-এর জন্য ৳${n(amount)} জমা হয়েছে`));
    } else if (error) {
      showToast(tr(`Failed to save deposit: ${error.message}`, `জমা সংরক্ষণ ব্যর্থ: ${error.message}`), 'error');
    }
  };

  const handleExportMonthPDF = () => {
    const contentHtml = `
      <div style="text-align: center; margin-bottom: 30px;">
        <img src="${window.location.origin}${getBrandLogoSrc(uiVersion, false)}" style="height: 52px; object-fit: contain; margin-bottom: 8px;" />
        <h1 style="margin: 0; font-size: 22px;">${tr('Workspace Summary Report:', 'মাসিক সারসংক্ষেপ রিপোর্ট:')} ${escapeHtml(currentMonthObj?.hostels?.name || tr('Hostel Mess', 'হোস্টেল মেস'))}</h1>
        <p style="color: #64748b; font-size: 13px; margin: 4px 0 0 0;">${escapeHtml(currentMonthObj?.name || tr('Current Month', 'চলতি মাস'))} • ${tr('Generated', 'তৈরি')} ${escapeHtml(n(new Date().toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })))}</p>
      </div>

      <h2>${tr('1. Members Account Summary', '১. সদস্যদের হিসাবের সারসংক্ষেপ')}</h2>
      <table>
        <thead>
          <tr>
            <th>${tr('Member Name', 'সদস্যের নাম')}</th>
            <th class="text-right">${tr('Total Bill', 'মোট বিল')}</th>
            <th class="text-right">${tr('Total Paid', 'মোট জমা')}</th>
            <th class="text-right">${tr('Net Balance', 'নিট ব্যালেন্স')}</th>
          </tr>
        </thead>
        <tbody>
          ${calculations.indAccounts.map(a => {
            const totalBill = roundWhole(Object.values(a.expenses).reduce((sum, val) => sum + val, 0) + a.manualAdjustment);
            const paid = roundWhole(a.paid);
            const bal = roundWhole(totalBill - paid);
            return `
              <tr>
                <td><b>${escapeHtml(a.name)}</b></td>
                <td class="text-right font-mono">৳${n(totalBill)}</td>
                <td class="text-right font-mono">৳${n(paid)}</td>
                <td class="text-right font-mono ${bal > 0 ? 'due' : 'credit'}">${bal > 0 ? tr('DUE', 'বাকি') + ' ৳'+n(bal) : tr('CR', 'জমা') + ' ৳'+n(Math.abs(bal))}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>

      <h2>${tr('2. Fixed Costs', '২. ফিক্সড খরচ')}</h2>
      <table>
        <thead>
          <tr>
            <th>${tr('Category', 'খাত')}</th>
            <th class="text-right">${tr('Total Amount', 'মোট টাকা')}</th>
            <th class="text-right">${tr('Per Person', 'জনপ্রতি')} (${n(roommates.length)})</th>
          </tr>
        </thead>
        <tbody>
          ${fixedCosts.map(f => `
            <tr>
              <td>${escapeHtml(f.category)}</td>
              <td class="text-right font-mono">৳${n(roundWhole(f.amount))}</td>
              <td class="text-right font-mono">৳${n(roundWhole(f.amount / Math.max(1, roommates.length)))}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <h2>${tr('3. Expense History', '৩. খরচের তালিকা')}</h2>
      <table>
        <thead>
          <tr>
            <th>${tr('Date', 'তারিখ')}</th>
            <th>${tr('Description', 'বিবরণ')}</th>
            <th>${tr('Category', 'খাত')}</th>
            <th>${tr('Paid By', 'পরিশোধকারী')}</th>
            <th class="text-right">${tr('Amount', 'টাকা')}</th>
          </tr>
        </thead>
        <tbody>
          ${expenses.map(e => `
            <tr>
              <td>${escapeHtml(n(new Date(e.date).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short' })))}</td>
              <td>${escapeHtml(e.description)}</td>
              <td>${escapeHtml(e.category)}</td>
              <td>${escapeHtml(e.paidBy)}</td>
              <td class="text-right font-mono">৳${n(roundWhole(Number(e.amount || 0)))}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <h2>${tr('4. Member Meal Count', '৪. সদস্যদের মিল সংখ্যা')}</h2>
      <table>
        <thead>
          <tr>
            <th>${tr('Member Name', 'সদস্যের নাম')}</th>
            <th class="text-right">${tr('Total Meals Consumed', 'মোট মিল')}</th>
          </tr>
        </thead>
        <tbody>
          ${calculations.mealStats.map(s => `
            <tr>
              <td>${escapeHtml(s.person)}</td>
              <td class="text-right font-mono">${n(s.meals)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    const html = generatePrintableDoc({
      defaultFilename: `Month_Report_${(currentMonthObj?.name || 'CurrentMonth').replace(/\s+/g, '_')}`,
      contentHtml
    });

    openPrintableWindow(html);
  };

  const handleExportMemberPDF = () => {
    const btn = document.getElementById(`download-btn-${registeredName}`);
    if (btn) btn.click();
  };

  const calculations = useMemo(() => {
    return calculateMonthAccounts({
      monthId: activeMonthId || 'default',
      monthMeta: currentMonthObj,
      roommatesData,
      expenses,
      dailyMeals,
      fixedCosts,
      foodDeposits,
      manualAdjustments,
    });
  }, [roommatesData, expenses, dailyMeals, fixedCosts, foodDeposits, manualAdjustments, activeMonthId, currentMonthObj]);

  const sortedMealStats = useMemo(() => {
    const stats = [...calculations.mealStats];
    const myIndex = stats.findIndex(s => s.person.toLowerCase() === registeredName.toLowerCase());
    if (myIndex > 0) {
        const [me] = stats.splice(myIndex, 1);
        stats.unshift(me);
    }
    return stats;
  }, [calculations.mealStats, registeredName]);

  const myAccount = calculations.indAccounts.find(a => a.name.toLowerCase() === registeredName.toLowerCase());
  const myTotalBill = myAccount ? Object.values(myAccount.expenses).reduce((a,b)=>a+b,0) + myAccount.manualAdjustment : 0;
  const myBalance = myAccount ? (myTotalBill - myAccount.paid) : 0;
  const myMealStats = calculations.mealStats.find(s => s.person.toLowerCase() === registeredName.toLowerCase());

  const displayedAccounts = effectiveIsManager ? calculations.indAccounts : calculations.indAccounts.filter(a => a.name.toLowerCase() === registeredName.toLowerCase());
  const sortedBazarItems = useMemo(() => { return [...bazarItems].sort((a, b) => { if (a.is_completed === b.is_completed) return a.id - b.id; return a.is_completed ? 1 : -1; }); }, [bazarItems]);
  const { bazarAddedByMap, bazarAlerts } = useMemo(() => {
    const addMap: Record<string, string> = {};
    const alerts: BazarAlertItem[] = [];
    const addRegex = /^\[BAZAR_ADD:#(\d+)\]\s*(.+?)\s+added\s+"([^"]+)"$/;
    const checkRegex = /^\[BAZAR_CHECK:#(\d+)\]\s*(.+?)\s+checked\s+"([^"]+)"$/;
    for (const log of auditLogs) {
      const act = String(log.action || '');
      const addMatch = act.match(addRegex);
      if (addMatch) {
        if (!addMap[addMatch[1]]) addMap[addMatch[1]] = addMatch[2];
        if (alerts.length < 25) {
          alerts.push({
            id: `bazar-add-${log.id}`,
            type: 'entry',
            actor: addMatch[2],
            itemName: addMatch[3],
            created_at: log.created_at,
          });
        }
        continue;
      }
      const checkMatch = act.match(checkRegex);
      if (checkMatch && alerts.length < 25) {
        alerts.push({
          id: `bazar-check-${log.id}`,
          type: 'checked',
          actor: checkMatch[2],
          itemName: checkMatch[3],
          created_at: log.created_at,
        });
      }
    }
    return { bazarAddedByMap: addMap, bazarAlerts: alerts };
  }, [auditLogs]);
  const visibleBazarItems = sortedBazarItems;
  const totalIn = availability.filter(a => a.status === 'in').length;
  const totalOut = availability.filter(a => a.status === 'out').length;
  const visibleAvail = showAllAvail ? roommatesData : roommatesData.slice(0, 3);

  const handleDownloadAllReceipts = () => {
    if (!effectiveIsManager) return;
    const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const hostelName = currentMonthObj?.hostels?.name || "Ami Bachelor Workspace";
   const allReceiptsHTML = displayedAccounts.map((acc, index) => {
  const totalBill = roundWhole(Object.values(acc.expenses).reduce((a, b) => a + b, 0) + acc.manualAdjustment);
  const paidRounded = roundWhole(acc.paid);
  const totalDue = roundWhole(totalBill - paidRounded);
  
  // Create dynamic expense rows
  const expenseRows = Object.entries(acc.expenses).map(([cat, amt]) => 
    `<div class="row"><span class="label">${escapeHtml(cat)}</span><span class="value"><span class="bengali-font">৳</span>${n(roundWhole(amt))}</span></div>`
  ).join('');

  return `<div class="receipt" style="${index !== displayedAccounts.length - 1 ? 'page-break-after: always;' : ''}">
    <div class="header">
      <img src="${window.location.origin}${getBrandLogoSrc(uiVersion, false)}" style="width: 64px; height: auto; object-fit: contain; display: block; margin: 0 auto 12px auto;" />
      <h1 class="hostel-name">${escapeHtml(hostelName)}</h1>
      <p class="meta">${tr('Official Account Statement', 'অফিশিয়াল হিসাব বিবরণী')}</p>
    </div>
    <div class="row" style="margin-bottom: 24px;">
      <span class="label" style="font-weight: bold; text-transform: uppercase; font-size: 12px;">${tr('Member Name', 'সদস্যের নাম')}</span>
      <span class="value" style="font-family: inherit; font-size: 16px; text-transform: capitalize;">${escapeHtml(acc.name)}</span>
    </div>
    ${expenseRows}
    ${roundWhole(acc.manualAdjustment) !== 0 ? `<div class="row"><span class="label">${tr('Manual Adjustment', 'হাতে সমন্বয়')}</span><span class="value"><span class="bengali-font">৳</span>${n(roundWhole(acc.manualAdjustment))}</span></div>` : ''}
    <div class="divider"></div>
    <div class="row"><span class="label" style="font-weight: 700;">${tr('Total Generated Bill', 'মোট বিল')}</span><span class="value"><span class="bengali-font">৳</span>${n(totalBill)}</span></div>
    <div class="row"><span class="label" style="font-weight: 700; color: #22c55e;">${tr('Amount Paid/Deposited', 'পরিশোধিত / জমা')}</span><span class="value" style="color: #22c55e;">- <span class="bengali-font">৳</span>${n(paidRounded)}</span></div>
    <div class="divider" style="border-top: 2px dashed #cbd5e1;"></div>
    <div class="total-row"><span>${tr('FINAL BALANCE', 'চূড়ান্ত ব্যালেন্স')}</span><span><span class="bengali-font">৳</span>${n(Math.abs(totalDue))}</span></div>
    <div class="status-badge ${totalDue > 0 ? 'status-due' : totalDue < 0 ? 'status-credit' : 'status-settled'}">${totalDue > 0 ? tr('PAYMENT DUE', 'বাকি আছে') : totalDue < 0 ? tr('ACCOUNT IN CREDIT', 'জমা রয়েছে') : tr('ACCOUNT SETTLED', 'হিসাব পরিশোধিত')}</div>
  </div>`;
}).join('');

    const fullHTML = generatePrintableDoc({
      defaultFilename: `All_Member_Accounts_${(currentMonthObj?.name || 'CurrentMonth').replace(/\s+/g, '_')}`,
      contentHtml: allReceiptsHTML
    });

    openPrintableWindow(fullHTML);
  };

  if (loadingAuth) return <div className="min-h-dvh bg-slate-50 flex items-center justify-center font-black text-slate-400">{tr('LOADING...', 'লোড হচ্ছে...')}</div>;

  if (!session) {
    const handleGoogleSignIn = async () => {
      try {
        localStorage.setItem('ami_stay_signed_in', staySignedIn ? 'true' : 'false');
        if (!staySignedIn) {
          sessionStorage.setItem('ami_session_active', 'true');
        }
      } catch (e) {
        console.warn("Storage save error:", e);
      }

      const amiDesktop = (window as any).amiDesktop;
      if (amiDesktop?.signInWithGoogle) {
        setSigningInDesktop(true);
        try {
          const result = await amiDesktop.signInWithGoogle();
          if (result?.access_token && result?.refresh_token) {
            const { error } = await supabase.auth.setSession({
              access_token: result.access_token,
              refresh_token: result.refresh_token,
            });
            if (error) {
              showToast(error.message || tr('Google Sign-In failed', 'গুগল সাইন ইন ব্যর্থ হয়েছে'), 'error');
            }
          } else if (result?.error && result.error !== 'cancelled') {
            showToast(result.error, 'error');
          }
        } catch (err: any) {
          if (err?.message && !String(err.message).toLowerCase().includes('cancel')) {
            showToast(err.message, 'error');
          }
        } finally {
          setSigningInDesktop(false);
        }
        return;
      }

      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`,
          queryParams: {
            prompt: 'select_account',
            access_type: 'offline',
          },
        },
      });
    };

    if (isUi7) {
      return (
        <Ui7OnboardingShowcase
          mode="auth"
          onGoogleSignIn={handleGoogleSignIn}
          signingInDesktop={signingInDesktop}
          staySignedIn={staySignedIn}
          onChangeStaySignedIn={(checked) => {
            setStaySignedIn(checked);
            try {
              localStorage.setItem('ami_stay_signed_in', checked ? 'true' : 'false');
            } catch {}
          }}
        />
      );
    }

    if (isUi6) {
      return (
        <Ui6OnboardingShowcase
          mode="auth"
          onGoogleSignIn={handleGoogleSignIn}
          signingInDesktop={signingInDesktop}
          staySignedIn={staySignedIn}
          onChangeStaySignedIn={(checked) => {
            setStaySignedIn(checked);
            try {
              localStorage.setItem('ami_stay_signed_in', checked ? 'true' : 'false');
            } catch {}
          }}
        />
      );
    }

    if (isUi2) {
      return (
        <Ui2OnboardingShowcase
          mode="auth"
          onGoogleSignIn={handleGoogleSignIn}
          signingInDesktop={signingInDesktop}
          staySignedIn={staySignedIn}
          onChangeStaySignedIn={(checked) => {
            setStaySignedIn(checked);
            try {
              localStorage.setItem('ami_stay_signed_in', checked ? 'true' : 'false');
            } catch {}
          }}
        />
      );
    }

    return (
      <div className="min-h-dvh w-full bg-[#f3f3f1] flex items-center justify-center p-4 relative">
        <div className="w-full max-w-[280px] sm:max-w-[300px] text-center relative mx-auto my-auto">
          <img src={getBrandLogoSrc(uiVersion, isDark)} alt="Ami Bachelor Logo" className="w-32 h-auto md:w-36 mx-auto object-contain hover:scale-105 transition-transform mb-2" />
          <p className="text-[9px] font-black text-slate-400 opacity-60 uppercase tracking-[0.3em] mb-6">@NURHASAN4421</p>
          
          <button
            type="button"
            disabled={signingInDesktop}
            onClick={handleGoogleSignIn}
            className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl border border-[#d6d6d6] bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs transition-all shadow-xs active:scale-98 cursor-pointer disabled:opacity-60"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span>
              {signingInDesktop
                ? tr('Waiting for browser sign-in...', 'ব্রাউজারে সাইন ইন সম্পন্ন করুন...')
                : tr('Sign in with Google', 'Google দিয়ে সাইন ইন করুন')}
            </span>
          </button>

          {signingInDesktop && (
            <button
              type="button"
              onClick={() => {
                try { (window as any).amiDesktop?.cancelGoogleSignIn?.(); } catch {}
                setSigningInDesktop(false);
              }}
              className="mt-2 text-[11px] font-sf-bold text-red-600 hover:underline cursor-pointer"
            >
              {tr('Cancel sign-in', 'সাইন ইন বাতিল করুন')}
            </button>
          )}

          {/* Mini checkbox & text under sign in with Google */}
          <div className="mt-3 flex items-center justify-center gap-1.5 select-none">
            <input
              type="checkbox"
              id="staySignedIn"
              checked={staySignedIn}
              onChange={(e) => {
                const checked = e.target.checked;
                setStaySignedIn(checked);
                try {
                  localStorage.setItem('ami_stay_signed_in', checked ? 'true' : 'false');
                } catch {}
              }}
              className="w-3 h-3 rounded-[3px] border-[#d6d6d6] text-[#141414] focus:ring-0 focus:ring-offset-0 cursor-pointer accent-[#141414]"
            />
            <label
              htmlFor="staySignedIn"
              className="text-[11px] font-sf-regular text-[#8e8e8e] hover:text-[#141414] transition-colors cursor-pointer select-none"
            >
              {tr('Stay signed in', 'সাইন ইন অবস্থায় থাকুন')}
            </label>
          </div>
        </div>

        <SoftwareUpdateModal
          isOpen={isUpdateModalOpen}
          release={latestRelease}
          completedVersion={justUpdatedVersion}
          onLater={handleLaterUpdate}
          onDismissCompleted={() => setJustUpdatedVersion(null)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#f3f3f1] text-slate-900 font-sans antialiased text-[14px] md:text-base selection:bg-blue-200 print:bg-white print:text-black">
      
      {/* 🌟 NEW: Custom Apple-Style Global Dialog Modal */}
      <AnimatePresence>
        {dialog && dialog.isOpen && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", duration: 0.4, bounce: 0.3 }}
              className={`w-full max-w-sm rounded-[2rem] shadow-2xl overflow-hidden text-center border backdrop-blur-xl ${
                dialog.isDanger
                  ? 'ui-danger-modal bg-red-50/95 border-2 border-red-300'
                  : 'bg-white/95 border-white/50'
              }`}
            >
              <div className="p-6 pb-4">
                {dialog.isDanger && (
                  <div className="ui-danger-icon w-11 h-11 rounded-full bg-red-100 border border-red-200 text-red-600 flex items-center justify-center mx-auto mb-3">
                    <AlertCircle size={22} />
                  </div>
                )}
                <h3 className={`text-lg font-black tracking-tight ${dialog.isDanger ? 'ui-danger-title text-red-700' : 'text-slate-800'}`}>{dialog.title}</h3>
                {dialog.message && <p className={`text-sm font-medium mt-2 ${dialog.isDanger ? 'text-red-900/80' : 'text-slate-500'}`}>{dialog.message}</p>}
                
                {dialog.type === 'prompt' && (
                   <input 
                     autoFocus
                     defaultValue={dialog.defaultValue}
                     placeholder={dialog.placeholder}
                     className={`mt-4 w-full border p-3 rounded-xl text-center font-bold outline-none focus:ring-2 transition-all ${
                       dialog.isDanger
                         ? 'bg-white border-red-300 text-red-900 focus:ring-red-400/50'
                         : 'bg-slate-100 border-slate-200 text-slate-800 focus:ring-blue-500/50'
                     }`}
                     id="dialog-input"
                   />
                )}
              </div>
              
              <div className={`flex border-t ${dialog.isDanger ? 'border-red-200 bg-red-100/40' : 'border-slate-200/60 bg-slate-50/50'}`}>
                <button 
                  onClick={() => setDialog(null)}
                  className={`flex-1 py-4 text-sm font-bold transition-colors border-r ${
                    dialog.isDanger
                      ? 'text-red-700 hover:bg-red-100/60 border-red-200'
                      : 'text-slate-500 hover:bg-slate-100/50 border-slate-200/60 active:bg-slate-200/50'
                  }`}
                >
                  {tr('Cancel', 'বাতিল')}
                </button>
                <button 
                  onClick={() => {
                     const val = dialog.type === 'prompt' ? (document.getElementById('dialog-input') as HTMLInputElement).value : undefined;
                     dialog.onConfirm(val);
                     setDialog(null);
                  }}
                  className={`flex-1 py-4 text-sm font-black transition-colors cursor-pointer ${
                    dialog.isDanger
                      ? 'ui-danger-btn bg-red-600 hover:bg-red-700 text-white'
                      : 'text-blue-600 hover:bg-slate-100/50 active:bg-slate-200/50'
                  }`}
                >
                  {tr('OK', 'ঠিক আছে')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Auto Return to Active Month Prompt for Members */}
      <AnimatePresence>
        {showActiveMonthRedirectDialog && hostelActiveMonth && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", duration: 0.4, bounce: 0.3 }}
              className="bg-white/95 backdrop-blur-xl w-full max-w-sm rounded-[2rem] shadow-2xl overflow-hidden border border-white/50 text-center"
            >
              <div className="p-6 pb-4">
                <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
                  <Clock size={24} />
                </div>
                <h3 className="text-lg font-black text-slate-800 tracking-tight">{tr('Return to Active Month?', 'চলতি মাসে ফিরে যাবেন?')}</h3>
                <p className="text-xs font-medium text-slate-600 mt-2 leading-relaxed">
                  {tr(
                    `The hostel manager has set "${hostelActiveMonth.name}" as the active month. Would you like to switch to it now?`,
                    `হোস্টেল ম্যানেজার "${hostelActiveMonth.name}"-কে চলতি মাস হিসেবে নির্ধারণ করেছেন। এখনই সেখানে যেতে চান?`
                  )}
                </p>
              </div>
              
              <div className="flex border-t border-slate-200/60 bg-slate-50/50">
                <button 
                  onClick={handleWaitActiveMonthRedirect}
                  className="flex-1 py-3.5 text-xs font-bold text-slate-600 hover:bg-slate-100/50 transition-colors border-r border-slate-200/60 active:bg-slate-200/50 cursor-pointer"
                >
                  {tr('Wait (3 min)', 'অপেক্ষা (৩ মিনিট)')}
                </button>
                <button 
                  onClick={handleConfirmActiveMonthRedirect}
                  className="flex-1 py-3.5 text-xs font-black text-red-600 hover:bg-red-50/50 transition-colors active:bg-red-100/50 cursor-pointer"
                >
                  {tr('Yes, Switch', 'হ্যাঁ, যান')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Manager Live Join Request Popup */}
      <AnimatePresence>
        {effectiveIsManager &&
          !isHostelLocked &&
          activeMonthId &&
          activeView !== 'super-admin' &&
          !isExistingUserMissingUsername &&
          unacknowledgedJoinRequests.length > 0 && (
            <div
              className="fixed inset-0 z-[260] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs select-none"
              onClick={handleDismissJoinRequestPopup}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 14 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="relative flex w-full max-w-[400px] max-h-[82dvh] flex-col rounded-[24px] bg-[#f8f8f6] border border-[#d6d6d6] shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e6e1] bg-white shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-red-600/10 text-red-600 shrink-0">
                      <UserPlus size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-sf-bold text-[15px] text-[#141414] leading-tight truncate">
                          {tr('Join Request', 'যোগদানের রিকোয়েস্ট')}
                        </h3>
                        <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-sf-black text-white">
                          {n(unacknowledgedJoinRequests.length)}
                        </span>
                      </div>
                      <p className="font-sf-regular text-[11px] text-[#8e8e8e] mt-0.5 truncate">
                        {currentHostel?.name || tr('Hostel workspace', 'হোস্টেল ওয়ার্কস্পেস')}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleDismissJoinRequestPopup}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f3f3f1] text-[#626262] hover:bg-[#e5e6e1] hover:text-black transition-colors shrink-0 cursor-pointer"
                    title={tr('Ignore for now', 'এখন উপেক্ষা করুন')}
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Request List */}
                <div className="p-4 space-y-2.5 overflow-y-auto flex-1 overscroll-contain">
                  {unacknowledgedJoinRequests.map((req) => {
                    const isEditingThis = popupEditingReqId === req.id;
                    const isBusy = processingPopupReqId === req.id;
                    const displayName = popupEditedReqNames[req.id] || req.name;
                    return (
                      <div
                        key={req.id}
                        className="rounded-[16px] bg-white border border-[#d6d6d6] p-3.5 shadow-xs space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            {isEditingThis ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={popupEditingReqName}
                                  onChange={(e) => setPopupEditingReqName(e.target.value)}
                                  className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#f8f8f6] border border-[#d6d6d6] focus:border-red-500 rounded-[10px] font-sf-bold text-xs text-[#141414] outline-none capitalize"
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const clean = popupEditingReqName.trim().replace(/\s+/g, ' ');
                                    if (clean) {
                                      setPopupEditedReqNames((prev) => ({ ...prev, [req.id]: clean }));
                                    }
                                    setPopupEditingReqId(null);
                                  }}
                                  className="p-1.5 bg-emerald-100 text-emerald-700 rounded-[8px] cursor-pointer"
                                  title={tr('Apply name', 'নাম প্রয়োগ করুন')}
                                >
                                  <Check size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPopupEditingReqId(null)}
                                  className="p-1.5 bg-slate-100 text-slate-600 rounded-[8px] cursor-pointer"
                                  title={tr('Cancel', 'বাতিল')}
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <p className="font-sf-bold text-[14px] text-[#141414] capitalize">{displayName}</p>
                                  {req.username && (
                                    <span className="font-mono text-[10px] font-bold text-[#626262] bg-[#f3f3f1] border border-[#d6d6d6] px-1.5 py-0.5 rounded-md">
                                      @{req.username}
                                    </span>
                                  )}
                                  {req.user_code && (
                                    <span className="font-mono text-[9px] font-bold text-[#626262] bg-[#f3f3f1] border border-[#d6d6d6] px-1.5 py-0.5 rounded-md uppercase">
                                      {req.user_code}
                                    </span>
                                  )}
                                  {req.claim_roommate_id && (
                                    <span className="text-[8px] font-sf-bold uppercase px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                      {tr('Claim Profile', 'প্রোফাইল ক্লেইম')}
                                    </span>
                                  )}
                                </div>
                                <p className="font-sf-regular text-[11px] text-[#8e8e8e] mt-0.5 truncate">
                                  {req.email || tr('Wants to join this hostel', 'এই হোস্টেলে যোগ দিতে চায়')}
                                </p>
                              </>
                            )}
                          </div>

                          {!isEditingThis && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setPopupEditingReqId(req.id);
                                setPopupEditingReqName(displayName);
                              }}
                              className="p-1.5 bg-[#f3f3f1] text-[#626262] hover:bg-[#e5e6e1] hover:text-[#141414] rounded-[8px] cursor-pointer shrink-0 disabled:opacity-50"
                              title={tr('Rename before accepting', 'অনুমোদনের আগে নাম পরিবর্তন')}
                            >
                              <Pencil size={13} />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setProcessingPopupReqId(req.id);
                              try {
                                const finalName = isEditingThis
                                  ? popupEditingReqName.trim().replace(/\s+/g, ' ') || displayName
                                  : displayName;
                                const ok = await handleApproveJoinRequest(req, finalName);
                                if (ok) {
                                  setPopupEditingReqId(null);
                                }
                              } finally {
                                setProcessingPopupReqId(null);
                              }
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[12px] font-sf-bold text-xs transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                          >
                            {isBusy ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                            <span>{tr('Accept', 'গ্রহণ করুন')}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setProcessingPopupReqId(req.id);
                              try {
                                await handleRejectJoinRequest(req.id);
                                if (popupEditingReqId === req.id) setPopupEditingReqId(null);
                              } finally {
                                setProcessingPopupReqId(null);
                              }
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-[12px] font-sf-bold text-xs transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                          >
                            <XCircle size={14} />
                            <span>{tr('Deny', 'বাতিল করুন')}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Footer Cancel / Ignore for now */}
                <div className="px-4 py-3 border-t border-[#e5e6e1] bg-white shrink-0">
                  <button
                    type="button"
                    onClick={handleDismissJoinRequestPopup}
                    className="w-full py-2.5 rounded-[12px] bg-[#f3f3f1] hover:bg-[#e5e6e1] text-[#626262] font-sf-bold text-xs transition-colors cursor-pointer"
                  >
                    {tr('Ignore for now (Keep in Bell)', 'এখন উপেক্ষা করুন (নোটিফিকেশনে রাখুন)')}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
      </AnimatePresence>

      {/* New Month Modal with One-Tap Carry-Over Balance */}
      <AnimatePresence>
        {showNewMonthModal && (
          <div
            className="fixed inset-0 z-[270] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
            onClick={() => setShowNewMonthModal(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.18 }}
              onSubmit={handleConfirmCreateNewMonth}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[380px] rounded-[24px] bg-[#f8f8f6] border border-[#d6d6d6] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#e5e6e1]">
                <h3 className="font-sf-bold text-[15px] text-[#141414]">
                  {tr('Create New Month', 'নতুন মাস তৈরি করুন')}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNewMonthModal(false)}
                  className="p-1.5 rounded-full bg-[#f3f3f1] text-[#626262] hover:text-black cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-sf-bold uppercase tracking-wider text-[#8e8e8e]">
                    {tr('Month Name', 'মাসের নাম')}
                  </label>
                  <input
                    type="text"
                    required
                    value={newMonthNameInput}
                    onChange={(e) => setNewMonthNameInput(e.target.value)}
                    placeholder={tr('e.g. January 2027', 'যেমন: জানুয়ারি ২০২৭')}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#d6d6d6] focus:border-red-500 rounded-[12px] font-sf-bold text-sm text-[#141414] outline-none"
                    autoFocus
                  />
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-[14px] bg-white border border-[#d6d6d6] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newMonthCarryoverChecked}
                    onChange={(e) => setNewMonthCarryoverChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-emerald-600 rounded cursor-pointer"
                  />
                  <div className="text-left">
                    <span className="font-sf-bold text-xs text-[#141414] block">
                      {tr('Carry over previous balances', 'পূর্বের মাসের বকেয়া/জমা স্থানান্তর করুন')}
                    </span>
                    <span className="font-sf-regular text-[10px] text-[#626262] block mt-0.5">
                      {tr('Moves closing Due (+) & Credit (−) to the new month. You can check or uncheck anytime on Timeline.', 'আগের মাসের বাকি (+) ও জমা (−) নতুন মাসে যুক্ত হবে। টাইমলাইন থেকে যেকোনো সময় এটি চালু বা বন্ধ করা যাবে।')}
                    </span>
                  </div>
                </label>
              </div>
              <div className="px-5 py-3.5 bg-white border-t border-[#e5e6e1] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewMonthModal(false)}
                  className="flex-1 py-2.5 rounded-[12px] bg-[#f3f3f1] text-[#626262] font-sf-bold text-xs cursor-pointer"
                >
                  {tr('Cancel', 'বাতিল')}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-[12px] bg-black hover:bg-black/85 text-white font-sf-bold text-xs cursor-pointer"
                >
                  {tr('Create Month', 'তৈরি করুন')}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Manager Pending Member Entry Approval Popup */}
      <AnimatePresence>
        {effectiveIsManager &&
          !isHostelLocked &&
          activeMonthId &&
          activeView !== 'super-admin' &&
          !isExistingUserMissingUsername &&
          unacknowledgedManagerTxs.length > 0 && (
            <div
              className="fixed inset-0 z-[265] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs select-none"
              onClick={() => handleDismissTxPopups(unacknowledgedManagerTxs.map((t) => t.id))}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 14 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="relative flex w-full max-w-[410px] max-h-[82dvh] flex-col rounded-[24px] bg-[#f8f8f6] border border-[#d6d6d6] shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e6e1] bg-white shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-amber-500/15 text-amber-700 shrink-0">
                      <ReceiptText size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-sf-bold text-[15px] text-[#141414] truncate">
                          {tr('Member Entry Approval', 'সদস্যের জমা/খরচ অনুমোদন')}
                        </h3>
                        <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-sf-black text-white">
                          {n(unacknowledgedManagerTxs.length)}
                        </span>
                      </div>
                      <p className="font-sf-regular text-[11px] text-[#8e8e8e] mt-0.5 truncate">
                        {tr('Not calculated until you Accept', 'অনুমোদন না করা পর্যন্ত হিসাবে যোগ হবে না')}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDismissTxPopups(unacknowledgedManagerTxs.map((t) => t.id))}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f3f3f1] text-[#626262] hover:bg-[#e5e6e1] cursor-pointer shrink-0"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="p-4 space-y-2.5 overflow-y-auto flex-1 overscroll-contain">
                  {unacknowledgedManagerTxs.map((tx) => {
                    const isBusy = processingTxPopupId === tx.id;
                    const isCommenting = txCommentTargetId === tx.id;
                    return (
                      <div
                        key={tx.id}
                        className="rounded-[16px] bg-white border border-[#d6d6d6] p-3.5 shadow-xs space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-sf-bold text-sm text-[#141414] capitalize">
                                {tx.submitted_by_name}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-[#f3f3f1] border border-[#d6d6d6] text-[9px] font-sf-bold text-[#626262]">
                                {tx.category}
                              </span>
                            </div>
                            <p className="font-sf-medium text-xs text-[#444] mt-0.5">
                              {tx.description} • {tx.date} • {tr('Paid by:', 'পরিশোধকারী:')} {tx.paid_by === 'Meal' ? `${tx.submitted_by_name} | ${tr('Meal', 'মিল')}` : tx.paid_by}
                            </p>
                            {Array.isArray(tx.split_among) && tx.split_among.length > 0 && (
                              <p className="text-[10px] text-[#8e8e8e] mt-0.5">
                                {tr('Split:', 'ভাগ:')} {tx.split_among.join(', ')}
                              </p>
                            )}
                          </div>
                          <span className="font-sf-black text-base text-[#141414] shrink-0">
                            {formatPendingTxValue(tx, tr, n)}
                          </span>
                        </div>

                        {isCommenting && (
                          <div className="flex items-center gap-1.5 pt-1">
                            <input
                              type="text"
                              value={txCommentDraft}
                              onChange={(e) => setTxCommentDraft(e.target.value)}
                              placeholder={tr("Type what's wrong for member...", 'সদস্যের জন্য সংশোধনের মন্তব্য লিখুন...')}
                              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-[10px] bg-[#f8f8f6] border border-[#d6d6d6] focus:border-amber-500 text-xs font-sf-medium outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              disabled={isBusy || !txCommentDraft.trim()}
                              onClick={async () => {
                                setProcessingTxPopupId(tx.id);
                                try {
                                  await handleReviewPendingTransaction(tx.id, 'comment', txCommentDraft.trim());
                                  setTxCommentTargetId(null);
                                  setTxCommentDraft('');
                                } finally {
                                  setProcessingTxPopupId(null);
                                }
                              }}
                              className="px-3 py-1.5 rounded-[10px] bg-amber-600 hover:bg-amber-700 text-white text-xs font-sf-bold cursor-pointer disabled:opacity-50"
                            >
                              {tr('Send', 'পাঠান')}
                            </button>
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setProcessingTxPopupId(tx.id);
                              try {
                                await handleReviewPendingTransaction(tx.id, 'approve');
                              } finally {
                                setProcessingTxPopupId(null);
                              }
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[12px] font-sf-bold text-xs cursor-pointer disabled:opacity-50"
                          >
                            {isBusy ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                            <span>{tr('Accept', 'অনুমোদন')}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setProcessingTxPopupId(tx.id);
                              try {
                                await handleReviewPendingTransaction(tx.id, 'reject');
                              } finally {
                                setProcessingTxPopupId(null);
                              }
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-[12px] font-sf-bold text-xs cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 size={13} />
                            <span>{tr('Delete', 'বাতিল')}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              if (isCommenting) {
                                setTxCommentTargetId(null);
                                setTxCommentDraft('');
                              } else {
                                setTxCommentTargetId(tx.id);
                                setTxCommentDraft('');
                              }
                            }}
                            className={`p-2 rounded-[12px] border cursor-pointer shrink-0 transition-colors ${
                              isCommenting
                                ? 'bg-amber-100 border-amber-300 text-amber-800'
                                : 'bg-[#f3f3f1] border-[#d6d6d6] text-[#626262] hover:text-[#141414]'
                            }`}
                            title={tr('Comment & send back to member', 'মন্তব্য করে সদস্যের কাছে ফেরত পাঠান')}
                          >
                            <MessageSquare size={15} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="px-4 py-3 border-t border-[#e5e6e1] bg-white shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDismissTxPopups(unacknowledgedManagerTxs.map((t) => t.id))}
                    className="w-full py-2.5 rounded-[12px] bg-[#f3f3f1] hover:bg-[#e5e6e1] text-[#626262] font-sf-bold text-xs cursor-pointer"
                  >
                    {tr('Ignore for now (Keep in Bell)', 'এখন উপেক্ষা করুন (নোটিফিকেশনে রাখুন)')}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
      </AnimatePresence>

      {/* Member Returned Entry Popup (Manager Comment -> Resubmit) */}
      <AnimatePresence>
        {!effectiveIsManager &&
          !editingRevisionTx &&
          !isHostelLocked &&
          activeMonthId &&
          activeView !== 'super-admin' &&
          !isExistingUserMissingUsername &&
          unacknowledgedMemberRevisions.length > 0 && (
            <div
              className="fixed inset-0 z-[266] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs select-none"
              onClick={() => handleDismissTxPopups(unacknowledgedMemberRevisions.map((t) => t.id))}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 14 }}
                transition={{ duration: 0.2 }}
                className="relative flex w-full max-w-[390px] flex-col rounded-[24px] bg-[#f8f8f6] border border-[#d6d6d6] shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#e5e6e1]">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-amber-100 text-amber-700">
                      <MessageSquare size={18} />
                    </div>
                    <div>
                      <h3 className="font-sf-bold text-[15px] text-[#141414]">
                        {tr('Manager Requested Correction', 'ম্যানেজার সংশোধন চেয়েছেন')}
                      </h3>
                      <p className="font-sf-regular text-[11px] text-[#8e8e8e]">
                        {tr('Edit and resubmit your entry', 'আপনার হিসাবটি সংশোধন করে পুনরায় পাঠান')}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDismissTxPopups(unacknowledgedMemberRevisions.map((t) => t.id))}
                    className="p-1.5 rounded-full bg-[#f3f3f1] text-[#626262] cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="p-4 space-y-2.5 max-h-[60dvh] overflow-y-auto">
                  {unacknowledgedMemberRevisions.map((tx) => (
                    <div key={tx.id} className="rounded-[16px] bg-white border border-amber-200 p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-sf-bold text-[#141414]">
                          {tx.category} • {formatPendingTxValue(tx, tr, n)}
                        </span>
                        <span className="text-[10px] text-[#8e8e8e]">{tx.date}</span>
                      </div>
                      <p className="text-xs text-[#444]">{tx.description}</p>
                      {tx.manager_comment && (
                        <div className="rounded-[10px] bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900 font-sf-medium">
                          <strong>{tr('Comment:', 'মন্তব্য:')}</strong> {tx.manager_comment}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => openRevisionModal(tx)}
                        className="w-full py-2 rounded-[10px] bg-black hover:bg-black/85 text-white font-sf-bold text-xs cursor-pointer"
                      >
                        {tr('Edit & Resubmit', 'সংশোধন ও পুনরায় জমা দিন')}
                      </button>
                    </div>
                  ))}
                </div>

                <div className="px-4 py-3 bg-white border-t border-[#e5e6e1]">
                  <button
                    type="button"
                    onClick={() => handleDismissTxPopups(unacknowledgedMemberRevisions.map((t) => t.id))}
                    className="w-full py-2 rounded-[10px] bg-[#f3f3f1] text-[#626262] font-sf-bold text-xs cursor-pointer"
                  >
                    {tr('Ignore for now (Keep in Bell)', 'এখন উপেক্ষা করুন (নোটিফিকেশনে রাখুন)')}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
      </AnimatePresence>

      {/* Member Edit & Resubmit Form Modal (Paid By strictly locked, NO pencil icon) */}
      <AnimatePresence>
        {editingRevisionTx && (
          <div
            className="fixed inset-0 z-[275] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
            onClick={() => setEditingRevisionTx(null)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onSubmit={handleResubmitRevisionTx}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[390px] rounded-[24px] bg-[#f8f8f6] border border-[#d6d6d6] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#e5e6e1]">
                <h3 className="font-sf-bold text-[15px] text-[#141414]">
                  {tr('Edit & Resubmit Entry', 'হিসাব সংশোধন ও পুনরায় জমা')}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingRevisionTx(null)}
                  className="p-1.5 rounded-full bg-[#f3f3f1] text-[#626262] cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="p-5 space-y-3 max-h-[70dvh] overflow-y-auto">
                {editingRevisionTx.manager_comment && (
                  <div className="rounded-[12px] bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                    <strong>{tr('Manager Note:', 'ম্যানেজারের মন্তব্য:')}</strong> {editingRevisionTx.manager_comment}
                  </div>
                )}
                <div>
                  <label className="text-[10px] font-sf-bold uppercase text-[#8e8e8e] block mb-1">
                    {tr('Paid By (Locked)', 'পরিশোধকারী (লকড)')}
                  </label>
                  <div className="px-3 py-2 rounded-[10px] bg-[#f3f3f1] border border-[#d6d6d6] text-xs font-sf-bold text-[#626262] capitalize">
                    {editingRevisionTx.submitted_by_name || registeredName}
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-sf-bold uppercase text-[#8e8e8e] block mb-1">
                    {tr('Category', 'ধরন')}
                  </label>
                  <select
                    value={revCategory}
                    onChange={(e) => setRevCategory(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-[10px] bg-white border border-[#d6d6d6] text-xs font-sf-bold outline-none"
                  >
                    <option value="Grocery">{tr('Grocery', 'বাজার')}</option>
                    <option value="Meal">{tr('Meal Deposit', 'মিল জমা')}</option>
                    <option value="Account">{tr('Account Deposit', 'অ্যাকাউন্ট জমা')}</option>
                    <option value="Special">{tr('Special Feast (Split)', 'বিশেষ ভোজ (ভাগ)')}</option>
                    <option value="Daily Meal">{tr('Daily Meal Log', 'দৈনিক মিল লগ')}</option>
                  </select>
                </div>
                {revCategory === 'Special' && roommates.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-sf-bold uppercase text-[#8e8e8e] block">
                      {tr('Split Among', 'যাদের মধ্যে ভাগ হবে')}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {roommates.map((rm) => {
                        const checked = revSplitAmong.includes(rm);
                        return (
                          <button
                            key={rm}
                            type="button"
                            onClick={() =>
                              setRevSplitAmong((prev) =>
                                checked ? prev.filter((x) => x !== rm) : [...prev, rm]
                              )
                            }
                            className={`px-2 py-1 rounded-[8px] text-[10px] font-sf-bold border cursor-pointer ${
                              checked
                                ? 'bg-black text-white border-black'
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
                {revCategory === 'Daily Meal' ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-sf-bold uppercase text-[#8e8e8e] block mb-1">
                          {tr('My Meals', 'আমার মিল')}
                        </label>
                        <div className="grid grid-cols-[30px_1fr_30px] gap-1">
                          <button
                            type="button"
                            onClick={() => setRevMealCount((c) => Math.max(0, c - 1))}
                            className="h-[34px] rounded-[8px] bg-white border border-[#d6d6d6] font-sf-bold text-sm cursor-pointer"
                          >
                            -
                          </button>
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            value={revMealCount}
                            onChange={(e) => setRevMealCount(Math.max(0, parseInt(e.target.value.replace(/\D/g, '') || '0', 10) || 0))}
                            className="h-[34px] w-full text-center rounded-[8px] bg-white border border-[#d6d6d6] text-xs font-sf-bold outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setRevMealCount((c) => c + 1)}
                            className="h-[34px] rounded-[8px] bg-white border border-[#d6d6d6] font-sf-bold text-sm cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] font-sf-bold uppercase text-[#8e8e8e] block mb-1">
                          {tr('Guest Meals', 'অতিথি মিল')}
                        </label>
                        <div className="grid grid-cols-[30px_1fr_30px] gap-1">
                          <button
                            type="button"
                            onClick={() => setRevGuestMealCount((c) => Math.max(0, c - 1))}
                            className="h-[34px] rounded-[8px] bg-white border border-[#d6d6d6] font-sf-bold text-sm cursor-pointer"
                          >
                            -
                          </button>
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            value={revGuestMealCount}
                            onChange={(e) => setRevGuestMealCount(Math.max(0, parseInt(e.target.value.replace(/\D/g, '') || '0', 10) || 0))}
                            className="h-[34px] w-full text-center rounded-[8px] bg-white border border-[#d6d6d6] text-xs font-sf-bold outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setRevGuestMealCount((c) => c + 1)}
                            className="h-[34px] rounded-[8px] bg-white border border-[#d6d6d6] font-sf-bold text-sm cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-sf-bold uppercase text-[#8e8e8e] block mb-1">
                        {tr('Date', 'তারিখ')}
                      </label>
                      <input
                        type="date"
                        required
                        value={revDate}
                        onChange={(e) => setRevDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-[10px] bg-white border border-[#d6d6d6] text-xs font-sf-bold outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-sf-bold uppercase text-[#8e8e8e] block mb-1">
                        {tr('Amount (৳)', 'টাকা (৳)')}
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        required
                        value={revAmount}
                        onChange={(e) => setRevAmount(e.target.value.replace(/\D/g, ''))}
                        className="w-full px-3 py-2 rounded-[10px] bg-white border border-[#d6d6d6] text-xs font-sf-bold outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-sf-bold uppercase text-[#8e8e8e] block mb-1">
                        {tr('Date', 'তারিখ')}
                      </label>
                      <input
                        type="date"
                        required
                        value={revDate}
                        onChange={(e) => setRevDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-[10px] bg-white border border-[#d6d6d6] text-xs font-sf-bold outline-none"
                      />
                    </div>
                  </div>
                )}
                <div>
                  <label className="text-[10px] font-sf-bold uppercase text-[#8e8e8e] block mb-1">
                    {revCategory === 'Daily Meal' ? tr('Note (Optional)', 'নোট (ঐচ্ছিক)') : tr('Description', 'বিবরণ')}
                  </label>
                  <input
                    type="text"
                    required={revCategory !== 'Daily Meal'}
                    value={revDesc}
                    onChange={(e) => setRevDesc(e.target.value)}
                    className="w-full px-3 py-2 rounded-[10px] bg-white border border-[#d6d6d6] text-xs font-sf-medium outline-none"
                  />
                </div>
              </div>
              <div className="px-5 py-3.5 bg-white border-t border-[#e5e6e1] flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRevisionTx(null)}
                  className="flex-1 py-2.5 rounded-[12px] bg-[#f3f3f1] text-[#626262] font-sf-bold text-xs cursor-pointer"
                >
                  {tr('Cancel', 'বাতিল')}
                </button>
                <button
                  type="submit"
                  disabled={savingRevision}
                  className="flex-1 py-2.5 rounded-[12px] bg-black hover:bg-black/85 text-white font-sf-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  {savingRevision ? tr('Sending...', 'পাঠানো হচ্ছে...') : tr('Resubmit', 'পুনরায় জমা দিন')}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Mandatory Non-Dismissible Username Claim Popup for Existing Users */}
      {isExistingUserMissingUsername && (
        <div
          className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onKeyDown={(e) => {
            if (e.key === 'Escape') e.preventDefault();
          }}
        >
          <div className="bg-white w-full max-w-sm rounded-[24px] shadow-2xl border border-[#d6d6d6] p-6 space-y-4">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-200">
                <AtSign size={22} />
              </div>
              <h3 className="text-lg font-black text-[#141414] tracking-tight">
                {tr('Claim Your @Username', 'আপনার @ইউজারনেম নির্বাচন করুন')}
              </h3>
              <p className="text-xs font-medium text-[#626262] leading-relaxed">
                {tr(
                  'Choose a unique username for your Ami Bachelor account. This also creates your permanent 8-character User ID across all hostels.',
                  'আপনার আমি ব্যাচেলর অ্যাকাউন্টের জন্য একটি ইউনিক ইউজারনেম দিন। এতে সব হোস্টেলের জন্য আপনার স্থায়ী ৮-অক্ষরের ইউজার আইডিও তৈরি হবে।'
                )}
              </p>
            </div>

            <form onSubmit={handleMandatoryClaimUsername} className="space-y-3">
              <div className="space-y-1">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <AtSign className="text-slate-400" size={15} />
                  </div>
                  <input
                    id="claim-username"
                    name="claim_username"
                    type="text"
                    placeholder={tr('e.g. nur.hasan', 'যেমন: nur.hasan')}
                    value={claimInput}
                    onChange={(e) => {
                      const sanitized = e.target.value.toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9._]/g, '').slice(0, 24);
                      setClaimInput(sanitized);
                      setClaimError('');
                    }}
                    maxLength={24}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoFocus
                    className={`w-full pl-9 pr-8 py-2.5 bg-[#f8f8f6] border rounded-xl font-mono font-bold text-[#141414] outline-none lowercase text-xs transition-all ${
                      claimStatus === 'taken' || claimStatus === 'invalid'
                        ? 'border-red-300 focus:border-red-500'
                        : claimStatus === 'available'
                        ? 'border-emerald-400 focus:border-emerald-500'
                        : 'border-[#d6d6d6] focus:border-[#141414]'
                    }`}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    {claimStatus === 'checking' && <Loader2 size={14} className="animate-spin text-slate-400" />}
                    {claimStatus === 'available' && <CheckCircle2 size={14} className="text-emerald-600" />}
                    {(claimStatus === 'taken' || claimStatus === 'invalid') && <XCircle size={14} className="text-red-500" />}
                  </div>
                </div>

                {claimStatus === 'available' && (
                  <p className="text-[10px] font-bold text-emerald-700 pl-1">
                    {tr(`@${claimInput} is available`, `@${claimInput} ব্যবহারযোগ্য`)}
                  </p>
                )}
                {claimStatus === 'taken' && (
                  <p className="text-[10px] font-bold text-red-600 pl-1">
                    {tr(`@${claimInput} is already taken. Try adding numbers or dots.`, `@${claimInput} আগেই নেওয়া হয়েছে। সংখ্যা বা ডট যোগ করে দেখুন।`)}
                  </p>
                )}
                {claimStatus === 'invalid' && (
                  <p className="text-[10px] font-bold text-amber-700 pl-1">
                    {tr('3–24 chars: lowercase letters, numbers, (.) or (_)', '৩–২৪ অক্ষর: ছোট হাতের ইংরেজি অক্ষর, সংখ্যা, (.) বা (_)')}
                  </p>
                )}
              </div>

              {claimError && (
                <p className="text-red-600 text-xs font-bold bg-red-50 border border-red-200 p-2.5 rounded-xl flex items-center gap-1.5">
                  <AlertCircle size={14} className="shrink-0" /> {claimError}
                </p>
              )}

              <button
                type="submit"
                disabled={claimingUsername || !/^[a-z0-9._]{3,24}$/.test(claimInput) || claimStatus === 'taken' || claimStatus === 'checking'}
                className="w-full py-3 bg-red-600 hover:bg-red-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl font-black text-xs transition-all cursor-pointer shadow-md shadow-red-600/20 active:scale-95"
              >
                {claimingUsername ? tr('Claiming...', 'সংরক্ষণ হচ্ছে...') : tr('Claim & Continue', 'নিশ্চিত করে এগিয়ে যান')}
              </button>
            </form>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={handleLogout}
                className="text-[11px] font-bold text-[#8e8e8e] hover:text-red-600 transition-colors cursor-pointer"
              >
                {tr('Switch account (Logout)', 'অ্যাকাউন্ট পরিবর্তন (লগআউট)')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showUi2TourOverlay && (
        <div className="fixed inset-0 z-[120] overflow-y-auto bg-white">
          {isUi7 ? (
            <Ui7OnboardingShowcase
              mode="tour"
              onFinishTour={() => setShowUi2TourOverlay(false)}
            />
          ) : isUi6 ? (
            <Ui6OnboardingShowcase
              mode="tour"
              onFinishTour={() => setShowUi2TourOverlay(false)}
            />
          ) : (
            <Ui2OnboardingShowcase
              mode="tour"
              onFinishTour={() => setShowUi2TourOverlay(false)}
            />
          )}
        </div>
      )}

      {/* Toast Notification Banner: Mini Unobtrusive Bottom-Center Pill */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ y: 40, opacity: 0, scale: 0.95 }} 
            animate={{ y: 0, opacity: 1, scale: 1 }} 
            exit={{ y: 40, opacity: 0, scale: 0.95 }} 
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] max-w-[92vw] pointer-events-none"
          >
            <div className={`flex items-center gap-2 px-3.5 py-2 rounded-full shadow-xl backdrop-blur-md border text-xs ${
              toast.type === 'error' ? 'bg-red-600/95 text-white border-red-500 shadow-red-600/25' :
              toast.type === 'bazar-add' ? 'bg-amber-950/95 text-amber-50 border-amber-500 shadow-amber-900/30' :
              toast.type === 'bazar-check' ? 'bg-emerald-950/95 text-emerald-50 border-emerald-500 shadow-emerald-900/30' :
              toast.type === 'info' ? 'bg-[#181818]/95 text-white border-[#383838] shadow-black/25' :
              'bg-[#181818]/95 text-white border-[#383838] shadow-black/25'
            }`}>
              {toast.type === 'error' ? (
                <X size={14} strokeWidth={2.5} className="text-red-200 shrink-0" />
              ) : toast.type === 'bazar-add' ? (
                <ShoppingBag size={14} strokeWidth={2.5} className="text-amber-300 shrink-0" />
              ) : toast.type === 'bazar-check' ? (
                <CheckCircle2 size={14} strokeWidth={2.5} className="text-emerald-300 shrink-0" />
              ) : toast.type === 'info' ? (
                <Bell size={14} strokeWidth={2.5} className="text-blue-300 shrink-0" />
              ) : (
                <Check size={14} strokeWidth={2.5} className="text-emerald-400 shrink-0" />
              )}
              <p className="font-sf-medium text-xs tracking-tight select-none">{toast.message}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PWA Install / Add to Home Screen Prompt */}
      <InstallPwaPrompt 
        forceOpen={showInstallPwa} 
        onDismiss={() => setShowInstallPwa(false)} 
      />

      {/* In-App Software Update & Completion Modal (Strictly inside Hostel workspaces) */}
      {isInsideHostel && (
        <SoftwareUpdateModal
          isOpen={isUpdateModalOpen}
          release={latestRelease}
          completedVersion={justUpdatedVersion}
          onLater={handleLaterUpdate}
          onDismissCompleted={() => setJustUpdatedVersion(null)}
        />
      )}

      {showFlatmatesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 flex flex-col max-h-[85dvh]">
            <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/50 shrink-0">
              <h2 className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-2"><Users size={20} className="text-blue-500"/> {tr('Manage Flatmates', 'ফ্ল্যাটমেট পরিচালনা')}</h2>
              <button onClick={() => setShowFlatmatesModal(false)} className="p-2 bg-white text-slate-400 hover:text-slate-700 rounded-full shadow-sm"><X size={18} /></button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">
              <RoommateManager 
                roommates={roommatesData} isManager={effectiveIsManager} hostelId={activeHostelId} currentUserId={session?.user?.id}
                pendingRequests={isManager ? pendingJoinRequests : undefined}
                onApproveRequest={isManager ? handleApproveJoinRequest : undefined}
                onRejectRequest={isManager ? handleRejectJoinRequest : undefined}
                onUpdated={() => {
                  fetchSheetData();
                  showToast(tr("Flatmate details updated", "ফ্ল্যাটমেট তথ্য আপডেট হয়েছে"));
                }}
                onRenamed={handleRenamedRoommate}
                onAddRoommate={handleAddRoommate}
                onRemoveRoommate={handleRemoveRoommate}
              />
            </div>
          </div>
        </div>
      )}

      {/* If still initially resolving active month, avoid flashing onboarding */}
      {isInitialSyncing ? (
        <div className={`min-h-dvh flex items-center justify-center font-sf-medium text-xs ${isUi2 ? 'bg-white text-[#58684b]' : 'bg-[#f3f3f1] text-[#8e8e8e]'}`}>
          <div className="flex flex-col items-center gap-3">
            <img src={getBrandLogoSrc(uiVersion, isDark)} alt="Logo" className="h-9 w-auto object-contain animate-pulse" />
            <span>{tr('Loading workspace...', 'হোস্টেল লোড হচ্ছে...')}</span>
          </div>
        </div>
      ) : activeView === 'super-admin' ? (
        <SuperAdminPage
          currentUserId={session?.user?.id}
          currentUserEmail={session?.user?.email}
          onExitSuperAdmin={() => {
            setActiveView('dashboard');
            fetchMonthsAndHostels();
          }}
          onSelectHostelMonth={(monthId: string) => {
            setActiveMonthId(monthId);
            setActiveView('dashboard');
            fetchSheetData();
          }}
          showToast={showToast}
        />
      ) : !activeMonthId ? (
        <HostelOnboarding
          session={session}
          managedHostels={managedHostels}
          joinedHostels={joinedHostels}
          isSuperAdmin={isSuperAdmin}
          initialProfile={userProfile}
          onProfileUpdated={fetchUserProfile}
          onOpenSuperAdmin={() => setActiveView('super-admin')}
          onLogout={handleLogout}
          onRefreshHostels={fetchMonthsAndHostels}
          onReplayTour={() => setShowUi2TourOverlay(true)}
          onJoined={async (id: string) => {
            await fetchMonthsAndHostels();
            setActiveMonthId(id);
            setActiveView('dashboard');
            await fetchSheetData();
          }}
        />
      ) : isHostelLocked ? (
        <div className="flex flex-col min-h-dvh bg-[#f3f3f1] text-[#141414] items-center justify-center p-6 text-center select-none">
          <div className="w-full max-w-md space-y-4">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${
              currentHostelStatus === 'deactivated' 
                ? 'bg-slate-200 text-slate-700' 
                : currentHostelStatus === 'rejected'
                ? 'bg-red-100 text-red-600'
                : 'bg-amber-100 text-amber-700 animate-pulse'
            }`}>
              {currentHostelStatus === 'deactivated' ? (
                <Power size={32} />
              ) : currentHostelStatus === 'rejected' ? (
                <X size={32} />
              ) : (
                <Clock size={32} />
              )}
            </div>

            <h2 className="font-sf-black text-2xl text-slate-900 tracking-tight">
              {currentHostelStatus === 'deactivated' 
                ? tr('Hostel Deactivated', 'হোস্টেল নিষ্ক্রিয় করা হয়েছে') 
                : currentHostelStatus === 'rejected'
                ? tr('Request Rejected', 'আবেদন বাতিল হয়েছে')
                : tr('Verification Pending', 'যাচাই প্রক্রিয়াধীন')}
            </h2>

            <p className="font-sf-medium text-xs text-slate-500 leading-relaxed">
              {currentHostelStatus === 'deactivated' ? (
                <span>
                  {tr(
                    `"${currentHostel?.name}" has been temporarily suspended by the Super Admin. Please contact support or renew verification to restore access.`,
                    `"${currentHostel?.name}" সাময়িকভাবে সুপার অ্যাডমিন কর্তৃক স্থগিত করা হয়েছে। পুনরায় চালু করতে সাপোর্টে যোগাযোগ করুন।`
                  )}
                </span>
              ) : currentHostelStatus === 'rejected' ? (
                <span>
                  {tr(`Your request for "${currentHostel?.name}" was rejected:`, `"${currentHostel?.name}"-এর জন্য আপনার আবেদনটি বাতিল করা হয়েছে:`)} <br />
                  <span className="text-red-600 font-bold mt-1 block">{(currentHostel as any)?.rejection_reason || tr('Invalid Transaction ID', 'ভুল ট্রানজেকশন আইডি')}</span>
                </span>
              ) : (
                <span>
                  {tr(
                    `"${currentHostel?.name}" is currently pending manual transaction verification by the Super Admin. You will gain access as soon as it is approved.`,
                    `"${currentHostel?.name}" সুপার অ্যাডমিন কর্তৃক অনুমোদনের অপেক্ষায় রয়েছে। অনুমোদন পেলেই আপনি প্রবেশ করতে পারবেন।`
                  )}
                </span>
              )}
            </p>

            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveMonthId(null);
                  localStorage.removeItem('activeMonthId');
                  fetchMonthsAndHostels();
                }}
                className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-sf-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg active:scale-95"
              >
                {tr('Back to Setup', 'সেটআপে ফিরে যান')}
              </button>

              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveView('super-admin')}
                  className="w-full py-3 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl font-sf-bold text-xs transition-all cursor-pointer border border-amber-200"
                >
                  {tr('Open Super Admin Panel', 'সুপার অ্যাডমিন প্যানেল খুলুন')}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : activeView === 'dashboard' ? (
        effectiveIsManager ? (
          <AdminPage
            onNavigate={handleNavClick}
            activeView={activeView}
            onToggleRole={() => setViewMode('member')}
            registeredName={registeredName}
            registeredUsername={registeredUsername}
            hostelName={currentMonthObj?.hostels?.name}
            monthName={currentMonthObj?.name || ''}
            roommates={roommates}
            calculations={calculations}
            mealSchedule={mealSchedule}
            availability={availability}
            onToggleAvailability={handleToggleAvailability}
            expensesList={expenses}
            foodDeposits={foodDeposits}
            dailyMeals={dailyMeals}
            fixedCosts={fixedCosts}
            broadcastNotice={broadcastNotice}
            onSendNotice={handleSendNotice}
            onAddDailyMeal={handleAddDailyMeal}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
            onDeleteDeposit={handleDeleteDeposit}
            onAddDeposit={handleAddDeposit}
            onUpdateMealMenu={handleUpdateMealMenu}
            currentUserId={session?.user?.id}
            showToast={showToast}
            onOpenInstallPwa={() => setShowInstallPwa(true)}
            onLogout={handleLogout}
            isSuperAdmin={isSuperAdmin}
            onOpenSuperAdmin={() => setActiveView('super-admin')}
            pendingJoinRequests={isManager ? pendingJoinRequests : []}
            onApproveJoinRequest={isManager ? handleApproveJoinRequest : undefined}
            onRejectJoinRequest={isManager ? handleRejectJoinRequest : undefined}
            pendingTransactions={isManager ? managerPendingTxs : []}
            onReviewPendingTransaction={isManager ? handleReviewPendingTransaction : undefined}
            hostelNotices={hostelNotices}
            onAddGuestMeal={handleAddGuestMeal}
            onAutoFillTodayMeals={handleAutoFillTodayMeals}
            defaultDailyWeight={getMealWeightTotal(currentHostel?.meal_weights)}
            hasAvailableUpdate={hasAvailableUpdate}
            onOpenUpdateModal={() => setIsUpdateModalOpen(true)}
            bazarAlerts={bazarAlerts}
            prefillExpense={bazarPrefillRequest}
          />
        ) : (
          <MemberPage
            onNavigate={handleNavClick}
            activeView={activeView}
            onToggleRole={isManager ? () => setViewMode('manager') : undefined}
            registeredName={registeredName}
            registeredUsername={registeredUsername}
            hostelName={currentMonthObj?.hostels?.name}
            monthName={currentMonthObj?.name || ''}
            roommates={roommates}
            calculations={calculations}
            mealSchedule={mealSchedule}
            availability={availability}
            onToggleAvailability={handleToggleAvailability}
            expensesList={expenses}
            dailyMeals={dailyMeals}
            fixedCosts={fixedCosts}
            broadcastNotice={broadcastNotice}
            currentUserId={session?.user?.id}
            onOpenInstallPwa={() => setShowInstallPwa(true)}
            onLogout={handleLogout}
            isSuperAdmin={isSuperAdmin}
            onOpenSuperAdmin={() => setActiveView('super-admin')}
            allowMemberExpenseForm={Boolean(currentHostel?.allow_member_expense_form)}
            onSubmitMemberTransaction={handleMemberSubmitTransaction}
            myPendingTransactions={myPendingTxs}
            memberRevisionTransactions={myRevisionTxs}
            onOpenRevisionModal={openRevisionModal}
            hostelNotices={hostelNotices}
            mealCutoffTime={currentHostel?.meal_cutoff_time || null}
            showToast={showToast}
            hasAvailableUpdate={hasAvailableUpdate}
            onOpenUpdateModal={() => setIsUpdateModalOpen(true)}
            bazarAlerts={bazarAlerts}
            prefillExpense={bazarPrefillRequest}
          />
        )
      ) : (
        <div className={`min-h-dvh overflow-x-clip pb-12 ui-page-shell ${isUi2 ? 'bg-white text-[#132a0a]' : 'bg-[#f3f3f1] text-[#141414]'}`}>
          <DashboardHeader
            current={effectiveIsManager ? 'admin' : 'member'}
            activeView={activeView}
            onNavigate={handleNavClick}
            onToggleRole={isManager ? () => setViewMode(viewMode === 'manager' ? 'member' : 'manager') : undefined}
            registeredName={registeredName}
            hostelName={currentMonthObj?.hostels?.name}
            broadcastNotice={broadcastNotice}
            onSendNotice={handleSendNotice}
            onOpenInstallPwa={() => setShowInstallPwa(true)}
            onLogout={handleLogout}
            isSuperAdmin={isSuperAdmin}
            onOpenSuperAdmin={() => setActiveView('super-admin')}
            pendingJoinRequests={isManager ? pendingJoinRequests : []}
            onApproveJoinRequest={isManager ? handleApproveJoinRequest : undefined}
            onRejectJoinRequest={isManager ? handleRejectJoinRequest : undefined}
            pendingTransactions={isManager ? managerPendingTxs : []}
            onReviewPendingTransaction={isManager ? handleReviewPendingTransaction : undefined}
            memberRevisionTransactions={myRevisionTxs}
            onOpenRevisionModal={openRevisionModal}
            hostelNotices={hostelNotices}
            bazarAlerts={bazarAlerts}
            hasAvailableUpdate={hasAvailableUpdate}
            onOpenUpdateModal={() => setIsUpdateModalOpen(true)}
          />

          <main className={`dashboard mx-auto flex w-[calc(100%-32px)] flex-col gap-[16px] pb-[32px] ui-main-container ${isUi2 ? 'max-w-[1060px]' : 'lg:max-w-[900px]'}`}>
            {/* View: Timeline */}
            {activeView === 'timeline' && (
              <div className="flex flex-col gap-[16px]">
                {/* Hero Month Card */}
                <section className="relative rounded-[24px] bg-[linear-gradient(113.5deg,#212121_0.77%,#000_100%)] p-[20px] text-[#e5e6e1] shadow-xl ui-hero-forest">
                  <div className="flex flex-col gap-2.5 pr-14 text-left">
                    <h2 className="font-sf-bold text-2xl text-white">
                      {currentMonthObj?.name || tr('Current Month', 'চলতি মাস')}
                    </h2>
                    {effectiveIsManager && (
                      <div>
                        <button
                          onClick={handleAddMonth}
                          className="inline-flex h-[28px] items-center rounded-full px-[12px] font-sf-medium text-[11px] leading-none transition-all whitespace-nowrap shadow-xs bg-white text-[#141414] hover:bg-slate-100 cursor-pointer"
                        >
                          <span>{tr('New Month', 'নতুন মাস')}</span>
                          <span className="ml-1.5 flex h-[15px] w-[15px] items-center justify-center rounded-[3px] text-[10px] font-bold leading-none bg-[#ff0000] text-white">
                            +
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                  {/* Download button aligned to bottom right, little bigger */}
                  <div className="absolute bottom-4 right-5">
                    <button
                      onClick={handleExportMonthPDF}
                      className="flex h-[36px] w-[36px] items-center justify-center rounded-full bg-white text-[#141414] hover:bg-slate-100 transition-colors cursor-pointer shadow-md"
                      title={tr('Export Month PDF', 'মাসের পিডিএফ ডাউনলোড')}
                    >
                      <Download size={18} />
                    </button>
                  </div>
                </section>

                {/* Last 12 Months Statistics Bar Card */}
                <TimelineStatsCard
                  monthsInHostel={visibleMonthsInHostel}
                  activeMonthId={activeMonthId}
                  isManager={effectiveIsManager}
                  currentUserId={session?.user?.id}
                  registeredName={registeredName}
                />

                {/* Months Directory */}
                <div className="rounded-[24px] bg-[#e5e6e1] p-[20px] border border-[#d6d6d6] space-y-6">
                  {Object.keys(monthsByYear)
                    .sort((a, b) => Number(b) - Number(a))
                    .map((year) => (
                      <div key={year} className="space-y-3">
                        <h4 className="font-sf-bold text-base text-[#141414] border-b border-[#d6d6d6] pb-2 text-left">
                          {tr(`Year ${year}`, `সাল ${n(year)}`)}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {monthsByYear[year].map((m: MonthSheet) => {
                            const isSelected = activeMonthId === m.id;
                            const isHostelActive = hostelActiveMonth?.id === m.id;
                            return (
                              <div
                                key={m.id}
                                className={`flex items-center justify-between p-3.5 sm:p-4 rounded-[16px] border transition-all gap-2 ${
                                  isSelected
                                    ? 'bg-white border-red-400 shadow-md ring-1 ring-red-400/30'
                                    : 'bg-[#f3f3f1] border-[#d6d6d6] hover:bg-white'
                                }`}
                              >
                                <div
                                  onClick={() => {
                                    setActiveMonthId(m.id);
                                    showToast(tr(`Viewing data for ${m.name}`, `${m.name}-এর হিসাব দেখানো হচ্ছে`));
                                  }}
                                  className="flex items-center gap-2.5 sm:gap-3 cursor-pointer flex-1 min-w-0"
                                  title={tr("Click to view this month's data", "এই মাসের হিসাব দেখতে ক্লিক করুন")}
                                >
                                  <div
                                    className={`p-2 rounded-[10px] shrink-0 ${
                                      isSelected ? 'bg-red-600 text-white' : 'bg-[#e5e6e1] text-[#626262]'
                                    }`}
                                  >
                                    <Calendar size={18} />
                                  </div>
                                  <div className="min-w-0 flex-1 text-left">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <p
                                        className={`font-sf-bold text-sm truncate ${
                                          isSelected ? 'text-[#141414]' : 'text-[#626262]'
                                        }`}
                                      >
                                        {m.name}
                                      </p>
                                      {isHostelActive && (
                                        <span className="text-[8px] bg-red-50 text-red-600 border border-red-200 px-1.5 py-0.5 rounded-full uppercase tracking-wider font-sf-bold shrink-0">
                                          {tr('Active', 'চলমান')}
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2 mt-0.5">
                                      {isSelected && (
                                        <span className="font-sf-bold text-[9px] uppercase tracking-wider text-emerald-600">
                                          ● {tr('Viewing Data', 'দেখছেন')}
                                        </span>
                                      )}
                                      {!isSelected && (
                                        <span className="text-[9px] text-[#8e8e8e]">
                                          {tr('Click to preview', 'দেখতে ক্লিক করুন')}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {effectiveIsManager && (
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {(Boolean(m.carryover_source_month_id) || Object.keys(m.carryover_balances || {}).length > 0) && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleMonthCarryover(m);
                                        }}
                                        className={`flex items-center gap-1 px-2 py-1 text-[9px] font-sf-bold rounded-[8px] border transition-colors cursor-pointer shrink-0 ${
                                          m.carryover_enabled
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                            : 'bg-white text-[#626262] border-[#d6d6d6] hover:bg-[#f3f3f1]'
                                        }`}
                                        title={tr('Toggle previous balance carry-over for this month', 'এই মাসে পূর্বের ব্যালেন্স ক্যারি-ওভার চালু বা বন্ধ করুন')}
                                      >
                                        <span>{m.carryover_enabled ? '☑' : '☐'}</span>
                                        <span>{tr('Carry-over', 'ক্যারি-ওভার')}</span>
                                      </button>
                                    )}
                                    {!isHostelActive && (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleSetGlobalActiveMonth(m);
                                        }}
                                        className="px-2.5 py-1 text-[10px] font-sf-bold bg-white text-red-600 border border-red-200 hover:bg-red-50 rounded-[8px] transition-colors shadow-xs cursor-pointer shrink-0"
                                        title={tr("Set as current active month for all members", "সকল সদস্যের জন্য এটি সক্রিয় মাস হিসেবে সেট করুন")}
                                      >
                                        {tr('Set Active', 'সক্রিয় করুন')}
                                      </button>
                                    )}
                                    <div className="relative timeline-menu-container">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setOpenTimelineMenuId(openTimelineMenuId === m.id ? null : m.id);
                                        }}
                                        className="p-1.5 text-[#626262] hover:bg-black/5 rounded-[8px] cursor-pointer"
                                      >
                                        <MoreVertical size={16} />
                                      </button>

                                      {openTimelineMenuId === m.id && (
                                        <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-[#d6d6d6] shadow-xl rounded-[12px] z-50 p-1 flex flex-col text-left">
                                          {!isHostelActive && (
                                            <button
                                              onMouseDown={(e) => {
                                                e.preventDefault();
                                                handleSetGlobalActiveMonth(m);
                                                setOpenTimelineMenuId(null);
                                              }}
                                              className="text-left px-3 py-1.5 text-xs font-sf-bold text-red-600 hover:bg-red-50 rounded-[6px] cursor-pointer"
                                            >
                                              {tr('Set as Active for Members', 'সদস্যদের জন্য সক্রিয় করুন')}
                                            </button>
                                          )}
                                          <button
                                            onMouseDown={(e) => {
                                              e.preventDefault();
                                              handleRenameMonth(m);
                                              setOpenTimelineMenuId(null);
                                            }}
                                            className="text-left px-3 py-1.5 text-xs font-sf-medium text-[#141414] hover:bg-[#f3f3f1] rounded-[6px] cursor-pointer"
                                          >
                                            {tr('Rename', 'নাম পরিবর্তন')}
                                          </button>
                                          <button
                                            onMouseDown={(e) => {
                                              e.preventDefault();
                                              handleCloneMonth(m);
                                              setOpenTimelineMenuId(null);
                                            }}
                                            className="text-left px-3 py-1.5 text-xs font-sf-medium text-[#141414] hover:bg-[#f3f3f1] rounded-[6px] cursor-pointer"
                                          >
                                            {tr('Clone Month', 'মাস ক্লোন করুন')}
                                          </button>
                                          <button
                                            onMouseDown={(e) => {
                                              e.preventDefault();
                                              handleDeleteTimelineMonth(m.id);
                                              setOpenTimelineMenuId(null);
                                            }}
                                            className="text-left px-3 py-1.5 text-xs font-sf-medium text-red-600 hover:bg-red-50 rounded-[6px] cursor-pointer"
                                          >
                                            {tr('Delete', 'মুছুন')}
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* View: Fixed Costs */}
            {activeView === 'fixed-costs' && (
              <div className="flex flex-col gap-[16px]">
                {/* Hero Summary Card */}
                <section className="flex h-[180px] flex-col justify-between rounded-[24px] bg-[linear-gradient(113.5deg,#212121_0.77%,#000_100%)] px-[23px] py-[19px] text-[#e5e6e1] shadow-xl ui-hero-forest">
                  <div>
                    <p className="font-sf-bold text-[15px] leading-snug text-white">
                      {currentMonthObj?.name
                        ? tr(`${currentMonthObj.name}'s Fixed Cost`, `${currentMonthObj.name}-এর ফিক্সড খরচ`)
                        : tr('Fixed Cost', 'ফিক্সড খরচ')}
                    </p>
                    <h2 className="font-sf-bold text-3xl text-white mt-1.5">
                      ৳{n(fixedCosts.reduce((s, c) => s + Number(c.amount || 0), 0).toLocaleString())}
                    </h2>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="font-sf-regular text-xs text-[#8e8e8e]">
                      {tr(`Equal split among ${roommates.length} flatmates`, `${n(roommates.length)} জন ফ্ল্যাটমেটের মধ্যে সমান ভাগ`)}
                    </span>
                    <span className="font-sf-bold text-base text-red-500">
                      ৳
                      {n((
                        roommates.length
                          ? fixedCosts.reduce((s, c) => s + Number(c.amount || 0), 0) / roommates.length
                          : 0
                      ).toFixed(0))}{' '}
                      / {tr('person', 'জন')}
                    </span>
                  </div>
                </section>

                <div className="rounded-[24px] bg-[#e5e6e1] p-[20px] border border-[#d6d6d6] ui-surface-card">
                  <FixedCostsManager
                    isManager={effectiveIsManager}
                    fixedCosts={fixedCosts}
                    activeMonthId={activeMonthId!}
                    onUpdateFixedCosts={async (costs) => {
                      if (!activeMonthId) return;
                      try {
                        // 1. Fetch all existing fixed cost ids for this month
                        const { data: existingRows } = await supabase
                          .from('fixed_costs')
                          .select('id, category')
                          .eq('month_id', activeMonthId);

                        const currentCategories = costs.map((c) => c.category);

                        // 2. Delete any removed categories from the database
                        const toDelete = (existingRows || []).filter(
                          (row) => !currentCategories.includes(row.category)
                        );
                        for (const row of toDelete) {
                          await supabase.from('fixed_costs').delete().eq('id', row.id);
                        }

                        // 3. Upsert or insert current categories
                        for (const c of costs) {
                          const existing = (existingRows || []).find((r) => r.category === c.category);
                          if (existing) {
                            await supabase
                              .from('fixed_costs')
                              .update({
                                amount: Number(c.amount) || 0,
                                is_paid: c.is_paid || false,
                                paid_date: c.paid_date || null,
                              })
                              .eq('id', existing.id);
                          } else {
                            await supabase.from('fixed_costs').insert([
                              {
                                category: c.category,
                                amount: Number(c.amount) || 0,
                                is_paid: c.is_paid || false,
                                paid_date: c.paid_date || null,
                                month_id: activeMonthId,
                              },
                            ]);
                          }
                        }

                        // 4. Update state, local backup and refresh
                        const normalizedCosts = costs.map((c) => ({ ...c, amount: Number(c.amount) || 0 }));
                        localStorage.setItem(`ami_fixed_costs_${activeMonthId}`, JSON.stringify(normalizedCosts));
                        setFixedCosts(normalizedCosts);
                        await fetchSheetData();
                        showToast(tr('Fixed costs saved successfully', 'ফিক্সড খরচ সফলভাবে সংরক্ষিত হয়েছে'));
                      } catch (err) {
                        console.error('Failed saving fixed costs:', err);
                        showToast(tr('Failed to save fixed costs', 'ফিক্সড খরচ সংরক্ষণ ব্যর্থ হয়েছে'), 'error');
                      }
                    }}
                  />
                </div>
              </div>
            )}

            {/* View: Meals Details & Spreadsheet */}
            {activeView === 'meals' && (
              <div className="flex flex-col gap-[16px]">
                {/* Hero Meal Summary */}
                <section className="flex h-[180px] flex-col justify-between rounded-[24px] bg-[linear-gradient(113.5deg,#212121_0.77%,#000_100%)] px-[23px] py-[19px] text-[#e5e6e1] shadow-xl ui-hero-forest">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-sf-bold text-[15px] leading-snug text-white">
                        {currentMonthObj?.name
                          ? tr(`${currentMonthObj.name}'s Per Meal`, `${currentMonthObj.name}-এর মিল প্রতি খরচ`)
                          : tr('Per Meal', 'মিল প্রতি খরচ')}
                      </p>
                      <h2 className="font-sf-bold text-3xl text-white mt-1.5">
                        ৳{n(calculations.costPerMeal.toFixed(2))}
                      </h2>
                    </div>
                    <div className="text-right">
                      <span className="font-sf-regular text-[9px] text-[#8e8e8e] uppercase tracking-wider">
                        {tr('Total meal', 'মোট মিল')}
                      </span>
                      <p className="font-sf-bold text-2xl text-red-500 mt-1">
                        {n(calculations.totalMeals)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="font-sf-regular text-xs text-[#8e8e8e]">
                      {tr('grocery spent:', 'মোট বাজার খরচ:')} ৳{n((expenses.filter(e => e.category === 'Meal').reduce((s, e) => s + Number(e.amount || 0), 0) || Math.round((Number(calculations?.costPerMeal) || 0) * (Number(calculations?.totalMeals) || 0))).toLocaleString())}
                    </span>
                    <span className="font-sf-bold text-sm text-white">
                      {tr('Group Fund:', 'গ্রুপ ফান্ড:')} ৳{n(Number(calculations?.groupFundBalance || 0).toLocaleString())}
                    </span>
                  </div>
                </section>

                <div className="rounded-[24px] bg-[#e5e6e1] p-[20px] border border-[#d6d6d6]">
                  <FoodFundTracker
                    hideAddDeposit={true}
                    isManager={effectiveIsManager}
                    roommates={roommates}
                    mealStats={sortedMealStats}
                    foodDeposits={foodDeposits}
                    registeredName={registeredName}
                    totalRemainingDue={calculations.mealStats.reduce((sum, s) => sum + (s.balance || 0), 0)}
                  />
                </div>

                <div className="rounded-[24px] bg-[#e5e6e1] p-[20px] border border-[#d6d6d6]">
                  <MealSpreadsheet
                    roommates={roommates}
                    dailyMeals={dailyMeals}
                    onAddDailyMeal={handleAddDailyMeal}
                    costPerMeal={calculations.costPerMeal}
                    totalMeals={calculations.totalMeals}
                    isManager={effectiveIsManager}
                    onAutoFillToday={effectiveIsManager ? handleAutoFillTodayMeals : undefined}
                    defaultDailyWeight={getMealWeightTotal(currentHostel?.meal_weights)}
                    onSaveMeals={async (updatedMeals) => {
                      if (!effectiveIsManager) return;
                      try {
                        for (const day of updatedMeals) {
                          if (day.id) {
                            await supabase
                              .from('daily_meals')
                              .update({ meals: day.meals, guest_meals: day.guest_meals || {} })
                              .eq('id', day.id);
                          } else {
                            await supabase
                              .from('daily_meals')
                              .insert([{ date: day.date, meals: day.meals, guest_meals: day.guest_meals || {}, month_id: activeMonthId }]);
                          }
                        }
                        showToast(tr('Meal sheet updated!', 'মিল শিট আপডেট হয়েছে!'));
                        fetchSheetData();
                      } catch (err) {
                        console.error(err);
                        showToast(tr('Failed to save meals', 'মিল সংরক্ষণ ব্যর্থ হয়েছে'), 'error');
                      }
                    }}
                  />
                </div>
              </div>
            )}

            {/* View: Grocery Expense & Bazar */}
            {activeView === 'expenses' && (
              <div className="flex flex-col gap-[16px]">
                {/* Hero Expenses Summary */}
                <section className="flex h-[180px] flex-col justify-between rounded-[24px] bg-[linear-gradient(113.5deg,#212121_0.77%,#000_100%)] px-[23px] py-[19px] text-[#e5e6e1] shadow-xl ui-hero-forest">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-sf-bold text-[15px] leading-snug text-white">
                        {currentMonthObj?.name
                          ? tr(`${currentMonthObj.name}'s Grocery Expense`, `${currentMonthObj.name}-এর বাজার খরচ`)
                          : tr('Grocery Expense', 'বাজার খরচ')}
                      </p>
                      <h2 className="font-sf-bold text-3xl text-white mt-1.5">
                        ৳{n(expenses.reduce((s, e) => s + Number(e.amount || 0), 0).toLocaleString())}
                      </h2>
                    </div>
                    <button
                      onClick={handlePrintMasterTransaction}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-[30px] font-sf-semibold text-[11px] transition-colors"
                    >
                      <Download size={13} /> {tr('PDF Report', 'পিডিএফ রিপোর্ট')}
                    </button>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="font-sf-regular text-xs text-[#8e8e8e]">
                      {tr(`${expenses.length} Records Logged`, `${n(expenses.length)}টি রেকর্ড লিপিবদ্ধ`)}
                    </span>
                    <span className="font-sf-bold text-sm text-red-500">
                      {tr('Grocery & Shared Bills', 'বাজার ও সম্মিলিত বিল')}
                    </span>
                  </div>
                </section>

                {/* Bazar Duty Rotation Strip */}
                <BazarDutyStrip
                  config={currentHostel?.bazar_rotation}
                  roommates={roommates}
                  targetDate={getLocalDateStr()}
                  isManager={effectiveIsManager}
                  onSaveConfig={async (cfg) => {
                    await handleSaveFeatureSettings({ bazarRotation: cfg });
                  }}
                />

                {/* Today's Grocery List Card */}
                <div className="rounded-[24px] bg-[#e5e6e1] p-[20px] border border-[#d6d6d6] space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col text-left">
                      <p className="font-sf-medium text-[11px] text-[#626262]">
                        {n(new Date(scheduleDate).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}
                      </p>
                      <h3 className="font-sf-bold text-base text-[#141414]">{tr('Todays grocery', 'আজকের বাজার')}</h3>
                    </div>
                  </div>

                  <form onSubmit={handleAddBazarItem} className="flex gap-2">
                    <input
                      type="text"
                      value={newBazarItem}
                      onChange={(e) => setNewBazarItem(e.target.value)}
                      placeholder={tr('Add grocery item to buy...', 'কেনার বাজারের জিনিস লিখুন...')}
                      className="flex-1 h-[34px] px-3 py-1 bg-white border border-[#d6d6d6] rounded-xl font-sf-medium text-xs text-[#141414] outline-none focus:border-red-500 transition-all placeholder-[#8e8e8e]"
                    />
                    <button
                      type="submit"
                      disabled={!newBazarItem.trim()}
                      className="h-[34px] bg-red-600 text-white px-3.5 rounded-xl font-sf-semibold text-xs hover:bg-red-700 disabled:opacity-40 transition-all shadow-sm active:scale-95 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Plus size={14} /> <span>{tr('Add', 'যোগ')}</span>
                    </button>
                  </form>

                  {/* Multi-select toolbar when long-press marking is active */}
                  {selectedBazarIds.length > 0 && (
                    <div className="flex items-center justify-between gap-2 rounded-[12px] bg-[#132a0a] text-white px-3 py-2 text-xs">
                      <span className="font-sf-bold truncate">
                        {tr(
                          `${selectedBazarIds.length} marked — tap ৳ on any marked item`,
                          `${n(selectedBazarIds.length)}টি চিহ্নিত — যেকোনো ৳ আইকনে ট্যাপ করুন`
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedBazarIds([])}
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-[10px] font-sf-bold cursor-pointer"
                      >
                        <X size={11} />
                        <span>{tr('Clear', 'বাতিল')}</span>
                      </button>
                    </div>
                  )}

                  {/* Clean Single-Card Today's Grocery List with Row Dividers + Tap-and-Hold Multi-Select */}
                  <div className="rounded-[16px] bg-white border border-[#d6d6d6] divide-y divide-[#e5e6e1] max-h-[340px] overflow-y-auto select-none">
                    {visibleBazarItems.length > 0 ? (
                      visibleBazarItems.map((item) => {
                        const addedBy = bazarAddedByMap[String(item.id)];
                        const canQuickLog = effectiveIsManager || Boolean(currentHostel?.allow_member_expense_form);
                        const isSelectionMode = selectedBazarIds.length > 0;
                        const isSelected = selectedBazarIds.includes(item.id);
                        return (
                          <div
                            key={item.id}
                            onPointerDown={(e) => {
                              // Ignore long-press start when pressing right-side action buttons directly
                              if ((e.target as HTMLElement)?.closest('[data-bazar-action="true"]')) return;
                              bazarLongPressedRef.current = false;
                              bazarPointerStartRef.current = { x: e.clientX, y: e.clientY };
                              if (bazarLongPressTimerRef.current) clearTimeout(bazarLongPressTimerRef.current);
                              bazarLongPressTimerRef.current = setTimeout(() => {
                                bazarLongPressedRef.current = true;
                                try { navigator.vibrate?.(18); } catch {}
                                setSelectedBazarIds((prev) =>
                                  prev.includes(item.id) ? prev : [...prev, item.id]
                                );
                              }, 420);
                            }}
                            onPointerMove={(e) => {
                              if (!bazarPointerStartRef.current) return;
                              const dx = Math.abs(e.clientX - bazarPointerStartRef.current.x);
                              const dy = Math.abs(e.clientY - bazarPointerStartRef.current.y);
                              if (dx > 8 || dy > 8) clearBazarLongPress();
                            }}
                            onPointerUp={clearBazarLongPress}
                            onPointerCancel={clearBazarLongPress}
                            onPointerLeave={clearBazarLongPress}
                            onContextMenu={(e) => {
                              if (isSelectionMode || bazarLongPressedRef.current) e.preventDefault();
                            }}
                            className={`flex items-center justify-between gap-2 px-3 py-2.5 transition-all ${
                              isSelected
                                ? 'bg-emerald-50/70'
                                : item.is_completed && !isSelectionMode
                                ? 'opacity-65'
                                : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (bazarLongPressedRef.current) {
                                  bazarLongPressedRef.current = false;
                                  return;
                                }
                                if (isSelectionMode) {
                                  toggleSelectBazarId(item.id);
                                } else {
                                  handleToggleBazarItem(item.id, item.is_completed);
                                }
                              }}
                              className="flex items-start gap-2.5 flex-1 min-w-0 text-left cursor-pointer bg-transparent border-0 p-0"
                            >
                              {isSelectionMode ? (
                                <div
                                  className={`mt-0.5 h-[18px] w-[18px] rounded-[6px] border-2 flex items-center justify-center shrink-0 transition-all ${
                                    isSelected
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'border-[#8e8e8e] bg-transparent'
                                  }`}
                                >
                                  {isSelected && <Check size={12} strokeWidth={3} />}
                                </div>
                              ) : (
                                <div
                                  className={`mt-0.5 shrink-0 ${
                                    item.is_completed ? 'text-emerald-600' : 'text-[#8e8e8e]'
                                  }`}
                                >
                                  {item.is_completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <span
                                  className={`block font-sf-medium text-xs break-words ${
                                    item.is_completed && !isSelectionMode ? 'line-through text-[#8e8e8e]' : 'text-[#141414]'
                                  }`}
                                >
                                  {item.item_name}
                                </span>
                                {addedBy && (
                                  <span className="block font-sf-regular text-[9px] text-[#8e8e8e] mt-0.5 leading-none">
                                    {tr('Added by', 'লিখেছেন')} {addedBy}
                                  </span>
                                )}
                              </div>
                            </button>
                            <div className="flex items-center gap-1.5 shrink-0" data-bazar-action="true">
                              {item.completed_by && (
                                <span className="font-sf-bold text-[9px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-[6px] whitespace-nowrap">
                                  ✓ {item.completed_by}
                                </span>
                              )}
                              {canQuickLog && (
                                <button
                                  type="button"
                                  onClick={() => handleLogBazarItemToExpense(item)}
                                  className={`h-7 w-7 rounded-[8px] font-sf-black text-xs flex items-center justify-center transition-colors cursor-pointer border ${
                                    isSelected
                                      ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                                      : 'bg-[#f3f3f1] hover:bg-emerald-50 text-[#141414] hover:text-emerald-700 border-[#d6d6d6]'
                                  }`}
                                  title={
                                    isSelected
                                      ? tr('Log all marked items as expense', 'সব চিহ্নিত বাজার খরচ হিসেবে যোগ করুন')
                                      : tr('Log expense for this item', 'এই বাজারের খরচ যোগ করুন')
                                  }
                                  aria-label={tr('Log expense', 'খরচ যোগ করুন')}
                                >
                                  ৳
                                </button>
                              )}
                              {effectiveIsManager && !isSelectionMode && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBazarItem(item.id)}
                                  className="text-[#8e8e8e] hover:text-red-600 p-1 cursor-pointer"
                                  title={tr('Delete', 'মুছুন')}
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-center font-sf-regular text-xs text-[#8e8e8e] py-6">
                        {tr('No bazar items for this date.', 'এই তারিখে কোনো বাজারের তালিকা নেই।')}
                      </p>
                    )}
                  </div>
                </div>

                {/* Recent Expense History List */}
                <div className="rounded-[24px] bg-[#e5e6e1] p-[20px] border border-[#d6d6d6] space-y-3">
                  <h3 className="font-sf-bold text-base text-[#141414]">{tr('Transaction History', 'লেনদেনের ইতিহাস')}</h3>
                  <div className="flex flex-col">
                    {expenses.length > 0 ? (
                      expenses.map((exp, idx) => (
                        <div
                          key={exp.id}
                          className={`flex items-center justify-between py-3 px-1 transition-colors ${
                            idx !== expenses.length - 1 ? 'border-b border-[#d6d6d6]' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="bg-[#dedfd9] p-2 rounded-[10px] text-red-600">
                              <ReceiptText size={16} />
                            </div>
                            <div>
                              <p className="font-sf-bold text-xs text-[#141414] leading-tight">
                                {exp.description}
                              </p>
                              <p className="font-sf-regular text-[9px] text-[#626262] mt-0.5">
                                <span className="font-sf-bold text-black">{exp.paidBy}</span> •{' '}
                                {exp.category} • {n(new Date(exp.date).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB'))}
                              </p>
                            </div>
                          </div>
                          <p className="font-sf-bold text-sm text-[#141414]">
                            ৳{n(roundWhole(Number(exp.amount)))}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-center font-sf-regular text-xs text-[#8e8e8e] py-6">
                        {tr('No expenses logged yet.', 'এখনো কোনো খরচ যোগ করা হয়নি।')}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* View: Individual Accounts */}
            {activeView === 'accounts' && (
              <div className="flex flex-col gap-[16px]">
                {/* Top Card */}
                <section className="flex items-center justify-between rounded-[24px] bg-[linear-gradient(113.5deg,#212121_0.77%,#000_100%)] px-[23px] py-[20px] text-[#e5e6e1] shadow-xl ui-hero-forest">
                  <div>
                    {currentMonthObj?.name && (
                      <p className="font-sf-bold text-[16px] leading-tight text-white uppercase tracking-wide">
                        {currentMonthObj.name}
                      </p>
                    )}
                    <h2 className={`font-sf-bold text-2xl text-white ${currentMonthObj?.name ? 'mt-0.5' : ''}`}>
                      {tr('All accounts', 'সকল হিসাব')}
                    </h2>
                    <p className="font-sf-regular text-[11px] text-[#8e8e8e] mt-0.5">
                      {n(displayedAccounts.length)} {tr('accounts', 'টি অ্যাকাউন্ট')}
                    </p>
                  </div>
                  {effectiveIsManager && (
                    <button
                      onClick={handleDownloadAllReceipts}
                      className="flex h-10 w-10 items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors cursor-pointer"
                      title={tr('Download All Statements', 'সকল বিবরণী ডাউনলোড করুন')}
                    >
                      <Download size={18} />
                    </button>
                  )}
                </section>

                <div className="rounded-[24px] bg-[#e5e6e1] border border-[#d6d6d6] overflow-hidden ui-surface-card">
                  {displayedAccounts.map((acc) => (
                    <IndividualAccount
                      key={acc.name}
                      name={acc.name}
                      expenses={acc.expenses}
                      paid={acc.paid}
                      manualAdjustment={acc.manualAdjustment}
                      showAllAccounts={false}
                      hostelName={currentMonthObj?.hostels?.name}
                      isManager={effectiveIsManager}
                      transactions={acc.transactions}
                      onManualAdjustment={async (amt) => {
                        const cur = manualAdjustments[acc.name] || 0;
                        const { data } = await supabase
                          .from('manual_adjustments')
                          .select('id')
                          .eq('person', acc.name)
                          .eq('month_id', activeMonthId);
                        if (data?.length)
                          await supabase
                            .from('manual_adjustments')
                            .update({ amount: cur + amt })
                            .eq('id', data[0].id);
                        else
                          await supabase
                            .from('manual_adjustments')
                            .insert([{ person: acc.name, amount: cur + amt, month_id: activeMonthId }]);
                        logAction(`Manual Adjustment: ${amt > 0 ? '+' : ''}${amt} for ${acc.name}`);
                        fetchSheetData();
                        showToast(tr('Adjustment applied', 'হিসাব সমন্বয় করা হয়েছে'));
                      }}
                    />
                  ))}
                </div>

                {/* Multi-Month Calculation (MMC) — Compact 1-2 Line Card + Expandable Selector */}
                {activeMonthId && (
                  <MultiMonthCalculation
                    isManager={effectiveIsManager}
                    hostelName={currentMonthObj?.hostels?.name}
                    activeMonthId={activeMonthId}
                    months={visibleMonthsInHostel}
                    currentMonthDataset={
                      currentMonthObj
                        ? {
                            month: currentMonthObj,
                            roommatesData,
                            expenses,
                            dailyMeals,
                            fixedCosts,
                            foodDeposits,
                            manualAdjustments,
                          }
                        : null
                    }
                    currentUserId={session?.user?.id}
                    registeredName={registeredName}
                  />
                )}
              </div>
            )}

            {/* View: Member Availability */}
            {activeView === 'availability' && (
              <div className="flex flex-col gap-[16px]">
                {/* 2 Counters */}
                <div className="grid grid-cols-2 gap-3 h-[90px]">
                  <div className="bg-white rounded-[20px] border border-[#d6d6d6] flex flex-col items-center justify-center">
                    <span className="font-sf-semibold text-[9px] text-[#626262] uppercase tracking-wider">
                      {tr('Total IN', 'মোট চালু (IN)')}
                    </span>
                    <span className="font-sf-bold text-3xl text-emerald-600 mt-0.5">
                      {n(totalIn)}
                    </span>
                  </div>
                  <div className="bg-[#ebebeb] rounded-[20px] border border-[#d6d6d6] flex flex-col items-center justify-center">
                    <span className="font-sf-semibold text-[9px] text-[#626262] uppercase tracking-wider">
                      {tr('Total OUT', 'মোট বন্ধ (OUT)')}
                    </span>
                    <span className="font-sf-bold text-3xl text-slate-600 mt-0.5">
                      {n(totalOut)}
                    </span>
                  </div>
                </div>

                {/* Status Toggle Card */}
                <div className="rounded-[24px] bg-[#e5e6e1] p-[20px] border border-[#d6d6d6] space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-sf-bold text-base text-[#141414]">{tr('My status', 'আমার অবস্থা')}</h3>
                      <p className="font-sf-regular text-[10px] text-[#626262] leading-tight">
                        {lang === 'bn' ? (
                          <>আজ মিল খাবেন কি না<br />নির্বাচন করুন</>
                        ) : (
                          <>Choose whether you are<br />having meal today</>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-[6px]">
                      <button
                        onClick={() => handleToggleAvailability('in')}
                        className={`flex h-[26px] items-center rounded-full px-[10px] font-sf-medium text-[11px] leading-none transition-all whitespace-nowrap shadow-xs cursor-pointer ${
                          availability.find((a) => a.user_id === session?.user?.id)?.status !== 'out'
                            ? 'bg-emerald-600 text-white shadow-md'
                            : 'bg-white text-[#141414] border border-[#d6d6d6] hover:bg-slate-50'
                        }`}
                      >
                        {tr("I'm IN", "আমি আছি (IN)")}
                      </button>
                      <button
                        onClick={() => handleToggleAvailability('out')}
                        className={`flex h-[26px] items-center rounded-full px-[10px] font-sf-medium text-[11px] leading-none transition-all whitespace-nowrap shadow-xs cursor-pointer ${
                          availability.find((a) => a.user_id === session?.user?.id)?.status === 'out'
                            ? 'bg-slate-600 text-white shadow-md'
                            : 'bg-white text-[#141414] border border-[#d6d6d6] hover:bg-slate-50'
                        }`}
                      >
                        {tr("I'm OUT", "বন্ধ (OUT)")}
                      </button>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#d6d6d6]">
                    <p className="font-sf-bold text-[10px] uppercase tracking-wider text-[#626262] mb-2 px-1">
                      {tr('Flatmates Status', 'ফ্ল্যাটমেটদের অবস্থা')}
                    </p>
                    <div className="flex flex-col">
                      {roommatesData.map((r, idx) => {
                        const st = availability.find((a) => a.user_id === r.user_id)?.status || 'in';
                        const isLast = idx === roommatesData.length - 1;
                        return (
                          <div
                            key={r.id}
                            className={`flex items-center justify-between py-3 px-1 transition-colors ${
                              !isLast ? 'border-b border-[#d6d6d6]' : ''
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`p-1.5 rounded-[8px] ${
                                  st === 'in' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {st === 'in' ? <UserCheck size={16} /> : <UserX size={16} />}
                              </span>
                              <span className="font-sf-bold text-xs text-[#141414] capitalize">
                                {r.name}
                              </span>
                            </div>
                            <span
                              className={`font-sf-bold text-[9px] uppercase px-2.5 py-0.5 rounded-full ${
                                st === 'in'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {st === 'in' ? tr('IN', 'চালু') : tr('OUT', 'বন্ধ')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* View: Manage Hostel */}
            {activeView === 'manage-hostel' && (
              <div className="flex flex-col gap-[16px]">
                {/* Workspace Switcher */}
                {(managedHostels.length > 0 || joinedHostels.length > 0) && (
                  <div className="rounded-[24px] bg-[#e5e6e1] p-[20px] border border-[#d6d6d6] space-y-3">
                    <p className="font-sf-bold text-[10px] text-[#626262] uppercase tracking-wider">
                      {tr('Switch Workspaces', 'হোস্টেল পরিবর্তন করুন')}
                    </p>
                    <div className="space-y-2">
                      {managedHostels.map((h) => (
                        <button
                          key={h.id}
                          onClick={() => {
                            setActiveMonthId(h.latestMonthId);
                            handleNavClick('dashboard');
                          }}
                          className={`w-full text-left px-4 py-3 rounded-[12px] font-sf-bold text-xs flex items-center justify-between transition-colors border ${
                            h.id === activeHostelId
                              ? 'bg-red-50 text-red-600 border-red-200'
                              : 'bg-white text-[#141414] border-[#d6d6d6] hover:bg-slate-50'
                          }`}
                        >
                          <span className="truncate pr-2">{h.name}</span>
                          <ShieldCheck size={16} className={h.id === activeHostelId ? 'text-red-600' : 'text-[#8e8e8e]'} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Flatmates Directory */}
                <div className="rounded-[24px] bg-[#e5e6e1] border border-[#d6d6d6] overflow-hidden">
                  <RoommateManager
                    roommates={roommatesData}
                    isManager={effectiveIsManager}
                    hostelId={activeHostelId}
                    currentUserId={session?.user?.id}
                    pendingRequests={isManager ? pendingJoinRequests : undefined}
                    onApproveRequest={isManager ? handleApproveJoinRequest : undefined}
                    onRejectRequest={isManager ? handleRejectJoinRequest : undefined}
                    onUpdated={() => {
                      fetchSheetData();
                      showToast(tr("Flatmate details updated", "ফ্ল্যাটমেট তথ্য আপডেট হয়েছে"));
                    }}
                    onRenamed={handleRenamedRoommate}
                    onAddRoommate={handleAddRoommate}
                    onRemoveRoommate={handleRemoveRoommate}
                  />
                </div>
              </div>
            )}

            {/* View: Settings & History */}
            {activeView === 'settings' && (
              <div className="flex flex-col gap-[16px]">
                {/* Workspace Invite Security Code Card */}
                <section className="flex h-[180px] flex-col justify-between rounded-[24px] bg-[linear-gradient(113.5deg,#212121_0.77%,#000_100%)] px-[23px] py-[19px] text-[#e5e6e1] shadow-xl ui-hero-forest">
                  <div>
                    <span className="font-sf-regular text-[9px] text-[#8e8e8e] uppercase tracking-wider">
                      {tr('Workspace Invite Security Code', 'হোস্টেল ইনভাইট সিকিউরিটি কোড')}
                    </span>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="font-sf-bold text-3xl text-white tracking-[0.2em]">
                        {currentMonthObj?.hostels?.security_code || 'BACH26'}
                      </span>
                      <button
                        onClick={handleCopyCode}
                        className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-[10px] transition-colors"
                        title={tr('Copy Code', 'কোড কপি করুন')}
                      >
                        {copiedCode ? <Check size={18} className="text-emerald-400" /> : <Copy size={18} />}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="font-sf-regular text-xs text-[#8e8e8e]">
                      {tr(`${roommates.length} Total Flatmates Joined`, `মোট ${n(roommates.length)} জন ফ্ল্যাটমেট যুক্ত`)}
                    </span>
                    <span className="font-sf-bold text-sm text-red-500">
                      {effectiveIsManager ? tr('Manager Controls', 'ম্যানেজার কন্ট্রোল') : tr('Directory', 'তালিকা')}
                    </span>
                  </div>
                </section>

                {/* Meal Cutoff & Weights + Member Deposit / Expense Form 1-Line Toggle (right before ManagerBro) */}
                {effectiveIsManager && (
                  <div className="space-y-3">
                    <div className="rounded-[24px] bg-[#e5e6e1] p-[18px] border border-[#d6d6d6] space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-sf-bold text-sm text-[#141414]">
                            {tr('Meal Rules (Weights & Cut-Off)', 'মিলের নিয়ম (ওজন ও সময়সীমা)')}
                          </h4>
                          <p className="font-sf-regular text-[10px] text-[#626262]">
                            {tr('Lock IN/OUT toggles after cutoff & configure B/L/D meal weights.', 'শেষ সময়ের পর মিল অন/অফ লক করুন এবং নাস্তা/দুপুর/রাতের ওজন সেট করুন।')}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="rounded-[14px] bg-white border border-[#d6d6d6] p-3 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-sf-bold text-[11px] text-[#141414]">
                              {tr('Daily Cut-Off Time', 'দৈনিক সময়সীমা')}
                            </p>
                            <p className="font-sf-regular text-[9px] text-[#8e8e8e]">
                              {cutoffDraft ? formatCutoffTime(cutoffDraft) : tr('No cutoff set', 'কোনো সময়সীমা নেই')}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <input
                              type="time"
                              value={cutoffDraft}
                              onChange={(e) => setCutoffDraft(e.target.value)}
                              className="px-2 py-1 text-xs font-sf-bold rounded-[8px] border border-[#d6d6d6] bg-[#f8f8f6] text-[#141414] outline-none"
                            />
                            {cutoffDraft && (
                              <button
                                type="button"
                                onClick={() => setCutoffDraft('')}
                                className="p-1 text-red-500 hover:bg-red-50 rounded-[6px] cursor-pointer"
                                title={tr('Clear cutoff', 'সময়সীমা মুছুন')}
                              >
                                <X size={13} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="rounded-[14px] bg-white border border-[#d6d6d6] p-3 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-sf-bold text-[11px] text-[#141414]">
                              {tr('Meal Weights (B / L / D)', 'মিলের ওজন (স / দু / রা)')}
                            </span>
                            <span className="font-sf-bold text-[10px] text-emerald-700">
                              {tr('Total:', 'মোট:')} {n(getMealWeightTotal(weightsDraft))}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(['breakfast', 'lunch', 'dinner'] as const).map((slot) => (
                              <div key={slot} className="flex flex-col">
                                <span className="text-[9px] font-sf-medium text-[#8e8e8e] capitalize">
                                  {slot === 'breakfast' ? tr('Breakfast', 'সকাল') : slot === 'lunch' ? tr('Lunch', 'দুপুর') : tr('Dinner', 'রাত')}
                                </span>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  value={weightsDraft[slot]}
                                  onChange={(e) =>
                                    setWeightsDraft((prev) => ({
                                      ...prev,
                                      [slot]: Math.max(0, parseInt(e.target.value.replace(/\D/g, '') || '0', 10) || 0),
                                    }))
                                  }
                                  className="w-full px-2 py-1 text-xs font-sf-bold rounded-[8px] border border-[#d6d6d6] bg-[#f8f8f6] text-[#141414] outline-none text-center"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={savingMealSettings}
                          onClick={async () => {
                            setSavingMealSettings(true);
                            try {
                              await handleSaveFeatureSettings({
                                mealCutoffTime: cutoffDraft || null,
                                clearCutoff: !cutoffDraft,
                                mealWeights: weightsDraft,
                              });
                            } finally {
                              setSavingMealSettings(false);
                            }
                          }}
                          className="px-4 py-1.5 rounded-[10px] bg-black hover:bg-black/85 text-white font-sf-bold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {savingMealSettings ? tr('Saving...', 'সংরক্ষণ হচ্ছে...') : tr('Save Meal Rules', 'নিয়ম সংরক্ষণ করুন')}
                        </button>
                      </div>
                    </div>

                    <div className="rounded-[18px] bg-[#e5e6e1] px-[18px] py-[13px] border border-[#d6d6d6] flex items-center justify-between gap-3">
                      <span className="font-sf-bold text-xs text-[#141414] truncate">
                        {tr('Show Deposit / Expense Form to Members', 'সদস্যদের জমা / খরচ ফর্ম দেখান')}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(currentHostel?.allow_member_expense_form)}
                        onClick={() =>
                          handleSaveFeatureSettings({
                            allowMemberExpenseForm: !Boolean(currentHostel?.allow_member_expense_form),
                          })
                        }
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                          currentHostel?.allow_member_expense_form ? 'bg-emerald-600' : 'bg-[#bdbdbd]'
                        }`}
                        title={tr('Toggle Deposit/Expense form visibility for members', 'সদস্যদের জন্য ফর্ম চালু বা বন্ধ করুন')}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                            currentHostel?.allow_member_expense_form ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                )}

                {/* Minimalist ManagerBro Section (completely vanished if Super Admin toggled global_bot_hidden) */}
                {!globalBotHidden && (
                  <div className="relative rounded-[24px] bg-[#e5e6e1] p-[20px] border border-[#d6d6d6]">
                    <div className="flex items-center justify-between mb-3 gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-[#229ED9]/15 border border-[#229ED9]/30 flex items-center justify-center text-[#229ED9] shrink-0">
                          <Bot size={18} />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-sf-bold text-[14px] text-[#141414] flex items-center gap-1.5 flex-wrap">
                            ManagerBro
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                              !globalBotDeactivated && currentMonthObj?.hostels?.bot_enabled
                                ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                                : 'bg-slate-200 text-slate-600 border border-slate-300'
                            }`}>
                              {globalBotDeactivated
                                ? tr('Deactivated', 'নিষ্ক্রিয়')
                                : currentMonthObj?.hostels?.bot_enabled
                                ? tr('Active', 'চালু')
                                : tr('Off', 'বন্ধ')}
                            </span>
                          </h4>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {/* (i) Info button for 3-step overlay (Telegram access controlled strictly by Super Admin) */}
                        <button
                          type="button"
                          onClick={() => setShowTelegramInfoOverlay(!showTelegramInfoOverlay)}
                          className="w-7 h-7 rounded-full bg-white hover:bg-slate-100 border border-[#d6d6d6] text-[#626262] flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                          title={tr('ManagerBro info', 'ManagerBro তথ্য')}
                        >
                          <Info size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Global Super Admin Pause OR Per-Hostel Locked state */}
                    {globalBotDeactivated || !currentMonthObj?.hostels?.bot_enabled ? (
                      <div className="relative rounded-[16px] overflow-hidden p-4 bg-white/50 border border-dashed border-[#c4c4c4]">
                        <div className="opacity-40 filter blur-[1px] pointer-events-none select-none flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-[#8e8e8e] block uppercase">{tr('Connect Code', 'কানেক্ট কোড')}</span>
                            <span className="font-mono text-base font-bold text-slate-600">TG-XXXXXX</span>
                          </div>
                          <button className="px-3 py-1.5 bg-[#229ED9] text-white rounded-lg text-xs font-bold">{tr('Copy /link', 'কপি /link')}</button>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-200 text-center">
                          <p className="text-xs font-sf-bold text-slate-700">
                            {globalBotDeactivated ? (
                              tr('ManagerBro is currently deactivated across all hostels by Super Admin.', 'সুপার অ্যাডমিন কর্তৃক সকল হোস্টেলের জন্য ManagerBro সাময়িকভাবে বন্ধ আছে।')
                            ) : lang === 'bn' ? (
                              <>ManagerBro চালু করতে <a href="https://t.me/nurhasan4421" target="_blank" rel="noreferrer" className="text-[#229ED9] underline">@nurhasan4421</a>-এ যোগাযোগ করুন</>
                            ) : (
                              <>Contact <a href="https://t.me/nurhasan4421" target="_blank" rel="noreferrer" className="text-[#229ED9] underline">@nurhasan4421</a> to unlock ManagerBro</>
                            )}
                          </p>
                        </div>
                      </div>
                    ) : (
                    /* Active Bot Controls in White Card */
                    <div className="relative p-4 bg-white rounded-[16px] border border-[#d6d6d6] text-left">
                      {/* Open Bot at top right with Bot + icon */}
                      <a
                        href="https://t.me/Amibachelorbot"
                        target="_blank"
                        rel="noreferrer"
                        className="absolute top-3.5 right-3.5 px-2.5 py-1 bg-[#229ED9]/15 hover:bg-[#229ED9]/25 text-[#229ED9] border border-[#229ED9]/30 rounded-[8px] text-[11px] font-sf-bold transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Bot size={13} />
                        <span>{tr('Bot', 'বট')}</span>
                        <ArrowRight size={10} className="-rotate-45" />
                      </a>

                      <div>
                        <span className="font-sf-regular text-[9px] text-[#626262] uppercase tracking-wider block mb-1">
                          {tr('Bot Connect Code', 'বট কানেক্ট কোড')}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-sf-bold text-lg text-[#229ED9] tracking-[0.12em] font-mono">
                            {currentMonthObj?.hostels?.telegram_link_code || 'TG-XXXXXX'}
                          </span>
                          <button
                            onClick={handleCopyTelegramCode}
                            className="p-1.5 bg-[#229ED9]/10 hover:bg-[#229ED9]/20 text-[#229ED9] rounded-[8px] transition-all cursor-pointer"
                            title={tr('Copy code', 'কোড কপি করুন')}
                          >
                            {copiedTelegramCode ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                          </button>
                        </div>

                        {effectiveIsManager && (
                          <button
                            onClick={handleRegenerateTelegramCode}
                            disabled={regeneratingTelegram}
                            className="flex items-center gap-1.5 text-[11px] font-sf-medium text-slate-500 hover:text-slate-800 transition-colors mt-2.5 cursor-pointer disabled:opacity-50"
                            title={tr('Generate new connect code', 'নতুন কানেক্ট কোড তৈরি করুন')}
                          >
                            <RotateCcw size={12} className={regeneratingTelegram ? 'animate-spin' : ''} />
                            <span>{tr('New Code', 'নতুন কোড')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Mini Info Overlay Modal triggered by (i) button */}
                  {showTelegramInfoOverlay && (
                    <>
                      <div
                        className="fixed inset-0 z-40 bg-black/20 backdrop-blur-xs"
                        onClick={() => setShowTelegramInfoOverlay(false)}
                      />
                      <div className="absolute right-4 top-14 z-50 w-[290px] rounded-[18px] bg-white p-4 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 text-[#141414]">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2.5">
                          <h5 className="font-sf-bold text-xs flex items-center gap-1.5">
                            <Bot size={14} className="text-[#229ED9]" /> {tr('What ManagerBro Does', 'ManagerBro যা করে')}
                          </h5>
                          <button
                            type="button"
                            onClick={() => setShowTelegramInfoOverlay(false)}
                            className="text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            <X size={14} />
                          </button>
                        </div>
                        <div className="space-y-2 text-[11px] text-[#4a4a4a] text-left">
                          <p className="flex items-start gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#229ED9] mt-1 shrink-0"></span>
                            <span><strong>1. {tr('Connect:', 'সংযুক্ত করুন:')}</strong> {lang === 'bn' ? (
                              <><a href="https://t.me/Amibachelorbot" target="_blank" rel="noreferrer" className="text-[#229ED9] font-bold underline">@Amibachelorbot</a> খুলে <code>/link &lt;CODE&gt;</code> পাঠান</>
                            ) : (
                              <>Open <a href="https://t.me/Amibachelorbot" target="_blank" rel="noreferrer" className="text-[#229ED9] font-bold underline">@Amibachelorbot</a> and send <code>/link &lt;CODE&gt;</code></>
                            )}</span>
                          </p>
                          <p className="flex items-start gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1 shrink-0"></span>
                            <span><strong>2. {tr('Meals:', 'মিল:')}</strong> {tr('Send e.g.', 'যেমন পাঠান')} <i>"5 traikh nur 1 meal, ajmain 2, baki 0"</i></span>
                          </p>
                          <p className="flex items-start gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1 shrink-0"></span>
                            <span><strong>3. {tr('Deposit / Bazar:', 'জমা / বাজার:')}</strong> {tr('Send multi-line items. The bot checks totals, verifies sums, and updates the sheet upon button click!', 'একাধিক লাইনের বাজার/জমা পাঠান। বট হিসাব মিলিয়ে বাটন ক্লিকেই শিটে যুক্ত করে!')}</span>
                          </p>
                        </div>
                        <p className="mt-3 pt-2 border-t border-slate-100 text-[10px] text-slate-500 text-center">
                          {tr('Tap anywhere outside to close', 'বন্ধ করতে বাইরে যেকোনো জায়গায় ট্যাপ করুন')}
                        </p>
                      </div>
                    </>
                  )}
                  </div>
                )}

                {/* Account & Mode Control Card (UI switcher moved strictly to Super Admin) */}
                <div className="rounded-[24px] bg-[#e5e6e1] p-[20px] border border-[#d6d6d6] space-y-3.5 ui-surface-card">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-sf-bold text-base text-[#141414] text-left">{tr('Account & Mode Control', 'অ্যাকাউন্ট ও মোড নিয়ন্ত্রণ')}</h3>
                    <LanguageDualSwitch />
                  </div>
                  <div className="p-3.5 bg-white rounded-[14px] border border-[#d6d6d6] space-y-2.5 text-left">
                    <div>
                      <p className="font-sf-regular text-[9px] text-[#626262] uppercase tracking-wider">
                        {tr('Signed In User', 'লগইন করা ইউজার')}
                      </p>
                      <p className="font-sf-medium text-xs text-[#141414] truncate">
                        {session?.user?.email || 'nurhasan@gmail.com'}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setViewMode('manager')}
                        className={`px-3 py-1 rounded-[8px] font-sf-bold text-xs h-[30px] flex items-center transition-all cursor-pointer ${
                          viewMode === 'manager'
                            ? 'bg-red-600 text-white shadow-xs'
                            : 'bg-[#f3f3f1] text-[#626262] border border-[#d6d6d6]'
                        }`}
                      >
                        {tr('Admin Mode', 'অ্যাডমিন মোড')}
                      </button>
                      <button
                        onClick={() => setViewMode('member')}
                        className={`px-3 py-1 rounded-[8px] font-sf-bold text-xs h-[30px] flex items-center transition-all cursor-pointer ${
                          viewMode === 'member'
                            ? 'bg-red-600 text-white shadow-xs'
                            : 'bg-[#f3f3f1] text-[#626262] border border-[#d6d6d6]'
                        }`}
                      >
                        {tr('Member Mode', 'সদস্য মোড')}
                      </button>
                    </div>
                  </div>

                  {/* Back to Setup Screen button */}
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem('activeMonthId');
                      setActiveMonthId(null);
                    }}
                    className="w-full py-2.5 bg-white hover:bg-slate-50 text-[#141414] border border-[#d6d6d6] rounded-[12px] font-sf-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs active:scale-98"
                  >
                    <RotateCcw size={14} className="text-[#626262]" />
                    <span>{tr('Back to Setup', 'সেটআপে ফিরে যান')}</span>
                  </button>

                  {/* Logout Account button */}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full py-2.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-[12px] font-sf-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs active:scale-98"
                  >
                    <LogOut size={14} className="text-red-600" />
                    <span>{tr('Logout Account', 'লগআউট')}</span>
                  </button>
                </div>

                {/* Audit Trail Logs (Collapsed by default, tap arrow to open/collapse) */}
                {effectiveIsManager && (
                  <div className="rounded-[24px] bg-[#e5e6e1] p-[20px] border border-[#d6d6d6]">
                    <button
                      type="button"
                      onClick={() => setIsActivityLogOpen(!isActivityLogOpen)}
                      className="w-full flex items-center justify-between font-sf-bold text-base text-[#141414] cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <ClipboardList size={18} className="text-red-600" />
                        <span>{tr('Audit Trail Logs', 'অ্যাক্টিভিটি লগ')}</span>
                      </span>
                      <ChevronDown
                        size={18}
                        className={`text-[#626262] transition-transform duration-200 ${isActivityLogOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isActivityLogOpen && (
                      <div className="pt-3 mt-3 border-t border-[#d6d6d6]/70">
                        {auditLogs.length > 0 ? (
                          <div className="bg-white rounded-[16px] border border-[#d6d6d6] divide-y divide-[#d6d6d6]/60 overflow-hidden max-h-[300px] overflow-y-auto">
                            {auditLogs.map((log) => (
                              <div
                                key={log.id}
                                className="flex items-center justify-between p-3 sm:px-4"
                              >
                                <div className="pr-2 min-w-0">
                                  <p className="font-sf-semibold text-xs text-[#141414] truncate">
                                    {String(log.action || '').replace(/^\[BAZAR_(?:ADD|CHECK):#\d+\]\s*/, '')}
                                  </p>
                                  <p className="font-sf-regular text-[9px] text-[#626262]">{tr('By', 'দ্বারা:')} {log.person}</p>
                                </div>
                                <span className="font-sf-regular text-[9px] text-[#8e8e8e] shrink-0">
                                  {n(new Date(log.created_at).toLocaleTimeString(lang === 'bn' ? 'bn-BD' : [], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  }))}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="bg-white rounded-[16px] border border-[#d6d6d6] p-6 text-center">
                            <p className="font-sf-regular text-xs text-[#8e8e8e]">
                              {tr('No audit logs recorded.', 'কোনো লগ পাওয়া যায়নি।')}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Danger Zone Collapsible */}
                {effectiveIsManager && (
                  <div className="rounded-[24px] bg-[#dedfd9] p-[20px] border border-red-300">
                    <button
                      type="button"
                      onClick={() => setIsDangerZoneOpen(!isDangerZoneOpen)}
                      className="w-full flex items-center justify-between font-sf-bold text-base text-red-600 cursor-pointer"
                    >
                      <span>{tr('Danger Zone', 'বিপজ্জনক এলাকা')}</span>
                      <ChevronDown
                        size={18}
                        className={`transition-transform duration-200 ${isDangerZoneOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isDangerZoneOpen && (
                      <div className="space-y-3 pt-3 mt-3 border-t border-red-200">
                        <button
                          onClick={handleResetData}
                          className="w-full py-3 bg-white text-red-600 hover:bg-red-50 border border-red-200 rounded-[12px] font-sf-bold text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                        >
                          <RotateCcw size={15} className="inline mr-2" /> {tr('Reset Month Data to Zero', 'মাসের সব ডেটা শূন্য করুন')}
                        </button>
                        {session?.user?.id === currentMonthObj?.owner_id && (
                          <>
                            <button
                              onClick={handleDeleteCurrentMonth}
                              className="w-full py-3 bg-white text-red-600 hover:bg-red-50 border border-red-200 rounded-[12px] font-sf-bold text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                            >
                              <Trash2 size={15} className="inline mr-2" /> {tr('Delete Entire Month', 'পুরো মাস মুছে ফেলুন')}
                            </button>
                            <button
                              onClick={handleDeleteHostel}
                              className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-[12px] font-sf-bold text-xs uppercase tracking-wider shadow-md shadow-red-600/20 transition-all cursor-pointer"
                            >
                              <X size={15} className="inline mr-2" /> {tr('Delete Hostel', 'হোস্টেল মুছে ফেলুন')}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* View: About */}
            {activeView === 'about' && (
              <AboutPage
                onBack={() => handleNavClick('dashboard')}
                userId={session?.user?.id}
                userEmail={session?.user?.email}
                userName={registeredName || session?.user?.user_metadata?.full_name}
                showToast={showToast}
              />
            )}
          </main>
        </div>
      )}

      {/* Persistent Bottom Navigation Dock across Modern Themes (UI 6 Anchored Sheet vs UI 2-5 Capsule Dock) */}
      {isUi2 && session && !isInitialSyncing && activeMonthId && !isHostelLocked && activeView !== 'super-admin' && !showUi2TourOverlay && (
        isUi6 ? (
          <Ui6BottomNav
            activeView={activeView}
            onNavigate={handleNavClick}
          />
        ) : (
          <Ui2BottomNav
            activeView={activeView}
            onNavigate={handleNavClick}
            isManager={effectiveIsManager}
          />
        )
      )}
    </div>
  );
}