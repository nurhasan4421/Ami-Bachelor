import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  SlidersHorizontal,
  Send,
  Wallet,
  Plus,
  Receipt,
  Users,
  RotateCcw,
  ArrowDownRight,
  Utensils,
  ChevronRight,
  Calendar,
  ChevronDown,
  Home,
  Banknote,
  ReceiptText,
  ShieldCheck,
  Settings,
  UserCheck,
  Eye,
  LogOut,
  X,
  Menu,
  Clock,
  Trash2,
  CheckCircle2,
  XCircle,
  Pencil,
  Check,
  UserPlus,
  Loader2,
  MessageSquare,
  Smartphone,
  Info,
  ArrowDownCircle,
  Sun,
  Moon,
  ShoppingBag
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../lib/i18n';
import { useUiTheme, getBrandLogoSrc } from '../lib/uiTheme';
import { formatPendingTxValue, type PendingTransaction, type HostelNoticeItem } from '../lib/hostelFeatures';

export type DashboardView =
  | 'dashboard'
  | 'timeline'
  | 'fixed-costs'
  | 'meals'
  | 'expenses'
  | 'accounts'
  | 'manage-hostel'
  | 'availability'
  | 'settings'
  | 'super-admin'
  | 'about';

export const expenses = [
  ['Rice 25kg & Dal 5kg', 'Nur H.', '08 Oct', '৳ 2,450'],
  ['Fresh Fish & Vegetables', 'Tanvir', '07 Oct', '৳ 1,280'],
  ['Chicken & Spices', 'Siam', '05 Oct', '৳ 950'],
  ['Cooking Oil & Salt', 'Rakib', '03 Oct', '৳ 643'],
];

export function Icon({
  name,
  className = '',
  alt
}: {
  name?: string;
  className?: string;
  alt?: string;
}) {
  // If it's an avatar image
  if (name?.endsWith('.png')) {
    return (
      <div className={`flex items-center justify-center bg-[#2b2b2b] text-white font-sf-bold text-xs ${className}`}>
        {alt ? alt.charAt(0) : 'N'}
      </div>
    );
  }

  // Icon mapping according to design
  switch (name) {
    case '965da.svg':
      return <Bell className={`text-red-600 ${className}`} />;
    case 'd3e95.svg':
      return <SlidersHorizontal className={`text-[#626262] ${className}`} />;
    case 'f8922.svg':
      return <Send className={`text-[#141414] ${className}`} />;
    case '17aa6.svg':
      return <Wallet className={`text-[#141414] ${className}`} />;
    case '9ebd9.svg':
      return <Plus className={`text-[#141414] ${className}`} />;
    case '50b05.svg':
      return <Receipt className={`text-[#141414] ${className}`} />;
    case '149c5.svg':
      return <Users className={`text-[#626262] ${className}`} />;
    case 'e45d9.svg':
      return <RotateCcw className={`text-[#626262] ${className}`} />;
    case '50f6c.svg':
      return <ArrowDownRight className={`text-[#626262] ${className}`} />;
    case '66992.svg':
      return <Utensils className={`text-red-600 ${className}`} />;
    case '10566.svg':
      return <ChevronRight className={`text-[#626262] ${className}`} />;
    case '5b19b.svg':
      return <Calendar className={`text-[#626262] ${className}`} />;
    case '67f13.svg':
    case '84274.svg':
      return <ShieldCheck className={`text-red-600 ${className}`} />;
    default:
      return <span className={`inline-block w-4 h-4 ${className}`} />;
  }
}

export function SectionTitle({
  children,
  className = ''
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h2 className={`font-sf-semibold text-[16px] text-[#141414] ${className}`}>
      {children}
    </h2>
  );
}

