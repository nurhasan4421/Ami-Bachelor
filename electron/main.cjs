const { app, BrowserWindow, Menu, shell, session, ipcMain } = require('electron');
const path = require('path');
const http = require('http');
const crypto = require('crypto');

const LIVE_APP_URL = 'https://amibachelor.nurhasan.dev/';
const LIVE_APP_ORIGIN = 'https://amibachelor.nurhasan.dev';
const AUTH_RELAY_BASE = 'https://amibachelor.nurhasan.dev/api/desktop-auth-start';

let mainWindow = null;
let pendingAuthCleanup = null;
let pendingAuthResolveUrl = null;

function isAllowedInternalUrl(targetUrl) {
  return (
    !targetUrl ||
    targetUrl === 'about:blank' ||
    targetUrl.startsWith('blob:') ||
    targetUrl.startsWith('data:text/html') ||
    targetUrl.startsWith(LIVE_APP_ORIGIN)
  );
}

function isAllowedExternalUrl(targetUrl) {
  try {
    const parsed = new URL(targetUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function buildOfflineFallbackHtml() {
  const retryUrl = JSON.stringify(LIVE_APP_URL);
  return `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Ami Bachelor — Offline</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #f3f3f1; color: #141414; display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; padding: 24px; }
    .card { background: #fff; border: 1px solid #d6d6d6; border-radius: 24px; padding: 28px; max-width: 360px; text-align: center; box-shadow: 0 12px 30px rgba(0,0,0,0.06); }
    h1 { font-size: 18px; margin: 0 0 8px; }
    p { font-size: 13px; color: #626262; margin: 0 0 18px; line-height: 1.5; }
    button { background: #dc2626; color: #fff; border: none; font-weight: 700; font-size: 13px; padding: 11px 22px; border-radius: 999px; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Unable to Connect</h1>
    <p>Ami Bachelor requires an internet connection to sync live updates and hostel data. Check your connection and try again.</p>
    <button onclick="window.location.replace(${retryUrl})">Retry Connection</button>
  </div>
</body>
</html>`)}`;
}

function buildAppMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' },
              { type: 'separator' },
              { role: 'services' },
              { type: 'separator' },
              { role: 'hide' },
              { role: 'hideOthers' },
              { role: 'unhide' },
              { type: 'separator' },
              { role: 'quit' },
            ],
          },
        ]
      : []),
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac ? [{ type: 'separator' }, { role: 'front' }] : [{ role: 'close' }]),
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1120,
    height: 780,
    minWidth: 380,
    minHeight: 620,
    backgroundColor: '#f3f3f1',
    title: 'Ami Bachelor',
    icon: path.join(__dirname, '../build/icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedInternalUrl(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 960,
          height: 820,
          title: 'Ami Bachelor — Report',
          backgroundColor: '#ffffff',
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            webSecurity: true,
          },
        },
      };
    }

    if (isAllowedExternalUrl(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, _errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame) return;
    // Ignore benign aborted navigation (-3)
    if (errorCode === -3) return;
    if (validatedURL && validatedURL.startsWith(LIVE_APP_ORIGIN)) {
      mainWindow.loadURL(buildOfflineFallbackHtml());
    }
  });

  mainWindow.loadURL(LIVE_APP_URL);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function cancelPendingGoogleSignIn() {
  pendingAuthResolveUrl = null;
  if (typeof pendingAuthCleanup === 'function') {
    const fn = pendingAuthCleanup;
    pendingAuthCleanup = null;
    fn({ error: 'cancelled' });
  }
}

ipcMain.handle('desktop-reload-app', async () => {
  try {
    await session.defaultSession.clearCache();
  } catch {}
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.reloadIgnoringCache();
  }
  return true;
});

ipcMain.handle('desktop-google-cancel', () => {
  cancelPendingGoogleSignIn();
  return true;
});

ipcMain.handle('desktop-google-signin', () => {
  cancelPendingGoogleSignIn();

  return new Promise((resolve) => {
    const nonce = crypto.randomBytes(24).toString('hex');
    let settled = false;
    let server = null;
    let timeoutId = null;

    const finish = (payload) => {
      if (settled) return;
      settled = true;
      pendingAuthCleanup = null;
      pendingAuthResolveUrl = null;
      if (timeoutId) clearTimeout(timeoutId);
      if (server) {
        try {
          server.close();
        } catch {}
      }
      if (mainWindow && !mainWindow.isDestroyed()) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.focus();
      }
      resolve(payload);
    };

    const verifyAndConsumeParams = (searchParams) => {
      const returnedNonce = searchParams.get('nonce') || '';
      const nonceBufA = Buffer.from(returnedNonce, 'utf8');
      const nonceBufB = Buffer.from(nonce, 'utf8');
      if (nonceBufA.length !== nonceBufB.length || !crypto.timingSafeEqual(nonceBufA, nonceBufB)) {
        return { ok: false, reason: 'invalid_nonce' };
      }

      const accessToken = searchParams.get('access_token');
      const refreshToken = searchParams.get('refresh_token');
      const errMsg = searchParams.get('error_description') || searchParams.get('error');
      if (accessToken && refreshToken) {
        finish({ access_token: accessToken, refresh_token: refreshToken });
        return { ok: true };
      }
      finish({ error: errMsg || 'Sign-in did not return session tokens.' });
      return { ok: false, reason: 'missing_tokens' };
    };

    pendingAuthCleanup = finish;
    pendingAuthResolveUrl = (deepLinkUrl) => {
      try {
        const parsed = new URL(deepLinkUrl);
        const hashParams = parsed.hash ? new URLSearchParams(parsed.hash.slice(1)) : parsed.searchParams;
        verifyAndConsumeParams(hashParams);
      } catch {}
    };

    server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        if (reqUrl.pathname !== '/callback') {
          res.writeHead(404);
          res.end('Not Found');
          return;
        }

        const result = verifyAndConsumeParams(reqUrl.searchParams);
        if (result.reason === 'invalid_nonce') {
          res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<h2>Invalid authentication state. Please try signing in again from Ami Bachelor.</h2>');
          return;
        }

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        if (result.ok) {
          res.end(`<!doctype html><html><body style="font-family:-apple-system,sans-serif;background:#f3f3f1;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0"><div style="background:#fff;padding:28px 32px;border-radius:20px;border:1px solid #d6d6d6;text-align:center;max-width:340px"><h2 style="margin:0 0 8px;color:#141414">Signed In</h2><p style="margin:0;color:#626262;font-size:14px">You are signed in to Ami Bachelor. You can close this browser tab and return to the app.</p></div></body></html>`);
        } else {
          res.end(`<!doctype html><html><body style="font-family:-apple-system,sans-serif;background:#f3f3f1;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0"><div style="background:#fff;padding:28px 32px;border-radius:20px;border:1px solid #d6d6d6;text-align:center;max-width:340px"><h2 style="margin:0 0 8px;color:#dc2626">Sign-In Incomplete</h2><p style="margin:0;color:#626262;font-size:14px">Please return to Ami Bachelor and try again.</p></div></body></html>`);
        }
      } catch (err) {
        res.writeHead(500);
        res.end('Callback error');
        finish({ error: err?.message || 'Sign-in callback error' });
      }
    });

    server.on('error', (err) => {
      finish({ error: err?.message || 'Could not start local sign-in listener' });
    });

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      if (!port) {
        finish({ error: 'Invalid loopback port' });
        return;
      }
      timeoutId = setTimeout(() => finish({ error: 'Sign-in timed out. Please try again.' }), 5 * 60 * 1000);
      const startUrl = `${AUTH_RELAY_BASE}?port=${port}&nonce=${nonce}`;
      shell.openExternal(startUrl);
    });
  });
});

app.on('open-url', (event, incomingUrl) => {
  event.preventDefault();
  if (incomingUrl && incomingUrl.startsWith('amibachelor://') && typeof pendingAuthResolveUrl === 'function') {
    pendingAuthResolveUrl(incomingUrl);
  }
});

app.on('web-contents-created', (_event, contents) => {
  contents.on('will-navigate', (event, navigationUrl) => {
    if (isAllowedInternalUrl(navigationUrl)) return;
    event.preventDefault();
    if (isAllowedExternalUrl(navigationUrl)) {
      shell.openExternal(navigationUrl);
    }
  });
});

app.whenReady().then(() => {
  app.setAsDefaultProtocolClient('amibachelor');

  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(permission === 'notifications' || permission === 'clipboard-read');
  });

  buildAppMenu();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  cancelPendingGoogleSignIn();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
