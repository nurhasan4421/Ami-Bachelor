import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Sparkles, LayoutGrid, Cpu } from 'lucide-react';
import { useLanguage } from './i18n';

export type UiVersion = 'ui1' | 'ui2' | 'ui3';

export const UI_VERSION_STORAGE_KEY = 'ami_ui_version';

interface UiThemeContextValue {
  uiVersion: UiVersion;
  setUiVersion: (version: UiVersion) => void;
  isUi2: boolean;
  isUi3: boolean;
}

const UiThemeContext = createContext<UiThemeContextValue>({
  uiVersion: 'ui1',
  setUiVersion: () => {},
  isUi2: false,
  isUi3: false,
});

export function UiThemeProvider({ children }: { children: React.ReactNode }) {
  const [uiVersion, setUiVersionState] = useState<UiVersion>(() => {
    try {
      const saved = localStorage.getItem(UI_VERSION_STORAGE_KEY);
      if (saved === 'ui2' || saved === 'ui3') return saved;
      return 'ui1';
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
        isUi3: uiVersion === 'ui3',
      }}
    >
      {children}
    </UiThemeContext.Provider>
  );
}

export function useUiTheme() {
  return useContext(UiThemeContext);
}

export function getBrandLogoSrc(ui: UiVersion | boolean): string {
  if (ui === 'ui3') return '/logo-ui3.png';
  if (ui === 'ui2' || ui === true) return '/logo-ui2.png';
  return '/logo.png';
}

/**
 * 3-option segmented selector (UI 1 | UI 2 | UI 3) strictly rendered inside App Settings.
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

  const btnBase = compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1 text-[11px]';

  return (
    <div
      role="group"
      aria-label={tr('UI Version', 'ইউআই সংস্করণ')}
      className={`inline-flex items-center p-0.5 rounded-full border select-none shrink-0 ${
        uiVersion === 'ui3'
          ? 'bg-[#E5E5E1] border-[#D2D2CE]'
          : uiVersion === 'ui2'
          ? 'bg-[#f4f6ee] border-[#dde2cf]'
          : 'bg-[#e5e6e1] border-[#d6d6d6]'
      } ${className}`}
    >
      <button
        type="button"
        onClick={() => setUiVersion('ui1')}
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
        onClick={() => setUiVersion('ui2')}
        className={`inline-flex items-center gap-1 rounded-full font-sf-bold leading-tight transition-all cursor-pointer ${btnBase} ${
          uiVersion === 'ui2'
            ? 'bg-[#132a0a] text-[#b4f000] shadow-xs'
            : 'text-[#626262] hover:text-[#132a0a]'
        }`}
      >
        <Sparkles size={10} />
        <span>UI 2</span>
      </button>

      <button
        type="button"
        onClick={() => setUiVersion('ui3')}
        className={`inline-flex items-center gap-1 rounded-full font-sf-bold leading-tight transition-all cursor-pointer ${btnBase} ${
          uiVersion === 'ui3'
            ? 'bg-[#141414] text-[#EA4C2B] shadow-xs'
            : 'text-[#626262] hover:text-[#141414]'
        }`}
      >
        <Cpu size={10} />
        <span>UI 3</span>
      </button>
    </div>
  );
}
