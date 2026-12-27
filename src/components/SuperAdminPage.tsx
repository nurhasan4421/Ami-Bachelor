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
  Bot,
  Trash2,
  RotateCcw,
  Save,
  AlertTriangle,
  Zap,
  Star,
  MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../supabaseClient';
import { useLanguage } from '../lib/i18n';
import { UiVersionDualSwitch, useUiTheme, isValidUiVersion, type UiVersion } from '../lib/uiTheme';

export interface SuperAdminHostel {
  id: number | string;
  name: string;
  security_code: string;
  status: 'active' | 'pending' | 'deactivated' | 'rejected';
  deleted_at?: string | null;
  deleted_by?: string | null;
  deleted_by_role?: 'M' | 'SA' | string | null;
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

interface ManagerDirectoryEntry {
  owner_id: string;
  email: string;
  username?: string | null;
  user_code?: string | null;
  manager_name: string;
  hostels: Array<{
    id: number | string;
    name: string;
    security_code: string;
    status: string;
    deleted_at?: string | null;
    deleted_by_role?: 'M' | 'SA' | string | null;
    created_at: string;
    total_months: number;
    total_members: number;
  }>;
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
  const { setUiVersion, refreshPlatformConfig } = useUiTheme();
  const [hostels, setHostels] = useState<SuperAdminHostel[]>([]);
  const [managersDir, setManagersDir] = useState<ManagerDirectoryEntry[]>([]);
  const [feedbackList, setFeedbackList] = useState<Array<{
    id: string;
    user_id: string;
    user_email: string;
    user_name?: string | null;
    rating: number;
    comment: string;
    created_at: string;
  }>>([]);
  const [viewTab, setViewTab] = useState<'managers' | 'hostels' | 'feedback'>('managers');
  const [expandedManagerId, setExpandedManagerId] = useState<string | null>(null);
  const [managerDraftChecked, setManagerDraftChecked] = useState<Record<string, Array<number | string>>>({});
  const [savingManagerId, setSavingManagerId] = useState<string | null>(null);
  const [limitWarningOwnerId, setLimitWarningOwnerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'active' | 'deactivated' | 'rejected' | 'deleted'>('all');
  const [expandedHostelId, setExpandedHostelId] = useState<string | number | null>(null);
  const [copiedTxId, setCopiedTxId] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | number | null>(null);
  const [autoApproveHostels, setAutoApproveHostels] = useState<boolean>(false);
  const [togglingAutoApprove, setTogglingAutoApprove] = useState<boolean>(false);
  const [globalBotDeactivated, setGlobalBotDeactivated] = useState<boolean>(false);
  const [globalBotHidden, setGlobalBotHidden] = useState<boolean>(false);
  const [savingGlobalBot, setSavingGlobalBot] = useState<boolean>(false);
  const [savingUiControl, setSavingUiControl] = useState<boolean>(false);

  // Rejection modal state
  const [rejectingHostel, setRejectingHostel] = useState<SuperAdminHostel | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Soft-delete / Permanent-delete confirmation modal
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
    mode: 'soft' | 'hard';
    hostelId: number | string;
    hostelName: string;
    monthIds?: string[];
  } | null>(null);

  const fetchHostelsData = async () => {
    setLoading(true);
    try {
      // 0. Fetch global Platform Settings (Auto-Approve, Bot controls, Default UI)
      const { data: platformRow } = await supabase
        .from('platform_settings')
        .select('auto_approve_hostels, global_bot_deactivated, global_bot_hidden, default_ui_version')
        .eq('id', 'global')
        .maybeSingle();
      if (platformRow) {
        if (typeof platformRow.auto_approve_hostels === 'boolean') {
          setAutoApproveHostels(platformRow.auto_approve_hostels);
        }
        if (typeof platformRow.global_bot_deactivated === 'boolean') {
          setGlobalBotDeactivated(platformRow.global_bot_deactivated);
        }
        if (typeof platformRow.global_bot_hidden === 'boolean') {
          setGlobalBotHidden(platformRow.global_bot_hidden);
        }
        if (isValidUiVersion(platformRow.default_ui_version)) {
          setUiVersion(platformRow.default_ui_version);
        }
      }

      // 1. Fetch manager checklist directory (with real auth emails)
      const { data: mgrData, error: mgrErr } = await supabase.rpc('get_super_admin_managers_directory');
      if (!mgrErr && Array.isArray(mgrData)) {
        const list = mgrData as ManagerDirectoryEntry[];
        setManagersDir(list);
        const initialDrafts: Record<string, Array<number | string>> = {};
        list.forEach((m) => {
          initialDrafts[m.owner_id] = (m.hostels || [])
            .filter((h) => !h.deleted_at)
            .map((h) => h.id);
        });
        setManagerDraftChecked(initialDrafts);
      }

      // 2. Fetch all hostels
      const { data: hostelsRes, error: hErr } = await supabase
        .from('hostels')
        .select('*')
        .order('created_at', { ascending: false });

      if (hErr) throw hErr;
      const rawHostels = hostelsRes || [];

      // 3. Fetch all months
      const { data: monthsRes } = await supabase
        .from('months')
        .select('id, name, hostel_id, created_at')
        .order('created_at', { ascending: false });
      const monthsList = monthsRes || [];

      // 4. Fetch all roommates to aggregate members and manager emails
      const { data: roommatesRes } = await supabase
        .from('roommates')
        .select('id, name, email, role, joined_date, month_id, user_id');
      const roommatesList = roommatesRes || [];

      const mgrEmailByOwner = new Map<string, { email: string; name: string }>();
      if (Array.isArray(mgrData)) {
        (mgrData as ManagerDirectoryEntry[]).forEach((m) => {
          mgrEmailByOwner.set(m.owner_id, { email: m.email, name: m.manager_name });
        });
      }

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
        const ownerMeta = h.owner_id ? mgrEmailByOwner.get(h.owner_id) : undefined;

        return {
          id: h.id,
          name: h.name,
          security_code: h.security_code,
          status: h.status || 'active',
          deleted_at: h.deleted_at || null,
          deleted_by: h.deleted_by || null,
          deleted_by_role: h.deleted_by_role || null,
          bot_enabled: h.bot_enabled,
          owner_id: h.owner_id,
          created_at: h.created_at,
          last_active_at: h.last_active_at || h.created_at,
          transaction_id: h.transaction_id,
          payment_method: h.payment_method || 'bKash',
          payment_phone: h.payment_phone,
          rejection_reason: h.rejection_reason,
          approved_at: h.approved_at,
          approved_by: h.approved_by,
          managerName: ownerMeta?.name || manager?.name || 'Manager',
          managerEmail: ownerMeta?.email || manager?.email || 'N/A',
          totalMembers: distinctMembers.length,
          totalMonths: hostelMonths.length,
          months: hostelMonths,
          members: distinctMembers
        };
      });

