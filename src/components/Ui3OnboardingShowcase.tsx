import React, { useState } from 'react';
import { motion, AnimatePresence, type PanInfo } from 'framer-motion';
import { ArrowRight, ArrowLeft, ArrowUpRight, ShieldCheck, ShoppingBag, ReceiptText } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

interface Ui3OnboardingShowcaseProps {
  mode?: 'auth' | 'tour';
  onGoogleSignIn?: () => void;
  signingInDesktop?: boolean;
  staySignedIn?: boolean;
  onChangeStaySignedIn?: (next: boolean) => void;
  onFinishTour?: () => void;
}

/**
 * Tally°-inspired Dot-Matrix 0% / Live Balance glyph + Bento Vector Scenes
 * Strictly using Nur, Anas & Didar demo names in both English & Bangla.
 */
function TallyVectorScene({
  slideIndex,
  tr,
  n,
}: {
  slideIndex: number;
  tr: (en: string, bn: string) => string;
  n: (v: string | number | null | undefined) => string;
}) {
  if (slideIndex === 0) {
    // Slide 1: Tally° Screen 1-inspired Dot-Matrix Hero Card ("0%" Confusion -> Live Mess Balance)
    const zeroMatrix = [
      [0, 1, 1, 1, 0],
      [1, 1, 0, 1, 1],
      [1, 1, 0, 1, 1],
      [1, 1, 0, 1, 1],
      [1, 1, 0, 1, 1],
      [0, 1, 1, 1, 0],
    ];
    const pctMatrix = [
      [1, 1, 0, 0, 1],
      [1, 1, 0, 1, 0],
      [0, 0, 1, 0, 0],
      [0, 1, 0, 0, 0],
      [1, 0, 0, 1, 1],
      [0, 0, 0, 1, 1],
    ];

    return (
      <div className="relative w-full max-w-[300px] sm:max-w-[320px] mx-auto select-none pointer-events-none">
        <motion.div
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 170, damping: 18 }}
          className="rounded-[26px] bg-[#FAF9F7] ui3-dot-grid-light border border-black/5 shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-4 flex flex-col justify-between min-h-[210px]"
        >
          {/* Top Chip + Time */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-black/5 text-[9px] font-bold tracking-wider uppercase text-[#111111] shadow-2xs">
              <span className="h-1.5 w-1.5 rounded-full bg-[#EA4C2B] animate-pulse" />
              <span>{tr('ZERO-ERROR LEDGER', 'নির্ভুল মেস হিসাব')}</span>
            </span>
            <span className="font-mono text-[10px] font-semibold text-[#7C7C78]">
              +৳{n('12,500')}
            </span>
          </div>

          {/* Centerpiece Dot-Matrix 0% */}
          <div className="my-4 flex items-center justify-center gap-4">
            <div className="grid grid-cols-5 gap-1">
              {zeroMatrix.flat().map((on, idx) => (
                <span
                  key={`z-${idx}`}
                  className={`h-2 w-2 rounded-full ${on ? 'bg-[#111111]' : 'bg-transparent'}`}
                />
              ))}
            </div>
            <div className="grid grid-cols-5 gap-1">
              {pctMatrix.flat().map((on, idx) => (
                <span
                  key={`p-${idx}`}
                  className={`h-2 w-2 rounded-full ${on ? 'bg-[#EA4C2B]' : 'bg-transparent'}`}
                />
              ))}
            </div>
          </div>

          {/* Bottom Row */}
          <div className="flex items-end justify-between gap-2 pt-2 border-t border-black/5">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#111111] leading-snug truncate">
                {tr('Shared balance, zero guesswork.', 'হোস্টেলের খরচ ও ব্যালেন্স পরিষ্কার সবসময়।')}
              </p>
              <p className="font-mono text-[9.5px] text-[#7C7C78] mt-0.5">
                {tr('Nur · Anas · Didar · live', 'নূর · আনাস · দিদার · লাইভ')}
              </p>
            </div>
            <span className="h-8 w-8 rounded-full bg-[#111111] text-white flex items-center justify-center shrink-0">
              <ArrowUpRight size={14} />
            </span>
          </div>
        </motion.div>
      </div>
    );
  }

  if (slideIndex === 1) {
    // Slide 2: Tally° Screen 3-inspired Weekly Dot-Matrix Chart Card (Peak day in #EA4C2B + Floating Dark Tooltip)
    const cols = [
      { day: tr('Mon', 'সোম'), rows: 4, peak: false },
      { day: tr('Tue', 'মঙ্গল'), rows: 5, peak: false },
      { day: tr('Wed', 'বুধ'), rows: 7, peak: true },
      { day: tr('Thu', 'বৃহঃ'), rows: 4, peak: false },
      { day: tr('Fri', 'শুক্র'), rows: 6, peak: false },
      { day: tr('Sat', 'শনি'), rows: 3, peak: false },
      { day: tr('Sun', 'রবি'), rows: 5, peak: false },
    ];

    return (
      <div className="relative w-full max-w-[300px] sm:max-w-[320px] mx-auto select-none pointer-events-none">
        <motion.div
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 170, damping: 18 }}
          className="rounded-[26px] bg-[#FAF9F7] border border-black/5 shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-4 flex flex-col justify-between min-h-[210px]"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7C7C78]">
                {tr('PER MEAL RATE', 'মিল প্রতি খরচ')}
              </p>
              <p className="text-xl font-black tracking-tight text-[#111111]">
                ৳{n(48)}<span className="text-[#9B9B97]">.{n('50')}</span>
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#141414] text-white font-mono text-[10px] font-bold">
              {n(78)} {tr('Meals', 'মিল')}
            </span>
          </div>

          {/* Dot-Matrix Weekly Columns */}
          <div className="relative mt-4 mb-2 flex items-end justify-between gap-2 h-[88px] px-1">
            {cols.map((col, ci) => (
              <div key={col.day} className="flex flex-col items-center gap-1.5 relative">
                {col.peak && (
                  <motion.span
                    animate={{ y: [0, -3, 0] }}
                    transition={{ duration: 2.4, repeat: Infinity }}
                    className="absolute -top-6 whitespace-nowrap px-2 py-0.5 rounded-full bg-[#141414] text-white font-mono text-[8.5px] font-bold shadow-md"
                  >
                    ৳{n(274)}
                  </motion.span>
                )}
                <div className="flex flex-col-reverse gap-[3px]">
                  {Array.from({ length: 7 }).map((_, ri) => {
                    const active = ri < col.rows;
                    return (
                      <motion.div
                        key={ri}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: ci * 0.04 + ri * 0.02 }}
                        className="flex gap-[2.5px]"
                      >
                        <span
                          className={`h-[4.5px] w-[4.5px] rounded-full ${
                            !active
                              ? 'bg-[#E5E5E1]'
                              : col.peak
                              ? 'bg-[#EA4C2B]'
                              : 'bg-[#141414]'
                          }`}
                        />
                        <span
                          className={`h-[4.5px] w-[4.5px] rounded-full ${
                            !active
                              ? 'bg-[#E5E5E1]'
                              : col.peak
                              ? 'bg-[#EA4C2B]'
                              : 'bg-[#141414]'
                          }`}
                        />
                      </motion.div>
                    );
                  })}
                </div>
                <span className={`text-[9px] font-semibold ${col.peak ? 'text-[#EA4C2B]' : 'text-[#7C7C78]'}`}>
                  {col.day}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-black/5 text-[9.5px] font-mono text-[#7C7C78]">
            <span>{tr('Nur · Anas · Didar', 'নূর · আনাস · দিদার')}</span>
            <span>{tr('Auto daily sheet', 'অটো দৈনিক শিট')}</span>
          </div>
        </motion.div>
      </div>
    );
  }

  if (slideIndex === 2) {
    // Slide 3: Tally° Bento Pair -> Radial Tick Dial (Live Meal Balance) + Member Debit/Credit Accounts
    const totalTicks = 24;
    const filledTicks = 16;

    return (
      <div className="relative w-full max-w-[310px] sm:max-w-[330px] mx-auto select-none pointer-events-none">
        <div className="grid grid-cols-12 gap-2.5 items-stretch">
          {/* Left Bento: Radial Tick-Mark Meal Balance Dial */}
          <motion.div
            initial={{ x: -12, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="col-span-5 rounded-[22px] bg-[#FAF9F7] border border-black/5 shadow-[0_8px_24px_rgba(0,0,0,0.04)] p-3 flex flex-col items-center justify-between"
          >
            <span className="text-[9px] font-bold uppercase tracking-wider text-[#7C7C78]">
              {tr('Meal Fund', 'মিল ফান্ড')}
            </span>

            <div className="relative w-[78px] h-[78px] flex items-center justify-center my-1">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                {Array.from({ length: totalTicks }).map((_, idx) => {
                  const angle = (idx / totalTicks) * 360 - 90;
                  const rad = (angle * Math.PI) / 180;
                  const x1 = 50 + Math.cos(rad) * 36;
                  const y1 = 50 + Math.sin(rad) * 36;
                  const x2 = 50 + Math.cos(rad) * 45;
                  const y2 = 50 + Math.sin(rad) * 45;
                  const isFilled = idx < filledTicks;
                  const isNeedle = idx === filledTicks - 1;
                  return (
                    <line
                      key={idx}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={isNeedle ? '#EA4C2B' : isFilled ? '#111111' : '#D6D6D2'}
                      strokeWidth={isNeedle ? 3.5 : 2.2}
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>
              <div className="absolute h-8 w-8 rounded-full bg-[#111111] flex items-center justify-center text-[#EA4C2B] font-black text-xs">
                ৳
              </div>
            </div>

            <div className="text-center">
              <p className="font-mono text-xs font-black text-[#111111]">+৳{n('1,850')}</p>
              <p className="text-[8.5px] text-[#7C7C78]">{tr('Live Balance', 'লাইভ ব্যালেন্স')}</p>
            </div>
          </motion.div>

          {/* Right Bento: Individual Month Accounts (Nur, Anas, Didar Debit/Credit) */}
          <motion.div
            initial={{ x: 12, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="col-span-7 rounded-[22px] bg-[#FAF9F7] border border-black/5 shadow-[0_8px_24px_rgba(0,0,0,0.04)] p-3 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-[#111111]">
                {tr('Member Accounts', 'সদস্যদের হিসাব')}
              </span>
              <span className="h-2 w-2 rounded-full bg-[#EA4C2B]" />
            </div>

            <div className="space-y-1.5 text-[10.5px] font-bold">
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-[12px] bg-[#F2F2EE]">
                <span className="text-[#111111]">{tr('Nur', 'নূর')}</span>
                <span className="font-mono text-emerald-700">+৳{n(450)}</span>
              </div>
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-[12px] bg-red-50">
                <span className="text-[#111111]">{tr('Anas', 'আনাস')}</span>
                <span className="font-mono text-[#DC2626] ui-neg-text">-৳{n(150)}</span>
              </div>
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-[12px] bg-[#F2F2EE]">
                <span className="text-[#111111]">{tr('Didar', 'দিদার')}</span>
                <span className="font-mono text-emerald-700">+৳{n(200)}</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  // Slide 4: Two Paired Cards on 1 Page -> Dark Obsidian Today's Bazar + Light Recent Expense
  return (
    <div className="relative w-full max-w-[300px] sm:max-w-[320px] mx-auto space-y-2.5 select-none pointer-events-none">
      {/* Dark Obsidian Card: Today's Bazar (italic heading + #EA4C2B progress bar honoring Tally Top Categories) */}
      <motion.div
        initial={{ y: -8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="rounded-[24px] bg-[#111111] ui3-dot-grid-dark text-white p-4 shadow-xl border border-white/10"
      >
        <div className="flex items-center justify-between mb-2.5">
          <span className="italic font-bold text-xs tracking-tight text-white">
            {tr("Today's Bazar", 'আজকের বাজার')}
          </span>
          <span className="h-6 w-6 rounded-full bg-[#EA4C2B] text-white flex items-center justify-center">
            <ShoppingBag size={12} />
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px] font-semibold mb-2">
          <span className="text-white">{tr('Nur', 'নূর')}</span>
          <span className="font-mono text-[10px] text-[#8A8A86]">
            {tr('Next: Didar', 'এরপর: দিদার')}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
          <div className="h-full w-2/3 rounded-full bg-[#EA4C2B]" />
        </div>
      </motion.div>

      {/* Light Elevated Card: Recent Expense */}
      <motion.div
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.08 }}
        className="rounded-[22px] bg-[#FAF9F7] border border-black/5 shadow-[0_8px_24px_rgba(0,0,0,0.04)] p-3.5 flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-9 w-9 rounded-[12px] bg-[#111111] text-white flex items-center justify-center shrink-0">
            <ReceiptText size={15} />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#111111] truncate">
              {tr('Recent Expense', 'সাম্প্রতিক খরচ')}
            </p>
            <p className="text-[10px] text-[#7C7C78] truncate">
              {tr('Rice & Fish · Anas', 'চাল ও মাছ · আনাস')}
            </p>
          </div>
        </div>
        <span className="font-mono text-xs font-black text-[#DC2626] ui-neg-text shrink-0">
          -৳{n(850)}
        </span>
      </motion.div>
    </div>
  );
}

export function Ui3OnboardingShowcase({
  mode = 'auth',
  onGoogleSignIn,
  signingInDesktop = false,
  staySignedIn = true,
  onChangeStaySignedIn,
  onFinishTour,
}: Ui3OnboardingShowcaseProps) {
  const { tr, n, lang, setLang } = useLanguage();
  const [step, setStep] = useState<number>(mode === 'auth' ? -1 : 0);

  const slides = [
    {
      leadEn: 'Manage your ',
      accentEn: 'shared mess ',
      tailEn: 'companion.',
      leadBn: 'মেসের হিসাব ',
      accentBn: 'স্মার্টভাবে ',
      tailBn: 'পরিচালনা করুন।',
      descEn: 'Nur, Anas & Didar track shared deposits, bills, and mess balances with dot-precision clarity.',
      descBn: 'নূর, আনাস ও দিদার মিলে মেসের সব জমা, বিল ও ব্যালেন্স দেখুন নির্ভুলভাবে।',
    },
    {
      leadEn: 'Track daily ',
      accentEn: 'meals & rate ',
      tailEn: 'in real time.',
      leadBn: 'প্রতিদিনের মিল ও ',
      accentBn: 'সঠিক রেট ',
      tailBn: 'লাইভ হিসাব।',
      descEn: 'Track daily counts, guest meals, and exact real-time meal cost in one industrial matrix.',
      descBn: 'প্রতিদিনের মিল, অতিথি মিল ও আসল মিল রেট হিসাব হবে স্বয়ংক্রিয়ভাবে।',
    },
    {
      leadEn: 'Every taka ',
      accentEn: 'accounted for ',
      tailEn: 'clearly.',
      leadBn: 'সবার জমা ও ',
      accentBn: 'বাকি ব্যালেন্স ',
      tailBn: 'স্বচ্ছ হিসাব।',
      descEn: 'Instant member credit/debit status and whole-number hostel bills with clear +/- indicators.',
      descBn: 'প্রতিটি সদস্যের জমা ও বাকি আলাদাভাবে দেখুন পরিষ্কার রঙ ও পূর্ণসংখ্যায়।',
    },
    {
      leadEn: 'Automated ',
      accentEn: 'bazar duty ',
      tailEn: '& synced ledger.',
      leadBn: 'বাজারের পালা ও ',
      accentBn: 'খাতার খসড়া ',
      tailBn: 'সবসময় লাইভ।',
      descEn: 'Automated bazar rotation for Nur, Anas & Didar paired with instant expense history.',
      descBn: 'নূর, আনাস ও দিদারের বাজারের পালা ও প্রতিদিনের খরচের হিসাব এক জায়গায়।',
    },
  ];

  const handleChooseLang = (chosen: 'en' | 'bn') => {
    setLang(chosen);
    setStep(0);
  };

  // ================= INTRO SCREEN: LOGO + WELCOME + 58px COLUMN LANGUAGE PILLS =================
  if (step === -1) {
    return (
      <div className="min-h-dvh w-full bg-[#F2F2EE] text-[#111111] flex flex-col justify-between px-5 pt-5 overflow-x-clip">
        <div className="flex-1 flex flex-col items-center justify-end pb-[8dvh] sm:pb-[12dvh]">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-[280px] sm:max-w-[300px] mx-auto text-center space-y-4"
          >
            <img
              src="/logo-ui3.png"
              alt="Ami Bachelor"
              className="w-40 sm:w-44 h-auto mx-auto object-contain"
            />

            <h1 className="text-2xl font-black tracking-tight text-[#111111]">
              Welcome
            </h1>

            <div className="flex flex-col gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleChooseLang('en')}
                className="w-full h-[58px] px-5 rounded-full bg-[#111111] hover:bg-[#1f1f1d] text-white font-bold text-sm flex items-center justify-between shadow-lg shadow-black/15 transition-all active:scale-98 cursor-pointer"
              >
                <span>English</span>
                <span className="h-7 w-7 rounded-full bg-[#EA4C2B] text-white flex items-center justify-center">
                  <ArrowRight size={15} />
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleChooseLang('bn')}
                className="w-full h-[58px] px-5 rounded-full bg-[#FAF9F7] hover:bg-white text-[#111111] font-black text-sm flex items-center justify-between border border-black/10 shadow-sm transition-all active:scale-98 cursor-pointer"
              >
                <span>বাংলা</span>
                <span className="h-7 w-7 rounded-full bg-[#111111] text-[#EA4C2B] flex items-center justify-center">
                  <ArrowRight size={15} />
                </span>
              </button>
            </div>
          </motion.div>
        </div>

        <footer className="pb-[calc(env(safe-area-inset-bottom,0px)+10px)] pt-2 text-center font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#7C7C78] shrink-0">
          @NURHASAN4421
        </footer>
      </div>
    );
  }

  // ================= 4-SCREEN SWIPEABLE ANIMATED ONBOARDING =================
  const current = slides[step];
  const isLast = step === slides.length - 1;

  const handleNext = () => {
    if (!isLast) setStep((s) => s + 1);
  };

  const handleBack = () => {
    if (step > 0) setStep((s) => s - 1);
  };

  const handleSkip = () => {
    if (mode === 'tour') {
      onFinishTour?.();
    } else {
      setStep(slides.length - 1);
    }
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -45 || info.velocity.x < -300) {
      if (!isLast) setStep((s) => s + 1);
    } else if (info.offset.x > 45 || info.velocity.x > 300) {
      if (step > 0) setStep((s) => s - 1);
      else if (mode === 'auth') setStep(-1);
    }
  };

  const googleSvg = (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
    </svg>
  );

  return (
    <div className="min-h-dvh w-full bg-[#F2F2EE] text-[#111111] flex flex-col justify-between overflow-x-clip">
      {/* Main Content: Top Open Hero Illustration -> Bottom-Left Editorial Copy & Dots -> Full-Width Pill + Centered Skip */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-6 sm:px-8 pt-[calc(env(safe-area-inset-top,0px)+14px)] pb-3 flex flex-col justify-between lg:justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12 items-center flex-1 lg:flex-initial">
          {/* Top Hero Visual Stage (Upper ~38-42% on mobile, Left Column on Desktop) */}
          <div className="lg:col-span-6 flex items-center justify-center py-2 sm:py-4 min-h-[240px] sm:min-h-[280px]">
            <motion.div
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.22}
              onDragEnd={handleDragEnd}
              className="w-full cursor-grab active:cursor-grabbing touch-pan-y"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${lang}-${step}`}
                  initial={{ opacity: 0, x: 32 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -32 }}
                  transition={{ duration: 0.24 }}
                >
                  <TallyVectorScene slideIndex={step} tr={tr} n={n} />
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </div>

          {/* Lower Editorial Column: Left-Aligned Logo -> Two-Tone Headline -> Subtitle -> Dots -> Full-Width CTA Pill + Centered Skip */}
          <div className="lg:col-span-6 flex flex-col items-start text-left max-w-[420px] mx-auto lg:mx-0 w-full pb-1">
            {/* Left-Aligned Compact Brand Mark (Kolo Placement) */}
            <div className="mb-3.5 flex items-center justify-start">
              <img
                src="/logo-ui3.png"
                alt="Ami Bachelor"
                className="h-9 sm:h-10 w-auto object-contain"
              />
            </div>

            {/* Left-Aligned Editorial Two-Tone Headline + Description */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`copy-${lang}-${step}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22 }}
                className="space-y-2.5 mb-4 w-full"
              >
                <h1 className="text-[28px] sm:text-[34px] lg:text-[38px] tracking-[-0.03em] leading-[1.08] font-black text-[#111111]">
                  {tr(current.leadEn, current.leadBn)}
                  <span className="text-[#EA4C2B]">
                    {tr(current.accentEn, current.accentBn)}
                  </span>
                  {tr(current.tailEn, current.tailBn)}
                </h1>
                <p className="text-[13px] sm:text-sm font-medium text-[#6E6E6A] leading-relaxed max-w-[36ch]">
                  {tr(current.descEn, current.descBn)}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Left-Aligned Compact Pagination Dots */}
            <div className="flex items-center justify-start gap-1.5 mb-6" data-ui3-dots="true">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setStep(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === step
                      ? 'w-5 bg-[#EA4C2B]'
                      : 'w-1.5 bg-[#D2D2CE] hover:bg-[#9B9B97]'
                  }`}
                />
              ))}
            </div>

            {/* Full-Width Primary Thumb-Zone CTA Pill + Centered Skip / Back Directly Below */}
            <div className="w-full space-y-2.5">
              {!isLast ? (
                <motion.button
                  key="kolo-next-pill"
                  layout="position"
                  type="button"
                  onClick={handleNext}
                  className="w-full h-[52px] px-6 rounded-full bg-[linear-gradient(90deg,#FFA13A_0%,#EA4C2B_52%,#C92D12_100%)] hover:brightness-105 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(234,76,43,0.28)] transition-all active:scale-98 cursor-pointer"
                >
                  <span>{tr('Next', 'পরবর্তী')}</span>
                </motion.button>
              ) : mode === 'tour' ? (
                <motion.button
                  key="kolo-tour-pill"
                  layout="position"
                  type="button"
                  onClick={onFinishTour}
                  className="w-full h-[52px] px-6 rounded-full bg-[linear-gradient(90deg,#FFA13A_0%,#EA4C2B_52%,#C92D12_100%)] hover:brightness-105 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(234,76,43,0.28)] transition-all active:scale-98 cursor-pointer"
                >
                  <ShieldCheck size={16} />
                  <span>{tr('Enter Workspace', 'অ্যাপে প্রবেশ করুন')}</span>
                </motion.button>
              ) : (
                <motion.button
                  key="kolo-google-pill"
                  layout="position"
                  type="button"
                  disabled={signingInDesktop}
                  onClick={onGoogleSignIn}
                  className="w-full h-[52px] px-6 rounded-full bg-[#111111] hover:bg-[#1f1f1d] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2.5 shadow-[0_10px_24px_rgba(0,0,0,0.18)] transition-all active:scale-98 cursor-pointer"
                >
                  {googleSvg}
                  <span>
                    {signingInDesktop
                      ? tr('Signing in...', 'সাইন ইন হচ্ছে...')
                      : tr('Sign in with Google', 'Google দিয়ে সাইন ইন করুন')}
                  </span>
                </motion.button>
              )}

              {/* Centered Secondary Action right underneath Pill (Kolo "Skip" placement) */}
              <div className="flex items-center justify-center gap-5 pt-1">
                {!isLast ? (
                  <button
                    type="button"
                    onClick={handleSkip}
                    className="py-1.5 px-3 text-xs font-bold text-[#6E6E6A] hover:text-[#111111] transition-colors cursor-pointer"
                  >
                    {tr('Skip', 'স্কিপ')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="py-1.5 px-3 text-xs font-bold text-[#6E6E6A] hover:text-[#111111] transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <ArrowLeft size={13} />
                    <span>{tr('Back', 'পিছনে')}</span>
                  </button>
                )}
              </div>

              {isLast && mode === 'auth' && onChangeStaySignedIn && (
                <label className="flex items-center justify-center gap-2 pt-0.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={staySignedIn}
                    onChange={(e) => onChangeStaySignedIn(e.target.checked)}
                    className="w-3.5 h-3.5 rounded-[4px] accent-[#EA4C2B] cursor-pointer"
                  />
                  <span className="text-[11px] font-medium text-[#7C7C78]">
                    {tr('Stay signed in', 'সাইন ইন অবস্থায় থাকুন')}
                  </span>
                </label>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="pb-[calc(env(safe-area-inset-bottom,0px)+10px)] pt-1 text-center font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#7C7C78] shrink-0">
        @NURHASAN4421
      </footer>
    </div>
  );
}
