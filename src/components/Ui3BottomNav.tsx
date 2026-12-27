import React from 'react';
import { Home, BarChart2, Plus, CreditCard, User } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import type { DashboardView } from '@/components/DashboardShared';

interface Ui3BottomNavProps {
  activeView: DashboardView;
  onNavigate: (view: DashboardView) => void;
}

/**
 * Tally°-inspired detached matte obsidian pill dock (#141414) with an
 * elevated central signal vermilion (#EA4C2B) circular action button.
 */
export function Ui3BottomNav({ activeView, onNavigate }: Ui3BottomNavProps) {
  const { tr } = useLanguage();

  const handleTap = (view: DashboardView) => {
    onNavigate(view);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  return (
    <nav
      aria-label={tr('Primary Navigation', 'প্রধান নেভিগেশন')}
      className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+14px)] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-32px)] max-w-[390px] md:max-w-[440px]"
    >
      <div className="flex items-center justify-between rounded-[34px] bg-[#141414] px-3 py-2 shadow-[0_12px_30px_rgba(0,0,0,0.24)] border border-white/10">
        {/* 1. Home */}
        <button
          type="button"
          onClick={() => handleTap('dashboard')}
          aria-label={tr('Home', 'হোম')}
          title={tr('Home', 'হোম')}
          className={`h-[42px] w-[48px] rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
            activeView === 'dashboard'
              ? 'bg-white/12 text-white'
              : 'text-[#787875] hover:text-white'
          }`}
        >
          <Home size={19} strokeWidth={activeView === 'dashboard' ? 2.4 : 2} />
        </button>

        {/* 2. Meals & Analytics */}
        <button
          type="button"
          onClick={() => handleTap('meals')}
          aria-label={tr('Meals', 'মিল')}
          title={tr('Meal Details', 'মিলের হিসাব')}
          className={`h-[42px] w-[48px] rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
            activeView === 'meals' || activeView === 'availability'
              ? 'bg-white/12 text-white'
              : 'text-[#787875] hover:text-white'
          }`}
        >
          <BarChart2 size={19} strokeWidth={activeView === 'meals' ? 2.4 : 2} />
        </button>

        {/* 3. Elevated Central Vermilion Grocery / Log CTA */}
        <button
          type="button"
          onClick={() => handleTap('expenses')}
          aria-label={tr('Grocery & Log', 'বাজার ও এন্ট্রি')}
          title={tr('Grocery & Expense Log', 'বাজার ও খরচ')}
          className={`-translate-y-2 h-[48px] w-[48px] rounded-full bg-[#EA4C2B] hover:bg-[#d54122] text-white flex items-center justify-center shadow-lg shadow-[#EA4C2B]/35 ring-4 ring-[#F2F2EE] transition-transform active:scale-92 cursor-pointer ${
            activeView === 'expenses' ? 'scale-105' : ''
          }`}
        >
          <Plus size={22} strokeWidth={2.6} />
        </button>

        {/* 4. Accounts & MMC */}
        <button
          type="button"
          onClick={() => handleTap('accounts')}
          aria-label={tr('Accounts', 'হিসাব')}
          title={tr('Accounts & MMC', 'অ্যাকাউন্টস ও MMC')}
          className={`h-[42px] w-[48px] rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
            activeView === 'accounts' || activeView === 'fixed-costs' || activeView === 'timeline'
              ? 'bg-white/12 text-white'
              : 'text-[#787875] hover:text-white'
          }`}
        >
          <CreditCard size={19} strokeWidth={activeView === 'accounts' ? 2.4 : 2} />
        </button>

        {/* 5. Profile / Settings */}
        <button
          type="button"
          onClick={() => handleTap('settings')}
          aria-label={tr('Settings', 'সেটিংস')}
          title={tr('Settings & Manage', 'সেটিংস')}
          className={`h-[42px] w-[48px] rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
            activeView === 'settings' || activeView === 'manage-hostel' || activeView === 'about'
              ? 'bg-white/12 text-white'
              : 'text-[#787875] hover:text-white'
          }`}
        >
          <User size={19} strokeWidth={activeView === 'settings' ? 2.4 : 2} />
        </button>
      </div>
    </nav>
  );
}