      setHostels(aggregated);

      // 3. Fetch user feedback & ratings
      const { data: fbRows } = await supabase
        .from('app_feedback')
        .select('*')
        .order('created_at', { ascending: false });
      if (Array.isArray(fbRows)) {
        setFeedbackList(fbRows as any[]);
      }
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

  // Filtered managers for Managers Checklist tab
  const filteredManagers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return managersDir;
    return managersDir.filter((m) => {
      if (
        (m.email || '').toLowerCase().includes(q) ||
        (m.manager_name || '').toLowerCase().includes(q) ||
        (m.username || '').toLowerCase().includes(q)
      ) {
        return true;
      }
      return (m.hostels || []).some(
        (h) =>
          (h.name || '').toLowerCase().includes(q) ||
          (h.security_code || '').toLowerCase().includes(q)
      );
    });
  }, [managersDir, searchQuery]);

  // Filtered hostels
  const filteredHostels = useMemo(() => {
    return hostels.filter((h) => {
      const matchesSearch = 
        h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        h.security_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (h.managerName && h.managerName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (h.managerEmail && h.managerEmail.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (h.transaction_id && h.transaction_id.toLowerCase().includes(searchQuery.toLowerCase()));

      const isDeleted = Boolean(h.deleted_at);
      const matchesStatus =
        statusFilter === 'deleted'
          ? isDeleted
          : statusFilter === 'all'
          ? !isDeleted
          : !isDeleted && h.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [hostels, searchQuery, statusFilter]);

  // Filtered feedback
  const filteredFeedback = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return feedbackList;
    return feedbackList.filter(
      (fb) =>
        (fb.user_email || '').toLowerCase().includes(q) ||
        (fb.user_name || '').toLowerCase().includes(q) ||
        (fb.comment || '').toLowerCase().includes(q)
    );
  }, [feedbackList, searchQuery]);

  // Counts
  const stats = useMemo(() => {
    const nonDeleted = hostels.filter((h) => !h.deleted_at);
    const total = nonDeleted.length;
    const pending = nonDeleted.filter((h) => h.status === 'pending').length;
    const active = nonDeleted.filter((h) => h.status === 'active').length;
    const deactivated = nonDeleted.filter((h) => h.status === 'deactivated').length;
    const deleted = hostels.filter((h) => Boolean(h.deleted_at)).length;
    const totalUsers = nonDeleted.reduce((sum, h) => sum + (h.totalMembers || 0), 0);
    return { total, pending, active, deactivated, deleted, totalUsers };
  }, [hostels]);

  const handleToggleChecklistHostel = (ownerId: string, hostelId: number | string) => {
    setLimitWarningOwnerId(null);
    setManagerDraftChecked((prev) => {
      const current = prev[ownerId] || [];
      const exists = current.some((id) => String(id) === String(hostelId));
      if (exists) {
        return { ...prev, [ownerId]: current.filter((id) => String(id) !== String(hostelId)) };
      }
      if (current.length >= 3) {
        setLimitWarningOwnerId(ownerId);
        if (showToast) {
          showToast(
            tr(
              'Max 3 hostels can be active/restored per manager. Uncheck one first.',
              'একজন ম্যানেজারের অধীনে সর্বোচ্চ ৩টি হোস্টেল সক্রিয়/পুনরুদ্ধার করা যাবে। আগে একটি আনচেক করুন।'
            ),
            'error'
          );
        }
        return prev;
      }
      return { ...prev, [ownerId]: [...current, hostelId] };
    });
  };

  const handleSaveManagerChecklist = async (mgr: ManagerDirectoryEntry) => {
    const checkedIds = (managerDraftChecked[mgr.owner_id] || []).map((id) => Number(id));
    if (checkedIds.length > 3) {
      if (showToast) showToast(tr('Maximum 3 hostels allowed.', 'সর্বোচ্চ ৩টি হোস্টেল অনুমোদিত।'), 'error');
      return;
    }
    setSavingManagerId(mgr.owner_id);
    try {
      const { error } = await supabase.rpc('super_admin_sync_manager_hostels', {
        p_owner_id: mgr.owner_id,
        p_active_hostel_ids: checkedIds,
      });
      if (error) throw error;
      if (showToast) {
        showToast(
          tr(`Saved hostel status for ${mgr.manager_name}`, `${mgr.manager_name}-এর হোস্টেল তালিকা সংরক্ষিত হয়েছে`),
          'success'
        );
      }
      await fetchHostelsData();
    } catch (err: any) {
      if (showToast) showToast(err.message || tr('Failed to save changes', 'সংরক্ষণ ব্যর্থ হয়েছে'), 'error');
    } finally {
      setSavingManagerId(null);
    }
  };

  const handleRestoreSingleHostel = async (hostel: SuperAdminHostel) => {
    if (!hostel.owner_id) return;
    setActionLoadingId(hostel.id);
    try {
      const activeIdsForOwner = hostels
        .filter((h) => h.owner_id === hostel.owner_id && !h.deleted_at)
        .map((h) => Number(h.id));
      if (activeIdsForOwner.length >= 3) {
        if (showToast) {
          showToast(
            tr(
              'This manager already has 3 active hostels. Delete one before restoring another.',
              'এই ম্যানেজারের ইতোমধ্যেই ৩টি সক্রিয় হোস্টেল আছে। আরেকটি পুনরুদ্ধার করতে আগে একটি মুছুন।'
            ),
            'error'
          );
        }
        return;
      }
      const nextIds = Array.from(new Set([...activeIdsForOwner, Number(hostel.id)]));
      const { error } = await supabase.rpc('super_admin_sync_manager_hostels', {
        p_owner_id: hostel.owner_id,
        p_active_hostel_ids: nextIds,
      });
      if (error) throw error;
      if (showToast) showToast(tr(`"${hostel.name}" restored successfully!`, `"${hostel.name}" পুনরুদ্ধার হয়েছে!`), 'success');
      await fetchHostelsData();
    } catch (err: any) {
      if (showToast) showToast(err.message || tr('Restore failed', 'পুনরুদ্ধার ব্যর্থ হয়েছে'), 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmDeleteModal = async () => {
    if (!deleteConfirmModal) return;
    const { mode, hostelId, hostelName, monthIds } = deleteConfirmModal;
    setActionLoadingId(hostelId);
    try {
      if (mode === 'soft') {
        const { error } = await supabase.rpc('soft_delete_hostel', {
          p_hostel_id: Number(hostelId),
          p_actor_role: 'SA',
        });
        if (error) throw error;
        if (showToast) showToast(tr(`"${hostelName}" deleted (marked SA)`, `"${hostelName}" মুছে ফেলা হয়েছে (SA)`), 'info');
      } else {
        if (monthIds && monthIds.length > 0) {
          await supabase.from('pending_bot_actions').delete().in('month_id', monthIds);
        }
        const { error } = await supabase.from('hostels').delete().eq('id', hostelId);
        if (error) throw error;
        if (showToast) showToast(tr(`"${hostelName}" permanently deleted from database`, `"${hostelName}" ডেটাবেজ থেকে স্থায়ীভাবে মুছে ফেলা হয়েছে`), 'info');
      }
      setDeleteConfirmModal(null);
      await fetchHostelsData();
    } catch (err: any) {
      if (showToast) showToast(err.message || tr('Delete failed', 'মুছে ফেলা ব্যর্থ হয়েছে'), 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleAutoApprove = async () => {
    if (togglingAutoApprove) return;
    const nextVal = !autoApproveHostels;
    setTogglingAutoApprove(true);
    try {
      const { error } = await supabase.rpc('set_auto_approve_hostels', {
        p_enabled: nextVal,
      });
      if (error) throw error;
      setAutoApproveHostels(nextVal);
      if (showToast) {
        showToast(
          nextVal
            ? tr(
                'Auto-Approve ON: New hostels approve & enter immediately.',
                'অটো-অ্যাপ্রুভ চালু: নতুন হোস্টেল সাথে সাথে অনুমোদিত হয়ে প্রবেশ করবে।'
              )
            : tr(
                'Manual Review ON: New hostels wait for Super Admin approval.',
                'ম্যানুয়াল রিভিউ চালু: নতুন হোস্টেল সুপার অ্যাডমিনের অনুমোদনের অপেক্ষায় থাকবে।'
              ),
          nextVal ? 'success' : 'info'
        );
      }
    } catch (err: any) {
      if (showToast) {
        showToast(
          err?.message || tr('Failed to update auto-approve setting', 'অটো-অ্যাপ্রুভ সেটিংস পরিবর্তন ব্যর্থ হয়েছে'),
          'error'
        );
      }
    } finally {
      setTogglingAutoApprove(false);
    }
  };

  const handleToggleGlobalBotDeactivated = async () => {
    if (savingGlobalBot) return;
    const nextVal = !globalBotDeactivated;
    setSavingGlobalBot(true);
    try {
      const { error } = await supabase.rpc('set_platform_control_settings', {
        p_global_bot_deactivated: nextVal,
      });
      if (error) throw error;
      setGlobalBotDeactivated(nextVal);
      await refreshPlatformConfig();
      showToast?.(
        nextVal
          ? tr('Telegram Bot deactivated across all hostels.', 'সকল হোস্টেলের জন্য টেলিগ্রাম বট নিষ্ক্রিয় করা হয়েছে।')
          : tr('Telegram Bot reactivated globally.', 'সকল হোস্টেলের জন্য টেলিগ্রাম বট পুনরায় চালু হয়েছে।'),
        nextVal ? 'info' : 'success'
      );
    } catch (err: any) {
      showToast?.(err?.message || tr('Failed to update global bot status', 'বট স্ট্যাটাস আপডেট ব্যর্থ হয়েছে'), 'error');
    } finally {
      setSavingGlobalBot(false);
    }
  };

  const handleToggleGlobalBotHidden = async () => {
    if (savingGlobalBot) return;
    const nextVal = !globalBotHidden;
    setSavingGlobalBot(true);
    try {
      const { error } = await supabase.rpc('set_platform_control_settings', {
        p_global_bot_hidden: nextVal,
      });
      if (error) throw error;
      setGlobalBotHidden(nextVal);
      await refreshPlatformConfig();
      showToast?.(
        nextVal
          ? tr('Telegram Bot completely vanished from Settings for all hostels.', 'সব হোস্টেলের সেটিংস থেকে টেলিগ্রাম বট সম্পূর্ণ সরানো হয়েছে।')
          : tr('Telegram Bot section restored in Settings.', 'সেটিংসে টেলিগ্রাম বট সেকশন ফিরিয়ে আনা হয়েছে।'),
        nextVal ? 'info' : 'success'
      );
    } catch (err: any) {
      showToast?.(err?.message || tr('Failed to update bot visibility', 'বট দৃশ্যমানতা পরিবর্তন ব্যর্থ হয়েছে'), 'error');
    } finally {
      setSavingGlobalBot(false);
    }
  };

  const handleChangeGlobalUiVersion = async (nextUi: UiVersion) => {
    if (savingUiControl) return;
    setSavingUiControl(true);
    try {
      const { error } = await supabase.rpc('set_platform_control_settings', {
        p_default_ui_version: nextUi,
      });
      if (error) throw error;
      setUiVersion(nextUi);
      await refreshPlatformConfig();
      showToast?.(
        tr(`Active Platform UI switched to ${nextUi.toUpperCase()}`, `প্ল্যাটফর্মের ডিজাইন ${nextUi.toUpperCase()}-এ পরিবর্তন হয়েছে`),
        'success'
      );
    } catch (err: any) {
      showToast?.(err?.message || tr('Failed to switch platform UI', 'ইউআই পরিবর্তন ব্যর্থ হয়েছে'), 'error');
    } finally {
      setSavingUiControl(false);
    }
  };

  const handleDeleteFeedback = async (id: string) => {
    const { error } = await supabase.from('app_feedback').delete().eq('id', id);
    if (error) {
      showToast?.(error.message || tr('Failed to delete feedback', 'মতামত মোছা যায়নি'), 'error');
      return;
    }
    setFeedbackList((prev) => prev.filter((f) => f.id !== id));
    showToast?.(tr('Feedback deleted', 'মতামত মুছে ফেলা হয়েছে'), 'info');
  };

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
        {/* Global Hostel Approval Mode Toggle (Auto vs Manual) */}
        <div className="rounded-[20px] bg-white border border-slate-200/80 px-4 py-3.5 shadow-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-[12px] shrink-0 ${
                autoApproveHostels ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
              }`}
            >
              <Zap size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-sf-bold text-sm text-[#141414]">
                  {tr('Auto-Approve Hostel Creation', 'হোস্টেল তৈরি অটো-অ্যাপ্রুভ')}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-sf-black uppercase tracking-wider ${
                    autoApproveHostels
                      ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-100 text-amber-700 border border-amber-200'
                  }`}
                >
                  {autoApproveHostels ? tr('AUTO', 'অটো') : tr('MANUAL', 'ম্যানুয়াল')}
                </span>
              </div>
              <p className="font-sf-regular text-[11px] text-[#626262] mt-0.5 truncate">
                {autoApproveHostels
                  ? tr('ON: New hostels approve & enter dashboard instantly.', 'চালু: নতুন হোস্টেল সাথে সাথে অনুমোদিত হয়ে ড্যাশবোর্ডে প্রবেশ করবে।')
                  : tr('OFF: New hostels wait for your manual approval.', 'বন্ধ: নতুন হোস্টেল আপনার ম্যানুয়াল অনুমোদনের অপেক্ষায় থাকবে।')}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={autoApproveHostels}
            disabled={togglingAutoApprove}
            onClick={handleToggleAutoApprove}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 disabled:opacity-50 ${
              autoApproveHostels ? 'bg-emerald-600' : 'bg-slate-300'
            }`}
            title={tr('Toggle Auto vs Manual hostel creation approval', 'অটো বা ম্যানুয়াল অনুমোদন পরিবর্তন করুন')}
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition duration-200 ${
                autoApproveHostels ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Super Admin Only: Global UI Selector + Entire-App Telegram Bot Controls */}
        <div className="space-y-3">
          {/* 1. Interface Design Control (Super Admin Exclusive: UI 1 - UI 6) */}
          <div className="rounded-[20px] bg-white border border-slate-200/80 px-4 py-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-sf-bold text-xs text-[#141414]">
                {tr('Platform UI Theme (UI 1 – UI 6)', 'প্ল্যাটফর্ম ইউআই থিম (UI 1 – UI 6)')}
              </p>
              <p className="font-sf-regular text-[10px] text-[#626262]">
                {tr('Controlled strictly by Super Admin — switches theme, layout, logo, PDF & dark palette globally', 'শুধুমাত্র সুপার অ্যাডমিনের নিয়ন্ত্রণে — পুরো সফটওয়্যার, লেআউট, লোগো ও পিডিএফ থিম পরিবর্তন হবে')}
              </p>
            </div>
            <UiVersionDualSwitch compact onChangeVersion={handleChangeGlobalUiVersion} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

          {/* 2. Global Deactivate Telegram Bot across all hostels */}
          <div className="rounded-[20px] bg-white border border-slate-200/80 px-4 py-3.5 shadow-xs flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <Bot size={13} className={globalBotDeactivated ? 'text-slate-400' : 'text-[#229ED9]'} />
                <p className="font-sf-bold text-xs text-[#141414] truncate">
                  {tr('Deactivate All Bots', 'সকল বট নিষ্ক্রিয় করুন')}
                </p>
              </div>
              <p className="font-sf-regular text-[10px] text-[#626262] truncate">
                {globalBotDeactivated
                  ? tr('Paused globally across all hostels', 'সব হোস্টেলের জন্য বট সাময়িক বন্ধ')
                  : tr('Bot active per hostel settings', 'হোস্টেল অনুযায়ী বট সক্রিয়')}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={globalBotDeactivated}
              disabled={savingGlobalBot}
              onClick={handleToggleGlobalBotDeactivated}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 disabled:opacity-50 ${
                globalBotDeactivated ? 'bg-amber-600' : 'bg-slate-300'
              }`}
              title={tr('Deactivate Telegram bot for all hostels', 'সব হোস্টেলের জন্য টেলিগ্রাম বট বন্ধ করুন')}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                  globalBotDeactivated ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* 3. Global Vanish Telegram Bot completely from Settings */}
          <div className="rounded-[20px] bg-white border border-slate-200/80 px-4 py-3.5 shadow-xs flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <Power size={13} className={globalBotHidden ? 'text-red-600' : 'text-slate-600'} />
                <p className="font-sf-bold text-xs text-[#141414] truncate">
                  {tr('Vanish Telegram Bot', 'টেলিগ্রাম বট সম্পূর্ণ সরান')}
                </p>
              </div>
              <p className="font-sf-regular text-[10px] text-[#626262] truncate">
                {globalBotHidden
                  ? tr('Hidden completely from all hostels', 'সব হোস্টেল থেকে সম্পূর্ণ অদৃশ্য')
                  : tr('Visible inside hostel Settings', 'হোস্টেল সেটিংসে দৃশ্যমান')}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={globalBotHidden}
              disabled={savingGlobalBot}
              onClick={handleToggleGlobalBotHidden}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 disabled:opacity-50 ${
                globalBotHidden ? 'bg-red-600' : 'bg-slate-300'
              }`}
              title={tr('Totally vanish Telegram Bot from Settings for all hostels', 'সব হোস্টেলের সেটিংস থেকে বট সম্পূর্ণ লুকান')}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                  globalBotHidden ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          </div>
        </div>

        {/* Metric Cards Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-[20px] bg-white border border-slate-200/80 p-4 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-[11px] font-sf-bold uppercase tracking-wider">{tr('Managers', 'ম্যানেজার')}</span>
              <Users size={16} className="text-slate-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-sf-black text-slate-900">{n(managersDir.length)}</div>
          </div>

          <div className="rounded-[20px] bg-emerald-50/60 border border-emerald-200/80 p-4 shadow-xs">
            <div className="flex items-center justify-between text-emerald-700 mb-2">
              <span className="text-[11px] font-sf-bold uppercase tracking-wider">{tr('Active Hostels', 'সক্রিয় হোস্টেল')}</span>
              <ShieldCheck size={16} className="text-emerald-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-sf-black text-emerald-900">{n(stats.active)}</div>
          </div>

          <div className="rounded-[20px] bg-amber-50/60 border border-amber-200/80 p-4 shadow-xs">
            <div className="flex items-center justify-between text-amber-700 mb-2">
              <span className="text-[11px] font-sf-bold uppercase tracking-wider">{tr('Pending Review', 'অপেক্ষমাণ')}</span>
              <Clock size={16} className="text-amber-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-sf-black text-amber-900">{n(stats.pending)}</div>
          </div>

          <div className="rounded-[20px] bg-red-50/60 border border-red-200/80 p-4 shadow-xs">
            <div className="flex items-center justify-between text-red-700 mb-2">
              <span className="text-[11px] font-sf-bold uppercase tracking-wider">{tr('Deleted (Trash)', 'মুছে ফেলা')}</span>
              <Trash2 size={16} className="text-red-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-sf-black text-red-900">{n(stats.deleted)}</div>
          </div>
        </div>

        {/* View Mode Switcher + Search Bar */}
        <div className="flex flex-col gap-3 bg-white p-3 rounded-[20px] border border-slate-200/80 shadow-xs">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Primary View Tabs: Managers Checklist vs All Hostels */}
            <div className="inline-flex rounded-[12px] bg-[#f3f3f1] p-1 border border-[#e5e6e1] shrink-0">
              <button
                type="button"
                onClick={() => setViewTab('managers')}
                className={`px-3.5 py-1.5 rounded-[9px] font-sf-bold text-xs transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewTab === 'managers'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users size={14} />
                <span>{tr('Managers', 'ম্যানেজার তালিকা')}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${viewTab === 'managers' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}`}>
                  {n(managersDir.length)}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setViewTab('hostels')}
                className={`px-3.5 py-1.5 rounded-[9px] font-sf-bold text-xs transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewTab === 'hostels'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 size={14} />
                <span>{tr('All Hostels', 'সকল হোস্টেল')}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${viewTab === 'hostels' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}`}>
                  {n(hostels.length)}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setViewTab('feedback')}
                className={`px-3.5 py-1.5 rounded-[9px] font-sf-bold text-xs transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewTab === 'feedback'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MessageSquare size={14} />
                <span>{tr('Feedback', 'মতামত')}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${viewTab === 'feedback' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}`}>
                  {n(feedbackList.length)}
                </span>
              </button>
            </div>

            {/* Search Box */}
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={
                  viewTab === 'managers'
                    ? tr('Search manager Gmail, name, @username, or hostel...', 'ম্যানেজার ইমেইল, নাম, @ইউজারনেম বা হোস্টেল খুঁজুন...')
                    : viewTab === 'feedback'
                    ? tr('Search feedback by Gmail, name, or comment...', 'ইমেইল, নাম বা মন্তব্য দিয়ে মতামত খুঁজুন...')
                    : tr('Search by hostel, code, manager, email, or TrxID...', 'হোস্টেল, কোড, ম্যানেজার, ইমেইল বা TrxID দিয়ে খুঁজুন...')
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-[12px] font-sf-medium text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-red-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Status Tabs (only in Hostels view) */}
          {viewTab === 'hostels' && (
            <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0 scrollbar-none border-t border-slate-100 pt-2.5">
              {(['all', 'pending', 'active', 'deactivated', 'rejected', 'deleted'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-[10px] font-sf-bold text-xs uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                    statusFilter === st
                      ? st === 'deleted'
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st === 'all'
                    ? tr('all', 'সব')
                    : st === 'pending'
                    ? tr('pending', 'অপেক্ষমাণ')
                    : st === 'active'
                    ? tr('active', 'সক্রিয়')
                    : st === 'deactivated'
                    ? tr('deactivated', 'নিষ্ক্রিয়')
                    : st === 'rejected'
                    ? tr('rejected', 'বাতিল')
                    : tr('deleted', 'মুছে ফেলা')}{' '}
                  {st === 'pending' && stats.pending > 0 && `(${n(stats.pending)})`}
                  {st === 'deleted' && stats.deleted > 0 && `(${n(stats.deleted)})`}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* VIEW 1: MANAGERS CHECKLIST DIRECTORY */}
        {viewTab === 'managers' ? (
          <div className="space-y-3">
            {loading ? (
              <div className="bg-white rounded-[24px] border border-slate-200 p-12 text-center text-slate-400 font-sf-medium text-sm flex flex-col items-center gap-3">
                <RefreshCw size={24} className="animate-spin text-red-600" />
                <span>{tr('Loading managers and hostels...', 'ম্যানেজার ও হোস্টেল তালিকা লোড হচ্ছে...')}</span>
              </div>
            ) : filteredManagers.length === 0 ? (
              <div className="bg-white rounded-[24px] border border-slate-200 p-12 text-center text-slate-500 font-sf-medium text-sm">
                {tr('No managers found.', 'কোনো ম্যানেজার পাওয়া যায়নি।')}
              </div>
            ) : (
              filteredManagers.map((mgr, idx) => {
                const isExpanded = expandedManagerId === mgr.owner_id;
                const mgrHostels = mgr.hostels || [];
                const activeNow = mgrHostels.filter((h) => !h.deleted_at);
                const deletedNow = mgrHostels.filter((h) => Boolean(h.deleted_at));
                const draftIds = managerDraftChecked[mgr.owner_id] || [];
                const initialIds = activeNow.map((h) => String(h.id));
                const draftStrSet = new Set(draftIds.map(String));
                const initialStrSet = new Set(initialIds);
                const hasChanges =
                  draftStrSet.size !== initialStrSet.size ||
                  Array.from(draftStrSet).some((id) => !initialStrSet.has(id));
                const isSavingThis = savingManagerId === mgr.owner_id;

                return (
                  <div
                    key={mgr.owner_id}
                    className="bg-white rounded-[20px] border border-slate-200/90 shadow-xs overflow-hidden transition-all"
                  >
                    {/* Manager Row */}
                    <div
                      onClick={() => setExpandedManagerId(isExpanded ? null : mgr.owner_id)}
                      className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition-colors select-none"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="h-9 w-9 rounded-full bg-slate-900 text-white font-sf-black text-xs flex items-center justify-center shrink-0">
                          {n(idx + 1)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-sf-bold text-sm text-slate-900 truncate">
                              {mgr.email}
                            </span>
                            {mgr.username && (
                              <span className="font-mono text-[10px] font-bold text-slate-600 bg-[#f3f3f1] border border-[#d6d6d6] px-1.5 py-0.5 rounded-md">
                                @{mgr.username}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap mt-0.5 text-xs text-slate-500 font-sf-medium">
                            <span>
                              {tr('Manager:', 'ম্যানেজার:')} <strong className="text-slate-700">{mgr.manager_name}</strong>
                            </span>
                            <span>•</span>
                            <span className="text-emerald-700 font-sf-bold">
                              {n(activeNow.length)} {tr('Active', 'সক্রিয়')}
                            </span>
                            {deletedNow.length > 0 && (
                              <>
                                <span>•</span>
                                <span className="text-red-600 font-sf-bold">
                                  {n(deletedNow.length)} {tr('Deleted', 'মুছে ফেলা')}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="p-1.5 text-slate-400 shrink-0">
                        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </div>
                    </div>

                    {/* Expanded Checklist */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="border-t border-slate-100 bg-[#f8f8f6] p-4 sm:p-5 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <p className="text-[11px] font-sf-bold text-slate-600">
                              {tr(
                                `Manager ${mgr.manager_name} — Check hostels to keep Active (Max 3 when restoring; normal limit 2)`,
                                `ম্যানেজার ${mgr.manager_name} — সক্রিয় রাখতে টিক দিন (পুনরুদ্ধারে সর্বোচ্চ ৩টি; সাধারণ সীমা ২টি)`
                              )}
                            </p>
                            <span className="text-[11px] font-sf-black px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                              {n(draftIds.length)} / {n(3)}
                            </span>
                          </div>

                          {limitWarningOwnerId === mgr.owner_id && (
                            <div className="text-[11px] font-sf-bold text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xl flex items-center gap-1.5">
                              <AlertTriangle size={14} className="shrink-0" />
                              <span>
                                {tr(
                                  'Maximum 3 hostels can be active under one manager. Uncheck one first.',
                                  'একজন ম্যানেজারের অধীনে সর্বোচ্চ ৩টি হোস্টেল সক্রিয় রাখা যাবে। আগে একটি আনচেক করুন।'
                                )}
                              </span>
                            </div>
                          )}

                          <div className="space-y-2">
                            {mgrHostels.map((h) => {
                              const isChecked = draftStrSet.has(String(h.id));
                              const wasDeleted = Boolean(h.deleted_at);
                              const deletedTag = h.deleted_by_role === 'SA' ? 'SA' : 'M';
                              const matchedFullHostel = hostels.find((fh) => String(fh.id) === String(h.id));
                              const monthIds = (matchedFullHostel?.months || []).map((m) => m.id);

                              return (
                                <div
                                  key={h.id}
                                  className={`flex items-center justify-between gap-2.5 p-3 rounded-[14px] border transition-colors ${
                                    isChecked
                                      ? 'bg-white border-emerald-200/90'
                                      : 'bg-white/75 border-red-200/70'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleToggleChecklistHostel(mgr.owner_id, h.id)}
                                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                                  >
                                    <span
                                      className={`h-5 w-5 rounded-[6px] border flex items-center justify-center transition-colors shrink-0 ${
                                        isChecked
                                          ? 'bg-emerald-600 border-emerald-600 text-white'
                                          : 'bg-white border-slate-300 text-transparent hover:border-slate-400'
                                      }`}
                                    >
                                      <Check size={13} strokeWidth={3} />
                                    </span>

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className={`font-sf-bold text-xs sm:text-sm ${isChecked ? 'text-slate-900' : 'text-slate-500 line-through'}`}>
                                          {h.name}
                                        </span>
                                        <span className="font-mono text-[10px] font-bold text-slate-500 bg-[#f3f3f1] px-1.5 py-0.5 rounded border border-slate-200">
                                          {h.security_code}
                                        </span>

                                        {/* Deleted origin pill: M (Manager) or SA (Super Admin) */}
                                        {wasDeleted && (
                                          <span
                                            className={`px-2 py-0.5 rounded-full text-[10px] font-sf-black uppercase ${
                                              deletedTag === 'SA'
                                                ? 'bg-purple-100 text-purple-700 border border-purple-200'
                                                : 'bg-red-100 text-red-700 border border-red-200'
                                            }`}
                                            title={
                                              deletedTag === 'SA'
                                                ? tr('Deleted by Super Admin', 'সুপার অ্যাডমিন কর্তৃক মুছে ফেলা')
                                                : tr('Deleted by Manager', 'ম্যানেজার কর্তৃক মুছে ফেলা')
                                            }
                                          >
                                            {tr('deleted', 'মুছে ফেলা')} {deletedTag}
                                          </span>
                                        )}

                                        {/* Preview change pills before clicking Save */}
                                        {wasDeleted && isChecked && (
                                          <span className="px-2 py-0.5 rounded-full text-[9px] font-sf-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                                            {tr('Will Restore', 'পুনরুদ্ধার হবে')}
                                          </span>
                                        )}
                                        {!wasDeleted && !isChecked && (
                                          <span className="px-2 py-0.5 rounded-full text-[9px] font-sf-bold bg-amber-100 text-amber-800 border border-amber-200">
                                            {tr('Will Delete · SA', 'মুছে যাবে · SA')}
                                          </span>
                                        )}
                                        {!wasDeleted && isChecked && h.status !== 'active' && (
                                          <span className="px-2 py-0.5 rounded-full text-[9px] font-sf-bold uppercase bg-amber-50 text-amber-700 border border-amber-200">
                                            {h.status}
                                          </span>
                                        )}
                                      </div>

                                      <p className="text-[10px] text-slate-400 font-sf-medium mt-0.5">
                                        {n(h.total_members)} {tr('members', 'সদস্য')} • {n(h.total_months)} {tr('months', 'মাস')} • {formatDate(h.created_at)}
                                      </p>
                                    </div>
                                  </button>

                                  {/* Permanent Delete Forever option */}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteConfirmModal({
                                        mode: 'hard',
                                        hostelId: h.id,
                                        hostelName: h.name,
                                        monthIds,
                                      })
                                    }
                                    className="p-2 rounded-[10px] bg-red-50 hover:bg-red-100 text-red-600 border border-red-200/80 transition-colors cursor-pointer shrink-0"
                                    title={tr('Delete Forever (wipe from database)', 'স্থায়ীভাবে মুছুন (ডেটাবেজ থেকে)')}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>

                          {/* Checklist Action Footer */}
                          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/70">
                            {hasChanges && (
                              <button
                                type="button"
                                disabled={isSavingThis}
                                onClick={() => {
                                  setLimitWarningOwnerId(null);
                                  setManagerDraftChecked((prev) => ({
                                    ...prev,
                                    [mgr.owner_id]: activeNow.map((h) => h.id),
                                  }));
                                }}
                                className="px-3.5 py-2 rounded-[11px] bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 font-sf-bold text-xs transition-colors cursor-pointer"
                              >
                                {tr('Reset', 'রিসেট')}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isSavingThis || !hasChanges}
                              onClick={() => handleSaveManagerChecklist(mgr)}
                              className="flex items-center gap-1.5 px-4 py-2 rounded-[11px] bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-sf-bold text-xs shadow-sm transition-all cursor-pointer active:scale-95"
                            >
                              {isSavingThis ? <RefreshCw size={13} className="animate-spin" /> : <Save size={13} />}
                              <span>{tr('Save', 'সংরক্ষণ করুন')}</span>
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })
            )}
          </div>
        ) : viewTab === 'hostels' ? (
        /* VIEW 2: ALL HOSTELS LIST */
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
              const isDeleted = Boolean(hostel.deleted_at);
              const deletedOrigin = hostel.deleted_by_role === 'SA' ? 'SA' : 'M';
              const isPending = hostel.status === 'pending' && !isDeleted;
              const isRejected = hostel.status === 'rejected' && !isDeleted;
              const isDeactivated = hostel.status === 'deactivated' && !isDeleted;
              const isLoadingThis = actionLoadingId === hostel.id;

              return (
                <div
                  key={hostel.id}
                  className={`bg-white rounded-[20px] border transition-all overflow-hidden ${
                    isDeleted
                      ? 'border-red-200 bg-red-50/30'
                      : isPending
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
                          isDeleted
                            ? 'bg-red-100 text-red-600'
                            : isPending
                            ? 'bg-amber-100 text-amber-700'
                            : isRejected
                            ? 'bg-red-100 text-red-600'
                            : isDeactivated
                            ? 'bg-slate-200 text-slate-600'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {isDeleted ? <Trash2 size={20} /> : <Building2 size={22} />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h3 className={`font-sf-black text-base truncate ${isDeleted ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                            {hostel.name}
                          </h3>

                          {/* Status / Deleted Origin Badge */}
                          {isDeleted ? (
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-sf-black uppercase tracking-wider ${
                                deletedOrigin === 'SA'
                                  ? 'bg-purple-100 text-purple-700 border border-purple-200'
                                  : 'bg-red-100 text-red-700 border border-red-200'
                              }`}
                            >
                              {tr('deleted', 'মুছে ফেলা')} {deletedOrigin}
                            </span>
                          ) : (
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
                          )}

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
                    <div className="flex items-center gap-2 shrink-0 w-full md:w-auto justify-end flex-wrap border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                      {isDeleted ? (
                        <>
                          <button
                            type="button"
                            disabled={isLoadingThis}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRestoreSingleHostel(hostel);
                            }}
                            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[12px] font-sf-bold text-xs shadow-sm active:scale-95 transition-all cursor-pointer"
                          >
                            <RotateCcw size={14} /> {tr('Restore', 'পুনরুদ্ধার')}
                          </button>
                          <button
                            type="button"
                            disabled={isLoadingThis}
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteConfirmModal({
                                mode: 'hard',
                                hostelId: hostel.id,
                                hostelName: hostel.name,
                                monthIds: (hostel.months || []).map((m) => m.id),
                              });
                            }}
                            className="flex items-center gap-1.5 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-[12px] font-sf-bold text-xs active:scale-95 transition-all cursor-pointer"
                            title={tr('Delete Forever (wipe from database)', 'স্থায়ীভাবে মুছুন')}
                          >
                            <Trash2 size={14} /> {tr('Delete Forever', 'স্থায়ীভাবে মুছুন')}
                          </button>
                        </>
                      ) : isPending ? (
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
                          <button
                            type="button"
                            disabled={isLoadingThis}
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteConfirmModal({
                                mode: 'soft',
                                hostelId: hostel.id,
                                hostelName: hostel.name,
                                monthIds: (hostel.months || []).map((m) => m.id),
                              });
                            }}
                            className="p-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-[12px] active:scale-95 transition-all cursor-pointer"
                            title={tr('Delete Hostel (SA)', 'হোস্টেল মুছুন (SA)')}
                          >
                            <Trash2 size={14} />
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

                          <button
                            type="button"
                            disabled={isLoadingThis}
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteConfirmModal({
                                mode: 'soft',
                                hostelId: hostel.id,
                                hostelName: hostel.name,
                                monthIds: (hostel.months || []).map((m) => m.id),
                              });
                            }}
                            className="flex items-center gap-1 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-[12px] font-sf-bold text-xs active:scale-95 transition-all cursor-pointer"
                            title={tr('Delete Hostel (SA)', 'হোস্টেল মুছুন (SA)')}
                          >
                            <Trash2 size={14} /> <span>{tr('Delete', 'মুছুন')}</span>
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
        ) : (
        /* VIEW 3: USER FEEDBACK & 5-STAR RATINGS */
        <div className="space-y-3">
          {loading ? (
            <div className="bg-white rounded-[24px] border border-slate-200 p-12 text-center text-slate-400 font-sf-medium text-sm flex flex-col items-center gap-3">
              <RefreshCw size={24} className="animate-spin text-red-600" />
              <span>{tr('Loading user feedback...', 'মতামত লোড হচ্ছে...')}</span>
            </div>
          ) : filteredFeedback.length === 0 ? (
            <div className="bg-white rounded-[24px] border border-slate-200 p-12 text-center text-slate-500 font-sf-medium text-sm">
              {tr('No feedback or comments received yet.', 'এখনো কোনো মতামত পাওয়া যায়নি।')}
            </div>
          ) : (
            filteredFeedback.map((fb) => (
              <div
                key={fb.id}
                className="bg-white rounded-[20px] border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 font-sf-bold text-xs sm:text-sm text-slate-900">
                        <Mail size={13} className="text-red-600 shrink-0" />
                        <span>{fb.user_email}</span>
                      </span>
                      {fb.user_name && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-sf-semibold text-slate-600 capitalize">
                          {fb.user_name}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 mt-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={13}
                          className={star <= fb.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}
                        />
                      ))}
                      <span className="ml-1 font-sf-bold text-[11px] text-slate-700">
                        {n(fb.rating)}/{n(5)}
                      </span>
                      <span className="text-[10px] text-slate-400 ml-2">{formatDate(fb.created_at)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteFeedback(fb.id)}
                    className="p-2 rounded-[10px] bg-red-50 hover:bg-red-100 text-red-600 border border-red-200/70 transition-colors cursor-pointer shrink-0"
                    title={tr('Delete feedback', 'মতামত মুছুন')}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <p className="text-xs sm:text-[13px] font-sf-regular text-slate-700 leading-relaxed bg-[#f8f8f6] rounded-[12px] p-3 border border-slate-200/60 whitespace-pre-wrap">
                  {fb.comment}
                </p>
              </div>
            ))
          )}
        </div>
        )}
      </main>

      {/* Soft Delete (SA) / Permanent Delete Forever Modal */}
      {deleteConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md bg-white rounded-[24px] border border-slate-200 p-6 shadow-2xl"
          >
            <div className="flex items-center gap-2 text-red-600 mb-2">
              {deleteConfirmModal.mode === 'hard' ? <AlertTriangle size={22} /> : <Trash2 size={22} />}
              <h3 className="font-sf-bold text-lg text-slate-900">
                {deleteConfirmModal.mode === 'hard'
                  ? tr('Delete Forever from Database?', 'ডেটাবেজ থেকে স্থায়ীভাবে মুছবেন?')
                  : tr('Delete Hostel (SA)?', 'হোস্টেল মুছে ফেলবেন (SA)?')}
              </h3>
            </div>
            <p className="text-xs text-slate-600 font-sf-medium leading-relaxed mb-5">
              {deleteConfirmModal.mode === 'hard'
                ? tr(
                    `This will PERMANENTLY erase "${deleteConfirmModal.hostelName}" along with all months, flatmates, meals, expenses, deposits, and Telegram links. This CANNOT be undone or restored.`,
                    `এতে "${deleteConfirmModal.hostelName}" সহ সকল মাস, ফ্ল্যাটমেট, মিল, খরচ, জমা এবং টেলিগ্রাম লিংক ডেটাবেজ থেকে স্থায়ীভাবে মুছে যাবে। এটি আর ফিরিয়ে আনা যাবে না।`
                  )
                : tr(
                    `"${deleteConfirmModal.hostelName}" will be archived as Deleted (SA) and hidden from the manager and members. You can restore it anytime from the Managers checklist.`,
                    `"${deleteConfirmModal.hostelName}" মুছে ফেলা (SA) হিসেবে আর্কাইভ হবে। প্রয়োজনে ম্যানেজার তালিকা থেকে যেকোনো সময় এটি পুনরুদ্ধার করা যাবে।`
                  )}
            </p>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                disabled={actionLoadingId === deleteConfirmModal.hostelId}
                onClick={() => setDeleteConfirmModal(null)}
                className="px-4 py-2 text-xs font-sf-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                {tr('Cancel', 'বাতিল')}
              </button>
              <button
                type="button"
                disabled={actionLoadingId === deleteConfirmModal.hostelId}
                onClick={handleConfirmDeleteModal}
                className={`px-4 py-2 text-xs font-sf-bold text-white rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5 ${
                  deleteConfirmModal.mode === 'hard'
                    ? 'bg-red-700 hover:bg-red-800 shadow-red-700/25'
                    : 'bg-red-600 hover:bg-red-700 shadow-red-600/20'
                }`}
              >
                <Trash2 size={14} />
                <span>
                  {deleteConfirmModal.mode === 'hard'
                    ? tr('Yes, Delete Forever', 'হ্যাঁ, স্থায়ীভাবে মুছুন')
                    : tr('Confirm Delete (SA)', 'মুছে ফেলা নিশ্চিত করুন')}
                </span>
              </button>
            </div>
          </motion.div>
        </div>
      )}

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
