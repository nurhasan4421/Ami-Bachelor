import React, { useState, useEffect } from 'react';
import { UserPlus, Trash2, CheckCircle2, XCircle, ShieldAlert, MoreVertical, ChevronDown, Save, ShieldCheck, Pencil, Check, X, AlertCircle } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { useLanguage } from '../../lib/i18n';
import type { PendingJoinRequest } from '@/components/DashboardShared';

interface Roommate {
  id: string;
  name: string;
  username?: string;
  user_code?: string;
  user_id: string | null;
  month_id: string;
  role?: string;
  plan?: 'both' | 'meal' | 'flat';
  email?: string;
  phone?: string;
  address?: string;
  joined_date?: string;
}

type JoinRequest = PendingJoinRequest;

interface Props {
  roommates: Roommate[];
  isManager: boolean;
  hostelId?: number;
  currentUserId?: string;
  pendingRequests?: PendingJoinRequest[];
  onApproveRequest?: (req: PendingJoinRequest, editedName?: string) => Promise<boolean>;
  onRejectRequest?: (reqId: string) => Promise<void>;
  onAddRoommate: (
    name: string,
    userId?: string,
    reqId?: string,
    email?: string,
    username?: string,
    claimRoommateId?: string | null
  ) => Promise<boolean | void> | boolean | void;
  onRemoveRoommate: (name: string) => void;
  onRenamed?: (oldName: string, newName: string) => void;
  onUpdated?: () => void;
}

