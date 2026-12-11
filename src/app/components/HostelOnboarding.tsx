import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../supabaseClient';
import { Building, KeyRound, ArrowLeft, Loader2, Copy, Check, UserCircle, ShieldCheck, Eye, AlertCircle, Trash2, Clock, LogOut, AtSign, CheckCircle2, XCircle, Sparkles } from 'lucide-react';

interface HostelData { 
  id: number | string; 
  name: string; 
  security_code: string; 
  role: 'manager' | 'member'; 
  latestMonthId: string;
  status?: 'active' | 'pending' | 'deactivated' | 'rejected';
  rejection_reason?: string;
  transaction_id?: string;
}
interface HostelOnboardingProps { 
  session: any; 
  managedHostels?: HostelData[]; 
  joinedHostels?: HostelData[]; 
  onJoined: (id: string) => void; 
  isSuperAdmin?: boolean;
  initialProfile?: { username: string; user_code: string } | null;
  onProfileUpdated?: () => void;
  onOpenSuperAdmin?: () => void;
  onLogout?: () => void;
  onRefreshHostels?: () => void;
}

const MAX_HOSTELS = 3;
// Temporarily hide payment/transaction/phone fields during hostel creation
const SHOW_PAYMENT_FIELDS = false;

export function HostelOnboarding({ 
  session, 
  managedHostels = [], 
  joinedHostels = [], 
  onJoined,
  isSuperAdmin,
  initialProfile,
  onProfileUpdated,
  onOpenSuperAdmin,
  onLogout,
  onRefreshHostels
}: HostelOnboardingProps) {
  const [mode, setMode] = useState<'select' | 'create' | 'join'>('select');
  const [hostelName, setHostelName] = useState('');
  const [managerName, setManagerName] = useState('');
  const [username, setUsername] = useState('');
  const [savedUsername, setSavedUsername] = useState<string | null>(null);
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [transactionId, setTransactionId] = useState('');
  const [paymentPhone, setPaymentPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>('');
  const [memberName, setMemberName] = useState('');
  const [securityCode, setSecurityCode] = useState('');
  const [nameSuggestions, setNameSuggestions] = useState<string[]>([]);
  const [claimCandidate, setClaimCandidate] = useState<{ id: string; name: string } | null>(null);
  const [createdData, setCreatedData] = useState<{ id: string; code: string; isPending?: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [joinSuccessMsg, setJoinSuccessMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const canCreate = managedHostels.length < MAX_HOSTELS;
  const canJoin = joinedHostels.length < MAX_HOSTELS;

  // Sync saved global @username from initialProfile or user_profiles table
  useEffect(() => {
    if (initialProfile?.username) {
      setSavedUsername(initialProfile.username);
      setUsername(initialProfile.username);
      setIsEditingUsername(false);
      setUsernameStatus('available');
      return;
    }
    if (!session?.user?.id) return;
    supabase
      .from('user_profiles')
      .select('username')
      .eq('user_id', session.user.id)
      .maybeSingle()
      .then(({ data }: { data: { username?: string } | null }) => {
        if (data?.username) {
          setSavedUsername(data.username);
          setUsername(data.username);
          setIsEditingUsername(false);
          setUsernameStatus('available');
        } else {
          setIsEditingUsername(true);
        }
      });
  }, [session?.user?.id, initialProfile?.username]);

  // Live debounced global username availability check
  useEffect(() => {
    const clean = username.trim().replace(/^@+/, '').toLowerCase();
    if (!clean) {
      setUsernameStatus('idle');
      return;
    }
    if (!/^[a-z0-9._]{3,24}$/.test(clean)) {
      setUsernameStatus('invalid');
      return;
    }
    if (savedUsername && clean === savedUsername.toLowerCase()) {
      setUsernameStatus('available');
      return;
    }

    setUsernameStatus('checking');
    const timer = setTimeout(async () => {
      try {
        const { data: isAvail, error: checkErr } = await supabase.rpc('check_username_available', {
          p_username: clean,
        });
        if (checkErr) {
          setUsernameStatus('idle');
        } else {
          setUsernameStatus(isAvail ? 'available' : 'taken');
        }
      } catch {
        setUsernameStatus('idle');
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [username, savedUsername]);

  const handleUsernameInput = (raw: string) => {
    const sanitized = raw.toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9._]/g, '').slice(0, 24);
    setUsername(sanitized);
    setError('');
  };

  const handleDeleteWorkspace = async (h: HostelData, e: React.MouseEvent) => {
    e.stopPropagation();
    if (h.role === 'manager') {
      if (window.confirm(`☢️ Are you sure you want to completely DELETE "${h.name}"? This removes ALL data for everyone and cannot be undone.`)) {
        await supabase.from('hostels').delete().eq('id', h.id);
        if (onRefreshHostels) onRefreshHostels();
      }
    } else {
      if (window.confirm(`🚪 Are you sure you want to LEAVE "${h.name}"? You will lose access until the manager re-approves you.`)) {
        const { data: months } = await supabase.from('months').select('id').eq('hostel_id', h.id);
        if (months) {
          const monthIds = months.map(m => m.id);
          await supabase.from('roommates').delete().in('month_id', monthIds).eq('user_id', session.user.id);
        }
        await supabase.from('join_requests').delete().eq('hostel_id', h.id).eq('user_id', session.user.id);
        if (onRefreshHostels) onRefreshHostels();
      }
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate) { setError(`You have reached the maximum limit of ${MAX_HOSTELS} managed hostels.`); return; }
    const cleanHostelName = hostelName.trim().replace(/\s+/g, ' ');
    const cleanManagerName = managerName.trim().replace(/\s+/g, ' ');
    const cleanUsername = username.trim().replace(/^@+/, '').toLowerCase();

    if (!cleanHostelName || !cleanManagerName) { setError("Please fill in both the hostel name and your name."); return; }
    if (!/^[a-z0-9._]{3,24}$/.test(cleanUsername)) {
      setError("Username must be 3–24 characters using lowercase letters, numbers, dots (.), or underscores (_).");
      return;
    }
    if (usernameStatus === 'taken') {
      setError(`Username "@${cleanUsername}" is already taken. Please choose another.`);
      return;
    }

    let cleanPhone: string | null = null;
    let cleanTrx: string | null = null;

    if (SHOW_PAYMENT_FIELDS) {
      // Validate Bangladeshi phone number format
      cleanPhone = paymentPhone.trim().replace(/[-\s]/g, '');
      const bdPhoneRegex = /^(?:\+?8801|01)[3-9]\d{8}$/;
      if (!cleanPhone || !bdPhoneRegex.test(cleanPhone)) {
        setError("Phone number must follow Bangladeshi format (e.g. 01712345678 or +8801712345678).");
        return;
      }

      if (!paymentMethod) {
        setError("Please select a payment method (bKash, Nagad, Rocket, or Bank).");
        return;
      }

      cleanTrx = transactionId.trim().toUpperCase();
      if (!cleanTrx) { 
        setError("Please enter your payment Transaction ID (TrxID)."); 
        return; 
      }
      if (cleanTrx.length > 16) {
        setError("Transaction ID must not be larger than 16 digits/characters.");
        return;
      }
    }

    setLoading(true);
    setError('');
    const generatedCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    try {
      // Claim global unique @username first
      const { data: claimedUsername, error: userErr } = await supabase.rpc('claim_or_set_username', {
        p_username: cleanUsername,
      });
      if (userErr) throw new Error(userErr.message || 'Could not claim username.');
      setSavedUsername(claimedUsername);
      if (onProfileUpdated) onProfileUpdated();

      const { data: hostel, error: hError } = await supabase.from('hostels').insert([{ 
        name: cleanHostelName, 
        security_code: generatedCode, 
        owner_id: session.user.id,
        status: 'pending',
        transaction_id: cleanTrx,
        payment_method: SHOW_PAYMENT_FIELDS ? paymentMethod : null,
        payment_phone: cleanPhone
      }]).select().single();
      if (hError) throw hError;

      const initialMonthName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date());
      const { data: month, error: mError } = await supabase.from('months').insert([{ 
        name: initialMonthName, 
        hostel_id: hostel.id, 
        owner_id: session.user.id, 
        security_code: generatedCode 
      }]).select().single();
      if (mError) throw mError;
      
      const today = new Date().toISOString().split('T')[0];
      const { error: rError } = await supabase.from('roommates').insert([{ 
        name: cleanManagerName, 
        username: claimedUsername,
        month_id: month.id, 
        user_id: session.user.id, 
        email: session.user.email, 
        joined_date: today,
        role: 'manager',
        plan: 'both'
      }]);
      if (rError) throw rError;
      setIsEditingUsername(false);
      
      setCreatedData({ id: month.id, code: generatedCode, isPending: true });
    } catch (err: any) { setError(err.message); } finally { setLoading(false); }
  };

  const handleJoin = async (e: React.FormEvent, confirmedClaimId?: string) => {
    e.preventDefault();
    if (!canJoin) { setError(`You have reached the maximum limit of ${MAX_HOSTELS} joined hostels.`); return; }
    const cleanCode = securityCode.trim().toUpperCase();
    const cleanName = memberName.trim().replace(/\s+/g, ' ');
    const cleanUsername = username.trim().replace(/^@+/, '').toLowerCase();

    if (!cleanCode || !cleanName) { setError("Please fill in both your name and the code."); return; }
    if (!/^[a-z0-9._]{3,24}$/.test(cleanUsername)) {
      setError("Username must be 3–24 characters using lowercase letters, numbers, dots (.), or underscores (_).");
      return;
    }
    if (usernameStatus === 'taken') {
      setError(`Username "@${cleanUsername}" is already taken. Please choose another.`);
      return;
    }

    setLoading(true); setError(''); setJoinSuccessMsg(''); setNameSuggestions([]);
    try {
      const { data: lookupData, error: lookupErr } = await supabase.rpc('lookup_hostel_by_security_code', { p_code: cleanCode });
      const hostel = lookupData && lookupData.length > 0 ? lookupData[0] : null;
      if (lookupErr || !hostel) throw new Error("Invalid security code. Please check and try again.");
      if (hostel.owner_id === session.user.id) throw new Error("You are the Manager of this hostel! Please select it from 'Your Hostels'.");
      const month = { id: hostel.latest_month_id };
      if (!month.id) throw new Error("Hostel found, but no active months are available.");

      // Check RLS-safe status for membership, pending requests, unclaimed profiles, and duplicate names
      const { data: nameStatus, error: statusErr } = await supabase.rpc('check_join_name_status', {
        p_hostel_id: hostel.id,
        p_month_id: month.id,
        p_name: cleanName,
      });
      if (statusErr) throw statusErr;

      if (nameStatus?.status === 'already_member') {
        const claimedName = nameStatus.existing_name;
        if (cleanName.toLowerCase() !== claimedName.toLowerCase()) {
          throw new Error(`You are already a member of this hostel as "${claimedName}". Please enter "${claimedName}".`);
        }
        onJoined(month.id);
        return;
      }

      if (nameStatus?.status === 'pending_self') {
        throw new Error(`You already have a pending request sent as "${nameStatus.existing_name}". Please ask the manager to approve you.`);
      }

      if (nameStatus?.status === 'taken') {
        setNameSuggestions(Array.isArray(nameStatus.suggestions) ? nameStatus.suggestions : []);
        throw new Error(`The name "${nameStatus.existing_name}" is already taken by another member. Choose a suggestion below or add a nickname.`);
      }

      if (nameStatus?.status === 'pending_other') {
        setNameSuggestions(Array.isArray(nameStatus.suggestions) ? nameStatus.suggestions : []);
        throw new Error(`The name "${nameStatus.existing_name}" is currently pending approval for another user. Choose a suggestion below or use another name.`);
      }

      // If an unlinked manual flatmate profile matches this name, ask user to confirm claiming it
      let resolvedClaimId: string | null = confirmedClaimId || null;
      if (nameStatus?.status === 'unclaimed' && nameStatus.claim_roommate_id) {
        if (resolvedClaimId !== nameStatus.claim_roommate_id) {
          setClaimCandidate({ id: nameStatus.claim_roommate_id, name: nameStatus.existing_name });
          setLoading(false);
          return;
        }
      } else {
        setClaimCandidate(null);
      }

      // Claim global unique @username
      const { data: claimedUsername, error: userErr } = await supabase.rpc('claim_or_set_username', {
        p_username: cleanUsername,
      });
      if (userErr) throw new Error(userErr.message || 'Could not claim username.');
      setSavedUsername(claimedUsername);
      setIsEditingUsername(false);
      if (onProfileUpdated) onProfileUpdated();

      const { data: profRow } = await supabase
        .from('user_profiles')
        .select('user_code')
        .eq('user_id', session.user.id)
        .maybeSingle();

      const { error: insertErr } = await supabase.from('join_requests').insert([{
        hostel_id: hostel.id,
        user_id: session.user.id,
        name: cleanName,
        username: claimedUsername,
        user_code: profRow?.user_code || null,
        email: session.user.email,
        claim_roommate_id: resolvedClaimId,
      }]);
      if (insertErr) throw insertErr;

      setJoinSuccessMsg(
        resolvedClaimId
          ? `Claim request sent to "${hostel.name}" for "${cleanName}" (@${claimedUsername}). Once the manager approves, your existing records will link automatically.`
          : `Request sent to "${hostel.name}" as ${cleanName} (@${claimedUsername}). The manager must approve you in their Flatmates tab before you can enter.`
      );
      setMemberName(''); setSecurityCode(''); setClaimCandidate(null); setNameSuggestions([]);
    } catch (err: any) { setError(err.message); } finally { setLoading(false); }
  };

  const copyToClipboard = () => {
    if (createdData) { navigator.clipboard.writeText(createdData.code); setCopied(true); setTimeout(() => setCopied(false), 2000); }
  };

  const cleanUsernameVal = username.trim().replace(/^@+/, '').toLowerCase();
  const isUsernameValid = /^[a-z0-9._]{3,24}$/.test(cleanUsernameVal) && usernameStatus !== 'taken' && usernameStatus !== 'checking';

  const renderUsernameField = () => {
    if (savedUsername && !isEditingUsername) {
      return (
        <div className="flex items-center justify-between px-3.5 py-2.5 bg-white border border-emerald-200 rounded-xl text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <AtSign size={15} className="text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <p className="font-mono font-bold text-slate-800 truncate">@{savedUsername}</p>
              <p className="text-[9px] font-bold text-emerald-700">Saved Ami Bachelor username</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsEditingUsername(true)}
            className="text-[10px] font-bold text-blue-600 hover:text-blue-800 px-2 py-1 rounded-lg hover:bg-blue-50 cursor-pointer shrink-0"
          >
            Change
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-1">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <AtSign className="text-slate-400" size={15} />
          </div>
          <input
            type="text"
            placeholder="Unique Username (e.g. nur.hasan)"
            value={username}
            onChange={(e) => handleUsernameInput(e.target.value)}
            maxLength={24}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={`w-full pl-9 pr-8 py-2.5 bg-white hover:bg-slate-50 border rounded-xl focus:bg-white focus:ring-2 transition-all font-mono font-bold text-slate-800 outline-none lowercase text-xs ${
              usernameStatus === 'taken' || usernameStatus === 'invalid'
                ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                : usernameStatus === 'available'
                ? 'border-emerald-300 focus:border-emerald-400 focus:ring-emerald-100'
                : 'border-slate-200 focus:border-blue-400 focus:ring-blue-100'
            }`}
          />
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
            {usernameStatus === 'checking' && <Loader2 size={14} className="animate-spin text-slate-400" />}
            {usernameStatus === 'available' && <CheckCircle2 size={14} className="text-emerald-600" />}
            {(usernameStatus === 'taken' || usernameStatus === 'invalid') && <XCircle size={14} className="text-red-500" />}
          </div>
        </div>
        {usernameStatus === 'available' && (
          <p className="text-[10px] font-bold text-emerald-700 pl-1">
            {savedUsername === cleanUsernameVal ? `Your Ami Bachelor username (@${cleanUsernameVal})` : `@${cleanUsernameVal} is available`}
          </p>
        )}
        {usernameStatus === 'taken' && (
          <p className="text-[10px] font-bold text-red-600 pl-1">
            @{cleanUsernameVal} is already taken. Try adding numbers or dots.
          </p>
        )}
        {usernameStatus === 'invalid' && (
          <p className="text-[10px] font-bold text-amber-700 pl-1">
            3–24 chars: lowercase letters, numbers, (.) or (_)
          </p>
        )}
        {savedUsername && (
          <button
            type="button"
            onClick={() => {
              setUsername(savedUsername);
              setIsEditingUsername(false);
            }}
            className="text-[10px] font-bold text-slate-500 hover:text-slate-700 pl-1 cursor-pointer"
          >
            Cancel change (keep @{savedUsername})
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-dvh h-dvh max-h-dvh overflow-y-auto overscroll-none bg-[#f3f3f1] text-[#141414] font-sans">
      {/* Top Header Bar at exact same Y-axis position */}
      <div className="pt-[calc(env(safe-area-inset-top,0px)+12px)] px-4 sm:px-5 pb-2 flex justify-between items-center max-w-md w-full mx-auto shrink-0">
        {mode === 'select' ? (
          <>
            {isSuperAdmin ? (
              <button
                onClick={onOpenSuperAdmin}
                className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-sf-black rounded-[30px] transition-all cursor-pointer shadow-md shadow-amber-500/20 active:scale-95"
              >
                <ShieldCheck size={18} /> Super Admin Panel
              </button>
            ) : <div />}
            {onLogout && (
              <button
                onClick={onLogout}
                className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 text-xs font-sf-bold rounded-[30px] border border-red-200 hover:bg-red-100 transition-all cursor-pointer"
              >
                <LogOut size={16} /> Logout
              </button>
            )}
          </>
        ) : (
          <>
            <button 
              onClick={() => { setMode('select'); setError(''); setJoinSuccessMsg(''); setNameSuggestions([]); setClaimCandidate(null); }} 
              className="flex items-center gap-1.5 text-slate-500 hover:text-slate-900 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer py-1 px-1 -ml-1"
            >
              <ArrowLeft size={16} /> <span>Back</span>
            </button>
            <div />
          </>
        )}
      </div>

      <div className="flex flex-col items-center flex-1 px-4 py-2 pb-[calc(env(safe-area-inset-bottom,0px)+12px)]">
        <div className="w-full max-w-[280px] sm:max-w-[300px] mx-auto my-auto">
          <div className="text-center mb-4">
            <img src="/logo.png" alt="Ami Bachelor Logo" className="w-32 h-auto md:w-36 mx-auto object-contain hover:scale-105 transition-transform" />
            <p className="text-[9px] font-black text-slate-400 opacity-60 uppercase tracking-[0.3em] mt-1.5 mb-2">@NURHASAN4421</p>
          </div>

          <div className="w-full relative flex flex-col justify-center">
            <AnimatePresence mode="wait">
              {mode === 'select' && (
                <motion.div key="select" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-5">
                  {(managedHostels.length > 0 || joinedHostels.length > 0) && (
                    <div className="space-y-2.5">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-left pl-1 mb-2">Your Hostels</p>
                      {managedHostels.map(h => {
                        const isPending = h.status === 'pending';
                        const isRejected = h.status === 'rejected';
                        const isDeactivated = h.status === 'deactivated';

                        return (
                          <div key={h.id} className={`w-full flex items-center justify-between p-2 pl-3 pr-2 rounded-xl transition-all border ${
                            isPending 
                              ? 'bg-amber-50/70 border-amber-200' 
                              : isRejected 
                              ? 'bg-red-50/70 border-red-200' 
                              : isDeactivated
                              ? 'bg-slate-100/80 border-slate-200 opacity-75'
                              : 'bg-white hover:bg-blue-50 border-slate-200 hover:border-blue-200'
                          } group`}>
                            <button 
                              disabled={isPending || isDeactivated}
                              onClick={() => onJoined(h.latestMonthId)} 
                              className="flex items-center gap-2.5 flex-1 text-left disabled:cursor-not-allowed"
                            >
                              <div className={`p-1.5 rounded-lg ${
                                isPending 
                                  ? 'bg-amber-100 text-amber-700' 
                                  : isRejected
                                  ? 'bg-red-100 text-red-600'
                                  : 'bg-blue-100 text-blue-600'
                              }`}>
                                {isPending ? <Clock size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <p className="font-black text-xs text-slate-800 truncate">{h.name}</p>
                                  {isPending && (
                                    <span className="text-[8px] font-black uppercase px-1.5 py-0.2 rounded bg-amber-200/80 text-amber-900 animate-pulse shrink-0">
                                      Pending
                                    </span>
                                  )}
                                  {isRejected && (
                                    <span className="text-[8px] font-black uppercase px-1.5 py-0.2 rounded bg-red-200 text-red-800 shrink-0">
                                      Rejected
                                    </span>
                                  )}
                                </div>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider truncate">
                                  {isPending ? 'Awaiting Approval' : isRejected ? (h.rejection_reason || 'Rejected') : 'Manager'}
                                </p>
                              </div>
                            </button>
                            <button onClick={(e) => handleDeleteWorkspace(h, e)} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer" title="Delete Hostel"><Trash2 size={14} /></button>
                          </div>
                        );
                      })}
                      {joinedHostels.map(h => (
                        <div key={h.id} className="w-full flex items-center justify-between p-2 pl-3 pr-2 bg-white hover:bg-emerald-50 rounded-xl transition-all border border-slate-200 hover:border-emerald-200 group">
                          <button onClick={() => onJoined(h.latestMonthId)} className="flex items-center gap-2.5 flex-1 text-left cursor-pointer">
                            <div className="bg-emerald-100 text-emerald-600 p-1.5 rounded-lg"><Eye size={16} /></div>
                            <div><p className="font-black text-xs text-slate-800">{h.name}</p><p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Member</p></div>
                          </button>
                          <button onClick={(e) => handleDeleteWorkspace(h, e)} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer" title="Leave Hostel"><Trash2 size={14} /></button>
                        </div>
                      ))}
                      <div className="w-full h-px bg-slate-200 my-3"></div>
                    </div>
                  )}
                  <div className="space-y-3">
                    {/* Filled Red Join Hostel Button with same width as phone sign-in */}
                    <button 
                      onClick={() => { setMode('join'); setJoinSuccessMsg(''); setError(''); }} 
                      disabled={!canJoin} 
                      className="w-full max-w-[280px] mx-auto py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs shadow-md shadow-red-600/20 active:scale-98 transition-all flex items-center justify-center cursor-pointer disabled:opacity-50"
                    >
                      Join Hostel
                    </button>
                    <div className="text-center">
                      <button onClick={() => { setMode('create'); setError(''); }} disabled={!canCreate} className="text-xs font-black text-blue-600 hover:text-blue-800 transition-colors disabled:opacity-50 cursor-pointer">
                        {canCreate ? 'Create New Hostel' : `Create limit reached (${MAX_HOSTELS})`}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

            {mode === 'create' && (
              <motion.div key="create" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                {!createdData ? (
                  <>
                    <h2 className="text-xl font-black mb-4 text-slate-800 text-center">Create New Hostel</h2>

                    <form onSubmit={handleCreate} className="space-y-3">
                      {/* Field 1: Hostel Name */}
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none"><Building className="text-slate-400" size={16} /></div>
                        <input 
                          type="text" 
                          placeholder="Hostel Name" 
                          value={hostelName} 
                          onChange={(e) => setHostelName(e.target.value)} 
                          className="w-full pl-10 pr-3.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all font-bold text-slate-800 outline-none capitalize text-xs" 
                          autoFocus 
                        />
                      </div>

                      {/* Field 2: Your Name (Manager) */}
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none"><UserCircle className="text-slate-400" size={16} /></div>
                        <input 
                          type="text" 
                          placeholder="Your Name (Manager)" 
                          value={managerName} 
                          onChange={(e) => setManagerName(e.target.value)} 
                          className="w-full pl-10 pr-3.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all font-bold text-slate-800 outline-none capitalize text-xs" 
                        />
                      </div>

                      {/* Field 3: Global Unique Username */}
                      {renderUsernameField()}

                      {SHOW_PAYMENT_FIELDS && (
                        <>
                          {/* Divider */}
                          <div className="w-full h-px bg-slate-200 my-1" />

                          {/* Field 3: Number */}
                          <div className="relative">
                            <input 
                              type="tel" 
                              placeholder="Number (e.g. 01712345678)" 
                              value={paymentPhone} 
                              maxLength={15}
                              onChange={(e) => setPaymentPhone(e.target.value.replace(/[^0-9+\s-]/g, ''))} 
                              className="w-full px-3.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all font-medium text-xs text-slate-800 outline-none" 
                            />
                          </div>

                          {/* Field 4: Transaction ID + select method in line */}
                          <div className="flex gap-2">
                            <div className="relative flex-1">
                              <input 
                                type="text" 
                                placeholder="Transaction ID (TrxID) *" 
                                value={transactionId} 
                                maxLength={16}
                                onChange={(e) => setTransactionId(e.target.value.toUpperCase().slice(0, 16))} 
                                className="w-full px-3.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all font-mono font-bold text-slate-800 outline-none uppercase tracking-wider text-xs" 
                              />
                            </div>
                            <div className="relative shrink-0">
                              <select
                                value={paymentMethod}
                                onChange={(e) => setPaymentMethod(e.target.value)}
                                className="h-full px-2 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 outline-none cursor-pointer focus:border-blue-400"
                              >
                                <option value="" disabled>Select</option>
                                <option value="bKash">bKash</option>
                                <option value="Nagad">Nagad</option>
                                <option value="Rocket">Rocket</option>
                                <option value="Bank">Bank</option>
                              </select>
                            </div>
                          </div>
                        </>
                      )}

                      {error && <p className="text-red-500 text-xs font-bold text-center bg-red-50 p-2.5 rounded-xl flex items-center justify-center gap-1"><AlertCircle size={14} /> {error}</p>}

                      <button 
                        type="submit" 
                        disabled={!hostelName.trim() || !managerName.trim() || !isUsernameValid || (SHOW_PAYMENT_FIELDS && (!paymentPhone.trim() || !transactionId.trim() || !paymentMethod)) || loading} 
                        className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-blue-500/20 active:scale-98"
                      >
                        {loading ? <Loader2 className="animate-spin" size={16} /> : 'Create Hostel'}
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="text-center py-3">
                    <div className="bg-amber-100 text-amber-700 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3 animate-pulse"><Clock size={28} strokeWidth={2.5} /></div>
                    <h2 className="text-xl font-black text-slate-800 mb-1.5">Submitted for Verification!</h2>
                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-3">Awaiting Super Admin Approval</p>
                    <div className="bg-white border border-slate-200 rounded-xl p-3.5 mb-4 text-xs text-slate-600 space-y-1.5 text-left">
                      <p><strong>Hostel:</strong> {hostelName}</p>
                      <p><strong>Username:</strong> <span className="font-mono font-bold text-slate-800">@{cleanUsernameVal}</span></p>
                      {SHOW_PAYMENT_FIELDS && paymentMethod && <p><strong>Method:</strong> <span className="font-bold text-slate-800">{paymentMethod}</span></p>}
                      {SHOW_PAYMENT_FIELDS && paymentPhone && <p><strong>Number:</strong> {paymentPhone}</p>}
                      {SHOW_PAYMENT_FIELDS && transactionId && <p><strong>Transaction ID:</strong> <span className="font-mono text-blue-600 font-bold">{transactionId}</span></p>}
                      <p><strong>Security Code:</strong> <span className="font-mono font-bold">{createdData.code}</span></p>
                      <p className="text-[10px] text-slate-500 pt-1 border-t border-slate-200">
                        {SHOW_PAYMENT_FIELDS
                          ? 'The Super Admin will check the transaction statement and activate your hostel soon.'
                          : 'The Super Admin will review your request and activate your hostel soon.'}
                      </p>
                    </div>
                    <button onClick={() => { setCreatedData(null); setMode('select'); }} className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black text-xs shadow-md shadow-slate-900/10 transition-all active:scale-95 cursor-pointer">Back to Setup</button>
                  </div>
                )}
              </motion.div>
            )}

            {mode === 'join' && (
              <motion.div key="join" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-xl font-black mb-4 text-slate-800 text-center">Join Your Room</h2>
                {joinSuccessMsg ? (
                  <div className="text-center py-3 animate-in zoom-in duration-300">
                    <div className="bg-emerald-100 text-emerald-600 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner"><Clock size={28} strokeWidth={2.5} /></div>
                    <h3 className="text-base font-black text-slate-800 mb-1.5">Request Sent!</h3>
                    <p className="text-xs font-bold text-slate-500 leading-relaxed mb-4 bg-white p-3 rounded-xl border border-slate-200">{joinSuccessMsg}</p>
                    <button onClick={() => { setMode('select'); setJoinSuccessMsg(''); }} className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black text-xs transition-all">Return Home</button>
                  </div>
                ) : (
                  <form onSubmit={(e) => handleJoin(e)} className="space-y-3">
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none"><UserCircle className="text-slate-400" size={16} /></div>
                      <input
                        type="text"
                        placeholder="Your Display Name"
                        value={memberName}
                        onChange={(e) => {
                          setMemberName(e.target.value);
                          setError('');
                          setNameSuggestions([]);
                          setClaimCandidate(null);
                        }}
                        className="w-full pl-10 pr-3.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-100 focus:border-slate-400 transition-all font-bold text-slate-800 outline-none capitalize text-xs"
                        autoFocus
                      />
                    </div>

                    {renderUsernameField()}

                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none"><KeyRound className="text-slate-400" size={16} /></div>
                      <input type="text" placeholder="6-DIGIT CODE" value={securityCode} onChange={(e) => { setSecurityCode(e.target.value.toUpperCase()); setError(''); setClaimCandidate(null); setNameSuggestions([]); }} maxLength={6} className="w-full pl-10 pr-3.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-100 focus:border-slate-400 transition-all font-black text-center text-lg tracking-[0.3em] text-slate-800 outline-none uppercase placeholder:tracking-normal placeholder:font-medium placeholder:text-left text-xs" />
                    </div>

                    {nameSuggestions.length > 0 && (
                      <div className="bg-white border border-slate-200 rounded-xl p-2.5 space-y-1.5">
                        <p className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                          <Sparkles size={12} className="text-blue-500" /> Available names you can use:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {nameSuggestions.map((sug) => (
                            <button
                              key={sug}
                              type="button"
                              onClick={() => {
                                setMemberName(sug);
                                setNameSuggestions([]);
                                setError('');
                              }}
                              className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
                            >
                              {sug}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {claimCandidate && (
                      <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 space-y-2 text-left">
                        <p className="text-[11px] font-bold text-blue-900 leading-snug">
                          An unlinked flatmate profile <strong>"{claimCandidate.name}"</strong> was added by the manager. Is this you?
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={loading || !isUsernameValid}
                            onClick={(e) => handleJoin(e as any, claimCandidate.id)}
                            className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-[11px] cursor-pointer transition-all disabled:opacity-50"
                          >
                            Confirm & Claim Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => setClaimCandidate(null)}
                            className="px-3 py-2 bg-white border border-blue-200 text-slate-600 rounded-lg font-bold text-[11px] cursor-pointer hover:bg-slate-50"
                          >
                            Change Name
                          </button>
                        </div>
                      </div>
                    )}

                    {error && <p className="text-red-500 text-xs font-bold text-center bg-red-50 p-2.5 rounded-xl flex items-center justify-center gap-1"><AlertCircle size={14} /> {error}</p>}
                    <div className="pt-1">
                      <button
                        type="submit"
                        disabled={securityCode.length < 4 || !memberName.trim() || !isUsernameValid || loading}
                        className="w-full py-3 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 shadow-md shadow-slate-900/10 active:scale-95"
                      >
                        {loading ? <Loader2 className="animate-spin" size={16} /> : 'Request Access'}
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>
    </div>
  </div>
);
}