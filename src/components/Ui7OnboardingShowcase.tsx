import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowLeft, Check, ShieldCheck, SkipForward } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { useUiTheme, getBrandLogoSrc } from '../lib/uiTheme';

interface Ui7OnboardingShowcaseProps {
  mode?: 'auth' | 'tour';
  onGoogleSignIn?: () => void;
  signingInDesktop?: boolean;
  staySignedIn?: boolean;
  onChangeStaySignedIn?: (next: boolean) => void;
  onFinishTour?: () => void;
}

function NuvoraBentoVisual({
  slideIndex,
  tr,
  n,
}: {
  slideIndex: number;
  tr: (en: string, bn: string) => string;
  n: (v: string | number | null | undefined) => string;
}) {
  if (slideIndex === 0) {
    return (
      <div className="ui7-dark-card rounded-[24px] p-5 shadow-lg space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-sf-bold text-[#FDFDFD]">{tr('Hostel Fund Directory', 'হোস্টেল ফান্ড সারসংক্ষেপ')}</span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#38373E] text-[#F6BB9D] text-[10px] font-sf-bold">
            {tr('+38 Meals', '+৩৮ মিল')}
          </span>
        </div>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] text-[#CBCBCB]">{tr('Total Deposited', 'মোট জমা')}</p>
            <p className="font-mono font-black text-3xl text-[#FDFDFD] mt-0.5">৳{n('12,500')}</p>
          </div>
          <div className="flex items-end gap-1.5 h-[62px]">
            <div className="w-5 h-[56px] rounded-t-[5px] bg-[#FDFDFD]" />
            <div className="w-5 h-[42px] rounded-t-[5px] bg-[#848480]" />
            <div className="w-5 h-[32px] rounded-t-[5px] bg-[#5C5C5A]" />
            <div className="w-5 h-[22px] rounded-t-[5px] bg-[#38373E]" />
          </div>
        </div>
      </div>
    );
  }

  if (slideIndex === 1) {
    return (
      <div className="ui7-card rounded-[24px] p-5 shadow-sm flex items-center justify-between gap-4">
        <div className="relative w-[96px] h-[96px] shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            <circle cx="50" cy="50" r="38" fill="none" stroke="#CBCBCB" strokeWidth="11" />
            <circle cx="50" cy="50" r="38" fill="none" stroke="#F6BB9D" strokeWidth="11" strokeDasharray="65 240" strokeDashoffset="-12" />
            <circle cx="50" cy="50" r="38" fill="none" stroke="#F6671E" strokeWidth="11" strokeDasharray="55 240" strokeDashoffset="-78" />
            <circle cx="50" cy="50" r="38" fill="none" stroke="#141414" strokeWidth="11" strokeDasharray="110 240" strokeDashoffset="-135" strokeLinecap="round" />
          </svg>
          <span className="absolute font-sf-black text-base text-[#141414]">83%</span>
        </div>
        <div className="flex-1 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-[#5C5C5A]">{tr('Meals IN', 'মিল চালু')}</span>
            <span className="font-sf-bold text-[#141414]">{n(5)}</span>
          </div>
          <div className="h-2 rounded-full bg-[#F3DDCE] overflow-hidden">
            <div className="h-full w-[78%] rounded-full bg-[#F6671E]" />
          </div>
          <p className="text-[10px] text-[#5C5C5A]">{tr('Nur, Anas & Didar synced live', 'নূর, আনাস ও দিদারের লাইভ মিল')}</p>
        </div>
      </div>
    );
  }

  if (slideIndex === 2) {
    return (
      <div className="ui7-card rounded-[24px] p-4 shadow-sm divide-y divide-[#E5E5E0] overflow-hidden">
        {[
          { name: tr('Nur', 'নূর'), tag: tr('CR', 'জমা'), val: '+৳450', sel: true },
          { name: tr('Anas', 'আনাস'), tag: tr('Due', 'বাকি'), val: '-৳150', sel: false },
          { name: tr('Didar', 'দিদার'), tag: tr('CR', 'জমা'), val: '+৳200', sel: false },
        ].map((r) => (
          <div key={r.name} className={`flex items-center justify-between py-2.5 px-2.5 rounded-xl ${r.sel ? 'ui7-selected-tint bg-[#FFF2F0]' : ''}`}>
            <span className="font-sf-bold text-xs text-[#141414]">{r.name}</span>
            <span className="px-2 py-0.5 rounded-full bg-[#F7F7F7] ui7-pill text-[10px] font-sf-bold">{r.tag}</span>
            <span className={`font-mono font-bold text-xs ${r.val.startsWith('-') ? 'text-[#CE521E]' : 'text-[#141414]'}`}>{r.val}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="ui7-orange-card rounded-[24px] p-5 shadow-md space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-sf-bold text-xs text-[#141414]">{tr("Today's Bazar Duty", 'আজকের বাজারের পালা')}</span>
        <span className="px-2.5 py-0.5 rounded-full bg-[#FFF2F0] text-[#141414] text-[10px] font-sf-bold">
          {tr('Active', 'চলমান')}
        </span>
      </div>
      <p className="font-sf-black text-xl text-[#141414]">{tr('Nur • Next: Didar', 'নূর • এরপর: দিদার')}</p>
      <div className="grid grid-cols-7 gap-1 pt-1">
        {['23', '24', '25', '26', '27', '28', '29'].map((d, idx) => (
          <div
            key={d}
            className={`py-1.5 rounded-xl text-center text-[11px] font-sf-bold ${
              idx === 3 ? 'bg-[#FDFDFD] text-[#141414] shadow-xs' : 'text-[#141414]/75'
            }`}
          >
            {n(d)}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Ui7OnboardingShowcase({
  mode = 'auth',
  onGoogleSignIn,
  signingInDesktop = false,
  staySignedIn = true,
  onChangeStaySignedIn,
  onFinishTour,
}: Ui7OnboardingShowcaseProps) {
  const { tr, n, lang, setLang } = useLanguage();
  const { uiVersion, isDark } = useUiTheme();
  const [step, setStep] = useState<number>(mode === 'auth' ? -1 : 0);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  const slides = [
    {
      leadEn: 'Warm monochrome ',
      accentEn: 'mess directory ',
      tailEn: 'built clear.',
      leadBn: 'সহজ ও পরিষ্কার ',
      accentBn: 'মেস ডিরেক্টরি ',
      tailBn: 'হিসাব।',
      descEn: 'Track shared deposits, per-meal rate, and Nur, Anas & Didar accounts in one structured view.',
      descBn: 'নূর, আনাস ও দিদারের জমা, মিল রেট এবং মাসিক হিসাব দেখুন গোছানো লেআউটে।',
    },
    {
      leadEn: 'Instant ',
      accentEn: 'donut status ',
      tailEn: 'at a glance.',
      leadBn: 'তাৎক্ষণিক ',
      accentBn: 'ডোনাট চার্ট ',
      tailBn: 'ও মিল।',
      descEn: 'See IN/OUT meal readiness, grocery share, and fixed cost progress with zero clutter.',
      descBn: 'মিল চালু/বন্ধ অবস্থা, বাজারের অংশ ও ফিক্সড বিলের অগ্রগতি দেখুন নিমিষেই।',
    },
    {
      leadEn: 'Clean member ',
      accentEn: 'CR & Due ',
      tailEn: 'directory rows.',
      leadBn: 'প্রতিটি সদস্যের ',
      accentBn: 'জমা ও বাকি ',
      tailBn: 'এক টেবিলে।',
      descEn: 'Tap to mark items cleanly and export matching monochrome PDF account statements.',
      descBn: 'সহজেই হিসাব চিহ্নিত করুন ও ম্যাচিং পিডিএফ রিপোর্ট ডাউনলোড করুন।',
    },
    {
      leadEn: 'Weekly bazar ',
      accentEn: 'calendar & quick ',
      tailEn: 'expense log.',
      leadBn: 'বাজারের পালা ও ',
      accentBn: 'দ্রুত খরচ ',
      tailBn: 'এন্ট্রি।',
      descEn: 'Rotate weekly grocery turns and log multi-item market lists straight to expenses.',
      descBn: 'বাজারের পালা নির্ধারণ করুন এবং বাজারের তালিকা থেকে সরাসরি খরচ যোগ করুন।',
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

  if (step === -1) {
    return (
      <div className="min-h-dvh w-full bg-[#F2F3F0] text-[#141414] flex flex-col justify-between px-5 pt-5 overflow-x-clip">
        <div className="flex-1 flex flex-col items-center justify-end pb-[16dvh] sm:pb-[20dvh]">
          <div className="w-full max-w-[300px] mx-auto text-center space-y-4">
            <img src={getBrandLogoSrc(uiVersion, isDark)} alt="Ami Bachelor" className="w-44 sm:w-48 h-auto mx-auto object-contain" />
            <h1 className="font-sf-black text-2xl tracking-tight">Welcome</h1>
            <div className="flex flex-col gap-3 pt-1">
              <button
                type="button"
                onClick={() => { setLang('en'); setStep(0); }}
                className="w-full h-[58px] px-5 rounded-full bg-[#141414] hover:bg-[#38373E] text-[#FDFDFD] font-sf-bold text-sm flex items-center justify-between shadow-md transition-all cursor-pointer"
              >
                <span>English</span>
                <ArrowRight size={17} className="text-[#FC8748]" />
              </button>
              <button
                type="button"
                onClick={() => { setLang('bn'); setStep(0); }}
                className="ui7-card w-full h-[58px] px-5 rounded-full bg-[#FDFDFD] hover:bg-[#FFF2F0] text-[#141414] font-sf-black text-sm flex items-center justify-between border border-[#E5E5E0] transition-all cursor-pointer"
              >
                <span>বাংলা</span>
                <ArrowRight size={17} className="text-[#F6671E]" />
              </button>
            </div>
          </div>
        </div>
        <footer className="pb-[calc(env(safe-area-inset-bottom,0px)+10px)] text-center text-[10px] font-sf-bold uppercase tracking-[0.26em] text-[#5C5C5A]/60">
          @NURHASAN4421
        </footer>
      </div>
    );
  }

  if (mode === 'auth' && step === slides.length) {
    return (
      <div
        onTouchStart={(e) => { const t = e.touches[0]; if (t) pointerStartRef.current = { x: t.clientX, y: t.clientY }; }}
        onTouchEnd={(e) => {
          const t = e.changedTouches[0];
          if (!t || !pointerStartRef.current) return;
          const dx = t.clientX - pointerStartRef.current.x;
          pointerStartRef.current = null;
          if (dx > 38) setStep(slides.length - 1);
        }}
        className="min-h-dvh w-full bg-[#F2F3F0] text-[#141414] flex flex-col justify-between px-5 pt-[calc(env(safe-area-inset-top,0px)+14px)] overflow-x-clip"
        data-ui2-final-auth="true"
      >
        <div className="max-w-5xl w-full mx-auto">
          <button type="button" onClick={() => setStep(slides.length - 1)} className="p-2 -ml-2 text-[#5C5C5A] cursor-pointer">
            <ArrowLeft size={20} />
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center justify-end pb-[19dvh] sm:pb-[23dvh]">
          <div className="w-full max-w-[300px] mx-auto text-center space-y-5">
            <img src={getBrandLogoSrc(uiVersion, isDark)} alt="Ami Bachelor" className="w-40 sm:w-44 h-auto mx-auto object-contain" />
            <button
              type="button"
              disabled={signingInDesktop}
              onClick={onGoogleSignIn}
              className="w-full h-[58px] px-5 rounded-full bg-[#141414] hover:bg-[#38373E] disabled:opacity-60 text-[#FDFDFD] font-sf-bold text-sm flex items-center justify-center gap-2.5 shadow-md cursor-pointer"
            >
              {googleSvg}
              <span>{signingInDesktop ? tr('Signing in...', 'সাইন ইন...') : tr('Google Sign In', 'Google সাইন ইন')}</span>
            </button>
            {onChangeStaySignedIn && (
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-[#5C5C5A]">
                <input
                  type="checkbox"
                  checked={staySignedIn}
                  onChange={(e) => onChangeStaySignedIn(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#141414] cursor-pointer"
                />
                <span>{tr('Stay signed in', 'সাইন ইন অবস্থায় থাকুন')}</span>
              </label>
            )}
          </div>
        </div>
        <footer className="pb-[calc(env(safe-area-inset-bottom,0px)+10px)] text-center text-[10px] font-sf-bold uppercase tracking-[0.26em] text-[#5C5C5A]/60">
          @NURHASAN4421
        </footer>
      </div>
    );
  }

  const current = slides[step] || slides[0];
  const isLast = step === slides.length - 1;

  return (
    <div
      onTouchStart={(e) => { const t = e.touches[0]; if (t) pointerStartRef.current = { x: t.clientX, y: t.clientY }; }}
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
      className="min-h-dvh w-full bg-[#F2F3F0] text-[#141414] flex flex-col justify-between overflow-x-clip select-none"
    >
      <main className="flex-1 w-full max-w-5xl mx-auto px-6 sm:px-8 pt-[calc(env(safe-area-inset-top,0px)+14px)] pb-3 flex flex-col justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
          <div className="lg:col-span-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={`nuvora-vis-${lang}-${step}`}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.2 }}
              >
                <NuvoraBentoVisual slideIndex={step} tr={tr} n={n} />
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="lg:col-span-6 flex flex-col items-start text-left max-w-[420px] w-full">
            <div className="mb-3.5">
              <img src={getBrandLogoSrc(uiVersion, isDark)} alt="Ami Bachelor" className="h-[54px] sm:h-[58px] w-auto object-contain" />
            </div>

            <div className="w-full min-h-[124px] mb-3 overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`nuvora-txt-${lang}-${step}`}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.19 }}
                  className="space-y-2"
                >
                  <h1 className="font-sf-black text-[26px] sm:text-[32px] tracking-tight leading-[1.08]">
                    {tr(current.leadEn, current.leadBn)}
                    <span className="text-[#F6671E]">{tr(current.accentEn, current.accentBn)}</span>
                    {tr(current.tailEn, current.tailBn)}
                  </h1>
                  <p className="font-sf-medium text-[13px] sm:text-sm text-[#5C5C5A] leading-relaxed">
                    {tr(current.descEn, current.descBn)}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-1.5 mb-5" data-ui2-dots="true">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setStep(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === step ? 'w-5 bg-[#F6671E]' : 'w-1.5 bg-[#CBCBCB]'
                  }`}
                />
              ))}
            </div>

            <div className="w-full flex items-center justify-between gap-3">
              {!isLast ? (
                <button
                  type="button"
                  onClick={() => (mode === 'tour' ? onFinishTour?.() : setStep(slides.length))}
                  aria-label={tr('Skip', 'স্কিপ')}
                  className="p-2 -ml-2 bg-transparent border-0 text-[#5C5C5A] hover:text-[#141414] cursor-pointer"
                >
                  <SkipForward size={20} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  aria-label={tr('Back', 'পিছনে')}
                  className="p-2 -ml-2 bg-transparent border-0 text-[#5C5C5A] hover:text-[#141414] cursor-pointer"
                >
                  <ArrowLeft size={20} />
                </button>
              )}

              {!isLast ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s + 1)}
                  className="ml-auto w-[40%] min-w-[126px] max-w-[164px] h-[46px] px-4 rounded-full bg-[#141414] hover:bg-[#38373E] text-[#FDFDFD] font-sf-bold text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                >
                  <span>{tr('Next', 'পরবর্তী')}</span>
                  <ArrowRight size={14} className="text-[#FC8748]" />
                </button>
              ) : mode === 'tour' ? (
                <button
                  type="button"
                  onClick={onFinishTour}
                  className="ml-auto w-[42%] min-w-[136px] max-w-[172px] h-[46px] px-4 rounded-full bg-[#141414] text-[#FDFDFD] font-sf-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck size={14} className="text-[#FC8748]" />
                  <span>{tr('Enter App', 'প্রবেশ করুন')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={signingInDesktop}
                  onClick={onGoogleSignIn}
                  className="ml-auto w-[44%] min-w-[144px] max-w-[180px] h-[46px] px-3.5 rounded-full bg-[#141414] hover:bg-[#38373E] text-[#FDFDFD] font-sf-bold text-[11px] flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  {googleSvg}
                  <span className="truncate">{signingInDesktop ? tr('Signing in...', 'সাইন ইন...') : tr('Google Sign In', 'Google সাইন ইন')}</span>
                </button>
              )}
            </div>
            <div className="min-h-[22px] w-full flex items-center justify-end mt-1.5">
              {isLast && mode === 'auth' && onChangeStaySignedIn && (
                <label className="inline-flex items-center gap-2 cursor-pointer text-[11px] font-sf-medium text-[#5C5C5A]">
                  <input
                    type="checkbox"
                    checked={staySignedIn}
                    onChange={(e) => onChangeStaySignedIn(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#141414] cursor-pointer"
                  />
                  <span>{tr('Stay signed in', 'সাইন ইন অবস্থায় থাকুন')}</span>
                </label>
              )}
            </div>
          </div>
        </div>
      </main>
      <footer className="pb-[calc(env(safe-area-inset-bottom,0px)+10px)] text-center text-[10px] font-sf-bold uppercase tracking-[0.26em] text-[#5C5C5A]/60">
        @NURHASAN4421
      </footer>
    </div>
  );
}