export function RoommateManager({
  roommates,
  isManager,
  hostelId,
  currentUserId,
  pendingRequests,
  onApproveRequest,
  onRejectRequest,
  onAddRoommate,
  onRemoveRoommate,
  onRenamed,
  onUpdated,
}: Props) {
  const { tr, n } = useLanguage();
  const [newName, setNewName] = useState('');
  const [localRequests, setLocalRequests] = useState<JoinRequest[]>([]);
  const requests = pendingRequests !== undefined ? pendingRequests : localRequests;
  const setRequests = setLocalRequests;
  const [editingReqId, setEditingReqId] = useState<string | null>(null);
  const [editingReqName, setEditingReqName] = useState('');
  const [editedReqNames, setEditedReqNames] = useState<Record<string, string>>({});
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editPlan, setEditPlan] = useState<'both' | 'meal' | 'flat'>('both');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    if (pendingRequests !== undefined) return;
    if (isManager && hostelId) {
      supabase
        .from('join_requests')
        .select('*')
        .eq('hostel_id', hostelId)
        .then(({ data }) => {
          if (data) setLocalRequests(data);
        });
    }
  }, [isManager, hostelId, pendingRequests]);

  useEffect(() => {
    const handleClickOutside = () => setOpenMenuId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim()) {
      onAddRoommate(newName);
      setNewName('');
    }
  };

  const handleRoleChange = async (r: Roommate, newRole: string) => {
    await supabase.from('roommates').update({ role: newRole }).eq('id', r.id);
    setOpenMenuId(null);
    if (onUpdated) onUpdated();
  };

  const handleTransferOwnership = async (r: Roommate) => {
    if (!r.user_id) {
      window.alert(tr(
        'Cannot transfer ownership to a manually added flatmate. They must join with a signed-in account first.',
        'ম্যানুয়ালি যোগ করা ফ্ল্যাটমেটের কাছে মালিকানা হস্তান্তর করা যাবে না। তাকে আগে সাইন-ইন অ্যাকাউন্ট দিয়ে যুক্ত হতে হবে।'
      ));
      return;
    }
    if (!window.confirm(tr(
      `Transfer Workspace Ownership to ${r.name}? You will be demoted to Member.`,
      `${r.name}-এর কাছে হোস্টেলের মালিকানা হস্তান্তর করবেন? আপনি সাধারণ সদস্য হয়ে যাবেন।`
    )))
      return;
    if (hostelId) {
      const { error: txErr } = await supabase.rpc('transfer_hostel_ownership', {
        p_hostel_id: hostelId,
        p_new_owner_roommate_id: r.id,
      });
      if (txErr) {
        window.alert(txErr.message || tr('Failed to transfer ownership.', 'মালিকানা হস্তান্তর ব্যর্থ হয়েছে।'));
        return;
      }
      setOpenMenuId(null);
      if (onUpdated) onUpdated();
    }
  };

  const handleSaveProfile = async (r: Roommate) => {
    setProfileError('');
    const cleanNewName = editName.trim().replace(/\s+/g, ' ');
    if (isManager && !cleanNewName) {
      setProfileError(tr('Display name cannot be empty.', 'নাম খালি রাখা যাবে না।'));
      return;
    }

    setSavingId(r.id);
    try {
      let effectiveName = r.name;
      const didRename = isManager && cleanNewName !== r.name;

      if (didRename) {
        const { data: renamedName, error: renameErr } = await supabase.rpc('rename_roommate_in_month', {
          p_month_id: r.month_id,
          p_roommate_id: r.id,
          p_new_name: cleanNewName,
        });
        if (renameErr) {
          setProfileError(renameErr.message || tr('Failed to rename flatmate.', 'ফ্ল্যাটমেটের নাম পরিবর্তন করা যায়নি।'));
          setSavingId(null);
          return;
        }
        effectiveName = renamedName || cleanNewName;
      }

      // 1. Save plan to localStorage map (migrating key if renamed)
      try {
        const mapKey = `ami_member_plans_${r.month_id || 'default'}`;
        const savedMap = JSON.parse(localStorage.getItem(mapKey) || '{}');
        if (didRename && r.name.toLowerCase() !== effectiveName.toLowerCase()) {
          delete savedMap[r.name.toLowerCase()];
        }
        savedMap[effectiveName.toLowerCase()] = editPlan;
        savedMap[r.id] = editPlan;
        localStorage.setItem(mapKey, JSON.stringify(savedMap));
      } catch (e) {
        console.warn('Failed saving plan to localStorage:', e);
      }

      // 2. Save phone, address, and plan to Supabase
      const { error: updErr } = await supabase
        .from('roommates')
        .update({ phone: editPhone, address: editAddress, plan: editPlan })
        .eq('id', r.id);
      if (updErr) {
        setProfileError(updErr.message || tr('Could not update profile.', 'প্রোফাইল আপডেট করা যায়নি।'));
        setSavingId(null);
        return;
      }

      setExpandedId(null);
      if (didRename && onRenamed) onRenamed(r.name, effectiveName);
      if (onUpdated) onUpdated();
    } catch (err: any) {
      setProfileError(err?.message || tr('Could not save profile.', 'প্রোফাইল সংরক্ষণ করা যায়নি।'));
    } finally {
      setSavingId(null);
    }
  };

  const openProfile = (r: Roommate) => {
    setProfileError('');
    if (expandedId === r.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(r.id);
    setEditName(r.name);
    setEditPhone(r.phone || '');
    setEditAddress(r.address || '');

    // Read plan from DB first, then localStorage fallback
    try {
      const mapKey = `ami_member_plans_${r.month_id || 'default'}`;
      const savedMap = JSON.parse(localStorage.getItem(mapKey) || '{}');
      const savedPlan = r.plan || savedMap[r.name.toLowerCase()] || savedMap[r.id] || 'both';
      setEditPlan(savedPlan);
    } catch {
      setEditPlan(r.plan || 'both');
    }
  };

  return (
    <div className="text-[#141414]">
      {/* Join Requests & Add Flatmate Form */}
      {(isManager || requests.length > 0) && (
        <div className="p-4 sm:p-5 border-b border-[#d6d6d6] space-y-4">
          {/* Join Requests */}
          {isManager && requests.length > 0 && (
            <div className="bg-[#dedfd9] border border-red-200 rounded-[18px] p-4">
              <p className="font-sf-bold text-[10px] text-red-600 uppercase tracking-wider mb-3">
                {tr('Pending Join Requests', 'অপেক্ষমাণ জয়েন রিকোয়েস্ট')}
              </p>
              <div className="space-y-2">
                {requests.map((req) => {
                  const isEditingThis = editingReqId === req.id;
                  return (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-2 bg-white p-3 rounded-[12px] border border-[#d6d6d6]"
                    >
                      <div className="min-w-0 flex-1">
                        {isEditingThis ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editingReqName}
                              onChange={(e) => setEditingReqName(e.target.value)}
                              className="w-full max-w-[170px] px-2 py-1 bg-slate-50 border border-slate-300 rounded-[8px] font-sf-bold text-xs text-[#141414] outline-none focus:border-red-500 capitalize"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const clean = editingReqName.trim().replace(/\s+/g, ' ');
                                if (clean) {
                                  setEditedReqNames((prev) => ({ ...prev, [req.id]: clean }));
                                  setRequests((prev) => prev.map((r) => (r.id === req.id ? { ...r, name: clean } : r)));
                                }
                                setEditingReqId(null);
                              }}
                              className="p-1 bg-emerald-100 text-emerald-700 rounded-[6px] cursor-pointer"
                              title={tr('Apply name', 'নাম প্রয়োগ করুন')}
                            >
                              <Check size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingReqId(null)}
                              className="p-1 bg-slate-100 text-slate-600 rounded-[6px] cursor-pointer"
                              title={tr('Cancel', 'বাতিল')}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-sf-bold text-xs text-[#141414] capitalize">{editedReqNames[req.id] || req.name}</p>
                              {req.user_code && (
                                <span className="font-mono text-[9px] font-bold text-[#626262] bg-[#f3f3f1] border border-[#d6d6d6] px-1.5 py-0.5 rounded-md uppercase">
                                  {req.user_code}
                                </span>
                              )}
                              {req.username && (
                                <span className="font-mono text-[10px] font-bold text-[#626262] bg-[#f3f3f1] px-1.5 py-0.5 rounded-md">
                                  @{req.username}
                                </span>
                              )}
                              {req.claim_roommate_id && (
                                <span className="text-[8px] font-sf-bold uppercase px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                  {tr('Claim Profile', 'প্রোফাইল ক্লেইম')}
                                </span>
                              )}
                            </div>
                            <p className="font-sf-regular text-[9px] text-[#8e8e8e]">{tr('Waiting for approval', 'অনুমোদনের অপেক্ষায়')}</p>
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isEditingThis && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReqId(req.id);
                              setEditingReqName(req.name);
                            }}
                            className="p-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-[8px] cursor-pointer"
                            title={tr('Rename before approving', 'অনুমোদনের আগে নাম পরিবর্তন')}
                          >
                            <Pencil size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            const finalName = isEditingThis
                              ? editingReqName.trim().replace(/\s+/g, ' ') || editedReqNames[req.id] || req.name
                              : editedReqNames[req.id] || req.name;
                            const ok = onApproveRequest
                              ? await onApproveRequest(req, finalName)
                              : await onAddRoommate(
                                  finalName,
                                  req.user_id,
                                  req.id,
                                  req.email,
                                  req.username,
                                  req.claim_roommate_id
                                );
                            if (ok !== false) {
                              setRequests((prev) => prev.filter((r) => r.id !== req.id));
                              setEditingReqId(null);
                            }
                          }}
                          className="p-1.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-[8px] cursor-pointer"
                          title={tr('Approve', 'অনুমোদন')}
                        >
                          <CheckCircle2 size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (onRejectRequest) {
                              await onRejectRequest(req.id);
                            } else {
                              setRequests((prev) => prev.filter((r) => r.id !== req.id));
                              await supabase.from('join_requests').delete().eq('id', req.id);
                            }
                          }}
                          className="p-1.5 bg-red-100 text-red-600 hover:bg-red-200 rounded-[8px] cursor-pointer"
                          title={tr('Reject', 'বাতিল')}
                        >
                          <XCircle size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Manual Add Input */}
          {isManager && (
            <form onSubmit={handleManualAdd} className="flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={tr('Add new flatmate name...', 'নতুন ফ্ল্যাটমেটের নাম লিখুন...')}
                className="flex-1 h-[34px] px-3 py-1 bg-white border border-[#d6d6d6] rounded-xl font-sf-medium text-xs text-[#141414] outline-none focus:border-red-500 transition-all placeholder-[#8e8e8e]"
              />
              <button
                type="submit"
                disabled={!newName.trim()}
                className="h-[34px] bg-red-600 text-white px-3.5 rounded-xl font-sf-semibold text-xs hover:bg-red-700 disabled:opacity-40 transition-all shadow-sm active:scale-95 flex items-center justify-center gap-1 cursor-pointer"
              >
                <UserPlus size={14} /> <span>{tr('Add', 'যোগ')}</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* Flatmates Directory */}
      <div>
        {roommates.map((r) => (
          <div
            key={r.id}
            className="border-b border-[#d6d6d6] last:border-b-0 transition-all"
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 hover:bg-black/5 transition-colors">
              <div
                onClick={() => openProfile(r)}
                className="flex items-center gap-3 flex-1 cursor-pointer select-none"
              >
                <div className="bg-[#2b2b2b] h-8 w-8 rounded-full text-white font-sf-bold text-xs shrink-0 flex items-center justify-center">
                  {r.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-sf-bold text-xs text-[#141414] capitalize flex items-center gap-1.5 flex-wrap">
                    <span>{r.name}</span>
                    {r.user_code && (
                      <span className="font-mono text-[9px] font-bold bg-[#f3f3f1] text-[#626262] border border-[#d6d6d6] px-1.5 py-0.2 rounded-md uppercase tracking-wider">
                        {r.user_code}
                      </span>
                    )}
                    {(r.role === 'supervisor' || r.role === 'manager') && (
                      <span className="text-[8px] bg-red-600 text-white px-1.5 py-0.2 rounded-full uppercase tracking-wider font-sf-bold">
                        {r.role === 'manager' ? tr('manager', 'ম্যানেজার') : tr('supervisor', 'সুপারভাইজার')}
                      </span>
                    )}
                    {(() => {
                      try {
                        const mapKey = `ami_member_plans_${r.month_id || 'default'}`;
                        const savedMap = JSON.parse(localStorage.getItem(mapKey) || '{}');
                        const p = (r.plan || savedMap[r.name.toLowerCase()] || savedMap[r.id] || 'both').toLowerCase();
                        if (p === 'meal') return <span className="text-[8px] bg-emerald-50 text-emerald-700 border border-emerald-300 px-1.5 py-0.2 rounded-full lowercase tracking-wide font-sf-bold">{tr('meal', 'শুধু মিল')}</span>;
                        if (p === 'flat') return <span className="text-[8px] bg-blue-50 text-blue-700 border border-blue-300 px-1.5 py-0.2 rounded-full lowercase tracking-wide font-sf-bold">{tr('flat', 'শুধু ফ্ল্যাট')}</span>;
                        return <span className="text-[8px] bg-slate-100 text-slate-700 border border-slate-300 px-1.5 py-0.2 rounded-full lowercase tracking-wide font-sf-bold">{tr('both', 'উভয়')}</span>;
                      } catch {
                        return <span className="text-[8px] bg-slate-100 text-slate-700 border border-slate-300 px-1.5 py-0.2 rounded-full lowercase tracking-wide font-sf-bold">{tr('both', 'উভয়')}</span>;
                      }
                    })()}
                  </p>
                  <p className="font-sf-regular text-[9px] text-[#626262] mt-0.5 flex items-center gap-1.5 flex-wrap">
                    {r.username && <span className="font-mono font-bold text-[#444]">@{r.username}</span>}
                    {r.username && <span>•</span>}
                    <span>{r.phone || tr('No phone number', 'ফোন নম্বর নেই')}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => openProfile(r)}
                  className="p-1.5 text-[#626262] hover:bg-black/5 rounded-full transition-transform cursor-pointer"
                  title={expandedId === r.id ? tr('Collapse', 'সংকুচিত করুন') : tr('Expand', 'বিস্তারিত দেখুন')}
                >
                  <ChevronDown
                    size={16}
                    className={`transition-transform duration-200 ${expandedId === r.id ? 'rotate-180' : ''}`}
                  />
                </button>
                {isManager && r.user_id !== currentUserId && (
                  <div className="relative">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenuId(openMenuId === r.id ? null : r.id);
                      }}
                      className="p-1.5 text-[#626262] hover:bg-black/5 rounded-full transition-colors cursor-pointer"
                    >
                      <MoreVertical size={16} />
                    </button>
                    {openMenuId === r.id && (
                      <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-[#d6d6d6] shadow-xl rounded-[12px] z-50 p-1 flex flex-col">
                        {r.role !== 'supervisor' && (
                          <button
                            onClick={() => handleRoleChange(r, 'supervisor')}
                            className="text-left px-3 py-1.5 font-sf-medium text-xs text-[#141414] hover:bg-[#f3f3f1] rounded-[6px]"
                          >
                            {tr('Make Supervisor', 'সুপারভাইজার বানান')}
                          </button>
                        )}
                        {r.role === 'supervisor' && (
                          <button
                            onClick={() => handleRoleChange(r, 'member')}
                            className="text-left px-3 py-1.5 font-sf-medium text-xs text-[#141414] hover:bg-[#f3f3f1] rounded-[6px]"
                          >
                            {tr('Demote to Member', 'সদস্য করুন')}
                          </button>
                        )}
                        {r.user_id && (
                          <button
                            onClick={() => handleTransferOwnership(r)}
                            className="text-left px-3 py-1.5 font-sf-medium text-xs text-orange-600 hover:bg-orange-50 rounded-[6px]"
                          >
                            {tr('Transfer Ownership', 'মালিকানা হস্তান্তর')}
                          </button>
                        )}
                        <button
                          onClick={() => onRemoveRoommate(r.name)}
                          className="text-left px-3 py-1.5 font-sf-medium text-xs text-red-600 hover:bg-red-50 rounded-[6px]"
                        >
                          {tr('Remove Flatmate', 'ফ্ল্যাটমেট সরান')}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {expandedId === r.id && (
              <div className="px-4 sm:px-5 py-3.5 bg-black/5 border-t border-[#d6d6d6] space-y-2.5">
                {isManager && (
                  <div className="bg-white p-2.5 rounded-[10px] border border-[#d6d6d6]">
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-sf-bold text-[8px] text-[#8e8e8e] uppercase tracking-wider">
                        {tr('Display Name (All meals & bills auto-sync)', 'নাম (সব মিল ও বিল স্বয়ংক্রিয়ভাবে আপডেট হবে)')}
                      </label>
                      {r.username && (
                        <span className="font-mono text-[9px] font-bold text-[#626262]">@{r.username}</span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => {
                        setEditName(e.target.value);
                        setProfileError('');
                      }}
                      placeholder={tr('Flatmate name...', 'ফ্ল্যাটমেটের নাম...')}
                      className="w-full p-2 bg-[#f8f8f6] border border-[#d6d6d6] rounded-[8px] font-sf-bold text-xs text-[#141414] outline-none focus:border-red-500 capitalize"
                    />
                  </div>
                )}

                {/* 1-Line Minimal Calculation Type: placed before email row */}
                {isManager ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2 rounded-[10px] border border-[#d6d6d6]">
                    <span className="font-sf-bold text-[10px] text-[#141414] uppercase tracking-wider shrink-0">
                      {tr('Calculation Type', 'হিসাবের ধরন')}
                    </span>
                    <div className="flex items-center gap-3 text-xs font-sf-medium">
                      <label className="flex items-center gap-1 cursor-pointer select-none">
                        <input
                          type="radio"
                          name={`plan-${r.id}`}
                          value="meal"
                          checked={editPlan === 'meal'}
                          onChange={() => setEditPlan('meal')}
                          className="accent-red-600 h-3.5 w-3.5 cursor-pointer"
                        />
                        <span>{tr('Meal', 'মিল')}</span>
                      </label>
                      <label className="flex items-center gap-1 cursor-pointer select-none">
                        <input
                          type="radio"
                          name={`plan-${r.id}`}
                          value="flat"
                          checked={editPlan === 'flat'}
                          onChange={() => setEditPlan('flat')}
                          className="accent-red-600 h-3.5 w-3.5 cursor-pointer"
                        />
                        <span>{tr('Flat', 'ফ্ল্যাট')}</span>
                      </label>
                      <label className="flex items-center gap-1 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={editPlan === 'both'}
                          onChange={(e) => {
                            if (e.target.checked) setEditPlan('both');
                            else setEditPlan('meal');
                          }}
                          className="accent-red-600 h-3.5 w-3.5 rounded cursor-pointer"
                        />
                        <span>{tr('Both', 'উভয়')}</span>
                      </label>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between bg-white px-3 py-2 rounded-[10px] border border-[#d6d6d6]">
                    <span className="font-sf-bold text-[10px] text-[#141414] uppercase tracking-wider">
                      {tr('Calculation Type', 'হিসাবের ধরন')}
                    </span>
                    <span className="text-[10px] font-sf-bold px-2 py-0.5 rounded-full uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-300">
                      {editPlan === 'meal' ? tr('Meal Only', 'শুধু মিল') : editPlan === 'flat' ? tr('Flat Only', 'শুধু ফ্ল্যাট') : tr('Meal & Flat', 'মিল ও ফ্ল্যাট')}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="bg-white p-2.5 rounded-[10px] border border-[#d6d6d6]">
                    <p className="font-sf-bold text-[8px] text-[#8e8e8e] uppercase tracking-wider mb-0.5">
                      {tr('Username', 'ইউজারনেম')}
                    </p>
                    <p className="font-mono font-bold text-xs text-[#141414] truncate">
                      {r.username ? `@${r.username}` : tr('Not Claimed', 'সেট করা হয়নি')}
                    </p>
                  </div>
                  <div className="bg-white p-2.5 rounded-[10px] border border-[#d6d6d6]">
                    <p className="font-sf-bold text-[8px] text-[#8e8e8e] uppercase tracking-wider mb-0.5">
                      {tr('User ID (8-Char)', 'ইউজার আইডি')}
                    </p>
                    <p className="font-mono font-bold text-xs text-[#141414] uppercase tracking-wider truncate">
                      {r.user_code || tr('Unlinked', 'সংযুক্ত নয়')}
                    </p>
                  </div>
                  <div className="bg-white p-2.5 rounded-[10px] border border-[#d6d6d6]">
                    <p className="font-sf-bold text-[8px] text-[#8e8e8e] uppercase tracking-wider mb-0.5">
                      {tr('Email', 'ইমেইল')}
                    </p>
                    <p className="font-sf-medium text-xs text-[#141414] truncate">
                      {r.email || tr('Not Provided', 'দেওয়া হয়নি')}
                    </p>
                  </div>
                  <div className="bg-white p-2.5 rounded-[10px] border border-[#d6d6d6]">
                    <p className="font-sf-bold text-[8px] text-[#8e8e8e] uppercase tracking-wider mb-0.5">
                      {tr('Joined Date', 'যোগদানের তারিখ')}
                    </p>
                    <p className="font-sf-medium text-xs text-[#141414] truncate">
                      {r.joined_date ? n(r.joined_date) : tr('Unknown', 'অজানা')}
                    </p>
                  </div>
                  <div>
                    <label className="font-sf-bold text-[8px] text-[#8e8e8e] uppercase tracking-wider block mb-0.5">
                      {tr('Phone', 'ফোন')}
                    </label>
                    <input
                      type="text"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      disabled={!isManager}
                      placeholder={tr('Add phone...', 'ফোন নম্বর যোগ করুন...')}
                      className="w-full p-2 bg-white border border-[#d6d6d6] rounded-[8px] font-sf-medium text-xs text-[#141414] outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label className="font-sf-bold text-[8px] text-[#8e8e8e] uppercase tracking-wider block mb-0.5">
                      {tr('Address', 'ঠিকানা')}
                    </label>
                    <input
                      type="text"
                      value={editAddress}
                      onChange={(e) => setEditAddress(e.target.value)}
                      disabled={!isManager}
                      placeholder={tr('Add address...', 'ঠিকানা যোগ করুন...')}
                      className="w-full p-2 bg-white border border-[#d6d6d6] rounded-[8px] font-sf-medium text-xs text-[#141414] outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                {profileError && (
                  <p className="text-red-600 text-xs font-sf-bold bg-red-50 border border-red-200 p-2 rounded-[8px] flex items-center gap-1.5">
                    <AlertCircle size={14} className="shrink-0" /> {profileError}
                  </p>
                )}

                {isManager && (
                  <button
                    onClick={() => handleSaveProfile(r)}
                    disabled={savingId === r.id}
                    className="w-full bg-red-600 text-white p-2.5 rounded-[8px] font-sf-semibold text-xs hover:bg-red-700 disabled:opacity-50 transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Save size={14} /> {savingId === r.id ? tr('Saving...', 'সংরক্ষণ হচ্ছে...') : tr('Save Profile', 'প্রোফাইল সংরক্ষণ করুন')}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}