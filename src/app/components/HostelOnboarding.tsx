import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../supabaseClient';
import { Building, KeyRound, ArrowLeft, Loader2, Copy, Check, UserCircle, ShieldCheck, Eye, AlertCircle, Trash2, Clock, LogOut, AtSign, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import { useLanguage } from '../../lib/i18n';
import { useUiTheme, getBrandLogoSrc } from '../../lib/uiTheme';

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
  onReplayTour?: () => void;
}

const MAX_HOSTELS = 2;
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
  onRefreshHostels,
  onReplayTour
}: HostelOnboardingProps) {
  const { tr, n } = useLanguage();
  const { uiVersion, isUi2, isDark } = useUiTheme();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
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
      if (window.confirm(tr(
        `☢️ Are you sure you want to completely DELETE "${h.name}"? This removes ALL data for everyone and cannot be undone.`,
        `☢️ আপনি কি নিশ্চিত যে "${h.name}" সম্পূর্ণভাবে মুছে ফেলতে চান? এতে সবার সব ডেটা মুছে যাবে এবং এটি ফিরিয়ে আনা যাবে না।`
      ))) {
        await supabase.from('hostels').delete().eq('id', h.id);
        if (onRefreshHostels) onRefreshHostels();
      }
    } else {
      if (window.confirm(tr(
        `🚪 Are you sure you want to LEAVE "${h.name}"? You will lose access until the manager re-approves you.`,
        `🚪 আপনি কি নিশ্চিত যে "${h.name}" থেকে বের হয়ে যেতে চান? ম্যানেজার পুনরায় অনুমোদন না করা পর্যন্ত আপনি আর ঢুকতে পারবেন না।`
      ))) {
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
    if (!canCreate) { setError(tr(`You have reached the maximum limit of ${MAX_HOSTELS} managed hostels.`, `আপনি সর্বোচ্চ ${n(MAX_HOSTELS)}টি হোস্টেল পরিচালনার সীমায় পৌঁছে গেছেন।`)); return; }
    const cleanHostelName = hostelName.trim().replace(/\s+/g, ' ');
    const cleanManagerName = managerName.trim().replace(/\s+/g, ' ');
    const cleanUsername = username.trim().replace(/^@+/, '').toLowerCase();

    if (!cleanHostelName || !cleanManagerName) { setError(tr("Please fill in both the hostel name and your name.", "অনুগ্রহ করে হোস্টেলের নাম ও আপনার নাম উভয়ই লিখুন।")); return; }
    if (!/^[a-z0-9._]{3,24}$/.test(cleanUsername)) {
      setError(tr("Username must be 3–24 characters using lowercase letters, numbers, dots (.), or underscores (_).", "ইউজারনেম ৩–২৪ অক্ষরের হতে হবে (ছোট হাতের ইংরেজি অক্ষর, সংখ্যা, ডট বা আন্ডারস্কোর)।"));
      return;
    }
    if (usernameStatus === 'taken') {
      setError(tr(`Username "@${cleanUsername}" is already taken. Please choose another.`, `"@${cleanUsername}" ইউজারনেমটি আগেই নেওয়া হয়েছে। অন্য একটি বেছে নিন।`));
      return;
    }

    let cleanPhone: string | null = null;
    let cleanTrx: string | null = null;

    if (SHOW_PAYMENT_FIELDS) {
      // Validate Bangladeshi phone number format
      cleanPhone = paymentPhone.trim().replace(/[-\s]/g, '');
      const bdPhoneRegex = /^(?:\+?8801|01)[3-9]\d{8}$/;
      if (!cleanPhone || !bdPhoneRegex.test(cleanPhone)) {
        setError(tr("Phone number must follow Bangladeshi format (e.g. 01712345678 or +8801712345678).", "ফোন নম্বর বাংলাদেশের সঠিক ফরম্যাটে হতে হবে (যেমন: 01712345678)।"));
        return;
      }

      if (!paymentMethod) {
        setError(tr("Please select a payment method (bKash, Nagad, Rocket, or Bank).", "অনুগ্রহ করে একটি পেমেন্ট মাধ্যম নির্বাচন করুন (bKash, Nagad, Rocket বা Bank)।"));
        return;
      }

      cleanTrx = transactionId.trim().toUpperCase();
      if (!cleanTrx) { 
        setError(tr("Please enter your payment Transaction ID (TrxID).", "অনুগ্রহ করে আপনার পেমেন্ট ট্রানজেকশন আইডি (TrxID) লিখুন।")); 
        return; 
      }
      if (cleanTrx.length > 16) {
        setError(tr("Transaction ID must not be larger than 16 digits/characters.", "ট্রানজেকশন আইডি ১৬ অক্ষরের বেশি হতে পারবে না।"));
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
      if (userErr) throw new Error(userErr.message || tr('Could not claim username.', 'ইউজারনেম নেওয়া সম্ভব হয়নি।'));
      setSavedUsername(claimedUsername);
      if (onProfileUpdated) onProfileUpdated();

      // Check global Auto-Approve Hostels toggle set by Super Admin
      let isAutoApprove = false;
      try {
        const { data: psRow } = await supabase
          .from('platform_settings')
          .select('auto_approve_hostels')
          .eq('id', 'global')
          .maybeSingle();
        isAutoApprove = Boolean(psRow?.auto_approve_hostels);
      } catch {}

      const { data: hostel, error: hError } = await supabase.from('hostels').insert([{ 
        name: cleanHostelName, 
        security_code: generatedCode, 
        owner_id: session.user.id,
        status: isAutoApprove ? 'active' : 'pending',
        approved_at: isAutoApprove ? new Date().toISOString() : null,
        approved_by: isAutoApprove ? 'auto' : null,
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

      // When Auto-Approve is ON (server returned status === 'active'), enter dashboard instantly!
      if (hostel?.status === 'active' || isAutoApprove) {
        onJoined(month.id);
        return;
      }

      setCreatedData({ id: month.id, code: generatedCode, isPending: true });
    } catch (err: any) { setError(err.message); } finally { setLoading(false); }
  };

  const handleJoin = async (e: React.FormEvent, confirmedClaimId?: string) => {
    e.preventDefault();
    if (!canJoin) { setError(tr(`You have reached the maximum limit of ${MAX_HOSTELS} joined hostels.`, `আপনি সর্বোচ্চ ${n(MAX_HOSTELS)}টি হোস্টেলে যুক্ত হওয়ার সীমায় পৌঁছে গেছেন।`)); return; }
    const cleanCode = securityCode.trim().toUpperCase();
    const cleanName = memberName.trim().replace(/\s+/g, ' ');
    const cleanUsername = username.trim().replace(/^@+/, '').toLowerCase();

    if (!cleanCode || !cleanName) { setError(tr("Please fill in both your name and the code.", "অনুগ্রহ করে আপনার নাম ও কোড উভয়ই লিখুন।")); return; }
    if (!/^[a-z0-9._]{3,24}$/.test(cleanUsername)) {
      setError(tr("Username must be 3–24 characters using lowercase letters, numbers, dots (.), or underscores (_).", "ইউজারনেম ৩–২৪ অক্ষরের হতে হবে (ছোট হাতের ইংরেজি অক্ষর, সংখ্যা, ডট বা আন্ডারস্কোর)।"));
      return;
    }
    if (usernameStatus === 'taken') {
      setError(tr(`Username "@${cleanUsername}" is already taken. Please choose another.`, `"@${cleanUsername}" ইউজারনেমটি আগেই নেওয়া হয়েছে। অন্য একটি বেছে নিন।`));
      return;
    }

    setLoading(true); setError(''); setJoinSuccessMsg(''); setNameSuggestions([]);
    try {
      const { data: lookupData, error: lookupErr } = await supabase.rpc('lookup_hostel_by_security_code', { p_code: cleanCode });
      const hostel = lookupData && lookupData.length > 0 ? lookupData[0] : null;
      if (lookupErr || !hostel) throw new Error(tr("Invalid security code. Please check and try again.", "সিকিউরিটি কোডটি সঠিক নয়। আবার যাচাই করে চেষ্টা করুন।"));
      if (hostel.owner_id === session.user.id) throw new Error(tr("You are the Manager of this hostel! Please select it from 'Your Hostels'.", "আপনি এই হোস্টেলের ম্যানেজার! অনুগ্রহ করে 'আপনার হোস্টেল' তালিকা থেকে এটি নির্বাচন করুন।"));
      const month = { id: hostel.latest_month_id };
      if (!month.id) throw new Error(tr("Hostel found, but no active months are available.", "হোস্টেল পাওয়া গেছে, তবে কোনো সক্রিয় মাস পাওয়া যায়নি।"));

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
          throw new Error(tr(`You are already a member of this hostel as "${claimedName}". Please enter "${claimedName}".`, `আপনি ইতোমধ্যেই "${claimedName}" নামে এই হোস্টেলের সদস্য। অনুগ্রহ করে "${claimedName}" লিখুন।`));
        }
        onJoined(month.id);
        return;
      }

      if (nameStatus?.status === 'pending_self') {
        throw new Error(tr(`You already have a pending request sent as "${nameStatus.existing_name}". Please ask the manager to approve you.`, `"${nameStatus.existing_name}" নামে আপনার একটি রিকোয়েস্ট অপেক্ষমাণ রয়েছে। ম্যানেজারকে অনুমোদন করতে বলুন।`));
      }

      if (nameStatus?.status === 'taken') {
        setNameSuggestions(Array.isArray(nameStatus.suggestions) ? nameStatus.suggestions : []);
        throw new Error(tr(`The name "${nameStatus.existing_name}" is already taken by another member. Choose a suggestion below or add a nickname.`, `"${nameStatus.existing_name}" নামটি ইতোমধ্যে অন্য একজন সদস্য নিয়েছেন। নিচের পরামর্শ থেকে বেছে নিন বা ডাকনাম যোগ করুন।`));
      }

      if (nameStatus?.status === 'pending_other') {
        setNameSuggestions(Array.isArray(nameStatus.suggestions) ? nameStatus.suggestions : []);
        throw new Error(tr(`The name "${nameStatus.existing_name}" is currently pending approval for another user. Choose a suggestion below or use another name.`, `"${nameStatus.existing_name}" নামটি অন্য একজনের অনুমোদনের জন্য অপেক্ষমাণ। নিচের পরামর্শ থেকে বেছে নিন বা অন্য নাম ব্যবহার করুন।`));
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
      if (userErr) throw new Error(userErr.message || tr('Could not claim username.', 'ইউজারনেম নেওয়া সম্ভব হয়নি।'));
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
          ? tr(
              `Claim request sent to "${hostel.name}" for "${cleanName}" (@${claimedUsername}). Once the manager approves, your existing records will link automatically.`,
              `"${hostel.name}"-এ "${cleanName}" (@${claimedUsername}) প্রোফাইল ক্লেইমের রিকোয়েস্ট পাঠানো হয়েছে। ম্যানেজার অনুমোদন করলে আপনার পূর্বের হিসাব স্বয়ংক্রিয়ভাবে যুক্ত হবে।`
            )
          : tr(
              `Request sent to "${hostel.name}" as ${cleanName} (@${claimedUsername}). The manager must approve you in their Flatmates tab before you can enter.`,
              `"${hostel.name}"-এ ${cleanName} (@${claimedUsername}) হিসেবে রিকোয়েস্ট পাঠানো হয়েছে। ম্যানেজার ফ্ল্যাটমেটস ট্যাব থেকে অনুমোদন করলে আপনি প্রবেশ করতে পারবেন।`
            )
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
              <p className="text-[9px] font-bold text-emerald-700">{tr('Saved Ami Bachelor username', 'সংরক্ষিত আমি ব্যাচেলর ইউজারনেম')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsEditingUsername(true)}
            className="text-[10px] font-bold text-blue-600 hover:text-blue-800 px-2 py-1 rounded-lg hover:bg-blue-50 cursor-pointer shrink-0"
          >
            {tr('Change', 'পরিবর্তন')}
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
            placeholder={tr('Unique Username (e.g. nur.hasan)', 'ইউনিক ইউজারনেম (যেমন: nur.hasan)')}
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
            {savedUsername === cleanUsernameVal
              ? tr(`Your Ami Bachelor username (@${cleanUsernameVal})`, `আপনার আমি ব্যাচেলর ইউজারনেম (@${cleanUsernameVal})`)
              : tr(`@${cleanUsernameVal} is available`, `@${cleanUsernameVal} পাওয়া যাচ্ছে`)}
          </p>
        )}
        {usernameStatus === 'taken' && (
          <p className="text-[10px] font-bold text-red-600 pl-1">
            {tr(`@${cleanUsernameVal} is already taken. Try adding numbers or dots.`, `@${cleanUsernameVal} আগেই নেওয়া হয়েছে। সংখ্যা বা ডট যোগ করে দেখুন।`)}
          </p>
        )}
        {usernameStatus === 'invalid' && (
          <p className="text-[10px] font-bold text-amber-700 pl-1">
            {tr('3–24 chars: lowercase letters, numbers, (.) or (_)', '৩–২৪ অক্ষর: ছোট হাতের ইংরেজি অক্ষর, সংখ্যা, (.) বা (_)')}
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
            {tr(`Cancel change (keep @${savedUsername})`, `বাতিল করুন (@${savedUsername} রাখুন)`)}
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      className={`flex flex-col min-h-dvh h-dvh max-h-dvh overflow-y-auto overscroll-none font-sans ${
        isUi2 ? 'bg-white text-[#132a0a]' : 'bg-[#f3f3f1] text-[#141414]'
      }`}
    >
      {/* Top Header Bar at exact same Y-axis position */}
      <div className="pt-[calc(env(safe-area-inset-top,0px)+12px)] px-4 sm:px-5 pb-2 flex justify-between items-center max-w-md w-full mx-auto shrink-0">
        {mode === 'select' ? (
          <>
            {isSuperAdmin ? (
              <button
                onClick={onOpenSuperAdmin}
                className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-sf-black rounded-[30px] transition-all cursor-pointer shadow-md shadow-amber-500/20 active:scale-95"
              >
                <ShieldCheck size={18} /> {tr('Super Admin Panel', 'সুপার অ্যাডমিন প্যানেল')}
              </button>
            ) : <div />}
            <div />
          </>
        ) : (
          <>
            <button 
              onClick={() => { setMode('select'); setError(''); setJoinSuccessMsg(''); setNameSuggestions([]); setClaimCandidate(null); }} 
              className="flex items-center gap-1.5 text-slate-500 hover:text-slate-900 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer py-1 px-1 -ml-1"
            >
              <ArrowLeft size={16} /> <span>{tr('Back', 'পিছনে')}</span>
            </button>
            <div />
          </>
        )}
      </div>

      <div className="flex flex-col items-center flex-1 px-4 py-2 pb-[calc(env(safe-area-inset-bottom,0px)+12px)]">
        <div className="w-full max-w-[280px] sm:max-w-[300px] mx-auto my-auto">
          <div className="text-center mb-4">
            <img src={getBrandLogoSrc(uiVersion, isDark)} alt="Ami Bachelor Logo" className="w-32 h-auto md:w-36 mx-auto object-contain hover:scale-105 transition-transform" />
            <p className="text-[9px] font-black text-slate-400 opacity-60 uppercase tracking-[0.3em] mt-1.5">@NURHASAN4421</p>
          </div>

          <div className="w-full relative flex flex-col justify-center">
            <AnimatePresence mode="wait">
              {mode === 'select' && (
                <motion.div key="select" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-5">
                  {(managedHostels.length > 0 || joinedHostels.length > 0) && (
                    <div className="space-y-2.5">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-left pl-1 mb-2">{tr('Your Hostels', 'আপনার হোস্টেলসমূহ')}</p>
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
                                      {tr('Pending', 'অপেক্ষমাণ')}
                                    </span>
                                  )}
                                  {isRejected && (
                                    <span className="text-[8px] font-black uppercase px-1.5 py-0.2 rounded bg-red-200 text-red-800 shrink-0">
                                      {tr('Rejected', 'বাতিল')}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider truncate">
                                  {isPending ? tr('Awaiting Approval', 'অনুমোদনের অপেক্ষায়') : isRejected ? (h.rejection_reason || tr('Rejected', 'বাতিল')) : tr('Manager', 'ম্যানেজার')}
                                </p>
                              </div>
                            </button>
                            <button onClick={(e) => handleDeleteWorkspace(h, e)} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer" title={tr('Delete Hostel', 'হোস্টেল মুছুন')}><Trash2 size={14} /></button>
                          </div>
                        );
                      })}
                      {joinedHostels.map(h => (
                        <div key={h.id} className="w-full flex items-center justify-between p-2 pl-3 pr-2 bg-white hover:bg-emerald-50 rounded-xl transition-all border border-slate-200 hover:border-emerald-200 group">
                          <button onClick={() => onJoined(h.latestMonthId)} className="flex items-center gap-2.5 flex-1 text-left cursor-pointer">
                            <div className="bg-emerald-100 text-emerald-600 p-1.5 rounded-lg"><Eye size={16} /></div>
                            <div><p className="font-black text-xs text-slate-800">{h.name}</p><p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{tr('Member', 'সদস্য')}</p></div>
                          </button>
                          <button onClick={(e) => handleDeleteWorkspace(h, e)} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer" title={tr('Leave Hostel', 'হোস্টেল ছাড়ুন')}><Trash2 size={14} /></button>
                        </div>
                      ))}
                      <div className="w-full h-px bg-slate-200 my-3"></div>
                    </div>
                  )}
                  <div className="space-y-3">
                    <button 
                      onClick={() => { setMode('join'); setJoinSuccessMsg(''); setError(''); }} 
                      disabled={!canJoin} 
                      className={`w-full max-w-[280px] mx-auto py-3 font-bold text-xs active:scale-98 transition-all flex items-center justify-center cursor-pointer disabled:opacity-50 ${
                        isUi2
                          ? 'rounded-full bg-[#132a0a] hover:bg-[#1b3c0e] text-white shadow-md shadow-[#132a0a]/15'
                          : 'rounded-xl bg-red-600 hover:bg-red-700 text-white shadow-md shadow-red-600/20'
                      }`}
                    >
                      {tr('Join Hostel', 'হোস্টেলে যুক্ত হোন')}
                    </button>
                    <div className="text-center">
                      <button
                        onClick={() => { setMode('create'); setError(''); }}
                        disabled={!canCreate}
                        className={`text-xs font-black transition-colors disabled:opacity-50 cursor-pointer ${
                          isUi2
                            ? 'w-full max-w-[280px] mx-auto py-2.5 rounded-full bg-[#b4f000] hover:brightness-95 text-[#132a0a] block'
                            : 'text-blue-600 hover:text-blue-800'
                        }`}
                      >
                        {canCreate ? tr('Create New Hostel', 'নতুন হোস্টেল তৈরি করুন') : tr(`Create limit reached (${MAX_HOSTELS})`, `তৈরির সীমা পূর্ণ (${n(MAX_HOSTELS)})`)}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

            {mode === 'create' && (
              <motion.div key="create" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                {!createdData ? (
                  <>
                    <h2 className="text-xl font-black mb-4 text-slate-800 text-center">{tr('Create New Hostel', 'নতুন হোস্টেল তৈরি করুন')}</h2>

                    <form onSubmit={handleCreate} className="space-y-3">
                      {/* Field 1: Hostel Name */}
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none"><Building className="text-slate-400" size={16} /></div>
                        <input 
                          type="text" 
                          placeholder={tr('Hostel Name', 'হোস্টেল / মেসের নাম')} 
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
                          placeholder={tr('Your Name (Manager)', 'আপনার নাম (ম্যানেজার)')} 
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
                              placeholder={tr('Number (e.g. 01712345678)', 'নম্বর (যেমন: 01712345678)')} 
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
                                placeholder={tr('Transaction ID (TrxID) *', 'ট্রানজেকশন আইডি (TrxID) *')} 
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
                                <option value="" disabled>{tr('Select', 'নির্বাচন')}</option>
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
                        {loading ? <Loader2 className="animate-spin" size={16} /> : tr('Create Hostel', 'হোস্টেল তৈরি করুন')}
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="text-center py-3">
                    <div className="bg-amber-100 text-amber-700 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3 animate-pulse"><Clock size={28} strokeWidth={2.5} /></div>
                    <h2 className="text-xl font-black text-slate-800 mb-1.5">{tr('Submitted for Verification!', 'যাচাইয়ের জন্য পাঠানো হয়েছে!')}</h2>
                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-3">{tr('Awaiting Super Admin Approval', 'সুপার অ্যাডমিন অনুমোদনের অপেক্ষায়')}</p>
                    <div className="bg-white border border-slate-200 rounded-xl p-3.5 mb-4 text-xs text-slate-600 space-y-1.5 text-left">
                      <p><strong>{tr('Hostel:', 'হোস্টেল:')}</strong> {hostelName}</p>
                      <p><strong>{tr('Username:', 'ইউজারনেম:')}</strong> <span className="font-mono font-bold text-slate-800">@{cleanUsernameVal}</span></p>
                      {SHOW_PAYMENT_FIELDS && paymentMethod && <p><strong>{tr('Method:', 'মাধ্যম:')}</strong> <span className="font-bold text-slate-800">{paymentMethod}</span></p>}
                      {SHOW_PAYMENT_FIELDS && paymentPhone && <p><strong>{tr('Number:', 'নম্বর:')}</strong> {paymentPhone}</p>}
                      {SHOW_PAYMENT_FIELDS && transactionId && <p><strong>{tr('Transaction ID:', 'ট্রানজেকশন আইডি:')}</strong> <span className="font-mono text-blue-600 font-bold">{transactionId}</span></p>}
                      <p><strong>{tr('Security Code:', 'সিকিউরিটি কোড:')}</strong> <span className="font-mono font-bold">{createdData.code}</span></p>
                      <p className="text-[10px] text-slate-500 pt-1 border-t border-slate-200">
                        {SHOW_PAYMENT_FIELDS
                          ? tr('The Super Admin will check the transaction statement and activate your hostel soon.', 'সুপার অ্যাডমিন পেমেন্ট যাচাই করে শীঘ্রই আপনার হোস্টেল চালু করবেন।')
                          : tr('The Super Admin will review your request and activate your hostel soon.', 'সুপার অ্যাডমিন আপনার আবেদনটি পর্যালোচনা করে শীঘ্রই আপনার হোস্টেল চালু করবেন।')}
                      </p>
                    </div>
                    <button onClick={() => { setCreatedData(null); setMode('select'); }} className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black text-xs shadow-md shadow-slate-900/10 transition-all active:scale-95 cursor-pointer">{tr('Back to Setup', 'সেটআপে ফিরে যান')}</button>
                  </div>
                )}
              </motion.div>
            )}

            {mode === 'join' && (
              <motion.div key="join" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-xl font-black mb-4 text-slate-800 text-center">{tr('Join Your Room', 'হোস্টেলে যুক্ত হোন')}</h2>
                {joinSuccessMsg ? (
                  <div className="text-center py-3 animate-in zoom-in duration-300">
                    <div className="bg-emerald-100 text-emerald-600 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner"><Clock size={28} strokeWidth={2.5} /></div>
                    <h3 className="text-base font-black text-slate-800 mb-1.5">{tr('Request Sent!', 'রিকোয়েস্ট পাঠানো হয়েছে!')}</h3>
                    <p className="text-xs font-bold text-slate-500 leading-relaxed mb-4 bg-white p-3 rounded-xl border border-slate-200">{joinSuccessMsg}</p>
                    <button onClick={() => { setMode('select'); setJoinSuccessMsg(''); }} className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black text-xs transition-all">{tr('Return Home', 'হোমে ফিরে যান')}</button>
                  </div>
                ) : (
                  <form onSubmit={(e) => handleJoin(e)} className="space-y-3">
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none"><UserCircle className="text-slate-400" size={16} /></div>
                      <input
                        type="text"
                        placeholder={tr('Your Display Name', 'আপনার নাম')}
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
                      <input type="text" placeholder={tr('6-DIGIT CODE', '৬-অক্ষরের কোড')} value={securityCode} onChange={(e) => { setSecurityCode(e.target.value.toUpperCase()); setError(''); setClaimCandidate(null); setNameSuggestions([]); }} maxLength={6} className="w-full pl-10 pr-3.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-100 focus:border-slate-400 transition-all font-black text-center text-lg tracking-[0.3em] text-slate-800 outline-none uppercase placeholder:tracking-normal placeholder:font-medium placeholder:text-left text-xs" />
                    </div>

                    {nameSuggestions.length > 0 && (
                      <div className="bg-white border border-slate-200 rounded-xl p-2.5 space-y-1.5">
                        <p className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                          <Sparkles size={12} className="text-blue-500" /> {tr('Available names you can use:', 'ব্যবহারযোগ্য নাম:')}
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
                          {tr(
                            `An unlinked flatmate profile "${claimCandidate.name}" was added by the manager. Is this you?`,
                            `ম্যানেজার পূর্বে "${claimCandidate.name}" নামে একটি প্রোফাইল তৈরি করে রেখেছেন। এটি কি আপনি?`
                          )}
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={loading || !isUsernameValid}
                            onClick={(e) => handleJoin(e as any, claimCandidate.id)}
                            className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-[11px] cursor-pointer transition-all disabled:opacity-50"
                          >
                            {tr('Confirm & Claim Profile', 'নিশ্চিত করে প্রোফাইল নিন')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setClaimCandidate(null)}
                            className="px-3 py-2 bg-white border border-blue-200 text-slate-600 rounded-lg font-bold text-[11px] cursor-pointer hover:bg-slate-50"
                          >
                            {tr('Change Name', 'নাম পরিবর্তন')}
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
                        {loading ? <Loader2 className="animate-spin" size={16} /> : tr('Request Access', 'যুক্ত হওয়ার রিকোয়েস্ট দিন')}
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>

      {/* Bottom plain grey text Logout button matching @NURHASAN4421 onboarding position */}
      {onLogout && (
        <footer className="pb-[calc(env(safe-area-inset-bottom,0px)+12px)] pt-2 text-center shrink-0">
          <button
            type="button"
            onClick={() => setShowLogoutConfirm(true)}
            className="bg-transparent border-0 p-1 text-xs font-sf-bold text-[#8e8e8e] hover:text-[#141414] transition-colors cursor-pointer"
          >
            {tr('Logout', 'লগআউট')}
          </button>
        </footer>
      )}
    </div>

    {/* Logout Confirmation Popup */}
    {showLogoutConfirm && onLogout && (
      <div
        className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
        onClick={() => setShowLogoutConfirm(false)}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-xs rounded-[24px] bg-white border border-slate-200 p-6 shadow-2xl text-center space-y-4"
        >
          <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
            <LogOut size={19} />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-black text-[#141414]">
              {tr('Logout Account?', 'লগআউট করবেন?')}
            </h3>
            <p className="text-xs font-medium text-[#626262]">
              {tr('Are you sure you want to sign out of your account?', 'আপনি কি আপনার অ্যাকাউন্ট থেকে লগআউট করতে নিশ্চিত?')}
            </p>
          </div>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(false)}
              className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition-colors"
            >
              {tr('Cancel', 'বাতিল')}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowLogoutConfirm(false);
                onLogout();
              }}
              className="flex-1 py-2.5 rounded-xl bg-[#132a0a] hover:bg-[#1e4210] text-white font-bold text-xs cursor-pointer transition-colors"
            >
              {tr('Logout', 'লগআউট')}
            </button>
          </div>
        </div>
      </div>
    )}
  </div>
);
}