export function InfoCard({
  title,
  due = false,
  width = '160px',
  children,
  className = ''
}: {
  title: string;
  due?: boolean;
  width?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <article
      style={{ width: width !== 'auto' ? width : undefined }}
      className={`flex h-[128px] shrink-0 flex-col justify-between rounded-[16px] bg-[#e5e6e1] px-[10px] py-[8px] text-[#141414] ${due ? 'border border-red-500/40 shadow-sm' : ''} ${className}`}
      tabIndex={0}
    >
      <div className="flex h-[24px] items-start justify-between">
        <span className="font-sf-medium text-[12px]">{title}</span>
        {due && <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse" />}
      </div>
      {children}
    </article>
  );
}

export function SheetCard({
  showPeople = false,
  peopleCount = 0,
  total = '0',
  onClick,
  roommates = [],
  dailyMeals = []
}: {
  showPeople?: boolean;
  peopleCount?: number;
  total?: string;
  onClick?: () => void;
  roommates?: string[];
  dailyMeals?: Array<{ date: string; meals: Record<string, number> }>;
}) {
  const { tr, n, lang } = useLanguage();
  const displayNames = roommates.slice(0, 5);
  const getInitial = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const sortedDays = [...dailyMeals].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const row1 = sortedDays[0]?.meals || {};
  const row2 = sortedDays[1]?.meals || {};

  return (
    <article
      onClick={onClick}
      className="flex h-[128px] w-[160px] shrink-0 cursor-pointer flex-col justify-between rounded-[16px] bg-[#e5e6e1] px-[10px] py-[8px] hover:bg-[#dedfd9] transition-colors"
      tabIndex={0}
    >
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
        <span className="font-sf-medium text-[13px] text-[#141414]">{tr('Sheet', 'মিল শিট')}</span>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-[#141414]">
          {showPeople ? (
            <div className="flex items-center gap-1 font-sf-bold text-[11px]">
              <Users size={12} className="text-[#141414]" />
              <span>{n(peopleCount)}</span>
            </div>
          ) : (
            <div />
          )}
          <p className="font-sf-bold text-[10px] text-[#141414]">
            {tr('TOTAL', 'মোট')} <span className="text-[#141414] font-sf-bold text-[11px]">{n(total)}</span>
          </p>
        </div>
        <div className="w-full text-[8.5px] font-sf-medium">
          {displayNames.length > 0 ? (
            <>
              <div
                className="grid text-center text-[#8e8e8e] pb-0.5 border-b border-[#d4d5cf]"
                style={{ gridTemplateColumns: `repeat(${Math.max(displayNames.length, 1)}, minmax(0, 1fr))` }}
              >
                {displayNames.map((name, i) => (
                  <span key={i} className="truncate px-0.5 font-sf-bold">{getInitial(name)}</span>
                ))}
              </div>
              <div
                className="grid text-center text-[#141414] py-0.5 border-b border-[#d4d5cf]/60 font-sf-medium"
                style={{ gridTemplateColumns: `repeat(${Math.max(displayNames.length, 1)}, minmax(0, 1fr))` }}
              >
                {displayNames.map((name, i) => {
                  const val = row1[name];
                  return (
                    <span key={i} className={val !== undefined && val !== null ? '' : 'text-[#8e8e8e]'}>
                      {val !== undefined && val !== null ? n(val) : '-'}
                    </span>
                  );
                })}
              </div>
              <div
                className="grid text-center text-[#141414] pt-0.5 font-sf-medium"
                style={{ gridTemplateColumns: `repeat(${Math.max(displayNames.length, 1)}, minmax(0, 1fr))` }}
              >
                {displayNames.map((name, i) => {
                  const val = row2[name];
                  return (
                    <span key={i} className={val !== undefined && val !== null ? '' : 'text-[#8e8e8e]'}>
                      {val !== undefined && val !== null ? n(val) : '-'}
                    </span>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="py-2 text-center text-[#8e8e8e] text-[9px]">
              {tr('No members added', 'কোনো সদস্য যোগ করা হয়নি')}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export interface PendingJoinRequest {
  id: string;
  hostel_id?: number;
  user_id: string;
  name: string;
  username?: string;
  user_code?: string;
  email: string;
  claim_roommate_id?: string | null;
  created_at: string;
}

export interface BazarAlertItem {
  id: string;
  type: 'entry' | 'checked';
  actor: string;
  itemName: string;
  created_at: string;
}

interface DashboardHeaderProps {
  current: 'admin' | 'member';
  activeView?: DashboardView;
  logo?: string;
  onNavigate: (view: DashboardView) => void;
  onToggleRole?: () => void;
  registeredName?: string;
  hostelName?: string;
  broadcastNotice?: string;
  onSendNotice?: (text: string) => void;
  onOpenNoticeModal?: () => void;
  onOpenInstallPwa?: () => void;
  onLogout?: () => void;
  isSuperAdmin?: boolean;
  onOpenSuperAdmin?: () => void;
  pendingJoinRequests?: PendingJoinRequest[];
  onApproveJoinRequest?: (req: PendingJoinRequest, editedName?: string) => Promise<boolean>;
  onRejectJoinRequest?: (reqId: string) => Promise<void>;
  pendingTransactions?: PendingTransaction[];
  onReviewPendingTransaction?: (id: string, action: 'approve' | 'reject' | 'comment', comment?: string) => Promise<void>;
  memberRevisionTransactions?: PendingTransaction[];
  onOpenRevisionModal?: (tx: PendingTransaction) => void;
  hostelNotices?: HostelNoticeItem[];
  bazarAlerts?: BazarAlertItem[];
  hasAvailableUpdate?: boolean;
  onOpenUpdateModal?: () => void;
}

export function DashboardHeader({
  current,
  activeView = 'dashboard',
  onNavigate,
  onToggleRole,
  registeredName = 'Nur H.',
  hostelName = 'AREA 51',
  broadcastNotice = 'Everyone Please send money before Sunday evening...',
  onSendNotice,
  onOpenNoticeModal,
  onOpenInstallPwa,
  onLogout,
  isSuperAdmin = false,
  onOpenSuperAdmin,
  pendingJoinRequests = [],
  onApproveJoinRequest,
  onRejectJoinRequest,
  pendingTransactions = [],
  onReviewPendingTransaction,
  memberRevisionTransactions = [],
  onOpenRevisionModal,
  hostelNotices = [],
  bazarAlerts = [],
  hasAvailableUpdate = false,
  onOpenUpdateModal,
}: DashboardHeaderProps) {
  const { tr, n, lang } = useLanguage();
  const { uiVersion, isUi2, isDark, toggleColorMode } = useUiTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showAdminNoticeModal, setShowAdminNoticeModal] = useState(false);
  const [expandedNoticeId, setExpandedNoticeId] = useState<string | null>(null);
  const [editingReqId, setEditingReqId] = useState<string | null>(null);
  const [editingReqName, setEditingReqName] = useState('');
  const [editedReqNames, setEditedReqNames] = useState<Record<string, string>>({});
  const [processingReqId, setProcessingReqId] = useState<string | null>(null);
  const [commentingTxId, setCommentingTxId] = useState<string | null>(null);
  const [txCommentText, setTxCommentText] = useState('');
  const [processingTxId, setProcessingTxId] = useState<string | null>(null);

  // Prevent background scrolling when manager notification modal is active
  useEffect(() => {
    if (showAdminNoticeModal) {
      const originalBodyOverflow = document.body.style.overflow;
      const originalHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalBodyOverflow;
        document.documentElement.style.overflow = originalHtmlOverflow;
      };
    }
  }, [showAdminNoticeModal]);

  // Notifications list (initialized with current broadcast notice if available)
  const [adminNotices, setAdminNotices] = useState<Array<{
    id: string;
    title: string;
    message: string;
    dateStr: string;
    timeStr: string;
    sender: string;
    category: string;
    unread: boolean;
    sentToCount?: number;
  }>>(() => {
    if (broadcastNotice && !broadcastNotice.toLowerCase().includes('sunday evening')) {
      const now = new Date();
      return [{
        id: 'notice-current',
        title: 'Active Announcement',
        message: broadcastNotice,
        dateStr: now.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short' }),
        timeStr: now.toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-US', { hour: '2-digit', minute: '2-digit' }),
        sender: registeredName ? `Manager (${registeredName})` : 'Manager',
        category: 'Announcement',
        unread: true,
      }];
    }
    return [];
  });

  // Check if running inside installed PWA or macOS Desktop app
  const isPwa = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return (
      Boolean((window as any).amiDesktop?.isDesktop) ||
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes('android-app://')
    );
  }, []);

  // Keep live notice updated if prop changes
  useEffect(() => {
    if (broadcastNotice) {
      setAdminNotices((prev) => {
        const first = prev[0];
        if (first && first.id === 'admin-notif-1') {
          return [{ ...first, message: broadcastNotice }, ...prev.slice(1)];
        }
        return prev;
      });
    }
  }, [broadcastNotice]);

  // Track unread notice state: bell only pulses red when there is an unread announcement
  const [hasUnreadNotice, setHasUnreadNotice] = useState<boolean>(() => {
    try {
      const clean = (broadcastNotice || '').trim();
      if (!clean || clean.toLowerCase().includes('sunday evening')) return false;
      const read = localStorage.getItem('ami_last_read_notice');
      return read !== clean;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const clean = (broadcastNotice || '').trim();
    if (clean && !clean.toLowerCase().includes('sunday evening')) {
      try {
        const read = localStorage.getItem('ami_last_read_notice');
        if (read !== clean) {
          setHasUnreadNotice(true);
        }
      } catch {}
    }
  }, [broadcastNotice]);

  const handleBellClick = () => {
    // Immediately clear red dot on read
    setHasUnreadNotice(false);
    try {
      const clean = (broadcastNotice || '').trim();
      if (clean) {
        localStorage.setItem('ami_last_read_notice', clean);
      }
      if (hostelNotices.length > 0) {
        localStorage.setItem('ami_last_seen_notice_id', String(hostelNotices[0].id));
      }
      if (bazarAlerts.length > 0) {
        localStorage.setItem('ami_last_seen_bazar_alert_id', String(bazarAlerts[0].id));
      }
    } catch {}

    if (current === 'member' && onOpenNoticeModal) {
      onOpenNoticeModal();
    } else {
      setShowAdminNoticeModal(true);
    }
  };

  const hasUnreadSilentOrDbNotice = useMemo(() => {
    let unreadNotice = false;
    let unreadBazar = false;
    try {
      if (hostelNotices.length > 0) {
        const seenId = localStorage.getItem('ami_last_seen_notice_id');
        unreadNotice = seenId !== String(hostelNotices[0].id);
      }
      if (bazarAlerts.length > 0) {
        const seenBazarId = localStorage.getItem('ami_last_seen_bazar_alert_id');
        unreadBazar = seenBazarId !== String(bazarAlerts[0].id);
      }
    } catch {}
    return unreadNotice || unreadBazar;
  }, [hostelNotices, bazarAlerts]);

  const actionableCount =
    (current === 'admin' ? pendingJoinRequests.length + pendingTransactions.length : memberRevisionTransactions.length);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleDeleteNotice = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setAdminNotices((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 border-b pt-[env(safe-area-inset-top,0px)] transition-colors ${
          isUi2
            ? 'border-[#e8ece0] bg-white/95 backdrop-blur-md text-[#132a0a]'
            : 'border-[#d6d6d6] bg-[#f3f3f1]'
        }`}
      >
        <div
          className={`mx-auto flex h-[64px] w-[calc(100%-32px)] items-center justify-between ${
            isUi2 ? 'max-w-[1060px]' : 'lg:max-w-[900px]'
          }`}
        >
        {/* Brand Logo (UI 1 & UI 2 unified position; UI 2 uses green logo-ui2.png) */}
        <div
          onClick={() => onNavigate('dashboard')}
          className="flex cursor-pointer items-center select-none hover:opacity-85 transition-opacity shrink-0"
          title={tr('Home', 'হোম')}
        >
          <img src={getBrandLogoSrc(uiVersion, isDark)} alt="Ami Bachelor" className={`h-[30px] sm:h-[34px] w-auto object-contain transition-all ${isDark ? 'dark-logo-emblem' : ''}`} />
        </div>

        {/* Action Controls & Dropdown Menu */}
        <div ref={menuRef} className="relative flex items-center gap-[11px] sm:gap-[16px] shrink-0">
          {/* 0a. 1-Click Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={toggleColorMode}
            className="relative flex items-center justify-center p-0.5 text-[#141414] hover:text-red-600 transition-colors active:scale-90 cursor-pointer bg-transparent border-0 outline-none"
            title={isDark ? tr('Switch to Light Mode', 'লাইট মোড চালু করুন') : tr('Switch to Dark Mode', 'ডার্ক মোড চালু করুন')}
            aria-label={isDark ? tr('Light Mode', 'লাইট মোড') : tr('Dark Mode', 'ডার্ক মোড')}
            data-testid="theme-mode-toggle"
          >
            {isDark ? <Sun size={20} className="text-amber-400" /> : <Moon size={20} className="text-current" />}
          </button>

          {/* 0b. Software Update Icon (Left of Manager/Member icon; hidden until a new release appears) */}
          {hasAvailableUpdate && onOpenUpdateModal && (
            <button
              type="button"
              onClick={onOpenUpdateModal}
              className="relative flex items-center justify-center p-0.5 text-[#141414] hover:text-red-600 transition-colors active:scale-90 cursor-pointer bg-transparent border-0 outline-none"
              title={tr('Software Update Available', 'নতুন সফটওয়্যার আপডেট পাওয়া গেছে')}
              aria-label={tr('Software Update', 'সফটওয়্যার আপডেট')}
            >
              <ArrowDownCircle size={22} className="text-red-600" />
              <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-red-600 ring-2 ring-[#f3f3f1] animate-pulse" />
            </button>
          )}

          {/* 1. Admin / Member Role Switch Icon (Visible only to managers) */}
          {onToggleRole && (
            <button
              type="button"
              onClick={onToggleRole}
              className="relative flex items-center justify-center p-0.5 text-[#141414] hover:text-red-600 transition-colors active:scale-90 cursor-pointer bg-transparent border-0 outline-none"
              title={current === 'admin' ? tr("Admin Mode Active (Tap to preview as Member)", "অ্যাডমিন মোড চালু (সদস্য হিসেবে দেখতে ট্যাপ করুন)") : tr("Member Mode Active (Tap to switch to Admin)", "সদস্য মোড চালু (অ্যাডমিন মোডে যেতে ট্যাপ করুন)")}
              aria-label={tr("Toggle Admin/Member mode", "অ্যাডমিন/সদস্য মোড পরিবর্তন")}
            >
              {current === 'admin' ? (
                <ShieldCheck size={22} className="text-red-600" />
              ) : (
                <Eye size={22} className="text-[#141414] hover:text-red-600 transition-colors" />
              )}
            </button>
          )}

          {/* 2. Notification Bell Icon (No outline/radius, same size, request count badge or unread dot) */}
          <button
            type="button"
            onClick={handleBellClick}
            className="relative flex items-center justify-center p-0.5 text-[#141414] hover:text-red-600 transition-colors active:scale-90 cursor-pointer bg-transparent border-0 outline-none"
            title={current === 'admin' ? tr("Manager Notifications & Broadcast", "ম্যানেজার নোটিফিকেশন ও ঘোষণা") : tr("Mess Notifications", "মেস নোটিফিকেশন")}
            aria-label={tr("Notifications", "নোটিফিকেশন")}
          >
            <Bell size={22} className="text-current" />
            {actionableCount > 0 ? (
              <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white text-[9px] font-sf-black flex items-center justify-center leading-none ring-2 ring-[#f3f3f1] shadow-xs">
                {actionableCount > 9 ? `${n(9)}+` : n(actionableCount)}
              </span>
            ) : (hasUnreadNotice || hasUnreadSilentOrDbNotice) ? (
              <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-red-600 ring-2 ring-[#f3f3f1] animate-pulse" />
            ) : null}
          </button>

          {/* 3. Hamburger Menu Icon (No outline/radius, same size 22px) */}
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label={tr("Toggle navigation menu", "মেনু খুলুন বা বন্ধ করুন")}
            className="relative flex items-center justify-center p-0.5 text-[#141414] hover:text-red-600 transition-colors active:scale-90 cursor-pointer bg-transparent border-0 outline-none"
            title={tr("Navigation Menu", "নেভিগেশন মেনু")}
          >
            {isMenuOpen ? (
              <X size={22} className="text-red-600" />
            ) : (
              <Menu size={22} className="text-[#141414] hover:text-red-600 transition-colors" />
            )}
          </button>

          {/* Dropdown Menu Modal / Sheet */}
          {isMenuOpen && (
            <div
              className={`absolute right-0 top-full mt-[8px] w-[260px] max-h-[calc(100dvh-80px)] overflow-y-auto card-rail rounded-[20px] border p-[8px] shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150 ${
                isUi2
                  ? 'border-[#e4e7dc] bg-white'
                  : 'border-[#d6d6d6] bg-[#f3f3f1]'
              }`}
            >
              <div className="space-y-[4px]">
                {[
                  { view: 'timeline' as DashboardView, label: tr('Timeline Months', 'মাসের তালিকা'), icon: <Calendar size={16} /> },
                  { view: 'fixed-costs' as DashboardView, label: tr('Fixed Monthly Cost', 'মাসিক ফিক্সড খরচ'), icon: <Banknote size={16} /> },
                  { view: 'meals' as DashboardView, label: tr('Meal Details', 'মিলের হিসাব'), icon: <Utensils size={16} /> },
                  { view: 'expenses' as DashboardView, label: tr('Grocery Expense', 'বাজার খরচ'), icon: <ReceiptText size={16} /> },
                  { view: 'accounts' as DashboardView, label: tr('Accounts', 'অ্যাকাউন্টস'), icon: <Wallet size={16} /> },
                  { view: 'availability' as DashboardView, label: tr('Member Availability', 'সদস্যদের মিল অবস্থা'), icon: <UserCheck size={16} /> },
                  { view: 'manage-hostel' as DashboardView, label: tr('Manage Flatmates', 'ফ্ল্যাটমেট পরিচালনা'), icon: <Users size={16} /> },
                  { view: 'settings' as DashboardView, label: tr('Settings', 'সেটিংস'), icon: <Settings size={16} /> },
                ].map((item) => {
                  const isActive = activeView === item.view;
                  const isSettings = item.view === 'settings';
                  return (
                    <React.Fragment key={item.view}>
                      {isSettings && <div className="my-1 border-t border-[#d6d6d6]/60" />}
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(item.view);
                          setIsMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-[10px] rounded-[12px] px-[12px] py-[9.5px] text-[13px] transition-all cursor-pointer ${
                          isActive
                            ? isUi2
                              ? 'bg-[#b4f000] text-[#132a0a] font-sf-bold'
                              : 'bg-red-50/70 text-red-600 font-sf-bold'
                            : isUi2
                            ? 'font-sf-medium text-[#132a0a] hover:bg-[#f5f6f2]'
                            : 'font-sf-medium text-[#141414] hover:bg-[#e5e6e1]'
                        }`}
                      >
                        <span className={isActive ? (isUi2 ? 'text-[#132a0a]' : 'text-red-600') : 'text-[#626262]'}>
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </button>
                    </React.Fragment>
                  );
                })}

                {/* About option */}
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onNavigate('about');
                  }}
                  className={`flex w-full items-center gap-[10px] rounded-[12px] px-[12px] py-[9.5px] text-[13px] transition-all cursor-pointer ${
                    activeView === 'about'
                      ? 'bg-red-50/70 text-red-600 font-sf-bold'
                      : 'font-sf-medium text-[#141414] hover:bg-[#e5e6e1]'
                  }`}
                >
                  <span className={activeView === 'about' ? 'text-red-600' : 'text-[#626262]'}>
                    <Info size={16} />
                  </span>
                  <span>{tr('About', 'অ্যাপ সম্পর্কে')}</span>
                </button>

                {/* Super Admin Panel option if user is super admin */}
                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      if (onOpenSuperAdmin) onOpenSuperAdmin();
                    }}
                    className="flex w-full items-center gap-[10px] rounded-[12px] px-[12px] py-[9.5px] text-[13px] font-sf-black text-amber-700 bg-amber-50 hover:bg-amber-100/80 transition-all cursor-pointer border border-amber-200/80"
                  >
                    <span className="text-amber-700">
                      <ShieldCheck size={16} />
                    </span>
                    <span>{tr('Super Admin Panel', 'সুপার অ্যাডমিন প্যানেল')}</span>
                  </button>
                )}

                {/* Add to Home App option (only in browser, hidden inside installed PWA) */}
                {!isPwa && (
                  <>
                    <div className="my-1 border-t border-[#d6d6d6]/60" />
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        if (onOpenInstallPwa) onOpenInstallPwa();
                      }}
                      className="flex w-full items-center gap-[10px] rounded-[12px] px-[12px] py-[9.5px] text-[13px] font-sf-bold text-red-600 hover:bg-red-50/70 transition-all cursor-pointer"
                    >
                      <span className="text-red-600">
                        <Smartphone size={16} />
                      </span>
                      <span>{tr('Install / Add to Home', 'ইনস্টল / হোম স্ক্রিনে যোগ করুন')}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MANAGER / ADMIN NOTIFICATION POPUP OVERLAY */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showAdminNoticeModal && (
              <div
                className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-xs overscroll-contain select-none"
                onClick={() => setShowAdminNoticeModal(false)}
                onTouchMove={(e) => {
                  if (e.target === e.currentTarget) {
                    e.preventDefault();
                  }
                }}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 16 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="relative flex w-[calc(100%-16px)] sm:w-full max-w-[420px] max-h-[82dvh] flex-col rounded-[22px] sm:rounded-[24px] bg-[#f8f8f6] p-4 sm:p-5 shadow-2xl border border-[#e5e6e1] overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-[#e5e6e1] shrink-0">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-red-600/10 text-red-600 shrink-0">
                        <Bell className="h-5 w-5 fill-red-600 text-red-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-sf-bold text-[15px] sm:text-[16px] text-[#141414] leading-tight">
                            {tr('Mess Notifications', 'মেস নোটিফিকেশন')}
                          </h3>
                          {current === 'admin' && (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[9px] font-sf-bold text-red-600 uppercase tracking-wider">
                              {tr('Manager', 'ম্যানেজার')}
                            </span>
                          )}
                        </div>
                        <p className="font-sf-regular text-[11px] text-[#8e8e8e] mt-0.5">
                          {tr('Recent updates & announcements', 'সাম্প্রতিক আপডেট ও ঘোষণা')}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowAdminNoticeModal(false)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e5e6e1] text-[#626262] hover:bg-[#d8d9d4] hover:text-black transition-colors shrink-0 cursor-pointer"
                      title={tr('Close', 'বন্ধ করুন')}
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {typeof window !== 'undefined' && 'Notification' in window && Notification.permission !== 'granted' && (
                    <div className="mt-2.5 flex items-center justify-between rounded-[12px] bg-blue-50 border border-blue-200/80 p-2.5 shrink-0">
                      <div className="flex items-center gap-2">
                        <Bell size={13} className="text-blue-600 shrink-0" />
                        <span className="text-[11px] font-sf-medium text-blue-900 leading-tight">
                          {tr('Receive alerts on your phone status bar', 'ফোনের নোটিফিকেশন বারে অ্যালার্ট পান')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const perm = await Notification.requestPermission();
                            if (perm === 'granted' && 'serviceWorker' in navigator) {
                              const reg = await navigator.serviceWorker.ready;
                              if (reg && reg.showNotification) {
                                reg.showNotification(tr('Ami Bachelor Alerts Active', 'আমি ব্যাচেলর অ্যালার্ট চালু হয়েছে'), {
                                  body: tr('You will receive hostel updates on your notification bar.', 'এখন থেকে নোটিফিকেশন বারে হোস্টেলের সব আপডেট পাবেন।'),
                                  icon: '/pwa-192x192.png'
                                });
                              }
                            }
                          } catch {}
                        }}
                        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-full font-sf-bold text-[10px] shrink-0 transition-colors shadow-xs cursor-pointer"
                      >
                        {tr('Enable', 'চালু করুন')}
                      </button>
                    </div>
                  )}

                  {/* Manager Broadcast Notice Input Form */}
                  {current === 'admin' && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const form = e.currentTarget;
                        const input = form.elements.namedItem('broadcastInput') as HTMLInputElement;
                        const val = input?.value?.trim();
                        if (val) {
                          if (onSendNotice) {
                            onSendNotice(val);
                          }
                          const now = new Date();
                          const newNotice = {
                            id: 'notice-' + Date.now(),
                            title: 'Notice from Manager',
                            message: val,
                            dateStr: now.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short', year: '2-digit' }),
                            timeStr: now.toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-US', { hour: '2-digit', minute: '2-digit' }),
                            sender: registeredName ? `${tr('Manager', 'ম্যানেজার')} (${registeredName})` : tr('Manager', 'ম্যানেজার'),
                            category: 'Announcement',
                            unread: true,
                            sentToCount: 0,
                          };
                          setAdminNotices((prev) => [newNotice, ...prev]);
                          input.value = '';
                        }
                      }}
                      className="mt-3 flex items-center gap-2 bg-white p-2 rounded-[14px] border border-[#d6d6d6] shadow-xs"
                    >
                      <input
                        name="broadcastInput"
                        type="text"
                        placeholder={tr('Send notice to all flatmates...', 'সকল ফ্ল্যাটমেটকে নোটিশ পাঠান...')}
                        className="flex-1 bg-transparent px-2 text-xs font-sf-medium text-[#141414] outline-none placeholder-[#8e8e8e]"
                      />
                      <button
                        type="submit"
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-[10px] font-sf-bold text-[11px] transition-colors shadow-xs"
                      >
                        <Send size={12} />
                        <span>{tr('Send', 'পাঠান')}</span>
                      </button>
                    </form>
                  )}

                  {/* Notifications List (Join Requests + Announcements) */}
                  <div className="mt-2.5 flex-1 overflow-y-auto divide-y divide-[#e5e6e1] overscroll-contain pr-1 -mr-1">
                    {/* Pending Join Requests inside Notification Bar */}
                    {pendingJoinRequests.length > 0 && (
                      <div className="py-2 space-y-2">
                        <div className="flex items-center justify-between px-1">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-sf-bold uppercase tracking-wider text-amber-700">
                            <UserPlus size={12} />
                            {tr('Pending Join Requests', 'অপেক্ষমাণ যোগদানের রিকোয়েস্ট')} ({n(pendingJoinRequests.length)})
                          </span>
                        </div>
                        <div className="space-y-2">
                          {pendingJoinRequests.map((req) => {
                            const isEditingThis = editingReqId === req.id;
                            const isBusy = processingReqId === req.id;
                            return (
                              <div
                                key={req.id}
                                className="rounded-[14px] border border-amber-200/80 bg-amber-50/70 p-2.5 shadow-2xs"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1">
                                    {isEditingThis ? (
                                      <div className="flex items-center gap-1.5">
                                        <input
                                          type="text"
                                          value={editingReqName}
                                          onChange={(e) => setEditingReqName(e.target.value)}
                                          className="flex-1 min-w-0 px-2 py-1 text-xs font-sf-bold border border-amber-300 rounded-[8px] bg-white outline-none text-[#141414]"
                                          autoFocus
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const clean = editingReqName.trim().replace(/\s+/g, ' ');
                                            if (clean) {
                                              setEditedReqNames((prev) => ({ ...prev, [req.id]: clean }));
                                            }
                                            setEditingReqId(null);
                                          }}
                                          className="p-1 text-emerald-700 bg-emerald-100 hover:bg-emerald-200 rounded-[6px] cursor-pointer"
                                          title={tr('Done editing', 'সম্পাদনা শেষ')}
                                        >
                                          <Check size={13} />
                                        </button>
                                      </div>
                                    ) : (
                                      <>
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <p className="font-sf-bold text-xs text-[#141414] capitalize">{editedReqNames[req.id] || req.name}</p>
                                          {req.username && (
                                            <span className="font-mono text-[10px] font-bold text-[#626262] bg-white border border-[#d6d6d6] px-1.5 py-0.5 rounded-md">
                                              @{req.username}
                                            </span>
                                          )}
                                          {req.user_code && (
                                            <span className="font-mono text-[9px] font-bold text-[#626262] bg-white border border-[#d6d6d6] px-1.5 py-0.5 rounded-md uppercase">
                                              {req.user_code}
                                            </span>
                                          )}
                                          {req.claim_roommate_id && (
                                            <span className="text-[8px] font-sf-bold uppercase px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 border border-blue-200">
                                              {tr('Claim Profile', 'প্রোফাইল ক্লেইম')}
                                            </span>
                                          )}
                                        </div>
                                        <p className="mt-0.5 text-[10px] font-sf-regular text-[#626262] truncate">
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
                                        setEditingReqId(req.id);
                                        setEditingReqName(req.name);
                                      }}
                                      className="p-1.5 bg-white text-[#626262] hover:text-black border border-[#d6d6d6] rounded-[8px] cursor-pointer shrink-0 disabled:opacity-50"
                                      title={tr('Rename before accepting', 'অনুমোদনের আগে নাম পরিবর্তন')}
                                    >
                                      <Pencil size={12} />
                                    </button>
                                  )}
                                </div>

                                <div className="mt-2 flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isBusy || !onApproveJoinRequest}
                                    onClick={async () => {
                                      if (!onApproveJoinRequest) return;
                                      setProcessingReqId(req.id);
                                      try {
                                        const finalName = isEditingThis
                                          ? editingReqName.trim().replace(/\s+/g, ' ') || editedReqNames[req.id] || req.name
                                          : editedReqNames[req.id] || req.name;
                                        const ok = await onApproveJoinRequest(req, finalName);
                                        if (ok) {
                                          setEditingReqId(null);
                                        }
                                      } finally {
                                        setProcessingReqId(null);
                                      }
                                    }}
                                    className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[10px] font-sf-bold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    {isBusy ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={13} />}
                                    <span>{tr('Accept', 'গ্রহণ করুন')}</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy || !onRejectJoinRequest}
                                    onClick={async () => {
                                      if (!onRejectJoinRequest) return;
                                      setProcessingReqId(req.id);
                                      try {
                                        await onRejectJoinRequest(req.id);
                                        if (editingReqId === req.id) setEditingReqId(null);
                                      } finally {
                                        setProcessingReqId(null);
                                      }
                                    }}
                                    className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2.5 bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-[10px] font-sf-bold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    <XCircle size={13} />
                                    <span>{tr('Deny', 'বাতিল করুন')}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Pending Member Transactions inside Manager Notification Bar */}
                    {current === 'admin' && pendingTransactions.length > 0 && (
                      <div className="py-2 space-y-2">
                        <div className="flex items-center justify-between px-1">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-sf-bold uppercase tracking-wider text-blue-700">
                            <Receipt size={12} />
                            {tr('Pending Member Entries', 'সদস্যদের পাঠানো হিসাব')} ({n(pendingTransactions.length)})
                          </span>
                        </div>
                        <div className="space-y-2">
                          {pendingTransactions.map((tx) => {
                            const isCommenting = commentingTxId === tx.id;
                            const isBusy = processingTxId === tx.id;
                            return (
                              <div
                                key={tx.id}
                                className="rounded-[14px] border border-blue-200/80 bg-blue-50/60 p-2.5 shadow-2xs space-y-2"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-sf-bold text-xs text-[#141414]">{tx.submitted_by_name}</span>
                                      <span className="text-[9px] font-sf-bold uppercase px-1.5 py-0.5 rounded bg-white border border-blue-200 text-blue-700">
                                        {tx.category}
                                      </span>
                                      <span className="font-sf-black text-xs text-red-600">{formatPendingTxValue(tx, tr, n)}</span>
                                    </div>
                                    <p className="text-[11px] font-sf-medium text-[#2c2c2c] mt-0.5 break-words">
                                      {tx.description}
                                    </p>
                                    <p className="text-[9px] text-[#626262] mt-0.5">
                                      {n(tx.date)} • {tr('Paid by:', 'পরিশোধকারী:')} {tx.paid_by === 'Meal' ? `${tx.submitted_by_name} | ${tr('Meal', 'মিল')}` : tx.paid_by}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      setCommentingTxId(isCommenting ? null : tx.id);
                                      setTxCommentText('');
                                    }}
                                    className={`p-1.5 rounded-[8px] border transition-colors cursor-pointer shrink-0 ${
                                      isCommenting
                                        ? 'bg-amber-100 text-amber-700 border-amber-300'
                                        : 'bg-white text-[#626262] border-[#d6d6d6] hover:text-amber-700'
                                    }`}
                                    title={tr('Comment & send back to member', 'মন্তব্য লিখে সদস্যের কাছে ফেরত পাঠান')}
                                  >
                                    <MessageSquare size={13} />
                                  </button>
                                </div>

                                {isCommenting && (
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      value={txCommentText}
                                      onChange={(e) => setTxCommentText(e.target.value)}
                                      placeholder={tr('Write what needs correction...', 'কী ভুল হয়েছে লিখুন...')}
                                      className="flex-1 min-w-0 px-2.5 py-1.5 bg-white border border-amber-300 rounded-[9px] text-xs font-sf-medium text-[#141414] outline-none"
                                      autoFocus
                                    />
                                    <button
                                      type="button"
                                      disabled={isBusy || !txCommentText.trim() || !onReviewPendingTransaction}
                                      onClick={async () => {
                                        if (!onReviewPendingTransaction || !txCommentText.trim()) return;
                                        setProcessingTxId(tx.id);
                                        try {
                                          await onReviewPendingTransaction(tx.id, 'comment', txCommentText.trim());
                                          setCommentingTxId(null);
                                          setTxCommentText('');
                                        } finally {
                                          setProcessingTxId(null);
                                        }
                                      }}
                                      className="px-2.5 py-1.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-[9px] font-sf-bold text-[10px] flex items-center gap-1 cursor-pointer"
                                    >
                                      <Send size={11} />
                                      <span>{tr('Send', 'পাঠান')}</span>
                                    </button>
                                  </div>
                                )}

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isBusy || !onReviewPendingTransaction}
                                    onClick={async () => {
                                      if (!onReviewPendingTransaction) return;
                                      setProcessingTxId(tx.id);
                                      try {
                                        await onReviewPendingTransaction(tx.id, 'approve');
                                      } finally {
                                        setProcessingTxId(null);
                                      }
                                    }}
                                    className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[10px] font-sf-bold text-[11px] cursor-pointer disabled:opacity-50"
                                  >
                                    {isBusy ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={13} />}
                                    <span>{tr('Accept', 'গ্রহণ করুন')}</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy || !onReviewPendingTransaction}
                                    onClick={async () => {
                                      if (!onReviewPendingTransaction) return;
                                      setProcessingTxId(tx.id);
                                      try {
                                        await onReviewPendingTransaction(tx.id, 'reject');
                                      } finally {
                                        setProcessingTxId(null);
                                      }
                                    }}
                                    className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2.5 bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-[10px] font-sf-bold text-[11px] cursor-pointer disabled:opacity-50"
                                  >
                                    <XCircle size={13} />
                                    <span>{tr('Deny', 'বাতিল করুন')}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Returned Submissions with Manager Comment (for Submitting Member) */}
                    {memberRevisionTransactions.length > 0 && (
                      <div className="py-2 space-y-2">
                        <div className="flex items-center justify-between px-1">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-sf-bold uppercase tracking-wider text-amber-700">
                            <MessageSquare size={12} />
                            {tr('Returned for Correction', 'সংশোধনের জন্য ফেরত পাঠানো')} ({n(memberRevisionTransactions.length)})
                          </span>
                        </div>
                        <div className="space-y-2">
                          {memberRevisionTransactions.map((tx) => (
                            <div
                              key={tx.id}
                              className="rounded-[14px] border border-amber-300 bg-amber-50/70 p-2.5 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-sf-bold text-xs text-[#141414]">
                                  {tx.category} • {formatPendingTxValue(tx, tr, n)}
                                </span>
                                <span className="text-[10px] text-[#626262]">{n(tx.date)}</span>
                              </div>
                              <p className="text-[11px] text-[#2c2c2c]">{tx.description}</p>
                              {tx.manager_comment && (
                                <p className="text-[11px] font-sf-bold text-red-600 bg-white/80 rounded-[8px] px-2 py-1 border border-red-200/60">
                                  {tr('Manager note:', 'ম্যানেজারের মন্তব্য:')} {tx.manager_comment}
                                </p>
                              )}
                              {onOpenRevisionModal && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowAdminNoticeModal(false);
                                    onOpenRevisionModal(tx);
                                  }}
                                  className="w-full py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-[10px] font-sf-bold text-[11px] cursor-pointer"
                                >
                                  {tr('Edit & Resubmit', 'সম্পাদনা করে পুনরায় জমা দিন')}
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Live Bazar Activity Alerts (distinct badge color for Entry vs Checked) */}
                    {bazarAlerts.length > 0 && (
                      <div className="divide-y divide-[#e5e6e1]">
                        {bazarAlerts.map((alertItem) => {
                          const dt = new Date(alertItem.created_at);
                          const dStr = n(dt.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short' }));
                          const tStr = n(dt.toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-US', { hour: '2-digit', minute: '2-digit' }));
                          const isChecked = alertItem.type === 'checked';
                          return (
                            <div key={alertItem.id} className="py-3 px-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-sf-semibold uppercase tracking-wider ${
                                    isChecked
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  <ShoppingBag size={10} />
                                  {isChecked
                                    ? tr('Bazar Checked', 'বাজার সম্পন্ন')
                                    : tr('Bazar Entry', 'বাজার তালিকা')}
                                </span>
                                <span className="text-[10px] text-[#8e8e8e]">
                                  {dStr} • {tStr}
                                </span>
                              </div>
                              <p className="mt-1.5 font-sf-medium text-[12px] text-[#141414] leading-snug">
                                {isChecked
                                  ? tr(
                                      `${alertItem.actor} checked '${alertItem.itemName}'`,
                                      `${alertItem.actor} '${alertItem.itemName}' বাজার সম্পন্ন করেছেন`
                                    )
                                  : tr(
                                      `${alertItem.actor} entered '${alertItem.itemName}'`,
                                      `${alertItem.actor} '${alertItem.itemName}' তালিকায় যোগ করেছেন`
                                    )}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* DB Hostel Notices (Broadcasts & Silent Approved Transactions) */}
                    {hostelNotices.length > 0 && (
                      <div className="divide-y divide-[#e5e6e1]">
                        {hostelNotices.map((dbNotif) => {
                          const dt = new Date(dbNotif.created_at);
                          const dStr = n(dt.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short' }));
                          const tStr = n(dt.toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-US', { hour: '2-digit', minute: '2-digit' }));
                          const isTx = dbNotif.category === 'Transaction' || dbNotif.silent;
                          return (
                            <div key={dbNotif.id} className="py-3 px-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`rounded-full px-2 py-0.5 text-[9px] font-sf-semibold uppercase tracking-wider ${
                                  isTx ? 'bg-emerald-100 text-emerald-700' : 'bg-[#e5e6e1] text-[#626262]'
                                }`}>
                                  {isTx ? tr('Entry Approved', 'হিসাব অনুমোদিত') : tr('Announcement', 'ঘোষণা')}
                                </span>
                                <span className="text-[10px] text-[#8e8e8e]">
                                  {dStr} • {tStr}
                                </span>
                              </div>
                              <p className="mt-1.5 font-sf-medium text-[12px] text-[#141414] leading-snug">
                                {dbNotif.message}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {adminNotices.length > 0 ? (
                      adminNotices.map((notif) => {
                        const isExpanded = expandedNoticeId === notif.id;
                        return (
                          <div
                            key={notif.id}
                            onClick={() => setExpandedNoticeId(isExpanded ? null : notif.id)}
                            className={`group cursor-pointer py-3.5 px-1.5 transition-colors ${
                              isExpanded ? 'bg-black/[0.02]' : 'hover:bg-black/[0.015]'
                            }`}
                          >
                            {/* Top Meta Row */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {notif.unread && (
                                  <span className="h-2 w-2 rounded-full bg-red-600 shrink-0 animate-pulse" />
                                )}
                                <span className="rounded-full bg-[#e5e6e1] px-2 py-0.5 text-[9px] font-sf-semibold uppercase tracking-wider text-[#626262]">
                                  {notif.category === 'Announcement' ? tr('Announcement', 'ঘোষণা') : notif.category}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 text-[11px] font-sf-medium text-[#8e8e8e] shrink-0">
                                <Clock size={11} className="text-[#8e8e8e]" />
                                <span>{n(notif.dateStr)}</span>
                                <span className="text-[#c0c0c0]">•</span>
                                <span>{n(notif.timeStr)}</span>
                                <ChevronDown
                                  size={14}
                                  className={`ml-1 text-[#8e8e8e] transition-transform duration-200 ${
                                    isExpanded ? 'rotate-180 text-red-600' : ''
                                  }`}
                                />
                              </div>
                            </div>

                            {/* Title & Preview */}
                            <div className="mt-1.5">
                              <h4 className="font-sf-semibold text-[13px] text-[#141414] leading-snug">
                                {notif.title === 'Active Announcement'
                                  ? tr('Active Announcement', 'সক্রিয় ঘোষণা')
                                  : notif.title === 'Notice from Manager'
                                  ? tr('Notice from Manager', 'ম্যানেজারের নোটিশ')
                                  : notif.title}
                              </h4>
                              {!isExpanded && (
                                <p className="mt-0.5 truncate font-sf-regular text-[11.5px] text-[#626262]">
                                  {notif.message}
                                </p>
                              )}
                            </div>

                            {/* Dropdown Motion Expanded Content */}
                            <AnimatePresence initial={false}>
                              {isExpanded && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.25, ease: 'easeOut' }}
                                  className="overflow-hidden"
                                >
                                  <div className="mt-2.5 border-t border-[#e5e6e1]/60 pt-2 text-[12.5px] leading-relaxed text-[#2c2c2c]">
                                    <p className="whitespace-pre-wrap font-sf-regular">{notif.message}</p>
                                    <div className="mt-2.5 flex items-center justify-between text-[10px] text-[#8e8e8e] border-t border-[#e5e6e1]/40 pt-2">
                                      <div className="flex items-center gap-1.5">
                                        <span>
                                          {tr('Author:', 'প্রেরক:')} <strong className="text-black font-sf-medium">{notif.sender}</strong>
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={(e) => handleDeleteNotice(notif.id, e)}
                                          className="flex items-center gap-1 text-red-600 hover:text-red-700 px-1.5 py-0.5 rounded hover:bg-red-50 transition-colors cursor-pointer"
                                          title={tr('Delete notice', 'নোটিশ মুছুন')}
                                        >
                                          <Trash2 size={12} />
                                          <span>{tr('Delete', 'মুছুন')}</span>
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })
                    ) : pendingJoinRequests.length === 0 && pendingTransactions.length === 0 && memberRevisionTransactions.length === 0 && bazarAlerts.length === 0 && hostelNotices.length === 0 ? (
                      <div className="py-8 text-center text-xs text-[#8e8e8e]">
                        {tr('No notifications yet', 'এখনো কোনো নোটিফিকেশন নেই')}
                      </div>
                    ) : null}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
      </header>
      {/* Spacer so content does not get hidden under fixed header */}
      <div className="h-[calc(64px+env(safe-area-inset-top,0px))] mb-[16px] shrink-0 pointer-events-none" aria-hidden="true" />
    </>
  );
}
