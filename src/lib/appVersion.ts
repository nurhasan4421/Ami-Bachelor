export const CURRENT_APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.1.0';

export const DISMISSED_UPDATE_KEY = 'ami_dismissed_update_version';
export const JUST_UPDATED_KEY = 'ami_just_updated_version';

export interface AppReleaseInfo {
  version: string;
  releasedAt?: string;
  titleEn?: string;
  titleBn?: string;
  notesEn?: string[];
  notesBn?: string[];
}

function parseSemverParts(v: string): number[] {
  return String(v || '0.0.0')
    .replace(/^v/i, '')
    .split('.')
    .slice(0, 3)
    .map((part) => {
      const m = part.match(/\d+/);
      return m ? parseInt(m[0], 10) : 0;
    });
}

/** Returns true strictly when `latest` is newer than `current` (major.minor.patch). */
export function isNewerVersion(latest: string, current: string = CURRENT_APP_VERSION): boolean {
  const a = parseSemverParts(latest);
  const b = parseSemverParts(current);
  const len = Math.max(a.length, b.length, 3);
  for (let i = 0; i < len; i++) {
    const av = a[i] || 0;
    const bv = b[i] || 0;
    if (av > bv) return true;
    if (av < bv) return false;
  }
  return false;
}

/** Fetches /version.json uncached so newly deployed updates are immediately visible. */
export async function fetchLatestRelease(): Promise<AppReleaseInfo | null> {
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || typeof data.version !== 'string' || !data.version.trim()) return null;
    return {
      version: data.version.trim(),
      releasedAt: typeof data.releasedAt === 'string' ? data.releasedAt : undefined,
      titleEn: typeof data.titleEn === 'string' ? data.titleEn : undefined,
      titleBn: typeof data.titleBn === 'string' ? data.titleBn : undefined,
      notesEn: Array.isArray(data.notesEn) ? data.notesEn.map(String) : [],
      notesBn: Array.isArray(data.notesBn) ? data.notesBn.map(String) : [],
    };
  } catch {
    return null;
  }
}

/** Clears old SW/runtime caches, fetches the latest entrypoint, marks completion, and reloads. */
export async function performAppUpdate(
  targetVersion: string,
  onProgress: (percent: number, stage: 'cache' | 'fetch' | 'reload') => void
): Promise<void> {
  onProgress(18, 'cache');

  if (typeof navigator !== 'undefined' && navigator.serviceWorker?.getRegistrations) {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        regs.map(async (reg) => {
          try {
            await reg.update();
          } catch {}
          try {
            await reg.unregister();
          } catch {}
        })
      );
    } catch {}
  }

  onProgress(48, 'cache');

  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    } catch {}
  }

  onProgress(78, 'fetch');

  try {
    await fetch(`/?_upd=${encodeURIComponent(targetVersion)}_${Date.now()}`, {
      cache: 'no-store',
    });
  } catch {}

  onProgress(100, 'reload');

  try {
    sessionStorage.setItem(JUST_UPDATED_KEY, targetVersion);
  } catch {}
  try {
    localStorage.removeItem(DISMISSED_UPDATE_KEY);
  } catch {}

  await new Promise((r) => setTimeout(r, 380));

  const amiDesktop = (window as any).amiDesktop;
  if (amiDesktop?.reloadIgnoringCache) {
    await amiDesktop.reloadIgnoringCache();
  } else {
    window.location.reload();
  }
}
