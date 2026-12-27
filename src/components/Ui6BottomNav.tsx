import React from 'react';
import { Home, Utensils, Plus, Wallet, Settings } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/lib/i18n';
import type { DashboardView } from '@/components/DashboardShared';

interface Ui6BottomNavProps {
  activeView: DashboardView;
  onNavigate: (view: DashboardView) => void;
}

/**
 * UI 6 ("Zen Ledger") full-width anchored bottom sheet navigation bar
 * with top-edge spring indicator gliding across tabs and central elevated '+' action.
 */
export function Ui6BottomNav({ activeView, onNavigate }: Ui6BottomNavProps) {
  const { tr } = useLanguage();

  const handleTap = (view: DashboardView) => {
    onNavigate(view);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  const navItems: Array<{
    view: DashboardView;
    label: string;
    icon: React.ReactNode;
    isCenter?: boolean;
    matchViews: DashboardView[];
  }> = [
    {
      view: 'dashboard',
      label: tr('Ledger', 'হোম'),
      icon: <Home size={19} strokeWidth={2.1} />,
      matchViews: ['dashboard'],
    },
    {
      view: 'meals',
      label: tr('Meals', 'মিল'),
      icon: <Utensils size={18} strokeWidth={2.1} />,
      matchViews: ['meals', 'availability'],
    },
    {
      view: 'expenses',
      label: tr('Grocery', 'বাজার'),
      icon: <Plus size={20} strokeWidth={2.6} />,
      isCenter: true,
      matchViews: ['expenses'],
    },
    {
      view: 'accounts',
      label: tr('Accounts', 'হিসাব'),
      icon: <Wallet size={19} strokeWidth={2.1} />,
      matchViews: ['accounts', 'fixed-costs', 'timeline'],
    },
    {
      view: 'settings',
      label: tr('Settings', 'সেটিংস'),
      icon: <Settings size={19} strokeWidth={2.1} />,
      matchViews: ['settings', 'manage-hostel', 'about'],
    },
  ];

  return (
    <nav
      aria-label={tr('Primary Navigation', 'প্রধান নেভিগেশন')}
      className="zen-dock fixed bottom-0 left-0 right-0 z-40 border-t border-[#E9E4DC] bg-[#FAF8F5]/95 backdrop-blur-lg pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-8px_28px_-12px_rgba(22,26,24,0.10)]"
    >
      <div className="mx-auto max-w-[780px] grid grid-cols-5 items-center h-[64px] px-2">
        {navItems.map((item) => {
          const isActive = item.matchViews.includes(activeView);
          if (item.isCenter) {
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleTap(item.view)}
                aria-label={item.label}
                className="relative flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer group"
              >
                {isActive && (
                  <motion.span
                    layoutId="ui6-nav-top-bar"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute top-0 w-9 h-[2.5px] rounded-full bg-[#0F5C4D]"
                  />
                )}
                <motion.div
                  whileTap={{ scale: 0.9 }}
                  animate={{ y: isActive ? -2 : 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  className={`h-9 w-12 rounded-2xl flex items-center justify-center shadow-sm transition-colors ${
                    isActive
                      ? 'bg-[#0F5C4D] text-[#FAF8F5]'
                      : 'bg-[#E05A47] text-white group-hover:brightness-95'
                  }`}
                >
                  {item.icon}
                </motion.div>
                <span
                  className={`text-[10px] font-sf-bold tracking-tight ${
                    isActive ? 'text-[#0F5C4D]' : 'text-[#6B726D]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.view}
              type="button"
              onClick={() => handleTap(item.view)}
              aria-label={item.label}
              className="relative flex flex-col items-center justify-center gap-1 h-full cursor-pointer"
            >
              {isActive && (
                <motion.span
                  layoutId="ui6-nav-top-bar"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute top-0 w-9 h-[2.5px] rounded-full bg-[#0F5C4D]"
                />
              )}
              <motion.span
                animate={{ y: isActive ? -2 : 0, scale: isActive ? 1.08 : 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                className={isActive ? 'text-[#0F5C4D]' : 'text-[#6B726D]'}
              >
                {item.icon}
              </motion.span>
              <span
                className={`text-[10px] font-sf-bold tracking-tight transition-colors ${
                  isActive ? 'text-[#0F5C4D]' : 'text-[#6B726D]'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
