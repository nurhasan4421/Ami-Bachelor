import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Send, ExternalLink, Star, MessageSquare, X, Loader2 } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { useUiTheme, getBrandLogoSrc } from '../lib/uiTheme';
import { CURRENT_APP_VERSION } from '../lib/appVersion';
import { supabase } from '../supabaseClient';

interface AboutPageProps {
  onBack?: () => void;
  userId?: string;
  userEmail?: string;
  userName?: string;
  showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function AboutPage({ userId, userEmail, userName, showToast }: AboutPageProps) {
  const { tr, n, lang } = useLanguage();
  const { uiVersion, isDark } = useUiTheme();
  const [activeDialog, setActiveDialog] = useState<string | null>(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState<number>(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [vvRect, setVvRect] = useState<{ top: number; height: number | null }>({ top: 0, height: null });

  useEffect(() => {
    if (!showFeedbackModal || typeof window === 'undefined') {
      setVvRect({ top: 0, height: null });
      return;
    }

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const updateViewport = () => {
      const vv = window.visualViewport;
      setVvRect({
        top: vv ? Math.max(0, Math.round(vv.offsetTop)) : 0,
        height: vv ? Math.round(vv.height) : window.innerHeight,
      });
    };
    updateViewport();
    window.visualViewport?.addEventListener('resize', updateViewport);
    window.visualViewport?.addEventListener('scroll', updateViewport);
    window.addEventListener('resize', updateViewport);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.visualViewport?.removeEventListener('resize', updateViewport);
      window.visualViewport?.removeEventListener('scroll', updateViewport);
      window.removeEventListener('resize', updateViewport);
    };
  }, [showFeedbackModal]);

  const handleSubmitFeedback = async () => {
    const cleanComment = feedbackComment.trim();
    if (!cleanComment) {
      showToast?.(tr('Please write a comment before sending', 'পাঠানোর আগে অনুগ্রহ করে আপনার মন্তব্য লিখুন'), 'error');
      return;
    }
    if (!userId) {
      showToast?.(tr('Please sign in to send feedback', 'মতামত পাঠাতে লগইন করুন'), 'error');
      return;
    }
    setSendingFeedback(true);
    try {
      const { error } = await supabase.from('app_feedback').insert([
        {
          user_id: userId,
          user_email: userEmail || 'unknown@user',
          user_name: userName || null,
          rating: feedbackRating,
          comment: cleanComment,
        },
      ]);
      if (error) throw error;
      setFeedbackComment('');
      setFeedbackRating(5);
      setShowFeedbackModal(false);
      showToast?.(tr('Thank you! Your feedback has been sent.', 'ধন্যবাদ! আপনার মতামত সফলভাবে পাঠানো হয়েছে।'), 'success');
    } catch (err: any) {
      showToast?.(err?.message || tr('Failed to send feedback', 'মতামত পাঠানো যায়নি'), 'error');
    } finally {
      setSendingFeedback(false);
    }
  };

  const socials = [
    {
      name: 'Facebook',
      url: 'https://www.facebook.com/nurhasan4421/',
      color: '#1877F2',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
        </svg>
      )
    },
    {
      name: 'Instagram',
      url: 'https://www.instagram.com/nurhasan4421/',
      color: '#E4405F',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
        </svg>
      )
    },
    {
      name: 'Telegram',
      url: 'https://t.me/nurhasan4421',
      color: '#229ED9',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
        </svg>
      )
    },
    {
      name: 'LinkedIn',
      url: 'https://www.linkedin.com/in/nurhasan4421/',
      color: '#0A66C2',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
        </svg>
      )
    }
  ];

  return (
    <div className="flex flex-col gap-4 text-[#141414] animate-in fade-in duration-200">
      {/* Main Identity Card (iOS Style) */}
      <section className="rounded-[24px] bg-white p-6 sm:p-7 shadow-sm border border-[#d6d6d6] text-center flex flex-col items-center">
        {/* App Icon */}
        <div className="w-20 h-20 rounded-[22px] bg-[#f8f8f6] p-2.5 shadow-md border border-[#e5e6e1] mb-3.5 flex items-center justify-center">
          <img src={getBrandLogoSrc(uiVersion, isDark)} alt="Ami Bachelor" className="w-full h-full object-contain" />
        </div>

        {/* App Name & Meta */}
        <h2 className="font-sf-bold text-xl text-[#141414] tracking-tight mb-1">
          {tr('Ami Bachelor', 'আমি ব্যাচেলর')}
        </h2>

        <div className="space-y-0.5 text-xs font-sf-medium text-[#626262] mb-3">
          <p><strong className="text-[#141414]">{tr('Version:', 'ভার্সন:')}</strong> {n(CURRENT_APP_VERSION)}</p>
          <p><strong className="text-[#141414]">{tr('Build:', 'বিল্ড:')}</strong> {tr('2026.12.30 (Build 282)', '২০২৬.১২.৩০ (বিল্ড ২৮২)')}</p>
          <p><strong className="text-[#141414]">{tr('Developer:', 'ডেভেলপার:')}</strong> @nurhasan4421</p>
        </div>

        <p className="font-sf-regular text-xs text-[#8e8e8e] mb-4">
          {tr('Ami Bachelor • Copyright © 2026', 'আমি ব্যাচেলর • কপিরাইট © ২০২৬')}
        </p>

        {/* Short Story / Why App Was Made */}
        <div className="p-3.5 rounded-[16px] bg-[#f8f8f6] border border-[#e5e6e1] text-left text-xs font-sf-regular text-[#444] leading-relaxed mb-5">
          <p>
            {tr(
              'Designed & built for bachelors, roommates, and mess members to make shared living effortless. Track daily meals, split grocery and bazar costs fairly, manage individual food deposits, and view automated monthly calculations with zero paper hassle.',
              'ব্যাচেলর, রুমমেট ও মেস সদস্যদের যৌথ বসবাস সহজ করতে তৈরি। প্রতিদিনের মিল, বাজারের খরচ ভাগাভাগি, ব্যক্তিগত জমা এবং মাসের স্বয়ংক্রিয় হিসাব রাখুন কোনো কাগজ-কলমের ঝামেলা ছাড়াই।'
            )}
          </p>
        </div>

        {/* Social Media Link Icons */}
        <div className="w-full pt-4 border-t border-[#e5e6e1]">
          <p className="font-sf-bold text-[10px] text-[#8e8e8e] uppercase tracking-wider mb-3">
            {tr('Connect with Developer', 'ডেভেলপারের সাথে যোগাযোগ')}
          </p>
          <div className="flex items-center justify-center gap-3.5 sm:gap-4">
            {socials.map((s) => (
              <a
                key={s.name}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 rounded-full bg-[#f3f3f1] hover:bg-[#e5e6e1] text-[#333] hover:text-red-600 transition-all flex items-center justify-center shadow-xs cursor-pointer active:scale-95 border border-[#d6d6d6]"
                title={s.name}
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* 2-Line Feedback Trigger Card (Matched rounded UI + prompt line + typing box, before FAQ card) */}
      <section
        onClick={() => setShowFeedbackModal(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setShowFeedbackModal(true);
          }
        }}
        className="w-full rounded-[20px] bg-white border border-[#d6d6d6] p-4 shadow-sm space-y-2.5 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <MessageSquare size={15} className="text-red-600 shrink-0" />
            <span className="font-sf-semibold text-xs sm:text-[13px] text-[#141414] truncate">
              {tr('Share how you feel or how we can improve', 'অ্যাপটি কেমন লাগছে বা উন্নতির পরামর্শ দিন')}
            </span>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} size={11} className="fill-amber-400 text-amber-400" />
            ))}
          </div>
        </div>
        <div className="w-full rounded-[12px] bg-[#f8f8f6] border border-[#d6d6d6] px-3.5 py-2.5 font-sf-regular text-xs text-[#8e8e8e]">
          {tr('Tap here to type your comment & rating...', 'মন্তব্য ও রেটিং দিতে এখানে ট্যাপ করে লিখুন...')}
        </div>
      </section>

      {/* Responsive Feedback & 5-Star Rating Popup Card (Portal + full backdrop + keyboard-safe visualViewport) */}
      {typeof document !== 'undefined' &&
        showFeedbackModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[10000] bg-black/60 backdrop-blur-xs"
            onClick={() => !sendingFeedback && setShowFeedbackModal(false)}
          >
            <div
              style={{
                top: `${vvRect.top}px`,
                height: vvRect.height ? `${vvRect.height}px` : '100dvh',
              }}
              className="fixed left-0 right-0 flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
              onClick={() => !sendingFeedback && setShowFeedbackModal(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[420px] max-h-full overflow-y-auto rounded-[24px] bg-white border border-[#d6d6d6] shadow-2xl p-4 sm:p-5 space-y-3 text-[#141414] my-auto"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-sf-bold text-sm sm:text-base text-[#141414]">
                      {tr('Share Your Feedback', 'আপনার মতামত জানান')}
                    </h3>
                    <p className="font-sf-regular text-[11px] text-[#626262] mt-0.5">
                      {tr('Tell us how you feel or how we can improve the app.', 'অ্যাপটি কেমন লাগছে বা কীভাবে আরও ভালো করা যায় লিখুন।')}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={sendingFeedback}
                    onClick={() => setShowFeedbackModal(false)}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f3f3f1] text-[#626262] hover:text-black shrink-0 cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* 5-Star Rating Selector inside same Comment Card */}
                <div className="flex items-center justify-between rounded-[14px] bg-[#f8f8f6] border border-[#e5e6e1] px-3.5 py-2.5">
                  <span className="font-sf-bold text-xs text-[#141414]">
                    {tr('Your Rating', 'আপনার রেটিং')}
                  </span>
                  <div className="flex items-center gap-1 sm:gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFeedbackRating(star)}
                        className="p-0.5 transition-transform active:scale-90 cursor-pointer"
                        title={`${star}/5`}
                      >
                        <Star
                          size={20}
                          className={
                            star <= feedbackRating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-[#c9c9c7]'
                          }
                        />
                      </button>
                    ))}
                    <span className="ml-1 font-sf-bold text-xs text-[#626262]">
                      {n(feedbackRating)}/{n(5)}
                    </span>
                  </div>
                </div>

                {/* Responsive Typing Area — Enter sends */}
                <textarea
                  id="app-feedback-comment"
                  name="app_feedback_comment"
                  rows={3}
                  autoFocus
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      if (!sendingFeedback) handleSubmitFeedback();
                    }
                  }}
                  placeholder={tr('Write your comment here... (Enter to send)', 'এখানে আপনার মন্তব্য লিখুন... (পাঠাতে Enter চাপুন)')}
                  className="w-full rounded-[14px] bg-[#f8f8f6] border border-[#d6d6d6] focus:border-red-500 p-3 font-sf-regular text-sm text-[#141414] placeholder:text-[#8e8e8e] outline-none resize-none transition-colors"
                />

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="font-sf-regular text-[10px] text-[#8e8e8e] truncate">
                    {userEmail ? `${tr('From:', 'প্রেরক:')} ${userEmail}` : ''}
                  </span>
                  <button
                    type="button"
                    disabled={sendingFeedback || !feedbackComment.trim()}
                    onClick={handleSubmitFeedback}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#141414] hover:bg-black disabled:opacity-40 text-white font-sf-bold text-xs transition-colors cursor-pointer shrink-0"
                  >
                    {sendingFeedback ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                    <span>{tr('Send', 'পাঠান')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Grouped iOS List Menu (like reference image) */}
      <div className="rounded-[20px] bg-white border border-[#d6d6d6] shadow-sm overflow-hidden divide-y divide-[#e5e6e1]">
        {/* Row 1: Why Ami Bachelor? */}
        <button
          onClick={() => setActiveDialog(activeDialog === 'why' ? null : 'why')}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <span className="font-sf-semibold text-xs sm:text-[13px] text-[#141414]">
            {tr('Why Ami Bachelor?', 'কেন আমি ব্যাচেলর?')}
          </span>
          <ChevronRight size={16} className={`text-[#8e8e8e] transition-transform ${activeDialog === 'why' ? 'rotate-90' : ''}`} />
        </button>
        {activeDialog === 'why' && (
          <div className="p-4 bg-[#f8f8f6] text-xs font-sf-regular text-[#4a4a4a] leading-relaxed space-y-2 text-left">
            <p>
              {tr(
                "In traditional messes across Bangladesh, monthly calculations are maintained on handwritten paper notebooks (khata). When paper gets lost or numbers don't add up, conflicts arise among roommates.",
                'বাংলাদেশের সাধারণ মেসগুলোতে মাসিক হিসাব হাতে লেখা খাতায় রাখা হয়। খাতা হারিয়ে গেলে বা হিসাবে গড়মিল হলে রুমমেটদের মধ্যে ভুল বোঝাবুঝি তৈরি হয়।'
              )}
            </p>
            <p>
              {tr(
                'Ami Bachelor automates everything with live cloud sync: meal rates are dynamically calculated, bazar expenses are verified, and individual balances (credit/due) are generated transparently.',
                'আমি ব্যাচেলর লাইভ ক্লাউড সিঙ্কের মাধ্যমে সবকিছু স্বয়ংক্রিয়ভাবে করে: মিল রেট নিজেই হিসাব হয়, বাজারের খরচ যাচাই থাকে এবং সবার জমা বা বাকি স্বচ্ছভাবে দেখা যায়।'
              )}
            </p>
          </div>
        )}

        {/* Row 2: Core Features */}
        <button
          onClick={() => setActiveDialog(activeDialog === 'features' ? null : 'features')}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <span className="font-sf-semibold text-xs sm:text-[13px] text-[#141414]">
            {tr('Core Platform Features', 'মূল ফিচারসমূহ')}
          </span>
          <ChevronRight size={16} className={`text-[#8e8e8e] transition-transform ${activeDialog === 'features' ? 'rotate-90' : ''}`} />
        </button>
        {activeDialog === 'features' && (
          <div className="p-4 bg-[#f8f8f6] text-xs font-sf-regular text-[#4a4a4a] leading-relaxed space-y-1.5 text-left">
            {lang === 'bn' ? (
              <>
                <p>• <strong>দৈনিক বাজার তালিকা:</strong> খরচসহ রিয়েল-টাইম বাজার চেকলিস্ট।</p>
                <p>• <strong>মিল স্প্রেডশিট:</strong> সবার প্রতিদিনের মিল ও স্বয়ংক্রিয় মোট হিসাব।</p>
                <p>• <strong>ব্যক্তিগত হিসাব:</strong> এক ক্লিকেই রসিদ ও বাকি/জমার বিবরণী।</p>
                <p>• <strong>ManagerBro বট:</strong> সরাসরি টেলিগ্রাম থেকেই মিল ও খরচ যোগ করুন।</p>
                <p>• <strong>অফলাইন PWA সাপোর্ট:</strong> ব্রাউজার বার ছাড়াই অ্যাপের মতো ব্যবহার।</p>
              </>
            ) : (
              <>
                <p>• <strong>Daily Bazar Checklist:</strong> Check off grocery items in real-time with purchase costs.</p>
                <p>• <strong>Meal Spreadsheet:</strong> Breakfast, Lunch, and Dinner tracker with auto sums.</p>
                <p>• <strong>Individual Accounts:</strong> One-click money receipt slips and due/credit statements.</p>
                <p>• <strong>ManagerBro Bot:</strong> Add meals and expenses straight from Telegram.</p>
                <p>• <strong>Offline PWA Support:</strong> Works full-screen on iPhone and Android with zero browser bars.</p>
              </>
            )}
          </div>
        )}

        {/* Row 3: Privacy & Security */}
        <button
          onClick={() => setActiveDialog(activeDialog === 'privacy' ? null : 'privacy')}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <span className="font-sf-semibold text-xs sm:text-[13px] text-[#141414]">
            {tr('Privacy & Security', 'গোপনীয়তা ও নিরাপত্তা')}
          </span>
          <ChevronRight size={16} className={`text-[#8e8e8e] transition-transform ${activeDialog === 'privacy' ? 'rotate-90' : ''}`} />
        </button>
        {activeDialog === 'privacy' && (
          <div className="p-4 bg-[#f8f8f6] text-xs font-sf-regular text-[#4a4a4a] leading-relaxed space-y-2 text-left">
            <p>
              {tr(
                'Your hostel data is protected by Supabase Row-Level Security (RLS). Only approved members of your hostel can view your mess records.',
                'আপনার হোস্টেলের ডেটা সুপাবেজ Row-Level Security (RLS) দ্বারা সুরক্ষিত। শুধুমাত্র অনুমোদিত সদস্যরাই আপনার মেসের হিসাব দেখতে পারবেন।'
              )}
            </p>
            <p>
              {tr(
                'We do not track personal cookies, sell user metrics, or inject ads.',
                'আমরা কোনো ব্যক্তিগত কুকি ট্র্যাক করি না, তথ্য বিক্রি করি না বা বিজ্ঞাপন দেখাই না।'
              )}
            </p>
            <p>
              <a
                href="/privacy"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-red-600 font-sf-bold hover:underline"
              >
                {tr('Read Full Privacy Policy', 'সম্পূর্ণ প্রাইভেসি পলিসি পড়ুন')} <ExternalLink size={12} />
              </a>
            </p>
          </div>
        )}

        {/* Row 4: Community Standards & Fair Use */}
        <button
          onClick={() => setActiveDialog(activeDialog === 'standards' ? null : 'standards')}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <span className="font-sf-semibold text-xs sm:text-[13px] text-[#141414]">
            {tr('Community Standards & Support', 'নীতিমালা ও সহায়তা')}
          </span>
          <ChevronRight size={16} className={`text-[#8e8e8e] transition-transform ${activeDialog === 'standards' ? 'rotate-90' : ''}`} />
        </button>
        {activeDialog === 'standards' && (
          <div className="p-4 bg-[#f8f8f6] text-xs font-sf-regular text-[#4a4a4a] leading-relaxed space-y-2 text-left">
            <p>
              {lang === 'bn' ? (
                <>সঠিক হিসাব ও সময়মতো এন্ট্রির জন্য ম্যানেজার দায়িত্বশীল থাকবেন। কোনো বাগ, পরামর্শ বা সহায়তার প্রয়োজনে টেলিগ্রামে <strong>@nurhasan4421</strong>-এ যোগাযোগ করুন।</>
              ) : (
                <>Managers are responsible for fair calculation rules and timely entries. If you encounter any bugs, feature requests, or need custom deployment, reach out directly on Telegram to <strong>@nurhasan4421</strong>.</>
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

