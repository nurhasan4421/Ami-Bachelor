import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ChevronLeft, Check, ShieldCheck, Globe } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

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

/** Custom animated vector scenes using strictly Nur, Hasan, Didar, Anas demo names */
function AnimatedVectorScene({ slideIndex }: { slideIndex: number }) {
  if (slideIndex === 0) {
    // Slide 1: Stacked Lime/Forest/Teal Hostel Wallet Cards + Orbiting ৳ Coins
    return (
      <div className="relative h-[220px] sm:h-[250px] w-full flex items-center justify-center select-none">
        <div className="absolute w-44 h-44 rounded-full bg-[#b4f000]/25 blur-2xl pointer-events-none" />

        {/* Back Card */}
        <motion.div
          initial={{ rotate: -14, y: 18, opacity: 0 }}
          animate={{ rotate: -10, y: 12, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 160, damping: 16 }}
          className="absolute w-[184px] sm:w-[205px] h-[112px] rounded-[20px] bg-gradient-to-br from-[#2d5a16] to-[#1b3a0d] shadow-lg translate-x-5 translate-y-4"
        />

        {/* Middle Card (Deep Forest) */}
        <motion.div
          initial={{ rotate: 10, y: 8, opacity: 0 }}
          animate={{ rotate: 6, y: 2, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 160, damping: 16, delay: 0.06 }}
          className="absolute w-[184px] sm:w-[205px] h-[112px] rounded-[20px] bg-[#132a0a] shadow-xl -translate-x-4 translate-y-1 flex flex-col justify-between p-3.5 text-white/90 border border-[#2a4d19]"
        >
          <div className="flex justify-between items-center">
            <span className="text-[9px] font-bold uppercase tracking-widest text-[#b4f000]">MESS FUND</span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#b4f000]" />
          </div>
          <p className="font-mono text-[10px] font-bold tracking-wider opacity-75">
            NUR • HASAN • DIDAR • ANAS
          </p>
        </motion.div>

        {/* Top Card (Volt Lime Hero Card) */}
        <motion.div
          initial={{ rotate: -6, y: -12, scale: 0.9, opacity: 0 }}
          animate={{ rotate: -7, y: [-6, -12, -6], scale: 1, opacity: 1 }}
          transition={{
            y: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' },
            scale: { type: 'spring', stiffness: 180, damping: 14, delay: 0.1 },
          }}
          className="relative w-[192px] sm:w-[214px] h-[118px] rounded-[20px] bg-gradient-to-br from-[#c6ff1a] to-[#a3e000] shadow-2xl border border-white/60 p-4 flex flex-col justify-between text-[#132a0a]"
        >
          <div className="flex items-center justify-between">
            <div className="w-7 h-5 rounded-[5px] bg-[#132a0a]/15 border border-[#132a0a]/20 flex items-center justify-center">
              <div className="w-3.5 h-2.5 border border-[#132a0a]/40 rounded-[2px]" />
            </div>
            <span className="text-[10px] font-black tracking-widest uppercase">NUR</span>
          </div>
          <div>
            <p className="text-[9px] font-bold uppercase opacity-70">Mess Balance</p>
            <p className="text-xl font-black tracking-tight">+৳12,500</p>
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
    // Slide 2: Live Daily Meals & Automatic Per-Meal Rate Vector (Nur, Hasan, Didar, Anas)
    return (
      <div className="relative h-[220px] sm:h-[250px] w-full flex items-center justify-center select-none">
        <div className="absolute w-44 h-44 rounded-full bg-[#b4f000]/20 blur-2xl pointer-events-none" />

        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 170, damping: 16 }}
          className="relative w-[228px] sm:w-[248px] rounded-[26px] bg-[#132a0a] text-white p-4 shadow-2xl border border-[#2a4d19]"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#b4f000]">LIVE MEAL RATE</span>
            <motion.span
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="px-2 py-0.5 rounded-full bg-[#b4f000] text-[#132a0a] text-[10px] font-black"
            >
              AUTO
            </motion.span>
          </div>

          <div className="flex items-end justify-between mb-3">
            <div>
              <p className="text-[10px] text-white/60">Per Meal</p>
              <p className="text-2xl font-black tracking-tight text-white">৳48.50</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-white/60">Members</p>
              <p className="text-xs font-black text-[#b4f000]">Nur • Hasan • Didar • Anas</p>
            </div>
          </div>

          {/* Animated Member Meal Bars */}
          <div className="grid grid-cols-4 gap-2 items-end h-14 pt-2 border-t border-white/10">
            {[
              { name: 'Nur', pct: 85, highlight: true },
              { name: 'Hasan', pct: 68, highlight: false },
              { name: 'Didar', pct: 92, highlight: true },
              { name: 'Anas', pct: 74, highlight: false },
            ].map((bar, idx) => (
              <div key={bar.name} className="flex flex-col items-center gap-1 h-full justify-end">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${bar.pct}%` }}
                  transition={{ duration: 0.7, delay: idx * 0.1, type: 'spring' }}
                  className={`w-full rounded-t-[6px] ${bar.highlight ? 'bg-[#b4f000]' : 'bg-white/25'}`}
                />
                <span className="text-[8px] font-bold text-white/75">{bar.name}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          animate={{ y: [0, -7, 0] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-1 right-6 sm:right-12 px-3 py-1.5 rounded-full bg-[#b4f000] text-[#132a0a] font-black text-[11px] shadow-lg border border-white flex items-center gap-1.5"
        >
          <span>🍱</span>
          <span>Didar + Anas = 6</span>
        </motion.div>
      </div>
    );
  }

  if (slideIndex === 2) {
    // Slide 3: Multi-Month Calculation (MMC) & Whole-Number PDF Statements
    return (
      <div className="relative h-[220px] sm:h-[250px] w-full flex items-center justify-center select-none">
        <div className="absolute w-44 h-44 rounded-full bg-[#b4f000]/25 blur-2xl pointer-events-none" />

        {/* Back Month Sheet */}
        <motion.div
          initial={{ x: -24, rotate: -6, opacity: 0 }}
          animate={{ x: -30, rotate: -6, opacity: 1 }}
          className="absolute w-[160px] h-[174px] rounded-[22px] bg-[#f4f6ee] border border-[#dce2cf] p-3 shadow-md"
        >
          <p className="text-[10px] font-black text-[#132a0a]/60">OCT 2026</p>
          <div className="mt-3 space-y-2">
            <div className="h-2 w-20 rounded-full bg-[#d8dfcb]" />
            <div className="h-2 w-14 rounded-full bg-[#d8dfcb]" />
          </div>
          <p className="mt-8 text-xs font-black text-[#132a0a]">Anas +৳450</p>
        </motion.div>

        {/* Front MMC Combined Sheet */}
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="relative z-10 w-[196px] rounded-[24px] bg-white border-2 border-[#132a0a] p-4 shadow-2xl translate-x-6"
        >
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 rounded-full bg-[#132a0a] text-[#b4f000] text-[9px] font-black">MMC</span>
            <span className="text-[10px] font-bold text-[#626262]">Oct – Dec</span>
          </div>
          <div className="mt-3 space-y-1.5 text-[11px] font-bold text-[#132a0a]">
            <div className="flex justify-between"><span>Nur</span><span className="text-emerald-700">+৳450</span></div>
            <div className="flex justify-between"><span>Hasan</span><span className="text-[#b45309]">-৳150</span></div>
            <div className="flex justify-between"><span>Didar</span><span className="text-emerald-700">+৳200</span></div>
          </div>
          <div className="mt-3 pt-2 border-t border-dashed border-[#cfd6c2] flex items-center justify-between">
            <span className="text-[10px] font-black text-[#626262]">NET</span>
            <span className="text-sm font-black px-2 py-0.5 rounded-full bg-[#b4f000] text-[#132a0a]">+৳500</span>
          </div>
        </motion.div>

        <motion.div
          animate={{ rotate: [3, -3, 3] }}
          transition={{ duration: 2.5, repeat: Infinity }}
          className="absolute -bottom-1 left-8 sm:left-14 px-3 py-1 rounded-full bg-[#132a0a] text-[#b4f000] text-[10px] font-black shadow-lg"
        >
          PDF Statement ✓
        </motion.div>
      </div>
    );
  }

  // Slide 4: Bazar Duty Rotation & Manager Approval Bell (Nur, Hasan, Didar, Anas)
  return (
    <div className="relative h-[220px] sm:h-[250px] w-full flex items-center justify-center select-none">
      <div className="absolute w-44 h-44 rounded-full bg-[#b4f000]/25 blur-2xl pointer-events-none" />

      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
        className="w-[176px] h-[176px] rounded-full border-2 border-dashed border-[#132a0a]/25 flex items-center justify-center relative"
      >
        <div className="w-3 h-3 rounded-full bg-[#b4f000] border-2 border-[#132a0a] absolute -top-1.5" />
        <div className="w-3 h-3 rounded-full bg-[#132a0a] absolute -bottom-1.5" />
      </motion.div>

      <motion.div
        animate={{ scale: [1, 1.03, 1] }}
        transition={{ duration: 2.8, repeat: Infinity }}
        className="absolute w-[206px] rounded-[24px] bg-[#132a0a] text-white p-4 shadow-2xl border border-[#2a4d19]"
      >
        <div className="flex items-center gap-2 mb-2.5">
          <div className="h-7 w-7 rounded-full bg-[#b4f000] text-[#132a0a] flex items-center justify-center font-black text-xs">
            <Check size={14} strokeWidth={3} />
          </div>
          <div>
            <p className="text-[9px] font-bold text-[#b4f000] uppercase">Today's Bazar</p>
            <p className="text-xs font-black">Nur → Next: Hasan</p>
          </div>
        </div>
        <div className="rounded-[12px] bg-white/10 p-2 flex items-center justify-between text-[10px]">
          <span className="text-white/85">Didar & Anas ৳850</span>
          <span className="px-2 py-0.5 rounded-full bg-[#b4f000] text-[#132a0a] font-black text-[9px]">Approved</span>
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
  // Step -1 = initial Logo + Language Picker screen (only shown first on auth entry); 0..3 = 4 onboarding slides
  const [step, setStep] = useState<number>(mode === 'auth' ? -1 : 0);

  const slides = [
    {
      headlineEn: 'EXPERIENCE SMART HOSTEL WALLET',
      headlineBn: 'স্মার্ট হোস্টেল হিসাব এক জায়গায়',
      descEn: 'Nur, Hasan, Didar & Anas track shared deposits, fixed bills, and live balances with whole-number clarity.',
      descBn: 'নূর, হাসান, দিদার ও আনাসের মতো সহজেই হোস্টেলের জমা, ফিক্সড বিল ও নিট ব্যালেন্স দেখুন।',
    },
    {
      headlineEn: 'INSTANT MEALS & PER-MEAL RATE',
      headlineBn: 'দৈনিক মিল ও সঠিক মিল রেট',
      descEn: 'Daily meals, guest counts, and automatic per-meal rate calculated accurately in real time.',
      descBn: 'প্রতিদিনের মিল, অতিথি মিল ও মিল প্রতি খরচ স্বয়ংক্রিয়ভাবে হিসাব হবে নিমিষেই।',
    },
    {
      headlineEn: 'MULTI-MONTH MMC & PDF REPORTS',
      headlineBn: 'মাল্টি-মাস MMC ও পিডিএফ রিপোর্ট',
      descEn: 'Combine settled or due balances across multiple months and download crisp PDFs anytime.',
      descBn: 'একাধিক মাসের জমা-বাকি একসাথে হিসাব করুন এবং সাথে সাথেই পিডিএফ ডাউনলোড করুন।',
    },
    {
      headlineEn: 'FAIR BAZAR DUTY & LIVE SYNC',
      headlineBn: 'বাজারের পালা ও তাৎক্ষণিক অনুমোদন',
      descEn: 'Auto daily/weekly bazar rotation, Telegram bot updates, and one-tap manager approval.',
      descBn: 'অটো বাজার রোস্টার, টেলিগ্রাম বট এবং এক ট্যাপে ম্যানেজারের অনুমোদন সুবিধা।',
    },
  ];

  const handleChooseLang = (chosen: 'en' | 'bn') => {
    setLang(chosen);
    setStep(0);
  };

  // ================= INTRO SCREEN: LOGO + LANGUAGE SELECT =================
  if (step === -1) {
    return (
      <div className="min-h-dvh w-full bg-white text-[#132a0a] flex flex-col justify-between p-5 overflow-x-clip">
        <div />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-[340px] mx-auto text-center space-y-6"
        >
          <div className="space-y-2">
            <img
              src="/logo.png"
              alt="Ami Bachelor"
              className="w-32 sm:w-36 h-auto mx-auto object-contain"
            />
            <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[#6d7c5e]">
              @NURHASAN4421
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f4f6ee] border border-[#e3e8d7] text-[10px] font-sf-bold text-[#3f5e24]">
              <Globe size={12} />
              <span>SELECT LANGUAGE • ভাষা নির্বাচন করুন</span>
            </div>
            <h1 className="font-sf-black text-xl text-[#132a0a] tracking-tight pt-1">
              {lang === 'bn' ? 'আমি ব্যাচেলরে স্বাগতম' : 'Welcome to Ami Bachelor'}
            </h1>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleChooseLang('en')}
              className="group rounded-[22px] bg-[#132a0a] hover:bg-[#1c3e10] text-white p-4 flex flex-col items-center justify-center gap-1.5 shadow-lg shadow-[#132a0a]/15 transition-all active:scale-97 cursor-pointer"
            >
              <span className="text-[10px] font-sf-bold uppercase tracking-widest text-[#b4f000]">
                EN
              </span>
              <span className="font-sf-black text-base">English</span>
              <span className="text-[10px] text-white/70 flex items-center gap-0.5">
                Continue <ArrowRight size={11} />
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleChooseLang('bn')}
              className="group rounded-[22px] bg-[#b4f000] hover:brightness-95 text-[#132a0a] p-4 flex flex-col items-center justify-center gap-1.5 shadow-md transition-all active:scale-97 cursor-pointer border border-[#9fd400]"
            >
              <span className="text-[10px] font-sf-bold uppercase tracking-widest text-[#234d11]">
                BN
              </span>
              <span className="font-sf-black text-base">বাংলা</span>
              <span className="text-[10px] text-[#234d11] font-sf-bold flex items-center gap-0.5">
                এগিয়ে যান <ArrowRight size={11} />
              </span>
            </button>
          </div>
        </motion.div>

        <footer className="pb-[calc(env(safe-area-inset-bottom,0px)+8px)] text-center text-[10px] font-sf-medium text-[#7b896f]">
          @NURHASAN4421 • Ami Bachelor
        </footer>
      </div>
    );
  }

  // ================= 4-SCREEN ANIMATED ONBOARDING SLIDES =================
  const current = slides[step];
  const isLast = step === slides.length - 1;

  const handleNext = () => {
    if (!isLast) {
      setStep((s) => s + 1);
    } else if (mode === 'tour') {
      onFinishTour?.();
    } else {
      onGoogleSignIn?.();
    }
  };

  const handleSkip = () => {
    if (mode === 'tour') {
      onFinishTour?.();
    } else {
      setStep(slides.length - 1);
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep((s) => s - 1);
    } else if (mode === 'auth') {
      setStep(-1);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-white text-[#132a0a] flex flex-col justify-between overflow-x-clip">
      {/* Clean Top Bar: Logo only on left, Skip on right (NO language or UI switcher on top!) */}
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-[calc(env(safe-area-inset-top,0px)+12px)] pb-2 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <img src="/logo.png" alt="Ami Bachelor" className="h-7 w-auto object-contain" />
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#132a0a]/55">
            AMI BACHELOR
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {(!isLast || mode === 'tour') && (
            <button
              type="button"
              onClick={handleSkip}
              className="px-3.5 py-1.5 rounded-full bg-[#f4f6ee] hover:bg-[#e6ecd8] text-[11px] font-sf-bold text-[#132a0a] transition-colors cursor-pointer"
            >
              {tr('Skip', 'স্কিপ')}
            </button>
          )}
        </div>
      </header>

      {/* Main Responsive Stage: Phone / Tablet centered, PC 2-column */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 py-3 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Left / Top: Animated Custom Vector Stage */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center">
            <div className="w-full max-w-[340px] sm:max-w-[380px] rounded-[32px] bg-gradient-to-b from-[#f7f9f1] to-white border border-[#e7ecdc] p-4 sm:p-6 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#b4f000]/45 text-[#132a0a] text-[10px] font-sf-bold">
                  <span>{tr(`Step ${n(step + 1)} of ${n(slides.length)}`, `ধাপ ${n(step + 1)} / ${n(slides.length)}`)}</span>
                </span>
                {(step > 0 || mode === 'auth') && (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex items-center gap-0.5 text-[11px] font-sf-bold text-[#3f5e24] hover:text-[#132a0a] cursor-pointer"
                  >
                    <ChevronLeft size={14} />
                    <span>{tr('Back', 'পিছনে')}</span>
                  </button>
                )}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.25 }}
                >
                  <AnimatedVectorScene slideIndex={step} />
                </motion.div>
              </AnimatePresence>

              {/* Progress Dots */}
              <div className="flex items-center justify-center gap-1.5 mt-2">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setStep(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === step
                        ? 'w-7 bg-[#132a0a]'
                        : 'w-2 bg-[#d6dec7] hover:bg-[#a6b58f]'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right / Bottom: Bold Fintech Headline + Action Pills */}
          <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left max-w-[360px] sm:max-w-[400px] mx-auto w-full">
            <AnimatePresence mode="wait">
              <motion.div
                key={`copy-${step}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.22 }}
                className="space-y-2.5 mb-6"
              >
                <h1 className="font-sf-black text-[26px] sm:text-[32px] lg:text-[36px] text-[#132a0a] tracking-tight leading-[1.06] uppercase">
                  {tr(current.headlineEn, current.headlineBn)}
                </h1>
                <p className="font-sf-medium text-xs sm:text-sm text-[#58684b] leading-relaxed">
                  {tr(current.descEn, current.descBn)}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Primary Pill CTA Stack */}
            <div className="w-full space-y-2.5">
              {!isLast ? (
                <>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="w-full h-[50px] rounded-full bg-[#132a0a] hover:bg-[#1c3d10] text-white font-sf-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#132a0a]/15 transition-all active:scale-98 cursor-pointer"
                  >
                    <span>{tr('Next', 'পরবর্তী')}</span>
                    <ArrowRight size={15} />
                  </button>

                  {mode === 'auth' && onGoogleSignIn && (
                    <button
                      type="button"
                      disabled={signingInDesktop}
                      onClick={onGoogleSignIn}
                      className="w-full h-[50px] rounded-full bg-[#b4f000] hover:bg-[#a6de00] disabled:opacity-60 text-[#132a0a] font-sf-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all active:scale-98 cursor-pointer"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                        <path fill="#132a0a" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#132a0a" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#132a0a" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                        <path fill="#132a0a" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                      </svg>
                      <span>
                        {signingInDesktop
                          ? tr('Waiting for browser sign-in...', 'ব্রাউজারে সাইন ইন করুন...')
                          : tr('Sign in with Google', 'Google দিয়ে সাইন ইন')}
                      </span>
                    </button>
                  )}
                </>
              ) : mode === 'tour' ? (
                <button
                  type="button"
                  onClick={onFinishTour}
                  className="w-full h-[50px] rounded-full bg-[#b4f000] hover:bg-[#a6de00] text-[#132a0a] font-sf-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-all active:scale-98 cursor-pointer"
                >
                  <ShieldCheck size={16} />
                  <span>{tr('Enter Workspace', 'অ্যাপে প্রবেশ করুন')}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={signingInDesktop}
                    onClick={onGoogleSignIn}
                    className="w-full h-[50px] rounded-full bg-[#132a0a] hover:bg-[#1c3d10] disabled:opacity-60 text-white font-sf-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#132a0a]/15 transition-all active:scale-98 cursor-pointer"
                  >
                    <span>{tr('Create Account', 'অ্যাকাউন্ট তৈরি করুন')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={signingInDesktop}
                    onClick={onGoogleSignIn}
                    className="w-full h-[50px] rounded-full bg-[#b4f000] hover:bg-[#a6de00] disabled:opacity-60 text-[#132a0a] font-sf-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all active:scale-98 cursor-pointer"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path fill="#132a0a" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#132a0a" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#132a0a" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#132a0a" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    <span>
                      {signingInDesktop
                        ? tr('Waiting for browser sign-in...', 'ব্রাউজারে সাইন ইন করুন...')
                        : tr('Sign in with Google', 'Google দিয়ে সাইন ইন করুন')}
                    </span>
                  </button>
                </>
              )}

              {/* Stay Signed In Mini Checkbox */}
              {mode === 'auth' && onChangeStaySignedIn && (
                <label className="pt-1 flex items-center justify-center lg:justify-start gap-2 cursor-pointer select-none">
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
      </main>

      <footer className="pb-[calc(env(safe-area-inset-bottom,0px)+12px)] pt-1 text-center text-[10px] font-sf-medium text-[#7b896f] shrink-0">
        @NURHASAN4421 • {tr('Ami Bachelor', 'আমি ব্যাচেলর')}
      </footer>
    </div>
  );
}
