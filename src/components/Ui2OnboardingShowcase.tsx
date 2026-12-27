import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowLeft, Check, ShieldCheck, ShoppingBag, ReceiptText, SkipForward } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { useUiTheme, getBrandLogoSrc } from '../lib/uiTheme';

interface Ui2OnboardingShowcaseProps {
  /** 'auth' when rendered for unauthenticated login; 'tour' when replayed by a signed-in user */
  mode?: 'auth' | 'tour';
  onGoogleSignIn?: () => void;
  signingInDesktop?: boolean;
  staySignedIn?: boolean;
  onChangeStaySignedIn?: (next: boolean) => void;
  /** Called when Skip / Finish is clicked in 'tour' mode */
  onFinishTour?: () => void;
}

/**
 * Custom bilingual animated vector scenes using strictly Nur, Anas & Didar demo names.
 * Rendered directly on crisp white canvas with no rounded box background.
 */
function AnimatedVectorScene({
  slideIndex,
  tr,
  n,
}: {
  slideIndex: number;
  tr: (en: string, bn: string) => string;
  n: (v: string | number | null | undefined) => string;
}) {
  if (slideIndex === 0) {
    // Slide 1: Live Meal Balance Card + Mess Wallet Cards + Orbiting ৳ Coins
    return (
      <div className="relative h-[225px] sm:h-[245px] w-full flex items-center justify-center select-none pointer-events-none">
        <div className="absolute w-44 h-44 rounded-full bg-[#b4f000]/25 blur-2xl" />

        {/* Back Card */}
        <motion.div
          initial={{ rotate: -14, y: 18, opacity: 0 }}
          animate={{ rotate: -10, y: 12, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 160, damping: 16 }}
          className="absolute w-[188px] sm:w-[210px] h-[112px] rounded-[20px] bg-gradient-to-br from-[#2d5a16] to-[#1b3a0d] shadow-lg translate-x-5 translate-y-4"
        />

        {/* Middle Card (Deep Forest) */}
        <motion.div
          initial={{ rotate: 10, y: 8, opacity: 0 }}
          animate={{ rotate: 6, y: 2, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 160, damping: 16, delay: 0.06 }}
          className="absolute w-[188px] sm:w-[210px] h-[112px] rounded-[20px] ui2-dot-forest shadow-xl -translate-x-4 translate-y-1 flex flex-col justify-between p-3.5 text-white/90 border border-[#2a4d19]"
        >
          <div className="flex justify-between items-center">
            <span className="text-[9px] font-bold uppercase tracking-widest text-[#b4f000]">
              {tr('MESS FUND', 'মেস ফান্ড')}
            </span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#b4f000]" />
          </div>
          <p className="text-[10px] font-bold tracking-wider opacity-85">
            {tr('NUR • ANAS • DIDAR', 'নূর • আনাস • দিদার')}
          </p>
        </motion.div>

        {/* Top Hero Card: Live Meal Balance */}
        <motion.div
          initial={{ rotate: -6, y: -12, scale: 0.9, opacity: 0 }}
          animate={{ rotate: -6, y: [-5, -12, -5], scale: 1, opacity: 1 }}
          transition={{
            y: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' },
            scale: { type: 'spring', stiffness: 180, damping: 14, delay: 0.1 },
          }}
          className="relative w-[198px] sm:w-[220px] h-[120px] rounded-[22px] ui2-dot-lime shadow-2xl border border-white/70 p-4 flex flex-col justify-between text-[#132a0a]"
        >
          <div className="flex items-center justify-between">
            <div className="w-7 h-5 rounded-[5px] bg-[#132a0a]/15 border border-[#132a0a]/20 flex items-center justify-center">
              <div className="w-3.5 h-2.5 border border-[#132a0a]/40 rounded-[2px]" />
            </div>
            <span className="text-[9px] font-black tracking-widest uppercase">
              {tr('LIVE', 'লাইভ')}
            </span>
          </div>
          <div>
            <p className="text-[9px] font-bold uppercase opacity-75">
              {tr('Live Meal Balance', 'লাইভ মিল ব্যালেন্স')}
            </p>
            <p className="text-xl font-black tracking-tight">+৳{n('12,500')}</p>
          </div>
        </motion.div>

        {/* Orbiting Taka Coins */}
        {[
          { x: -102, y: -72, delay: 0, size: 32, rot: -15 },
          { x: 105, y: -44, delay: 0.4, size: 28, rot: 18 },
          { x: 96, y: 62, delay: 0.8, size: 30, rot: -8 },
          { x: -105, y: 58, delay: 1.1, size: 24, rot: 12 },
        ].map((coin, i) => (
          <motion.div
            key={i}
            animate={{ y: [coin.y, coin.y - 8, coin.y], rotate: [coin.rot, coin.rot + 10, coin.rot] }}
            transition={{ duration: 2.8 + i * 0.4, repeat: Infinity, ease: 'easeInOut', delay: coin.delay }}
            style={{ width: coin.size, height: coin.size, x: coin.x }}
            className="absolute rounded-full bg-gradient-to-br from-[#c9ff29] to-[#8fc700] border-2 border-[#f4ffe0] shadow-md flex items-center justify-center text-[#132a0a] font-black text-xs"
          >
            ৳
          </motion.div>
        ))}
      </div>
    );
  }

  if (slideIndex === 1) {
    // Slide 2: Live Meals & Automatic Per-Meal Rate (Nur, Anas, Didar)
    return (
      <div className="relative h-[225px] sm:h-[245px] w-full flex items-center justify-center select-none pointer-events-none">
        <div className="absolute w-44 h-44 rounded-full bg-[#b4f000]/20 blur-2xl" />

        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.25 }}
          className="relative w-[240px] sm:w-[260px] rounded-[26px] ui2-dot-forest text-white p-4 shadow-2xl border border-[#2a4d19]"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#b4f000]">
              {tr('LIVE MEAL RATE', 'লাইভ মিল রেট')}
            </span>
            <motion.span
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="px-2 py-0.5 rounded-full bg-[#b4f000] text-[#132a0a] text-[10px] font-black"
            >
              {tr('AUTO', 'অটো')}
            </motion.span>
          </div>

          <div className="flex items-end justify-between mb-3">
            <div>
              <p className="text-[10px] text-white/65">{tr('Per Meal', 'মিল প্রতি')}</p>
              <p className="text-2xl font-black tracking-tight text-white">৳{n('48.50')}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-white/65">{tr('Total', 'মোট')}</p>
              <p className="text-xs font-black text-[#b4f000]">
                {n(78)} {tr('Meals', 'মিল')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 items-end h-14 pt-2 border-t border-white/10">
            {[
              { name: tr('Nur', 'নূর'), pct: 86, highlight: true },
              { name: tr('Anas', 'আনাস'), pct: 66, highlight: false },
              { name: tr('Didar', 'দিদার'), pct: 92, highlight: true },
            ].map((bar, idx) => (
              <div key={bar.name} className="flex flex-col items-center gap-1 h-full justify-end">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${bar.pct}%` }}
                  transition={{ duration: 0.55, delay: idx * 0.08, type: 'spring' }}
                  className={`w-full rounded-t-[6px] ${bar.highlight ? 'bg-[#b4f000]' : 'bg-white/25'}`}
                />
                <span className="text-[9px] font-bold text-white/85">{bar.name}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          animate={{ y: [0, -7, 0] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-1 right-5 sm:right-10 px-3 py-1.5 rounded-full bg-[#b4f000] text-[#132a0a] font-black text-[11px] shadow-lg border border-white flex items-center gap-1.5"
        >
          <span>🍱</span>
          <span>{tr('Didar +3 Meals', 'দিদার +৩ মিল')}</span>
        </motion.div>
      </div>
    );
  }

  if (slideIndex === 2) {
    // Slide 3: Individual Month Accounts (Members Debit / Credit) + Live Meal Balance Card
    return (
      <div className="relative h-[225px] sm:h-[245px] w-full flex items-center justify-center select-none pointer-events-none">
        <div className="absolute w-44 h-44 rounded-full bg-[#b4f000]/25 blur-2xl" />

        {/* Back Floating Live Meal Balance Card */}
        <motion.div
          initial={{ y: -12, x: -16, opacity: 0 }}
          animate={{ y: [-18, -22, -18], x: -18, opacity: 1 }}
          transition={{ y: { duration: 3, repeat: Infinity, ease: 'easeInOut' } }}
          className="absolute top-3 left-6 sm:left-10 z-20 rounded-[18px] bg-[#132a0a] text-white px-3.5 py-2.5 shadow-xl border border-[#2a4d19]"
        >
          <p className="text-[8px] font-bold uppercase tracking-wider text-[#b4f000]">
            {tr('Live Meal Balance', 'লাইভ মিল ব্যালেন্স')}
          </p>
          <p className="text-sm font-black mt-0.5">+৳{n('1,850')}</p>
        </motion.div>

        {/* Main Card: Individual Month Accounts (Nur, Anas, Didar Debit/Credit) */}
        <motion.div
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 6, opacity: 1 }}
          transition={{ duration: 0.25 }}
          className="relative z-10 w-[238px] sm:w-[258px] rounded-[24px] ui2-dot-light bg-white border border-[#dfe5d1] p-4 shadow-xl"
        >
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#132a0a]">
              {tr('Member Accounts', 'সদস্যদের হিসাব')}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#b4f000] text-[#132a0a] text-[9px] font-black">
              {tr('Nov', 'নভেম্বর')}
            </span>
          </div>

          <div className="space-y-2 text-[11px] font-bold">
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-[12px] bg-[#f5f6f2]">
              <span className="text-[#132a0a]">{tr('Nur', 'নূর')}</span>
              <span className="text-emerald-700 font-black">
                {tr('CR', 'জমা')} +৳{n(450)}
              </span>
            </div>
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-[12px] bg-red-50">
              <span className="text-[#132a0a]">{tr('Anas', 'আনাস')}</span>
              <span className="text-[#dc2626] ui-neg-text font-black">
                {tr('Due', 'বাকি')} -৳{n(150)}
              </span>
            </div>
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-[12px] bg-[#f5f6f2]">
              <span className="text-[#132a0a]">{tr('Didar', 'দিদার')}</span>
              <span className="text-emerald-700 font-black">
                {tr('CR', 'জমা')} +৳{n(200)}
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  // Slide 4: Two Cards Together on 1 Page -> Recent Expense Card + Today's Bazar Card
  return (
    <div className="relative h-[225px] sm:h-[245px] w-full flex flex-col items-center justify-center gap-2.5 select-none pointer-events-none px-2">
      <div className="absolute w-44 h-44 rounded-full bg-[#b4f000]/25 blur-2xl" />

      {/* Card 1: Recent Expense Card */}
      <motion.div
        initial={{ x: -16, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.25 }}
        className="relative z-10 w-[244px] sm:w-[264px] rounded-[20px] ui2-dot-light bg-white border border-[#dfe5d1] p-3.5 shadow-lg"
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <span className="h-6 w-6 rounded-full bg-[#132a0a] text-[#b4f000] flex items-center justify-center">
              <ReceiptText size={12} />
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#132a0a]">
              {tr('Recent Expense', 'সাম্প্রতিক খরচ')}
            </span>
          </div>
          <span className="text-[9px] font-bold text-[#607052]">{tr('Today', 'আজ')}</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <div className="min-w-0">
            <p className="font-bold text-[#132a0a] truncate">
              {tr('Rice & Fresh Fish', 'চাল ও তাজা মাছ')}
            </p>
            <p className="text-[10px] text-[#6d7c5e]">
              {tr('Paid by Anas', 'দিয়েছেন: আনাস')}
            </p>
          </div>
          <span className="font-black text-[#dc2626] ui-neg-text shrink-0">-৳{n(850)}</span>
        </div>
      </motion.div>

      {/* Card 2: Today's Bazar Duty Card */}
      <motion.div
        initial={{ x: 16, opacity: 0 }}
        animate={{ x: 0, y: [0, -3, 0], opacity: 1 }}
        transition={{
          x: { duration: 0.25, delay: 0.05 },
          y: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
        }}
        className="relative z-10 w-[244px] sm:w-[264px] rounded-[20px] ui2-dot-forest text-white p-3.5 shadow-xl border border-[#2a4d19]"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-7 w-7 rounded-full bg-[#b4f000] text-[#132a0a] flex items-center justify-center shrink-0">
              <ShoppingBag size={13} strokeWidth={2.4} />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase text-[#b4f000]">
                {tr("Today's Bazar", 'আজকের বাজার')}
              </p>
              <p className="text-xs font-black truncate">
                {tr('Nur • Next: Didar', 'নূর • এরপর: দিদার')}
              </p>
            </div>
          </div>
          <span className="h-6 w-6 rounded-full bg-white/10 text-[#b4f000] flex items-center justify-center shrink-0">
            <Check size={12} strokeWidth={3} />
          </span>
        </div>
      </motion.div>
    </div>
  );
}

export function Ui2OnboardingShowcase({
  mode = 'auth',
  onGoogleSignIn,
  signingInDesktop = false,
  staySignedIn = true,
  onChangeStaySignedIn,
  onFinishTour,
}: Ui2OnboardingShowcaseProps) {
  const { tr, n, lang, setLang } = useLanguage();
  const { uiVersion, isDark } = useUiTheme();
  // Step -1 = initial Logo + Welcome + compact vertical Language selector; 0..3 = 4 swipeable slides; 4 = final Logo + Google Sign-In screen
  const [step, setStep] = useState<number>(mode === 'auth' ? -1 : 0);
  const [swipeDir, setSwipeDir] = useState<1 | -1>(1);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  const slides = [
    {
      leadEn: 'Experience your ',
      accentEn: 'smart hostel ',
      tailEn: 'wallet.',
      leadBn: 'স্মার্ট ',
      accentBn: 'হোস্টেল হিসাব ',
      tailBn: 'এক জায়গায়।',
      descEn: 'Nur, Anas & Didar track shared deposits, fixed bills, and live meal balances effortlessly.',
      descBn: 'নূর, আনাস ও দিদার মিলে সহজেই হোস্টেলের জমা, ফিক্সড বিল ও লাইভ মিল ব্যালেন্স দেখুন।',
    },
    {
      leadEn: 'Instant ',
      accentEn: 'meals & rate ',
      tailEn: 'calculated live.',
      leadBn: 'দৈনিক মিল ও ',
      accentBn: 'সঠিক মিল রেট ',
      tailBn: 'তাৎক্ষণিক হিসাব।',
      descEn: 'Daily meals, guest counts, and automatic per-meal rate calculated accurately in real time.',
      descBn: 'প্রতিদিনের মিল, অতিথি মিল ও মিল প্রতি খরচ স্বয়ংক্রিয়ভাবে হিসাব হবে নিমিষেই।',
    },
    {
      leadEn: 'Member accounts & ',
      accentEn: 'live meal balance ',
      tailEn: 'always clear.',
      leadBn: 'সদস্যদের হিসাব ও ',
      accentBn: 'লাইভ মিল ব্যালেন্স ',
      tailBn: 'সম্পূর্ণ স্বচ্ছ।',
      descEn: 'Clear credited and debited balances for every flatmate so everyone sees exact dues anytime.',
      descBn: 'প্রতিটি সদস্যের জমা ও বাকি আলাদাভাবে দেখুন পরিষ্কার রঙ ও পূর্ণসংখ্যায়।',
    },
    {
      leadEn: 'Recent ',
      accentEn: "expense & today's bazar ",
      tailEn: 'synced together.',
      leadBn: 'সাম্প্রতিক খরচ ও ',
      accentBn: 'আজকের বাজার ',
      tailBn: 'সবসময় একসাথে।',
      descEn: "Track grocery items, rotating bazar turns for Nur, Anas & Didar, and live approvals together.",
      descBn: 'নূর, আনাস ও দিদারের বাজারের পালা এবং প্রতিদিনের বাজার খরচ একসাথে পরিচালনা করুন।',
    },
  ];

  const handleChooseLang = (chosen: 'en' | 'bn') => {
    setLang(chosen);
    setSwipeDir(1);
    setStep(0);
  };

  // ================= INTRO SCREEN: LOGO + WELCOME + COLUMN LANGUAGE PILLS (lifted closer toward middle, @NURHASAN4421 subtle at bottom) =================
  if (step === -1) {
    return (
      <div className="min-h-dvh w-full bg-white text-[#132a0a] flex flex-col justify-between px-5 pt-5 overflow-x-clip">
        <div className="flex-1 flex flex-col items-center justify-end pb-[19dvh] sm:pb-[23dvh]">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-[280px] sm:max-w-[300px] mx-auto text-center space-y-4"
          >
            <img
              src={getBrandLogoSrc(uiVersion, isDark)}
              alt="Ami Bachelor"
              className="w-40 sm:w-44 h-auto mx-auto object-contain dark-logo-emblem"
            />

            <h1 className="font-sf-black text-2xl text-[#132a0a] tracking-tight">
              Welcome
            </h1>

            {/* Column language buttons (58px height): English -> and বাংলা -> */}
            <div className="flex flex-col gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleChooseLang('en')}
                className="w-full h-[58px] px-5 rounded-full bg-[#132a0a] hover:bg-[#1c3e10] text-white font-sf-bold text-sm flex items-center justify-between shadow-md shadow-[#132a0a]/10 transition-all active:scale-98 cursor-pointer"
              >
                <span>English</span>
                <ArrowRight size={17} className="text-[#b4f000]" />
              </button>

              <button
                type="button"
                onClick={() => handleChooseLang('bn')}
                className="w-full h-[58px] px-5 rounded-full bg-[#b4f000] hover:brightness-95 text-[#132a0a] font-sf-black text-sm flex items-center justify-between border border-[#9fd400] transition-all active:scale-98 cursor-pointer"
              >
                <span>বাংলা</span>
                <ArrowRight size={17} className="text-[#132a0a]" />
              </button>
            </div>
          </motion.div>
        </div>

        <footer className="pb-[calc(env(safe-area-inset-bottom,0px)+10px)] pt-2 text-center text-[10px] font-sf-bold uppercase tracking-[0.26em] text-[#7b896f]/55 opacity-55 shrink-0">
          @NURHASAN4421
        </footer>
      </div>
    );
  }

  const googleSvg = (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
    </svg>
  );

  // Pure swipe detection anywhere on main content (animation OR text OR final Google Sign-In screen)
  const handleSwipeStart = (clientX: number, clientY: number) => {
    pointerStartRef.current = { x: clientX, y: clientY };
  };

  // ================= FINAL SIGN-IN SCREEN (Matches Language/Welcome placement: Logo + Google Sign In; swipe back returns to slides) =================
  if (mode === 'auth' && step === slides.length) {
    const handleFinalSwipeEnd = (clientX: number, clientY: number) => {
      if (!pointerStartRef.current) return;
      const dx = clientX - pointerStartRef.current.x;
      const dy = clientY - pointerStartRef.current.y;
      pointerStartRef.current = null;
      if (Math.abs(dx) < 38 || Math.abs(dx) < Math.abs(dy)) return;
      if (dx > 38) {
        setSwipeDir(-1);
        setStep(slides.length - 1);
      }
    };

    return (
      <div
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) handleSwipeStart(t.clientX, t.clientY);
        }}
        onTouchEnd={(e) => {
          const t = e.changedTouches[0];
          if (t) handleFinalSwipeEnd(t.clientX, t.clientY);
        }}
        onMouseDown={(e) => handleSwipeStart(e.clientX, e.clientY)}
        onMouseUp={(e) => handleFinalSwipeEnd(e.clientX, e.clientY)}
        className="min-h-dvh w-full bg-white text-[#132a0a] flex flex-col justify-between px-5 pt-[calc(env(safe-area-inset-top,0px)+14px)] overflow-x-clip select-none touch-pan-y"
        data-ui2-final-auth="true"
      >
        <div className="flex items-center justify-start max-w-5xl w-full mx-auto">
          <button
            type="button"
            onClick={() => {
              setSwipeDir(-1);
              setStep(slides.length - 1);
            }}
            aria-label={tr('Back', 'পিছনে')}
            className="p-2 -ml-2 bg-transparent border-0 text-[#58684b] hover:text-[#132a0a] opacity-65 hover:opacity-100 transition-all cursor-pointer"
          >
            <ArrowLeft size={20} strokeWidth={2.2} />
          </button>
        </div>

        <div className="flex-1 flex flex-col items-center justify-end pb-[19dvh] sm:pb-[23dvh]">
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="w-full max-w-[280px] sm:max-w-[300px] mx-auto text-center space-y-5"
          >
            <img
              src={getBrandLogoSrc(uiVersion, isDark)}
              alt="Ami Bachelor"
              className="w-40 sm:w-44 h-auto mx-auto object-contain dark-logo-emblem pointer-events-none"
            />

            <div className="space-y-3 pt-1">
              <button
                type="button"
                disabled={signingInDesktop}
                onClick={onGoogleSignIn}
                className="w-full h-[58px] px-5 rounded-full bg-[#132a0a] hover:bg-[#1c3e10] disabled:opacity-60 text-white font-sf-bold text-sm flex items-center justify-center gap-2.5 shadow-md shadow-[#132a0a]/15 transition-all active:scale-98 cursor-pointer"
              >
                {googleSvg}
                <span className="truncate whitespace-nowrap">
                  {signingInDesktop
                    ? tr('Signing in...', 'সাইন ইন...')
                    : tr('Google Sign In', 'Google সাইন ইন')}
                </span>
              </button>

              {onChangeStaySignedIn && (
                <label className="inline-flex items-center justify-center gap-2 cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={staySignedIn}
                    onChange={(e) => onChangeStaySignedIn(e.target.checked)}
                    className="w-3.5 h-3.5 rounded-[4px] accent-[#132a0a] cursor-pointer"
                  />
                  <span className="text-[11px] font-sf-medium text-[#58684b]">
                    {tr('Stay signed in', 'সাইন ইন অবস্থায় থাকুন')}
                  </span>
                </label>
              )}
            </div>
          </motion.div>
        </div>

        <footer className="pb-[calc(env(safe-area-inset-bottom,0px)+10px)] pt-2 text-center text-[10px] font-sf-bold uppercase tracking-[0.26em] text-[#7b896f]/55 opacity-55 shrink-0">
          @NURHASAN4421
        </footer>
      </div>
    );
  }

  // ================= 4-SCREEN SWIPEABLE ANIMATED ONBOARDING (FIXED CHROME, ONLY VISUAL & TEXT SWIPE) =================
  const current = slides[step] || slides[slides.length - 1];
  const isLast = step === slides.length - 1;

  const handleNext = () => {
    if (!isLast) {
      setSwipeDir(1);
      setStep((s) => s + 1);
    } else if (mode === 'auth') {
      setSwipeDir(1);
      setStep(slides.length);
    }
  };

  const handleBack = () => {
    setSwipeDir(-1);
    if (step > 0) {
      setStep((s) => s - 1);
    } else if (mode === 'auth') {
      setStep(-1);
    }
  };

  const handleSkip = () => {
    if (mode === 'tour') {
      onFinishTour?.();
    } else {
      setSwipeDir(1);
      setStep(slides.length);
    }
  };

  const handleSwipeEnd = (clientX: number, clientY: number) => {
    if (!pointerStartRef.current) return;
    const dx = clientX - pointerStartRef.current.x;
    const dy = clientY - pointerStartRef.current.y;
    pointerStartRef.current = null;

    if (Math.abs(dx) < 38 || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < -38) {
      if (!isLast || mode === 'auth') handleNext();
    } else if (dx > 38) {
      handleBack();
    }
  };

  return (
    <div className="min-h-dvh w-full bg-white text-[#132a0a] flex flex-col justify-between overflow-x-clip">
      {/* Main Content: Stationary layout grid; ONLY vector scene & headline/subtitle text transition on swipe */}
      <main
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) handleSwipeStart(t.clientX, t.clientY);
        }}
        onTouchEnd={(e) => {
          const t = e.changedTouches[0];
          if (t) handleSwipeEnd(t.clientX, t.clientY);
        }}
        onMouseDown={(e) => handleSwipeStart(e.clientX, e.clientY)}
        onMouseUp={(e) => handleSwipeEnd(e.clientX, e.clientY)}
        className="flex-1 w-full max-w-5xl mx-auto px-6 sm:px-8 pt-[calc(env(safe-area-inset-top,0px)+14px)] pb-3 flex flex-col justify-between lg:justify-center touch-pan-y select-none"
      >
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-12 items-center flex-1 lg:flex-initial">
          {/* Top Open Vector Visual Stage */}
          <div className="lg:col-span-6 flex items-center justify-center py-2 sm:py-4 overflow-hidden">
            <div className="w-full max-w-[340px] sm:max-w-[380px]">
              <AnimatePresence mode="wait" custom={swipeDir}>
                <motion.div
                  key={`${lang}-${step}`}
                  initial={{ opacity: 0, x: swipeDir * 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: swipeDir * -28 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                >
                  <AnimatedVectorScene slideIndex={step} tr={tr} n={n} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Lower Editorial Column: Stationary Logo + Swiping Copy + Fixed Pagination Dots + Fixed Bottom Action Row */}
          <div className="lg:col-span-6 flex flex-col items-start text-left max-w-[420px] mx-auto lg:mx-0 w-full pb-1">
            {/* Fixed Left-Aligned Brand Logo (grown +X,+Y keeping bottom-left anchored) */}
            <div className="mb-3.5 flex items-end justify-start">
              <img
                src={getBrandLogoSrc(uiVersion, isDark)}
                alt="Ami Bachelor"
                className="h-[50px] sm:h-[56px] w-auto object-contain object-left-bottom origin-bottom-left pointer-events-none dark-logo-emblem"
              />
            </div>

            {/* Smoothly Swiping Headline & Subtitle Text (fixed min-height prevents vertical bounce) */}
            <div className="w-full min-h-[124px] sm:min-h-[136px] mb-3 overflow-hidden">
              <AnimatePresence mode="wait" custom={swipeDir}>
                <motion.div
                  key={`copy-${lang}-${step}`}
                  initial={{ opacity: 0, x: swipeDir * 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: swipeDir * -24 }}
                  transition={{ duration: 0.19, ease: 'easeOut' }}
                  className="space-y-2 w-full"
                >
                  <h1 className="font-sf-black text-[26px] sm:text-[32px] lg:text-[34px] text-[#132a0a] tracking-tight leading-[1.08]">
                    {tr(current.leadEn, current.leadBn)}
                    <span className="text-[#4f8a00]">
                      {tr(current.accentEn, current.accentBn)}
                    </span>
                    {tr(current.tailEn, current.tailBn)}
                  </h1>
                  <p className="font-sf-medium text-[13px] sm:text-sm text-[#58684b] leading-relaxed max-w-[36ch]">
                    {tr(current.descEn, current.descBn)}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Stationary Left-Aligned Pagination Dots */}
            <div className="flex items-center justify-start gap-1.5 mb-5" data-ui2-dots="true">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSwipeDir(idx >= step ? 1 : -1);
                    setStep(idx);
                  }}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === step
                      ? 'w-5 bg-[#4f8a00]'
                      : 'w-1.5 bg-[#d6dec7] hover:bg-[#a6b58f]'
                  }`}
                />
              ))}
            </div>

            {/* Stationary Bottom Action Bar: Left = Skip Icon (no background) / Back Icon; Right = Compact ~40% Next or Google Sign-In Pill */}
            <div className="w-full space-y-2">
              <div className="w-full flex items-center justify-between gap-3">
                {!isLast ? (
                  <button
                    type="button"
                    onClick={handleSkip}
                    aria-label={tr('Skip', 'স্কিপ')}
                    title={tr('Skip', 'স্কিপ')}
                    className="p-2 -ml-2 bg-transparent border-0 text-[#58684b] hover:text-[#132a0a] transition-colors cursor-pointer shrink-0"
                  >
                    <SkipForward size={20} strokeWidth={2.2} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleBack}
                    aria-label={tr('Back', 'পিছনে')}
                    title={tr('Back', 'পিছনে')}
                    className="p-2 -ml-2 bg-transparent border-0 text-[#58684b] hover:text-[#132a0a] transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft size={20} strokeWidth={2.2} />
                  </button>
                )}

                {!isLast ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="ui-grad-btn ml-auto w-[40%] min-w-[126px] max-w-[164px] h-[46px] px-4 rounded-full bg-gradient-to-r from-[#c8ff24] via-[#a3e000] to-[#74ad00] hover:brightness-97 text-[#132a0a] font-sf-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-[#a3e000]/25 transition-all active:scale-98 cursor-pointer shrink-0"
                  >
                    <span>{tr('Next', 'পরবর্তী')}</span>
                    <ArrowRight size={14} />
                  </button>
                ) : mode === 'tour' ? (
                  <button
                    type="button"
                    onClick={onFinishTour}
                    className="ui-grad-btn ml-auto w-[42%] min-w-[136px] max-w-[172px] h-[46px] px-4 rounded-full bg-gradient-to-r from-[#c8ff24] via-[#a3e000] to-[#74ad00] hover:brightness-97 text-[#132a0a] font-sf-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-[#a3e000]/25 transition-all active:scale-98 cursor-pointer shrink-0"
                  >
                    <ShieldCheck size={14} />
                    <span className="truncate">{tr('Enter App', 'প্রবেশ করুন')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={signingInDesktop}
                    onClick={onGoogleSignIn}
                    className="ml-auto w-[44%] min-w-[144px] max-w-[180px] h-[46px] px-3.5 rounded-full bg-[#132a0a] hover:bg-[#1c3d10] disabled:opacity-60 text-white font-sf-bold text-[11px] flex items-center justify-center gap-2 shadow-md shadow-[#132a0a]/20 transition-all active:scale-98 cursor-pointer shrink-0"
                  >
                    {googleSvg}
                    <span className="truncate whitespace-nowrap">
                      {signingInDesktop
                        ? tr('Signing in...', 'সাইন ইন...')
                        : tr('Google Sign In', 'Google সাইন ইন')}
                    </span>
                  </button>
                )}
              </div>

              {/* Reserved subtle height so Slide 3 -> Slide 4 never shifts buttons */}
              <div className="min-h-[22px] flex items-center justify-end">
                {isLast && mode === 'auth' && onChangeStaySignedIn && (
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={staySignedIn}
                      onChange={(e) => onChangeStaySignedIn(e.target.checked)}
                      className="w-3.5 h-3.5 rounded-[4px] accent-[#132a0a] cursor-pointer"
                    />
                    <span className="text-[11px] font-sf-medium text-[#58684b]">
                      {tr('Stay signed in', 'সাইন ইন অবস্থায় থাকুন')}
                    </span>
                  </label>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="pb-[calc(env(safe-area-inset-bottom,0px)+10px)] pt-1 text-center text-[10px] font-sf-bold uppercase tracking-[0.26em] text-[#7b896f]/55 opacity-55 shrink-0">
        @NURHASAN4421
      </footer>
    </div>
  );
}
