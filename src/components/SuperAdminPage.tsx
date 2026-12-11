import React, { useState, useEffect, useMemo } from 'react';
import { 
  Building2, 
  Users, 
  Calendar, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Search, 
  ChevronDown, 
  ChevronUp, 
  Copy, 
  Check, 
  ExternalLink, 
  ShieldAlert, 
  ShieldCheck, 
  Power, 
  RefreshCw, 
  ArrowLeft,
  Mail,
  Receipt,
  Eye,
  SlidersHorizontal,
  Bot
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../supabaseClient';
import { useLanguage } from '../lib/i18n';

export interface SuperAdminHostel {
  id: number | string;
  name: string;
  security_code: string;
  status: 'active' | 'pending' | 'deactivated' | 'rejected';
  bot_enabled?: boolean;
  owner_id?: string;
  created_at: string;
  last_active_at?: string;
  transaction_id?: string;
  payment_method?: string;
  payment_phone?: string;
  rejection_reason?: string;
  approved_at?: string;
  approved_by?: string;
  // Aggregated data
  managerName?: string;
  managerEmail?: string;
  totalMembers?: number;
  totalMonths?: number;
  months?: Array<{ id: string; name: string; created_at: string }>;
  members?: Array<{ id: string; name: string; email?: string; role?: string; joined_date?: string }>;
}

interface SuperAdminPageProps {
  currentUserId?: string;
  currentUserEmail?: string;
  onExitSuperAdmin: () => void;
  onSelectHostelMonth?: (monthId: string) => void;
  showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export default function SuperAdminPage({
  currentUserId,
  currentUserEmail,
  onExitSuperAdmin,
  onSelectHostelMonth,
  showToast
}: SuperAdminPageProps) {
  const { tr, n, lang } = useLanguage();
  const [hostels, setHostels] = useState<SuperAdminHostel[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'active' | 'deactivated' | 'rejected'>('all');
  const [expandedHostelId, setExpandedHostelId] = useState<string | number | null>(null);
  const [copiedTxId, setCopiedTxId] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | number | null>(null);

  // Rejection modal state
  const [rejectingHostel, setRejectingHostel] = useState<SuperAdminHostel | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchHostelsData = async () => {
    setLoading(true);
    try {
      // 1. Fetch all hostels
      const { data: hostelsRes, error: hErr } = await supabase
        .from('hostels')
        .select('*')
        .order('created_at', { ascending: false });

      if (hErr) throw hErr;
      const rawHostels = hostelsRes || [];

      // 2. Fetch all months
      const { data: monthsRes } = await supabase
        .from('months')
        .select('id, name, hostel_id, created_at')
        .order('created_at', { ascending: false });
      const monthsList = monthsRes || [];

      // 3. Fetch all roommates to aggregate members and manager emails
      const { data: roommatesRes } = await supabase
        .from('roommates')
        .select('id, name, email, role, joined_date, month_id, user_id');
      const roommatesList = roommatesRes || [];

      // Aggregate info per hostel
      const aggregated: SuperAdminHostel[] = rawHostels.map((h: any) => {
        const hostelMonths = monthsList.filter((m: any) => m.hostel_id === h.id);
        const monthIds = new Set(hostelMonths.map((m: any) => m.id));
        
        // Members in this hostel
        const hostelRoommates = roommatesList.filter((r: any) => monthIds.has(r.month_id));
        
        // Distinct members by user_id or name
        const uniqueMembersMap = new Map<string, any>();
        hostelRoommates.forEach((r: any) => {
          const key = (r.email || r.name).toLowerCase();
          if (!uniqueMembersMap.has(key)) {
            uniqueMembersMap.set(key, r);
          }
        });
        const distinctMembers = Array.from(uniqueMembersMap.values());

        // Find manager
        const manager = distinctMembers.find((m: any) => m.role === 'manager' || m.user_id === h.owner_id) || distinctMembers[0];

        return {
          id: h.id,
          name: h.name,
          security_code: h.security_code,
          status: h.status || 'active',
          owner_id: h.owner_id,
          created_at: h.created_at,
          last_active_at: h.last_active_at || h.created_at,
          transaction_id: h.transaction_id,
          payment_method: h.payment_method || 'bKash',
          payment_phone: h.payment_phone,
          rejection_reason: h.rejection_reason,
          approved_at: h.approved_at,
          approved_by: h.approved_by,
          managerName: manager?.name || 'Manager',
          managerEmail: manager?.email || 'N/A',
          totalMembers: distinctMembers.length,
          totalMonths: hostelMonths.length,
          months: hostelMonths,
          members: distinctMembers
        };
      });

      setHostels(aggregated);
    } catch (err: any) {
      console.error('Error fetching admin hostels:', err);
      if (showToast) showToast(err.message || tr('Failed to load hostels', 'হোস্টেল তথ্য লোড করা যায়নি'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHostelsData();
  }, []);

  // Filtered hostels
  const filteredHostels = useMemo(() => {
    return hostels.filter((h) => {
      const matchesSearch = 
        h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        h.security_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (h.managerName && h.managerName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (h.managerEmail && h.managerEmail.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (h.transaction_id && h.transaction_id.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesStatus = statusFilter === 'all' ? true : h.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [hostels, searchQuery, statusFilter]);

  // Counts
  const stats = useMemo(() => {
    const total = hostels.length;
    const pending = hostels.filter((h) => h.status === 'pending').length;
    const active = hostels.filter((h) => h.status === 'active').length;
    const deactivated = hostels.filter((h) => h.status === 'deactivated').length;
    const totalUsers = hostels.reduce((sum, h) => sum + (h.totalMembers || 0), 0);
    return { total, pending, active, deactivated, totalUsers };
  }, [hostels]);

  // Actions
  const handleApprove = async (hostel: SuperAdminHostel) => {
    setActionLoadingId(hostel.id);
    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('hostels')
        .update({
          status: 'active',
          approved_at: now,
          approved_by: currentUserEmail || 'super-admin',
          rejection_reason: null
        })
        .eq('id', hostel.id);

      if (error) throw error;

      setHostels((prev) =>
        prev.map((h) =>
          h.id === hostel.id
            ? { ...h, status: 'active', approved_at: now, approved_by: currentUserEmail }
            : h
        )
      );

      if (showToast) showToast(tr(`"${hostel.name}" approved and activated!`, `"${hostel.name}" অনুমোদিত ও সক্রিয় হয়েছে!`), 'success');
    } catch (err: any) {
      if (showToast) showToast(err.message || tr('Failed to approve', 'অনুমোদন ব্যর্থ হয়েছে'), 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleOpenReject = (hostel: SuperAdminHostel) => {
    setRejectingHostel(hostel);
    setRejectionReason(tr('Transaction ID not found in statements or amount mismatch.', 'স্টেটমেন্টে ট্রানজেকশন আইডি পাওয়া যায়নি অথবা টাকার পরিমাণ মিলেনি।'));
  };

  const handleConfirmReject = async () => {
    if (!rejectingHostel) return;
    setActionLoadingId(rejectingHostel.id);
    try {
      const { error } = await supabase
        .from('hostels')
        .update({
          status: 'rejected',
          rejection_reason: rejectionReason.trim(),
          approved_by: currentUserEmail || 'super-admin'
        })
        .eq('id', rejectingHostel.id);

      if (error) throw error;

      setHostels((prev) =>
        prev.map((h) =>
          h.id === rejectingHostel.id
            ? { ...h, status: 'rejected', rejection_reason: rejectionReason.trim() }
            : h
        )
      );

      if (showToast) showToast(tr(`"${rejectingHostel.name}" has been rejected.`, `"${rejectingHostel.name}" বাতিল করা হয়েছে।`), 'info');
      setRejectingHostel(null);
    } catch (err: any) {
      if (showToast) showToast(err.message || tr('Failed to reject', 'বাতিল করা যায়নি'), 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleActive = async (hostel: SuperAdminHostel) => {
    const newStatus = hostel.status === 'active' ? 'deactivated' : 'active';
    setActionLoadingId(hostel.id);
    try {
      const { error } = await supabase
        .from('hostels')
        .update({ status: newStatus })
        .eq('id', hostel.id);

      if (error) throw error;

      setHostels((prev) =>
        prev.map((h) => (h.id === hostel.id ? { ...h, status: newStatus } : h))
      );

      if (showToast) {
        showToast(
          newStatus === 'active'
            ? tr(`"${hostel.name}" is now Active`, `"${hostel.name}" এখন সক্রিয়`)
            : tr(`"${hostel.name}" is now Deactivated`, `"${hostel.name}" এখন নিষ্ক্রিয়`),
          newStatus === 'active' ? 'success' : 'info'
        );
      }
    } catch (err: any) {
      if (showToast) showToast(err.message || tr('Failed to change status', 'অবস্থা পরিবর্তন ব্যর্থ হয়েছে'), 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleBot = async (hostel: SuperAdminHostel) => {
    const nextState = !Boolean(hostel.bot_enabled);
    setActionLoadingId(`bot-${hostel.id}`);
    try {
      const { error } = await supabase
        .from('hostels')
        .update({ bot_enabled: nextState })
        .eq('id', hostel.id);

      if (error) throw error;

      setHostels((prev) =>
        prev.map((h) => (h.id === hostel.id ? { ...h, bot_enabled: nextState } : h))
      );

      if (showToast) {
        showToast(
          nextState
            ? tr(`Telegram Bot Unlocked & Enabled for "${hostel.name}"`, `"${hostel.name}"-এর জন্য টেলিগ্রাম বট চালু হয়েছে`)
            : tr(`Telegram Bot Disabled for "${hostel.name}"`, `"${hostel.name}"-এর জন্য টেলিগ্রাম বট বন্ধ হয়েছে`),
          nextState ? 'success' : 'info'
        );
      }
    } catch (err: any) {
      if (showToast) showToast(err.message || tr('Failed to toggle bot', 'বট পরিবর্তন ব্যর্থ হয়েছে'), 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTxId(id);
    setTimeout(() => setCopiedTxId(null), 2000);
  };

  const formatDate = (isoStr?: string) => {
    if (!isoStr) return 'N/A';
    try {
      const d = new Date(isoStr);
      return n(d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' }));
    } catch {
      return isoStr;
    }
  };

  return (
    <div className="min-h-dvh bg-[#f3f3f1] text-[#141414] pb-16">
      {/* Top Header */}
      <header className="fixed top-0 left-0 right-0 z-40 border-b border-[#d6d6d6] bg-[#f3f3f1] pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex h-[64px] w-[calc(100%-32px)] items-center justify-between lg:max-w-[1100px]">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={onExitSuperAdmin}
              className="flex h-[36px] items-center gap-1.5 rounded-full border border-[#d6d6d6] bg-white px-3 font-sf-bold text-xs text-[#141414] hover:bg-slate-50 transition-all cursor-pointer active:scale-95 shadow-xs shrink-0"
            >
              <ArrowLeft size={16} /> <span className="hidden sm:inline">{tr('Exit to', 'ফিরে যান')} </span>{tr('Hostel', 'হোস্টেলে')}
            </button>
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="h-2.5 w-2.5 rounded-full bg-red-600 animate-pulse shrink-0" />
              <h1 className="font-sf-bold text-sm sm:text-base md:text-lg tracking-tight text-[#141414] truncate">
                <span className="hidden sm:inline">{tr('Platform Control &', 'প্ল্যাটফর্ম নিয়ন্ত্রণ ও')} </span>{tr('Super Admin', 'সুপার অ্যাডমিন')}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchHostelsData}
              disabled={loading}
              className="flex h-[36px] w-[36px] items-center justify-center rounded-full border border-[#d6d6d6] bg-white text-[#141414] hover:bg-slate-50 transition-all cursor-pointer shadow-xs active:scale-95"
              title={tr('Refresh Data', 'রিফ্রেশ করুন')}
            >
              <RefreshCw size={16} className={loading ? 'animate-spin text-red-600' : ''} />
            </button>
          </div>
        </div>
      </header>
      <div className="h-[calc(64px+env(safe-area-inset-top,0px))] mb-6 shrink-0 pointer-events-none" aria-hidden="true" />

      <main className="mx-auto mt-6 w-[calc(100%-32px)] flex flex-col gap-6 lg:max-w-[1100px]">
        {/* Metric Cards Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-[20px] bg-white border border-slate-200/80 p-4 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-[11px] font-sf-bold uppercase tracking-wider">{tr('Total Hostels', 'মোট হোস্টেল')}</span>
              <Building2 size={16} className="text-slate-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-sf-black text-slate-900">{n(stats.total)}</div>
          </div>

          <div className="rounded-[20px] bg-amber-50/60 border border-amber-200/80 p-4 shadow-xs">
            <div className="flex items-center justify-between text-amber-700 mb-2">
              <span className="text-[11px] font-sf-bold uppercase tracking-wider">{tr('Pending Review', 'অপেক্ষমাণ')}</span>
              <Clock size={16} className="text-amber-600 animate-bounce" />
            </div>
            <div className="text-2xl sm:text-3xl font-sf-black text-amber-900">{n(stats.pending)}</div>
          </div>

          <div className="rounded-[20px] bg-emerald-50/60 border border-emerald-200/80 p-4 shadow-xs">
            <div className="flex items-center justify-between text-emerald-700 mb-2">
              <span className="text-[11px] font-sf-bold uppercase tracking-wider">{tr('Active Hostels', 'সক্রিয় হোস্টেল')}</span>
              <ShieldCheck size={16} className="text-emerald-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-sf-black text-emerald-900">{n(stats.active)}</div>
          </div>

          <div className="rounded-[20px] bg-white border border-slate-200/80 p-4 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-[11px] font-sf-bold uppercase tracking-wider">{tr('Total Members', 'মোট সদস্য')}</span>
              <Users size={16} className="text-blue-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-sf-black text-slate-900">{n(stats.totalUsers)}</div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white p-3 rounded-[20px] border border-slate-200/80 shadow-xs">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={tr('Search by hostel, code, manager, email, or TrxID...', 'হোস্টেল, কোড, ম্যানেজার, ইমেইল বা TrxID দিয়ে খুঁজুন...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-[12px] font-sf-medium text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-red-500 focus:bg-white transition-all"
            />
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            {(['all', 'pending', 'active', 'deactivated', 'rejected'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-[10px] font-sf-bold text-xs uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                  statusFilter === st
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st === 'all' ? tr('all', 'সব') : st === 'pending' ? tr('pending', 'অপেক্ষমাণ') : st === 'active' ? tr('active', 'সক্রিয়') : st === 'deactivated' ? tr('deactivated', 'নিষ্ক্রিয়') : tr('rejected', 'বাতিল')} {st === 'pending' && stats.pending > 0 && `(${n(stats.pending)})`}
              </button>
            ))}
          </div>
        </div>

        {/* Hostels List */}
        <div className="space-y-3">
          {loading ? (
            <div className="bg-white rounded-[24px] border border-slate-200 p-12 text-center text-slate-400 font-sf-medium text-sm flex flex-col items-center gap-3">
              <RefreshCw size={24} className="animate-spin text-red-600" />
              <span>{tr('Loading all workspaces and transactions...', 'সকল হোস্টেল ও লেনদেন লোড হচ্ছে...')}</span>
            </div>
          ) : filteredHostels.length === 0 ? (
            <div className="bg-white rounded-[24px] border border-slate-200 p-12 text-center text-slate-500 font-sf-medium text-sm">
              {tr('No hostels matching your criteria found.', 'আপনার খোঁজা অনুযায়ী কোনো হোস্টেল পাওয়া যায়নি।')}
            </div>
          ) : (
            filteredHostels.map((hostel) => {
              const isExpanded = expandedHostelId === hostel.id;
              const isPending = hostel.status === 'pending';
              const isRejected = hostel.status === 'rejected';
              const isDeactivated = hostel.status === 'deactivated';
              const isLoadingThis = actionLoadingId === hostel.id;

              return (
                <div
                  key={hostel.id}
                  className={`bg-white rounded-[20px] border transition-all overflow-hidden ${
                    isPending
                      ? 'border-amber-300 shadow-amber-500/10 shadow-md'
                      : isDeactivated
                      ? 'border-slate-200 opacity-80'
                      : 'border-slate-200/90 shadow-xs'
                  }`}
                >
                  {/* Top Card Row */}
                  <div
                    onClick={() => setExpandedHostelId(isExpanded ? null : hostel.id)}
                    className="p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/70 transition-colors select-none"
                  >
                    {/* Left: Info */}
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                      <div
                        className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 ${
                          isPending
                            ? 'bg-amber-100 text-amber-700'
                            : isRejected
                            ? 'bg-red-100 text-red-600'
                            : isDeactivated
                            ? 'bg-slate-200 text-slate-600'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        <Building2 size={22} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h3 className="font-sf-black text-base text-slate-900 truncate">
                            {hostel.name}
                          </h3>

                          {/* Status Badge */}
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-sf-black uppercase tracking-wider ${
                              isPending
                                ? 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                                : isRejected
                                ? 'bg-red-100 text-red-700 border border-red-200'
                                : isDeactivated
                                ? 'bg-slate-100 text-slate-600 border border-slate-300'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            }`}
                          >
                            {hostel.status === 'pending' ? tr('pending', 'অপেক্ষমাণ') : hostel.status === 'active' ? tr('active', 'সক্রিয়') : hostel.status === 'deactivated' ? tr('deactivated', 'নিষ্ক্রিয়') : tr('rejected', 'বাতিল')}
                          </span>

                          <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-mono text-[10px] font-bold border border-slate-200">
                            {tr('CODE:', 'কোড:')} {hostel.security_code}
                          </span>
                        </div>

                        {/* Meta details */}
                        <div className="flex items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-sf-medium flex-wrap">
                          <span>
                            {tr('Manager:', 'ম্যানেজার:')} <strong className="text-slate-800">{hostel.managerName}</strong> ({hostel.managerEmail})
                          </span>
                          <span>•</span>
                          <span>{tr('Created:', 'তৈরি:')} {formatDate(hostel.created_at)}</span>
                          <span>•</span>
                          <span>{tr('Members:', 'সদস্য:')} <strong>{n(hostel.totalMembers)}</strong></span>
                          <span>•</span>
                          <span>{tr('Months:', 'মাস:')} <strong>{n(hostel.totalMonths)}</strong></span>
                        </div>

                        {/* Payment details pill if present */}
                        {hostel.transaction_id && (
                          <div className="mt-2 inline-flex items-center gap-2 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg text-xs font-sf-medium">
                            <span className="font-sf-bold text-slate-700">{hostel.payment_method || 'bKash'}:</span>
                            <span className="font-mono font-bold text-blue-600">{hostel.transaction_id}</span>
                            {hostel.payment_phone && (
                              <span className="text-slate-500">({hostel.payment_phone})</span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                copyToClipboard(hostel.transaction_id!, `tx-${hostel.id}`);
                              }}
                              className="text-slate-400 hover:text-blue-600 p-0.5 transition-colors cursor-pointer"
                              title={tr('Copy TrxID', 'TrxID কপি করুন')}
                            >
                              {copiedTxId === `tx-${hostel.id}` ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-2 shrink-0 w-full md:w-auto justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                      {isPending ? (
                        <>
                          <button
                            type="button"
                            disabled={isLoadingThis}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleApprove(hostel);
                            }}
                            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[12px] font-sf-bold text-xs shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer"
                          >
                            <CheckCircle2 size={16} /> {tr('Accept & Activate', 'অনুমোদন ও চালু')}
                          </button>
                          <button
                            type="button"
                            disabled={isLoadingThis}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenReject(hostel);
                            }}
                            className="flex items-center gap-1 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-[12px] font-sf-bold text-xs active:scale-95 transition-all cursor-pointer"
                          >
                            <XCircle size={16} /> {tr('Reject', 'বাতিল')}
                          </button>
                        </>
                      ) : (
                        <>
                          {/* Telegram Bot Toggle */}
                          <button
                            type="button"
                            disabled={actionLoadingId === `bot-${hostel.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleBot(hostel);
                            }}
                            className={`flex items-center gap-1.5 px-3 py-2 rounded-[12px] font-sf-bold text-xs border transition-all cursor-pointer active:scale-95 ${
                              hostel.bot_enabled
                                ? 'bg-[#229ED9]/15 text-[#1b7fae] border-[#229ED9]/40 hover:bg-[#229ED9]/25'
                                : 'bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200'
                            }`}
                            title={hostel.bot_enabled ? tr('Disable Telegram Bot for this hostel', 'টেলিগ্রাম বট বন্ধ করুন') : tr('Enable Telegram Bot for this hostel', 'টেলিগ্রাম বট চালু করুন')}
                          >
                            <Bot size={14} className={hostel.bot_enabled ? 'text-[#229ED9]' : 'text-slate-400'} />
                            <span>{tr('Bot:', 'বট:')} {hostel.bot_enabled ? tr('ON', 'চালু') : tr('OFF', 'বন্ধ')}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isLoadingThis}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleActive(hostel);
                            }}
                            className={`flex items-center gap-1.5 px-3 py-2 rounded-[12px] font-sf-bold text-xs border transition-all cursor-pointer active:scale-95 ${
                              isDeactivated
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                            }`}
                            title={isDeactivated ? tr('Activate this workspace', 'হোস্টেল সক্রিয় করুন') : tr('Temporarily deactivate workspace', 'সাময়িকভাবে নিষ্ক্রিয় করুন')}
                          >
                            <Power size={14} />
                            <span>{isDeactivated ? tr('Activate', 'সক্রিয় করুন') : tr('Deactivate', 'নিষ্ক্রিয় করুন')}</span>
                          </button>
                        </>
                      )}

                      <div className="p-2 text-slate-400">
                        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Details Drawer */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="border-t border-slate-100 bg-slate-50/70 p-5 space-y-6"
                      >
                        {/* Transaction & Verification Record */}
                        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                          <h4 className="font-sf-bold text-xs uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
                            <Receipt size={14} className="text-blue-500" /> {tr('Payment & Verification Record', 'পেমেন্ট ও যাচাইয়ের তথ্য')}
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                            <div>
                              <p className="text-slate-400 font-sf-medium">{tr('Payment Method', 'পেমেন্ট মাধ্যম')}</p>
                              <p className="font-sf-bold text-slate-800">{hostel.payment_method || 'bKash'}</p>
                            </div>
                            <div>
                              <p className="text-slate-400 font-sf-medium">{tr('Transaction ID', 'ট্রানজেকশন আইডি')}</p>
                              <div className="flex items-center gap-1.5">
                                <p className="font-mono font-black text-blue-600">{hostel.transaction_id || tr('None Provided', 'দেওয়া হয়নি')}</p>
                                {hostel.transaction_id && (
                                  <button
                                    onClick={() => copyToClipboard(hostel.transaction_id!, `detail-${hostel.id}`)}
                                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                                  >
                                    {copiedTxId === `detail-${hostel.id}` ? <Check size={12} className="text-emerald-600"/> : <Copy size={12} />}
                                  </button>
                                )}
                              </div>
                            </div>
                            <div>
                              <p className="text-slate-400 font-sf-medium">{tr('Sender Number', 'প্রেরকের নম্বর')}</p>
                              <p className="font-sf-bold text-slate-800">{hostel.payment_phone || 'N/A'}</p>
                            </div>
                            {hostel.approved_at && (
                              <div>
                                <p className="text-slate-400 font-sf-medium">{tr('Approved Date', 'অনুমোদনের তারিখ')}</p>
                                <p className="font-sf-bold text-emerald-700">{formatDate(hostel.approved_at)} ({hostel.approved_by || 'Admin'})</p>
                              </div>
                            )}
                            {hostel.rejection_reason && (
                              <div className="sm:col-span-2">
                                <p className="text-red-400 font-sf-medium">{tr('Rejection Reason', 'বাতিলের কারণ')}</p>
                                <p className="font-sf-bold text-red-600">{hostel.rejection_reason}</p>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Months Timeline */}
                        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                          <h4 className="font-sf-bold text-xs uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
                            <Calendar size={14} className="text-red-500" /> {tr('Active & Past Months', 'চলমান ও পূর্বের মাসসমূহ')} ({n(hostel.months?.length || 0)})
                          </h4>
                          {hostel.months && hostel.months.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {hostel.months.map((m) => (
                                <div
                                  key={m.id}
                                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-sf-bold text-slate-800"
                                >
                                  <span>{m.name}</span>
                                  {onSelectHostelMonth && (
                                    <button
                                      onClick={() => onSelectHostelMonth(m.id)}
                                      className="text-blue-600 hover:underline text-[11px] font-sf-medium flex items-center gap-0.5 cursor-pointer ml-1"
                                      title={tr('Open this month in sheet view', 'এই মাসের শিট খুলুন')}
                                    >
                                      {tr('Inspect', 'দেখুন')} <ExternalLink size={11} />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400 font-sf-medium">{tr('No months recorded yet.', 'কোনো মাস পাওয়া যায়নি।')}</p>
                          )}
                        </div>

                        {/* Members Roster */}
                        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                          <h4 className="font-sf-bold text-xs uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
                            <Users size={14} className="text-blue-500" /> {tr('Registered Flatmates', 'নিবন্ধিত ফ্ল্যাটমেটস')} ({n(hostel.members?.length || 0)})
                          </h4>
                          {hostel.members && hostel.members.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                              {hostel.members.map((mem) => (
                                <div
                                  key={mem.id}
                                  className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-sf-bold text-xs text-slate-900">{mem.name}</span>
                                    <span
                                      className={`text-[9px] font-sf-bold uppercase px-2 py-0.5 rounded-full ${
                                        mem.role === 'manager' || mem.role === 'supervisor'
                                          ? 'bg-blue-100 text-blue-700'
                                          : 'bg-slate-200 text-slate-700'
                                      }`}
                                    >
                                      {mem.role || tr('Member', 'সদস্য')}
                                    </span>
                                  </div>
                                  <div className="mt-2 text-[11px] text-slate-500 truncate flex items-center gap-1">
                                    <Mail size={12} className="shrink-0 text-slate-400" />
                                    <span className="truncate">{mem.email || tr('No email registered', 'ইমেইল যুক্ত নেই')}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400 font-sf-medium">{tr('No members enrolled yet.', 'এখনো কোনো সদস্য যুক্ত হয়নি।')}</p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>
      </main>

      {/* Reject Modal */}
      {rejectingHostel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md bg-white rounded-[24px] border border-slate-200 p-6 shadow-2xl"
          >
            <div className="flex items-center gap-2 text-red-600 mb-2">
              <ShieldAlert size={22} />
              <h3 className="font-sf-bold text-lg text-slate-900">{tr('Reject Hostel Request', 'হোস্টেল আবেদন বাতিল করুন')}</h3>
            </div>
            <p className="text-xs text-slate-500 font-sf-medium mb-4">
              {tr(
                `Rejecting "${rejectingHostel.name}" with transaction ID ${rejectingHostel.transaction_id || 'N/A'}. Enter a reason so the user knows what to correct:`,
                `"${rejectingHostel.name}" (TrxID: ${rejectingHostel.transaction_id || 'N/A'}) বাতিল করা হচ্ছে। কারণ লিখুন:`
              )}
            </p>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-sf-medium text-slate-800 outline-none focus:border-red-500 focus:bg-white transition-all resize-none"
              placeholder={tr('e.g. Transaction ID not found or invalid sender number.', 'যেমন: ট্রানজেকশন আইডি পাওয়া যায়নি বা নম্বর সঠিক নয়।')}
            />
            <div className="mt-5 flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setRejectingHostel(null)}
                className="px-4 py-2 text-xs font-sf-bold text-slate-500 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                {tr('Cancel', 'বাতিল')}
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="px-4 py-2 text-xs font-sf-bold bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-md shadow-red-600/20 transition-all cursor-pointer"
              >
                {tr('Confirm Rejection', 'বাতিল নিশ্চিত করুন')}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
