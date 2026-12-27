import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Sparkles, LayoutGrid } from 'lucide-react';
import { useLanguage } from './i18n';

export type UiVersion = 'ui1' | 'ui2';

export const UI_VERSION_STORAGE_KEY = 'ami_ui_version';

interface UiThemeContextValue {
  uiVersion: UiVersion;
  setUiVersion: (version: UiVersion) => void;
  isUi2: boolean;
}

const UiThemeContext = createContext<UiThemeContextValue>({
  uiVersion: 'ui1',
  setUiVersion: () => {},
  isUi2: false,
});

export function UiThemeProvider({ children }: { children: React.ReactNode }) {
  const [uiVersion, setUiVersionState] = useState<UiVersion>(() => {
    try {
      const saved = localStorage.getItem(UI_VERSION_STORAGE_KEY);
      return saved === 'ui2' ? 'ui2' : 'ui1';
    } catch {
      return 'ui1';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(UI_VERSION_STORAGE_KEY, uiVersion);
    } catch {}
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-ui-theme', uiVersion);
    }
  }, [uiVersion]);

  const setUiVersion = useCallback((version: UiVersion) => {
    setUiVersionState(version);
  }, []);

  return (
    <UiThemeContext.Provider
      value={{
        uiVersion,
        setUiVersion,
        isUi2: uiVersion === 'ui2',
      }}
    >
      {children}
    </UiThemeContext.Provider>
  );
}

export function useUiTheme() {
  return useContext(UiThemeContext);
}

export function getBrandLogoSrc(isUi2: boolean): string {
  return isUi2 ? '/logo-ui2.png' : '/logo.png';
}

/**
 * Compact dual switcher for toggling between UI 1 (Classic) and UI 2 (Neo Lime)
 * in Settings, Onboarding, and Sign-In header.
 */
export function UiVersionDualSwitch({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  const { uiVersion, setUiVersion } = useUiTheme();
  const { tr } = useLanguage();

  return (
    <div
      role="group"
      aria-label={tr('UI Version', 'ইউআই সংস্করণ')}
      className={`inline-flex items-center p-0.5 rounded-full border select-none ${
        uiVersion === 'ui2'
          ? 'bg-[#f4f6ee] border-[#dde2cf]'
          : 'bg-[#e5e6e1] border-[#d6d6d6]'
      } ${className}`}
    >
      <button
        type="button"
        onClick={() => setUiVersion('ui1')}
        className={`inline-flex items-center gap-1 rounded-full font-sf-bold leading-tight transition-all cursor-pointer ${
          compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1 text-[11px]'
        } ${
          uiVersion === 'ui1'
            ? 'bg-white text-[#141414] shadow-xs'
            : 'text-[#626262] hover:text-[#141414]'
        }`}
      >
        <LayoutGrid size={11} />
        <span>{tr('UI 1', 'UI 1')}</span>
      </button>
      <button
        type="button"
        onClick={() => setUiVersion('ui2')}
        className={`inline-flex items-center gap-1 rounded-full font-sf-bold leading-tight transition-all cursor-pointer ${
          compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1 text-[11px]'
        } ${
          uiVersion === 'ui2'
            ? 'bg-[#132a0a] text-[#b4f000] shadow-xs'
            : 'text-[#626262] hover:text-[#132a0a]'
        }`}
      >
        <Sparkles size={11} />
        <span>{tr('UI 2', 'UI 2')}</span>
      </button>
    </div>
  );
}
