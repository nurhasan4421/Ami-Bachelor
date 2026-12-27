import React from 'react';
import { Home, BarChart3, Plus, Wallet, Settings } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import type { DashboardView } from '@/components/DashboardShared';

interface Ui2BottomNavProps {
  activeView: DashboardView;
  onNavigate: (view: DashboardView) => void;
  isManager?: boolean;
}

/**
 * Attachment-inspired floating deep-forest (#132a0a) rounded pill navigation bar
 * with Volt Lime (#b4f000) active highlight bubble.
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
      <div className="flex items-center justify-between rounded-[34px] bg-[#132a0a] px-2.5 py-2 shadow-2xl shadow-[#0d1d06]/35 border border-[#244617]">
        {navItems.map((item) => {
          const isActive = item.matchViews.includes(activeView);
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => handleTap(item.view)}
              aria-label={item.label}
              title={item.label}
              className={`group relative flex items-center justify-center rounded-full transition-all duration-200 cursor-pointer active:scale-95 ${
                isActive
                  ? 'h-[44px] px-4 bg-[#b4f000] text-[#132a0a] shadow-md gap-1.5'
                  : item.isCenter
                  ? 'h-[44px] w-[44px] bg-white/15 text-[#b4f000] hover:bg-white/25'
                  : 'h-[44px] w-[44px] text-white/75 hover:text-white hover:bg-white/10'
              }`}
            >
              {item.icon}
              {isActive && (
                <span className="font-sf-bold text-[11px] tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
