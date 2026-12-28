import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useLanguage } from './i18n';
import { supabase } from '../supabaseClient';

export type UiVersion = 'ui1' | 'ui2' | 'ui3' | 'ui4' | 'ui5' | 'ui6' | 'ui7';
export type ColorMode = 'light' | 'dark';

export const UI_VERSION_STORAGE_KEY = 'ami_ui_version';
export const COLOR_MODE_STORAGE_KEY = 'ami_color_mode';

const VALID_UI_VERSIONS: readonly UiVersion[] = ['ui1', 'ui2', 'ui3', 'ui4', 'ui5', 'ui6', 'ui7'];

export function isValidUiVersion(v: unknown): v is UiVersion {
  return typeof v === 'string' && (VALID_UI_VERSIONS as readonly string[]).includes(v);
}

interface UiThemeContextValue {
  uiVersion: UiVersion;
  setUiVersion: (version: UiVersion) => void;
  /** True for all modern card/dock/onboarding UIs (ui2..ui7) */
  isUi2: boolean;
  /** True strictly for Zen Ledger layout architecture (ui6) */
  isUi6: boolean;
  /** True strictly for Nuvora Monochrome + Orange Bento architecture (ui7) */
  isUi7: boolean;
  colorMode: ColorMode;
  isDark: boolean;
  setColorMode: (mode: ColorMode) => void;
  toggleColorMode: () => void;
  globalBotDeactivated: boolean;
  globalBotHidden: boolean;
  refreshPlatformConfig: () => Promise<void>;
}

const UiThemeContext = createContext<UiThemeContextValue>({
  uiVersion: 'ui2',
  setUiVersion: () => {},
  isUi2: true,
  isUi6: false,
  isUi7: false,
  colorMode: 'light',
  isDark: false,
  setColorMode: () => {},
  toggleColorMode: () => {},
  globalBotDeactivated: false,
  globalBotHidden: false,
  refreshPlatformConfig: async () => {},
});

function getMetaThemeColor(uiVersion: UiVersion, colorMode: ColorMode): string {
  if (colorMode === 'dark') {
    if (uiVersion === 'ui3') return '#111111';
    if (uiVersion === 'ui4') return '#000000';
    if (uiVersion === 'ui5') return '#03195b';
    if (uiVersion === 'ui6') return '#0E1110';
    if (uiVersion === 'ui7') return '#141414';
    return '#0b0e0b';
  }
  switch (uiVersion) {
    case 'ui1':
      return '#f3f3f1';
    case 'ui2':
      return '#ffffff';
    case 'ui3':
      return '#F7F8FC';
    case 'ui4':
      return '#FFFFFF';
    case 'ui5':
      return '#eaf3ff';
    case 'ui6':
      return '#FAF8F5';
    case 'ui7':
      return '#F2F3F0';
  }
}

