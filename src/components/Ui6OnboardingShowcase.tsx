import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowLeft, Utensils, ShoppingBag, ReceiptText, Check, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { useUiTheme, getBrandLogoSrc } from '../lib/uiTheme';

interface Ui6OnboardingShowcaseProps {
  mode?: 'auth' | 'tour';
  onGoogleSignIn?: () => void;
  signingInDesktop?: boolean;
  staySignedIn?: boolean;
  onChangeStaySignedIn?: (next: boolean) => void;
  onFinishTour?: () => void;
}

function ZenBentoPreview({
  step,
  tr,
  n,
}: {
  step: number;
  tr: (en: string, bn: string) => string;
  n: (v: string | number | null | undefined) => string;
}) {
  if (step === 0) {
    return (
      <div className="zen-card rounded-[24px] bg-white border border-[#E9E4DC] p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-[#E9E4DC] pb-3">
          <div>
            <p className="text-[10px] font-sf-bold uppercase tracking-widest text-[#6B726D]">
              {tr('LIVE MESS LEDGER', 'লাইভ মেস লেজার')}
            </p>
            <p className="font-sf-black text-2xl text-[#161A18] tabular-nums mt-0.5">+৳{n('12,500')}</p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#D6F3E9] text-[#0F5C4D] text-[10px] font-sf-bold">
            ৳{n('48.50')} / {tr('meal', 'মিল')}
          </span>
        </div>
        <div className="grid grid-cols-3 divide-x divide-[#E9E4DC] text-center">
          <div>
            <p className="text-[9px] uppercase text-[#6B726D]">{tr('Deposited', 'জমা')}</p>
            <p className="font-sf-bold text-xs text-[#161A18] mt-0.5">৳{n('18,400')}</p>
          </div>
          <div>
            <p className="text-[9px] uppercase text-[#6B726D]">{tr('Meals', 'মিল')}</p>
            <p className="font-sf-bold text-xs text-[#0F5C4D] mt-0.5">{n(124)}</p>
          </div>
          <div>
            <p className="text-[9px] uppercase text-[#6B726D]">{tr('Flatmates', 'সদস্য')}</p>
            <p className="font-sf-bold text-xs text-[#161A18] mt-0.5">{n(3)}</p>
          </div>
        </div>
      </div>
    );
  }

  if (step === 1) {
    return (
      <div className="zen-card rounded-[24px] bg-white border border-[#E9E4DC] p-5 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-xl bg-[#0F5C4D] text-white flex items-center justify-center">
              <Utensils size={15} />
            </span>
            <div>
              <p className="font-sf-bold text-xs text-[#161A18]">{tr('1-Tap Availability', '১-ট্যাপ মিল অবস্থা')}</p>
              <p className="text-[10px] text-[#6B726D]">{tr('Cutoff 10:00 AM', 'সময়সীমা সকাল ১০:০০')}</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#0F5C4D] text-white text-[11px] font-sf-bold">
            {tr("I'm IN", 'আমি আছি')}
          </span>
        </div>
        <div className="space-y-2 pt-2 border-t border-[#E9E4DC]">
          {[
            { name: tr('Nur', 'নূর'), meals: 38, color: 'bg-[#0F5C4D]', w: '82%' },
            { name: tr('Anas', 'আনাস'), meals: 29, color: 'bg-[#E05A47]', w: '64%' },
            { name: tr('Didar', 'দিদার'), meals: 41, color: 'bg-[#0F5C4D]', w: '90%' },
          ].map((row) => (
            <div key={row.name} className="space-y-1">
              <div className="flex justify-between text-[11px] font-sf-semibold text-[#161A18]">
                <span>{row.name}</span>
                <span>{n(row.meals)} {tr('meals', 'মিল')}</span>
              </div>
              <div className="h-1.5 rounded-full bg-[#F3EFE8] zen-soft overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: row.w }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className={`h-full rounded-full ${row.color}`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="zen-card rounded-[24px] bg-white border border-[#E9E4DC] divide-y divide-[#E9E4DC] shadow-sm overflow-hidden">
        {[
          { name: tr('Nur', 'নূর'), bill: 3200, paid: 3650, bal: +450 },
          { name: tr('Anas', 'আনাস'), bill: 2950, paid: 2800, bal: -150 },
          { name: tr('Didar', 'দিদার'), bill: 3100, paid: 3300, bal: +200 },
        ].map((acc) => (
          <div key={acc.name} className="flex items-center justify-between px-4 py-3">
            <div>
              <p className="font-sf-bold text-xs text-[#161A18]">{acc.name}</p>
              <p className="text-[10px] text-[#6B726D]">
                {tr('Bill', 'বিল')} ৳{n(acc.bill)} • {tr('Paid', 'জমা')} ৳{n(acc.paid)}
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg text-[11px] font-sf-bold tabular-nums ${
                acc.bal < 0
                  ? 'bg-red-50 text-[#dc2626] ui-neg-pill'
                  : 'bg-[#D6F3E9] text-[#0F5C4D]'
              }`}
            >
              {acc.bal < 0 ? `-৳${n(Math.abs(acc.bal))}` : `+৳${n(acc.bal)}`}
            </span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="zen-card rounded-[22px] bg-white border border-[#E9E4DC] p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-xl bg-[#E05A47]/15 text-[#E05A47] flex items-center justify-center">
            <ShoppingBag size={16} />
          </span>
          <div>
            <p className="font-sf-bold text-xs text-[#161A18]">{tr('Alu 2kg, Peyaj 1kg', 'আলু ২ কেজি, পেঁয়াজ ১ কেজি')}</p>
            <p className="text-[10px] text-[#6B726D]">{tr('Tap & hold -> bulk ৳ log', 'চেপে ধরে একসাথে ৳ খরচ লিখুন')}</p>
          </div>
        </div>
        <span className="h-7 w-7 rounded-lg bg-[#0F5C4D] text-white text-xs font-sf-black flex items-center justify-center">
          ৳
        </span>
      </div>
      <div className="zen-card rounded-[22px] bg-white border border-[#E9E4DC] p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-xl bg-[#0F5C4D]/10 text-[#0F5C4D] flex items-center justify-center">
            <ReceiptText size={16} />
          </span>
          <div>
            <p className="font-sf-bold text-xs text-[#161A18]">{tr("Today's Bazar Turn", 'আজকের বাজারের পালা')}</p>
            <p className="text-[10px] text-[#6B726D]">{tr('Nur • Next: Didar', 'নূর • এরপর: দিদার')}</p>
          </div>
        </div>
        <Check size={16} className="text-[#0F5C4D]" />
      </div>
    </div>
  );
}

export function Ui6OnboardingShowcase({
  mode = 'auth',
  onGoogleSignIn,
  signingInDesktop = false,
  staySignedIn = true,
  onChangeStaySignedIn,
  onFinishTour,
}: Ui6OnboardingShowcaseProps) {
  const { tr, n, lang, setLang } = useLanguage();
  const { uiVersion, isDark } = useUiTheme();
  const [step, setStep] = useState<number>(mode === 'auth' ? -1 : 0);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  const slides = [
    {
      tagEn: '01 • CLARITY IN 3 SECONDS',
      tagBn: '০১ • তাৎক্ষণিক স্বচ্ছতা',
      titleEn: 'Every balance settled cleanly.',
      titleBn: 'প্রতিটি হিসাব চোখের পলকে স্পষ্ট।',
      descEn: 'See live meal rate, net fund health, and your exact share the instant you open the app.',
      descBn: 'অ্যাপ খুলেই লাইভ মিল রেট, গ্রুপ ফান্ড এবং নিজের সঠিক ব্যালেন্স এক নজরে দেখুন।',
    },
    {
      tagEn: '02 • HABIT PRIORITY',
      tagBn: '০২ • প্রতিদিনের সহজ ব্যবহার',
      titleEn: 'One-tap daily meal check-in.',
      titleBn: 'এক ট্যাপেই প্রতিদিনের মিল চালু/বন্ধ।',
      descEn: 'Toggle IN/OUT before cutoff and track Nur, Anas & Didar meal counts without clutter.',
      descBn: 'নির্ধারিত সময়ের আগে ১ ক্লিকে মিল চালু বা বন্ধ করুন এবং সবার মিল গুনুন সহজে।',
    },
    {
      tagEn: '03 • ZERO AWKWARDNESS',
      tagBn: '০৩ • কোনো হিসাবের জটিলতা নেই',
      titleEn: 'Smart Chef, Rent & Meal split.',
      titleBn: 'শেফ, বাসা ভাড়া ও মিলের নিখুঁত ভাগ।',
      descEn: 'Transparent individual ledgers show every taka deposited, spent, and owed in rounded integers.',
      descBn: 'প্রত্যেক সদস্যের জমা, খরচ ও বাকি স্বচ্ছ পূর্ণসংখ্যায় আলাদা হয়ে থাকবে।',
    },
    {
      tagEn: '04 • BULK BAZAR FLOW',
      tagBn: '০৪ • বাজার থেকে সরাসরি খরচ',
      titleEn: 'From grocery list to ledger.',
      titleBn: 'বাজারের তালিকা থেকে সরাসরি হিসাব।',
      descEn: 'Long-press items bought together, tap ৳, and log the full description in one step.',
      descBn: 'বাজারের তালিকা থেকে একসাথে একাধিক আইটেম চিহ্নিত করে ৳ আইকনে চাপলেই খরচ যোগ হবে।',
    },
  ];

  const googleSvg = (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
    </svg>
  );

  const handleSwipeStart = (clientX: number, clientY: number) => {
    pointerStartRef.current = { x: clientX, y: clientY };
  };

  // Intro Language Screen
  if (step === -1) {
    return (
      <div className="min-h-dvh w-full bg-[#FAF8F5] text-[#161A18] flex flex-col justify-between px-6 pt-8 overflow-x-clip">
        <div className="flex-1 flex flex-col items-center justify-center max-w-[360px] w-full mx-auto text-center space-y-6">
          <img
            src={getBrandLogoSrc(uiVersion, isDark)}
            alt="Ami Bachelor"
            className="w-40 h-auto mx-auto object-contain"
          />
          <div className="space-y-1.5">
            <p className="text-[10px] font-sf-bold uppercase tracking-[0.22em] text-[#0F5C4D]">
              ZEN LEDGER • HOSTEL EDITION
            </p>
            <h1 className="font-sf-black text-2xl tracking-tight text-[#161A18]">
              Shared living, settled calmly.
            </h1>
          </div>

          <div className="w-full space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => { setLang('en'); setStep(0); }}
              className="w-full h-[54px] px-5 rounded-2xl bg-[#0F5C4D] hover:bg-[#0A4338] text-[#FAF8F5] font-sf-bold text-sm flex items-center justify-between transition-all active:scale-98 cursor-pointer"
            >
              <span>English</span>
              <ArrowRight size={17} />
            </button>
            <button
              type="button"
              onClick={() => { setLang('bn'); setStep(0); }}
              className="zen-card w-full h-[54px] px-5 rounded-2xl bg-white hover:bg-[#F3EFE8] text-[#161A18] border border-[#E9E4DC] font-sf-black text-sm flex items-center justify-between transition-all active:scale-98 cursor-pointer"
            >
              <span>বাংলা</span>
              <ArrowRight size={17} className="text-[#0F5C4D]" />
            </button>
          </div>
        </div>

        <footer className="pb-[calc(env(safe-area-inset-bottom,0px)+14px)] text-center text-[10px] font-sf-bold uppercase tracking-[0.26em] text-[#6B726D]/60">
          @NURHASAN4421
        </footer>
      </div>
    );
  }

  // Dedicated Final Sign-In Screen
  if (mode === 'auth' && step === slides.length) {
    return (
      <div
        onTouchStart={(e) => { const t = e.touches[0]; if (t) handleSwipeStart(t.clientX, t.clientY); }}
        onTouchEnd={(e) => {
          const t = e.changedTouches[0];
          if (!t || !pointerStartRef.current) return;
          const dx = t.clientX - pointerStartRef.current.x;
          pointerStartRef.current = null;
          if (dx > 40) setStep(slides.length - 1);
        }}
        className="min-h-dvh w-full bg-[#FAF8F5] text-[#161A18] flex flex-col justify-between px-6 pt-[calc(env(safe-area-inset-top,0px)+16px)]"
        data-ui2-final-auth="true"
      >
        <div className="max-w-3xl w-full mx-auto">
          <button
            type="button"
            onClick={() => setStep(slides.length - 1)}
            aria-label={tr('Back', 'পিছনে')}
            className="p-2 -ml-2 text-[#6B726D] hover:text-[#161A18] cursor-pointer"
          >
            <ArrowLeft size={20} />
          </button>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center max-w-[320px] w-full mx-auto text-center space-y-6">
          <img
            src={getBrandLogoSrc(uiVersion, isDark)}
            alt="Ami Bachelor"
            className="w-44 h-auto mx-auto object-contain"
          />
          <button
            type="button"
            disabled={signingInDesktop}
            onClick={onGoogleSignIn}
            className="w-full h-[56px] px-5 rounded-2xl bg-[#0F5C4D] hover:bg-[#0A4338] disabled:opacity-60 text-white font-sf-bold text-sm flex items-center justify-center gap-2.5 shadow-md transition-all active:scale-98 cursor-pointer"
          >
            {googleSvg}
            <span>{signingInDesktop ? tr('Signing in...', 'সাইন ইন...') : tr('Google Sign In', 'Google সাইন ইন')}</span>
          </button>
          {onChangeStaySignedIn && (
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-[#6B726D]">
              <input
                type="checkbox"
                checked={staySignedIn}
                onChange={(e) => onChangeStaySignedIn(e.target.checked)}
                className="w-4 h-4 accent-[#0F5C4D] cursor-pointer"
              />
              <span>{tr('Stay signed in', 'সাইন ইন অবস্থায় থাকুন')}</span>
            </label>
          )}
        </div>

        <footer className="pb-[calc(env(safe-area-inset-bottom,0px)+14px)] text-center text-[10px] font-sf-bold uppercase tracking-[0.26em] text-[#6B726D]/60">
          @NURHASAN4421
        </footer>
      </div>
    );
  }

  const current = slides[step] || slides[0];
  const isLast = step === slides.length - 1;

  return (
    <div
      onTouchStart={(e) => { const t = e.touches[0]; if (t) handleSwipeStart(t.clientX, t.clientY); }}
      onTouchEnd={(e) => {
        const t = e.changedTouches[0];
        if (!t || !pointerStartRef.current) return;
        const dx = t.clientX - pointerStartRef.current.x;
        const dy = t.clientY - pointerStartRef.current.y;
        pointerStartRef.current = null;
        if (Math.abs(dx) < 38 || Math.abs(dx) < Math.abs(dy)) return;
        if (dx < -38) {
          if (!isLast) setStep((s) => s + 1);
          else if (mode === 'auth') setStep(slides.length);
        } else if (dx > 38) {
          if (step > 0) setStep((s) => s - 1);
          else if (mode === 'auth') setStep(-1);
        }
      }}
      className="min-h-dvh w-full bg-[#FAF8F5] text-[#161A18] flex flex-col justify-between px-5 pt-[calc(env(safe-area-inset-top,0px)+14px)] pb-[calc(env(safe-area-inset-bottom,0px)+18px)] overflow-x-clip select-none"
    >
      {/* Top 4-Segment Progress Header */}
      <header className="max-w-3xl w-full mx-auto space-y-3 bg-transparent border-0">
        <div className="flex items-center justify-between gap-4">
          <img
            src={getBrandLogoSrc(uiVersion, isDark)}
            alt="Ami Bachelor"
            className="h-9 w-auto object-contain"
          />
          <button
            type="button"
            onClick={() => (mode === 'tour' ? onFinishTour?.() : setStep(slides.length))}
            className="text-xs font-sf-bold text-[#6B726D] hover:text-[#161A18] px-2 py-1 cursor-pointer"
          >
            {tr('Skip', 'স্কিপ')}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1.5" data-ui2-dots="true">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setStep(idx)}
              aria-label={`Slide ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx <= step ? 'bg-[#0F5C4D]' : 'bg-[#E9E4DC]'
              }`}
            />
          ))}
        </div>
      </header>

      {/* Main Content: Live Bento Preview + Swiss Editorial Headline */}
      <main className="flex-1 max-w-3xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-6">
        <div className="lg:col-span-6 order-2 lg:order-1 space-y-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={`copy-${lang}-${step}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-2.5"
            >
              <span className="inline-block text-[10px] font-sf-bold uppercase tracking-[0.2em] text-[#0F5C4D]">
                {tr(current.tagEn, current.tagBn)}
              </span>
              <h1 className="font-sf-black text-[28px] sm:text-[34px] leading-[1.08] tracking-tight text-[#161A18]">
                {tr(current.titleEn, current.titleBn)}
              </h1>
              <p className="font-sf-medium text-sm text-[#6B726D] leading-relaxed max-w-[38ch]">
                {tr(current.descEn, current.descBn)}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="lg:col-span-6 order-1 lg:order-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={`scene-${lang}-${step}`}
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -10 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            >
              <ZenBentoPreview step={step} tr={tr} n={n} />
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Bottom Thumb-Zone CTA */}
      <footer className="max-w-3xl w-full mx-auto flex items-center gap-3">
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            aria-label={tr('Back', 'পিছনে')}
            className="zen-card h-[52px] w-[52px] rounded-2xl bg-white border border-[#E9E4DC] text-[#161A18] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>
        )}

        {!isLast ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            className="flex-1 h-[52px] rounded-2xl bg-[#0F5C4D] hover:bg-[#0A4338] text-[#FAF8F5] font-sf-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-98 cursor-pointer"
          >
            <span>{tr('Continue', 'পরবর্তী')}</span>
            <ArrowRight size={16} />
          </button>
        ) : mode === 'tour' ? (
          <button
            type="button"
            onClick={onFinishTour}
            className="flex-1 h-[52px] rounded-2xl bg-[#0F5C4D] hover:bg-[#0A4338] text-[#FAF8F5] font-sf-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-98 cursor-pointer"
          >
            <ShieldCheck size={16} />
            <span>{tr('Done', 'সম্পন্ন')}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={signingInDesktop}
            onClick={onGoogleSignIn}
            className="flex-1 h-[52px] rounded-2xl bg-[#0F5C4D] hover:bg-[#0A4338] disabled:opacity-60 text-white font-sf-bold text-sm flex items-center justify-center gap-2.5 transition-all active:scale-98 cursor-pointer"
          >
            {googleSvg}
            <span>{signingInDesktop ? tr('Signing in...', 'সাইন ইন...') : tr('Google Sign In', 'Google সাইন ইন')}</span>
          </button>
        )}
      </footer>
    </div>
  );
}
