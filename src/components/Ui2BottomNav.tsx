import React from 'react';
import { Home, BarChart3, Plus, Wallet, Settings } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/lib/i18n';
import type { DashboardView } from '@/components/DashboardShared';

interface Ui2BottomNavProps {
  activeView: DashboardView;
  onNavigate: (view: DashboardView) => void;
  isManager?: boolean;
}

/**
 * Animated floating pill navigation dock styled dynamically by active UI theme CSS variables
 * (UI 2 Neo-Lime, UI 3 Electric Blue, UI 4 Gold Navy, UI 5 Liquid Glass Cobalt).
 */
export function Ui2BottomNav({ activeView, onNavigate }: Ui2BottomNavProps) {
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
      label: tr('Home', 'হোম'),
      icon: <Home size={19} strokeWidth={2.2} />,
      matchViews: ['dashboard'],
    },
    {
      view: 'meals',
      label: tr('Meals', 'মিল'),
      icon: <BarChart3 size={19} strokeWidth={2.2} />,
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
      icon: <Wallet size={19} strokeWidth={2.2} />,
      matchViews: ['accounts', 'fixed-costs', 'timeline'],
    },
    {
      view: 'settings',
      label: tr('Settings', 'সেটিংস'),
      icon: <Settings size={19} strokeWidth={2.2} />,
      matchViews: ['settings', 'manage-hostel', 'about'],
    },
  ];

  return (
    <nav
      aria-label={tr('Primary Navigation', 'প্রধান নেভিগেশন')}
      className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+14px)] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-28px)] max-w-[430px] md:max-w-[480px]"
    >
      <div className="ui-bottom-dock flex items-center justify-between rounded-[34px] px-2.5 py-2 shadow-2xl border">
        {navItems.map((item) => {
          const isActive = item.matchViews.includes(activeView);
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => handleTap(item.view)}
              aria-label={item.label}
              title={item.label}
              className={`ui-dock-btn group relative flex items-center justify-center rounded-full cursor-pointer active:scale-95 transition-colors duration-200 ${
                isActive
                  ? 'h-[44px] px-4 gap-1.5 is-active'
                  : item.isCenter
                  ? 'h-[44px] w-[44px] is-center'
                  : 'h-[44px] w-[44px]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="ui2-bottom-nav-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.8 }}
                  className="ui-dock-active-pill absolute inset-0 rounded-full shadow-md"
                />
              )}
              <motion.span
                animate={{ scale: isActive ? 1.08 : 1 }}
                transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                className="relative z-10 flex items-center justify-center shrink-0"
              >
                {item.icon}
              </motion.span>
              {isActive && (
                <motion.span
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="relative z-10 font-sf-bold text-[11px] tracking-tight whitespace-nowrap"
                >
                  {item.label}
                </motion.span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