export function UiThemeProvider({ children }: { children: React.ReactNode }) {
  const [uiVersion, setUiVersionState] = useState<UiVersion>(() => {
    try {
      const saved = localStorage.getItem(UI_VERSION_STORAGE_KEY);
      if (isValidUiVersion(saved)) return saved;
      return 'ui2';
    } catch {
      return 'ui2';
    }
  });

  const [colorMode, setColorModeState] = useState<ColorMode>(() => {
    try {
      const saved = localStorage.getItem(COLOR_MODE_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
      return 'light';
    } catch {
      return 'light';
    }
  });

  const [globalBotDeactivated, setGlobalBotDeactivated] = useState(false);
  const [globalBotHidden, setGlobalBotHidden] = useState(false);

  const refreshPlatformConfig = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc('get_public_platform_config');
      if (error || !data) return;
      const cfg = Array.isArray(data) ? data[0] : data;
      if (!cfg) return;
      if (typeof cfg.global_bot_deactivated === 'boolean') {
        setGlobalBotDeactivated(cfg.global_bot_deactivated);
      }
      if (typeof cfg.global_bot_hidden === 'boolean') {
        setGlobalBotHidden(cfg.global_bot_hidden);
      }
      if (isValidUiVersion(cfg.default_ui_version)) {
        setUiVersionState(cfg.default_ui_version);
      }
    } catch {}
  }, []);

  useEffect(() => {
    refreshPlatformConfig();

    const channel = supabase
      .channel('public-platform-config-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'platform_settings' },
        () => {
          refreshPlatformConfig();
        }
      )
      .subscribe();

    const onFocus = () => {
      refreshPlatformConfig();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      window.removeEventListener('focus', onFocus);
      supabase.removeChannel(channel);
    };
  }, [refreshPlatformConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(UI_VERSION_STORAGE_KEY, uiVersion);
    } catch {}
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-ui-theme', uiVersion);
    }
  }, [uiVersion]);

  useEffect(() => {
    try {
      localStorage.setItem(COLOR_MODE_STORAGE_KEY, colorMode);
    } catch {}
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-color-mode', colorMode);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', getMetaThemeColor(uiVersion, colorMode));
      }
    }
  }, [colorMode, uiVersion]);

  const setUiVersion = useCallback((version: UiVersion) => {
    setUiVersionState(version);
  }, []);

  const setColorMode = useCallback((mode: ColorMode) => {
    setColorModeState(mode);
  }, []);

  const toggleColorMode = useCallback(() => {
    setColorModeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return (
    <UiThemeContext.Provider
      value={{
        uiVersion,
        setUiVersion,
        isUi2: uiVersion !== 'ui1',
        isUi6: uiVersion === 'ui6',
        isUi7: uiVersion === 'ui7',
        colorMode,
        isDark: colorMode === 'dark',
        setColorMode,
        toggleColorMode,
        globalBotDeactivated,
        globalBotHidden,
        refreshPlatformConfig,
      }}
    >
      {children}
    </UiThemeContext.Provider>
  );
}

export function useUiTheme() {
  return useContext(UiThemeContext);
}

export function getBrandLogoSrc(theme: boolean | UiVersion, isDark = false): string {
  const version: UiVersion =
    typeof theme === 'boolean' ? (theme ? 'ui2' : 'ui1') : theme;
  switch (version) {
    case 'ui1':
      return isDark ? '/logo-ui1-dark.png' : '/logo.png';
    case 'ui2':
      return isDark ? '/logo-ui2-dark.png' : '/logo-ui2.png';
    case 'ui3':
      return isDark ? '/logo-ui3-dark.png' : '/logo-ui3.png';
    case 'ui4':
      return isDark ? '/logo-ui4-dark.png' : '/logo-ui4.png';
    case 'ui5':
      return isDark ? '/logo-ui5-dark.png' : '/logo-ui5.png';
    case 'ui6':
      return isDark ? '/logo-ui6-dark.png' : '/logo-ui6.png';
    case 'ui7':
      return isDark ? '/logo-ui7-dark.png' : '/logo-ui7.png';
  }
}

const UI_THEME_OPTIONS: Array<{
  id: UiVersion;
  label: string;
  subtitleEn: string;
  subtitleBn: string;
  swatch: string;
  activeClass: string;
}> = [
  {
    id: 'ui1',
    label: 'UI 1',
    subtitleEn: 'Classic Red',
    subtitleBn: 'ক্লাসিক লাল',
    swatch: '#ff0000',
    activeClass: 'bg-white text-[#141414] border-[#d6d6d6] shadow-xs',
  },
  {
    id: 'ui2',
    label: 'UI 2',
    subtitleEn: 'Neo Lime',
    subtitleBn: 'নিও লাইম',
    swatch: '#b4f000',
    activeClass: 'bg-[#132a0a] text-[#b4f000] border-[#132a0a] shadow-xs',
  },
  {
    id: 'ui3',
    label: 'UI 3',
    subtitleEn: 'Electric Blue',
    subtitleBn: 'ইলেকট্রিক নীল',
    swatch: '#3B46F2',
    activeClass: 'bg-[#3B46F2] text-white border-[#2635D9] shadow-xs',
  },
  {
    id: 'ui4',
    label: 'UI 4',
    subtitleEn: 'Gold Navy',
    subtitleBn: 'সোনালি নেভি',
    swatch: '#FCA311',
    activeClass: 'bg-[#14213D] text-[#FCA311] border-[#14213D] shadow-xs',
  },
  {
    id: 'ui5',
    label: 'UI 5',
    subtitleEn: 'Liquid Glass',
    subtitleBn: 'লিকুইড গ্লাস',
    swatch: '#3781fc',
    activeClass: 'bg-gradient-to-r from-[#1951fc] to-[#0b2cb1] text-[#cbe9fd] border-[#3781fc] shadow-xs',
  },
  {
    id: 'ui6',
    label: 'UI 6',
    subtitleEn: 'Zen Ledger',
    subtitleBn: 'জেন লেজার',
    swatch: '#0F5C4D',
    activeClass: 'bg-[#0F5C4D] text-[#FAF8F5] border-[#0F5C4D] shadow-xs',
  },
  {
    id: 'ui7',
    label: 'UI 7',
    subtitleEn: 'Tangerine Mono',
    subtitleBn: 'ট্যাঞ্জারিন মনো',
    swatch: '#F6671E',
    activeClass: 'bg-[#141414] text-[#FC8748] border-[#141414] shadow-xs',
  },
];

/**
 * Multi-theme picker rendered strictly inside Super Admin Panel.
 */
export function UiVersionDualSwitch({
  compact = false,
  className = '',
  onChangeVersion,
}: {
  compact?: boolean;
  className?: string;
  onChangeVersion?: (next: UiVersion) => void;
}) {
  const { uiVersion, setUiVersion } = useUiTheme();
  const { tr } = useLanguage();

  const btnBase = compact ? 'px-2.5 py-1.5 text-[10px]' : 'px-3 py-1.5 text-[11px]';

  const handleSelect = (next: UiVersion) => {
    setUiVersion(next);
    onChangeVersion?.(next);
  };

  return (
    <div
      role="group"
      aria-label={tr('UI Version', 'ইউআই সংস্করণ')}
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl border border-[#d6d6d6] bg-[#f3f3f1] select-none ${className}`}
    >
      {UI_THEME_OPTIONS.map((opt) => {
        const active = uiVersion === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => handleSelect(opt.id)}
            title={tr(opt.subtitleEn, opt.subtitleBn)}
            className={`inline-flex items-center gap-1.5 rounded-xl border font-sf-bold leading-tight transition-all cursor-pointer ${btnBase} ${
              active
                ? opt.activeClass
                : 'border-transparent text-[#626262] hover:text-[#141414] hover:bg-white/60'
            }`}
          >
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0 border border-black/15"
              style={{ backgroundColor: opt.swatch }}
            />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
