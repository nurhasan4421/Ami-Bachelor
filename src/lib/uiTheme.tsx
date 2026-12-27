import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Sparkles, LayoutGrid } from 'lucide-react';
import { useLanguage } from './i18n';
import { supabase } from '../supabaseClient';

export type UiVersion = 'ui1' | 'ui2';
export type ColorMode = 'light' | 'dark';

export const UI_VERSION_STORAGE_KEY = 'ami_ui_version';
export const COLOR_MODE_STORAGE_KEY = 'ami_color_mode';

interface UiThemeContextValue {
  uiVersion: UiVersion;
  setUiVersion: (version: UiVersion) => void;
  isUi2: boolean;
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
  colorMode: 'light',
  isDark: false,
  setColorMode: () => {},
  toggleColorMode: () => {},
  globalBotDeactivated: false,
  globalBotHidden: false,
  refreshPlatformConfig: async () => {},
});

export function UiThemeProvider({ children }: { children: React.ReactNode }) {
  const [uiVersion, setUiVersionState] = useState<UiVersion>(() => {
    try {
      const saved = localStorage.getItem(UI_VERSION_STORAGE_KEY);
      if (saved === 'ui1' || saved === 'ui2') return saved;
      if (saved === 'ui3') return 'ui2';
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
      if (cfg.default_ui_version === 'ui1' || cfg.default_ui_version === 'ui2') {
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
        themeMeta.setAttribute('content', colorMode === 'dark' ? '#0d100d' : uiVersion === 'ui2' ? '#ffffff' : '#f3f3f1');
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
        isUi2: uiVersion === 'ui2',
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

export function getBrandLogoSrc(isUi2: boolean | UiVersion): string {
  return isUi2 === true || isUi2 === 'ui2' ? '/logo-ui2.png' : '/logo.png';
}

/**
 * Dual-switch toggle rendered strictly inside Super Admin Panel.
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

  const btnBase = compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1 text-[11px]';

  const handleSelect = (next: UiVersion) => {
    setUiVersion(next);
    onChangeVersion?.(next);
  };

  return (
    <div
      role="group"
      aria-label={tr('UI Version', 'ইউআই সংস্করণ')}
      className={`inline-flex items-center p-0.5 rounded-full border select-none shrink-0 ${
        uiVersion === 'ui2'
          ? 'bg-[#f4f6ee] border-[#dde2cf]'
          : 'bg-[#e5e6e1] border-[#d6d6d6]'
      } ${className}`}
    >
      <button
        type="button"
        onClick={() => handleSelect('ui1')}
        className={`inline-flex items-center gap-1 rounded-full font-sf-bold leading-tight transition-all cursor-pointer ${btnBase} ${
          uiVersion === 'ui1'
            ? 'bg-white text-[#141414] shadow-xs'
            : 'text-[#626262] hover:text-[#141414]'
        }`}
      >
        <LayoutGrid size={10} />
        <span>UI 1</span>
      </button>

      <button
        type="button"
        onClick={() => handleSelect('ui2')}
        className={`inline-flex items-center gap-1 rounded-full font-sf-bold leading-tight transition-all cursor-pointer ${btnBase} ${
          uiVersion === 'ui2'
            ? 'bg-[#132a0a] text-[#b4f000] shadow-xs'
            : 'text-[#626262] hover:text-[#132a0a]'
        }`}
      >
        <Sparkles size={10} />
        <span>UI 2</span>
      </button>
    </div>
  );
}
