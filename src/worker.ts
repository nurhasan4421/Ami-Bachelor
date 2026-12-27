import { parseMealMessage, parseBazarExpenseMessage, formatDisplayDate, type ParsedMealEntry, type ParsedExpenseEntry } from './lib/telegramMealParser';

interface Env {
  TELEGRAM_BOT_TOKEN?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  ASSETS?: { fetch: (request: Request) => Promise<Response> };
}

let activeBotToken = '9015872115:AAGEvGkOXljmZipHED4slkoYzORxbXrC9lI';
let activeSupabaseUrl = 'https://krxvrfiflyryvjjlyore.supabase.co';
let activeSupabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtyeHZyZmlmbHlyeXZqamx5b3JlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIwODI4NDUsImV4cCI6MjEwNzY1ODg0NX0.Z0OcRPcp9Gzw6_iSHBJpcHtNq6Z3kZbrHS1AHhvfC5s';

const CURRENT_BOT_VERSION = '2.4.1';

const WHATS_NEW_MESSAGE = `🤖 <b>Bot Updated</b>
Version ${CURRENT_BOT_VERSION}

<b>What's New:</b>
• Clean 1-tap copy meal format
• Automatic stale message rejection
• Instant "baki" (others) meal distribution
• Multi-flatmate group input (e.g. nur ajmain 2)`;

// Always-visible Reply Keyboard at the bottom of the chat
const MAIN_REPLY_KEYBOARD = {
  keyboard: [
    [
      { text: '🍽️ Record Meals' },
      { text: '💰 Deposit / Expense' }
    ],
    [
      { text: '🔄 Restart' }
    ]
  ],
  resize_keyboard: true,
  is_persistent: true
};

function escapeTgHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildMealBlankFormat(roommateNames: string[], referenceDate: Date = new Date()): string {
  const displayDate = formatDisplayDate(referenceDate);
  const roommateLines = roommateNames.map((name) => `• ${escapeTgHtml(name)}: `).join('\n');
  return `<code>🍽️ Meal format\n\n📅 ${displayDate}\n\nNew Input:\n${roommateLines}</code>`;
}

async function sendTelegramMessage(chatId: string | number, text: string, replyMarkup?: any) {
  const url = `https://api.telegram.org/bot${activeBotToken}/sendMessage`;
  const body: any = {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    reply_markup: replyMarkup || MAIN_REPLY_KEYBOARD
  };

  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

async function answerCallbackQuery(callbackQueryId: string, text?: string) {
  const url = `https://api.telegram.org/bot${activeBotToken}/answerCallbackQuery`;
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      callback_query_id: callbackQueryId,
      text: text || 'Processing...'
    })
  });
}

async function editTelegramMessage(chatId: string | number, messageId: number, text: string, replyMarkup?: any) {
  const url = `https://api.telegram.org/bot${activeBotToken}/editMessageText`;
  const body: any = {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: 'HTML',
  };
  if (replyMarkup) {
    body.reply_markup = replyMarkup;
  }

  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

async function supabaseFetch(endpoint: string, options: RequestInit = {}) {
  const headers = {
    'apikey': activeSupabaseAnonKey,
    'Authorization': `Bearer ${activeSupabaseAnonKey}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation',
    'X-Bot-Secret': 'ami_bot_sec_9015872115_k9x2m4p8',
    ...(options.headers || {})
  };
  return fetch(`${activeSupabaseUrl}/rest/v1/${endpoint}`, {
    ...options,
    headers
  });
}

async function checkAndBroadcastUpdate(): Promise<boolean> {
  try {
    const sysRes = await supabaseFetch('telegram_user_sessions?chat_id=eq.__system_bot_version__');
    const sysRows: any[] = await sysRes.json();
    const recordedVersion = sysRows?.[0]?.state;

    if (recordedVersion === CURRENT_BOT_VERSION) {
      return false;
    }

    // Save current version immediately to prevent duplicate broadcasts
    await supabaseFetch('telegram_user_sessions', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: JSON.stringify({
        chat_id: '__system_bot_version__',
        state: CURRENT_BOT_VERSION,
        category: null,
        updated_at: new Date().toISOString()
      })
    });

    // Notify all unique connected chats
    const connRes = await supabaseFetch('telegram_connections?select=chat_id');
    const conns: any[] = await connRes.json();
    if (conns && conns.length > 0) {
      const uniqueChatIds = [...new Set(conns.map((c: any) => c.chat_id))];
      for (const chatId of uniqueChatIds) {
        try {
          await sendTelegramMessage(chatId, WHATS_NEW_MESSAGE);
        } catch (err) {
          console.error(`Broadcast failed for chat ${chatId}:`, err);
        }
      }
    }
    return true;
  } catch (err) {
    console.error('Error during update broadcast check:', err);
    return false;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (env.TELEGRAM_BOT_TOKEN) activeBotToken = env.TELEGRAM_BOT_TOKEN;
    if (env.VITE_SUPABASE_URL) activeSupabaseUrl = env.VITE_SUPABASE_URL;
    if (env.VITE_SUPABASE_ANON_KEY) activeSupabaseAnonKey = env.VITE_SUPABASE_ANON_KEY;

    const url = new URL(request.url);

    // Telegram Webhook Endpoint
    if (url.pathname === '/api/telegram-webhook' && request.method === 'POST') {
      const secret = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
      if (secret !== 'ami_tg_sec_89df2b4c10a9') {
        return new Response(JSON.stringify({ error: 'Unauthorized webhook caller' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      try {
        const update: any = await request.json();
        await handleTelegramUpdate(update);
        return new Response(JSON.stringify({ ok: true }), {
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (err: any) {
        console.error('Webhook error:', err);
        return new Response(JSON.stringify({ error: err.message }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // Health check endpoint
    if (url.pathname === '/api/telegram-status') {
      return new Response(JSON.stringify({ status: 'active', bot: '@Amibachelorbot', version: CURRENT_BOT_VERSION }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Trigger update broadcast or query version (requires webhook secret)
    if (url.pathname === '/api/telegram-broadcast-update') {
      const secret = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
      if (secret !== 'ami_tg_sec_89df2b4c10a9') {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      await checkAndBroadcastUpdate();
      return new Response(JSON.stringify({ ok: true, version: CURRENT_BOT_VERSION }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Desktop macOS app OAuth loopback bridge:
    // Clears any cached Service Worker on this browser origin so GET / always reaches Worker, sets auth cookies, then navigates to Google OAuth via Supabase
    if (url.pathname === '/api/desktop-auth-start' && request.method === 'GET') {
      const portStr = url.searchParams.get('port') || '';
      const nonce = url.searchParams.get('nonce') || '';
      const portNum = Number(portStr);
      if (!Number.isInteger(portNum) || portNum < 1024 || portNum > 65535 || !/^[a-f0-9]{32,64}$/.test(nonce)) {
        return new Response('Invalid desktop auth parameters', { status: 400 });
      }
      const authUrl = `${activeSupabaseUrl}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(url.origin + '/')}&prompt=select_account&access_type=offline`;
      const startHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Ami Bachelor — Redirecting to Google Sign-In</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #f3f3f1; color: #141414; display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; padding: 24px; }
    .card { background: #fff; border: 1px solid #d6d6d6; border-radius: 20px; padding: 28px; max-width: 340px; text-align: center; box-shadow: 0 12px 30px rgba(0,0,0,0.06); }
    h1 { font-size: 17px; margin: 0 0 8px; }
    p { font-size: 13px; color: #626262; margin: 0; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Opening Google Sign-In…</h1>
    <p>Please complete sign-in in this browser to return to Ami Bachelor Desktop.</p>
  </div>
  <script>
    (function() {
      var authUrl = ${JSON.stringify(authUrl)};
      var redirected = false;
      function go() {
        if (redirected) return;
        redirected = true;
        window.location.replace(authUrl);
      }
      setTimeout(go, 800);
      try {
        var tasks = [];
        if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
          tasks.push(navigator.serviceWorker.getRegistrations().then(function(regs) {
            return Promise.all(regs.map(function(r) { return r.unregister(); }));
          }));
        }
        if (window.caches && caches.keys) {
          tasks.push(caches.keys().then(function(keys) {
            return Promise.all(keys.map(function(k) { return caches.delete(k); }));
          }));
        }
        Promise.all(tasks).then(go, go);
      } catch (e) {
        go();
      }
    })();
  </script>
</body>
</html>`;
      const headers = new Headers({
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none';"
      });
      headers.append('Set-Cookie', `ami_desktop_auth=${portNum}:${nonce}; Path=/; Max-Age=300; HttpOnly; Secure; SameSite=Lax`);
      headers.append('Set-Cookie', `ami_desktop_bridge=${portNum}:${nonce}; Path=/; Max-Age=300; Secure; SameSite=Lax`);
      return new Response(startHtml, { status: 200, headers });
    }

    // Complete desktop macOS OAuth callback without persisting desktop session into system browser
    if (url.pathname === '/' && request.method === 'GET') {
      const cookieHeader = request.headers.get('Cookie') || '';
      const match =
        cookieHeader.match(/(?:^|;\s*)ami_desktop_auth=(\d{4,5}):([a-f0-9]{32,64})(?:;|$)/) ||
        cookieHeader.match(/(?:^|;\s*)ami_desktop_bridge=(\d{4,5}):([a-f0-9]{32,64})(?:;|$)/);
      if (match) {
        const portNum = Number(match[1]);
        const nonce = match[2];
        if (Number.isInteger(portNum) && portNum >= 1024 && portNum <= 65535) {
          const relayHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Ami Bachelor — Completing Sign-In</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #f3f3f1; color: #141414; display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; padding: 24px; }
    .card { background: #fff; border: 1px solid #d6d6d6; border-radius: 20px; padding: 28px; max-width: 360px; text-align: center; box-shadow: 0 12px 30px rgba(0,0,0,0.06); }
    h1 { font-size: 18px; margin: 0 0 8px; }
    p { font-size: 13px; color: #626262; margin: 0 0 16px; line-height: 1.5; }
    .btns { display: flex; flex-direction: column; gap: 8px; }
    a.btn { display: inline-block; background: #141414; color: #fff; text-decoration: none; font-weight: 700; font-size: 13px; padding: 10px 18px; border-radius: 999px; }
    a.btn-sec { background: #f3f3f1; color: #141414; border: 1px solid #d6d6d6; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Returning to Ami Bachelor…</h1>
    <p id="status">Sending your verified session to the Mac desktop app.</p>
    <div id="fallbackBox" class="btns" style="display:none">
      <a id="fallbackLocal" class="btn" href="#">Open Ami Bachelor App</a>
      <a id="fallbackScheme" class="btn btn-sec" href="#">Launch via macOS App Link</a>
    </div>
  </div>
  <script>
    (function() {
      var hash = window.location.hash ? window.location.hash.slice(1) : '';
      var search = window.location.search ? window.location.search.slice(1) : '';
      var params = new URLSearchParams(hash || search);
      params.set('nonce', '${nonce}');
      var qs = params.toString();
      var localTarget = 'http://127.0.0.1:${portNum}/callback?' + qs;
      var schemeTarget = 'amibachelor://auth?' + qs;
      try { history.replaceState(null, '', '/'); } catch (e) {}
      var box = document.getElementById('fallbackBox');
      var lLink = document.getElementById('fallbackLocal');
      var sLink = document.getElementById('fallbackScheme');
      if (lLink) lLink.href = localTarget;
      if (sLink) sLink.href = schemeTarget;
      setTimeout(function() {
        if (box) box.style.display = 'flex';
        try { window.location.href = schemeTarget; } catch (e) {}
      }, 1200);
      window.location.replace(localTarget);
    })();
  </script>
</body>
</html>`;
          const headers = new Headers({
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'DENY',
            'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none';"
          });
          headers.append('Set-Cookie', 'ami_desktop_auth=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax');
          headers.append('Set-Cookie', 'ami_desktop_bridge=; Path=/; Max-Age=0; Secure; SameSite=Lax');
          return new Response(relayHtml, { status: 200, headers });
        }
      }
    }

    // Always serve /version.json uncached so Web, PWA, and Desktop clients immediately detect new releases
    if (url.pathname === '/version.json' && env.ASSETS) {
      const res = await env.ASSETS.fetch(request);
      const headers = new Headers(res.headers);
      headers.set('Content-Type', 'application/json; charset=utf-8');
      headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      headers.set('Pragma', 'no-cache');
      return new Response(res.body, {
        status: res.status,
        statusText: res.statusText,
        headers
      });
    }

    // Serve Digital Asset Links for Android TWA domain verification
    if (url.pathname === '/.well-known/assetlinks.json' && env.ASSETS) {
      const res = await env.ASSETS.fetch(request);
      const headers = new Headers(res.headers);
      headers.set('Content-Type', 'application/json');
      headers.set('Cache-Control', 'public, max-age=300');
      headers.set('Access-Control-Allow-Origin', '*');
      return new Response(res.body, {
        status: res.status,
        statusText: res.statusText,
        headers
      });
    }

    // Static Assets fallback (HTML shell & Service Worker uncached so Onboarding/Language stay always-fresh)
    if (env.ASSETS) {
      const res = await env.ASSETS.fetch(request);
      const headers = new Headers(res.headers);
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('X-Frame-Options', 'SAMEORIGIN');
      headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
      if (
        url.pathname === '/' ||
        url.pathname === '/index.html' ||
        url.pathname === '/sw.js' ||
        url.pathname === '/registerSW.js'
      ) {
        headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        headers.set('Pragma', 'no-cache');
      }
      return new Response(res.body, {
        status: res.status,
        statusText: res.statusText,
        headers
      });
    }

    return new Response('Ami Bachelor API running', {
      status: 200,
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'strict-origin-when-cross-origin'
      }
    });
  }
};

async function handleTelegramUpdate(update: any) {
  // Proactively check and broadcast update message if new bot version deployed
  const wasUpdated = await checkAndBroadcastUpdate();
  if (wasUpdated) {
    // A new version was just broadcasted! Drop this incoming update so old/queued messages are not executed.
    console.log('Bot version just updated; dropping triggering update to avoid reprocessing old messages.');
    return;
  }

  // Early rejection of stale updates (older than 20 seconds or negative delta)
  const msgDate = update.message?.date || update.callback_query?.message?.date;
  if (msgDate) {
    const nowSeconds = Math.floor(Date.now() / 1000);
    const ageSeconds = nowSeconds - msgDate;
    if (ageSeconds > 20 || ageSeconds < -10) {
      console.log(`Skipping stale update (${ageSeconds}s old)`);
      return;
    }
  }

  if (update.callback_query) {
    await handleCallbackQuery(update.callback_query);
    return;
  }

  if (update.message && update.message.text) {
    await handleMessage(update.message);
    return;
  }
}

async function getGlobalBotBlockReason(): Promise<string | null> {
  try {
    const res = await supabaseFetch('rpc/get_public_platform_config', {
      method: 'POST',
      body: '{}',
    });
    if (!res.ok) return null;
    const rows: any[] = await res.json();
    const cfg = Array.isArray(rows) ? rows[0] : rows;
    if (cfg?.global_bot_hidden) {
      return '⚠️ <b>Telegram Bot Unavailable:</b> Telegram Bot has been disabled across the platform by Super Admin.';
    }
    if (cfg?.global_bot_deactivated) {
      return '⚠️ <b>Telegram Bot Paused:</b> Telegram Bot is temporarily deactivated across all hostels by Super Admin.';
    }
  } catch {}
  return null;
}

async function handleCallbackQuery(cb: any) {
  const callbackId = cb.id;
  const data = cb.data as string;
  const chatId = cb.message?.chat?.id;
  const messageId = cb.message?.message_id;

  if (!chatId || !messageId) {
    await answerCallbackQuery(callbackId, 'Invalid request');
    return;
  }

  const globalBlockMsg = await getGlobalBotBlockReason();
  if (globalBlockMsg) {
    await answerCallbackQuery(callbackId, 'Bot deactivated by Super Admin');
    await editTelegramMessage(chatId, messageId, globalBlockMsg);
    return;
  }

  // Ignore stale callback query queued from before update or restart (older than 30s)
  if (cb.message?.date) {
    const ageSeconds = Math.floor(Date.now() / 1000) - cb.message.date;
    if (ageSeconds > 30) {
      await answerCallbackQuery(callbackId, 'This button action has expired.');
      return;
    }
  }

  // Cancel action
  if (data === 'cancel') {
    // Clear user session if any
    await supabaseFetch(`telegram_user_sessions?chat_id=eq.${chatId}`, { method: 'DELETE' });
    await answerCallbackQuery(callbackId, 'Cancelled');
    await editTelegramMessage(chatId, messageId, '❌ <b>Action cancelled.</b> No changes were made.');
    return;
  }

  // Ready Button: Mode Selection (Meal or Deposit)
  if (data === 'mode:meal') {
    await answerCallbackQuery(callbackId, 'Meal update format ready');
    // Set session state explicitly to awaiting_meal_text
    await supabaseFetch('telegram_user_sessions', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: JSON.stringify({
        chat_id: String(chatId),
        state: 'awaiting_meal_text',
        category: null,
        updated_at: new Date().toISOString()
      })
    });

    // Fetch roommates for connected hostel
    let templateText = '';
    const connRes = await supabaseFetch(`telegram_connections?chat_id=eq.${chatId}`);
    const conns: any[] = await connRes.json();
    if (conns && conns.length > 0) {
      const monthRes = await supabaseFetch(`months?hostel_id=eq.${conns[0].hostel_id}&order=created_at.desc&limit=1`);
      const months: any[] = await monthRes.json();
      if (months && months.length > 0) {
        const roomRes = await supabaseFetch(`roommates?month_id=eq.${months[0].id}`);
        const roommates: any[] = await roomRes.json();
        const rNames = (roommates || []).map((r: any) => r.name);
        if (rNames.length > 0) {
          templateText = buildMealBlankFormat(rNames);
        }
      }
    }

    if (!templateText) {
      templateText = `<code>🍽️ Meal format\n\n📅 ${formatDisplayDate(new Date())}\n\nNew Input:\n• Flatmate 1: \n• Flatmate 2: </code>`;
    }

    await editTelegramMessage(chatId, messageId, templateText);
    return;
  }

  if (data === 'mode:deposit') {
    await answerCallbackQuery(callbackId, 'Please choose deposit category');
    const categoryMarkup = {
      inline_keyboard: [
        [
          { text: '🏦 Account (Fixed Cost)', callback_data: 'cat:Account' },
          { text: '🍚 Meal (Personal)', callback_data: 'cat:Meal' },
        ],
        [
          { text: '🛒 Grocery / Bazar', callback_data: 'cat:Grocery' },
          { text: '❌ Cancel', callback_data: 'cancel' }
        ]
      ]
    };
    const text = `💰 <b>Deposit / Expense Entry</b>\n\nPlease select the transaction category:`;
    await editTelegramMessage(chatId, messageId, text, categoryMarkup);
    return;
  }

  // Category Selected: "cat:Account" | "cat:Meal" | "cat:Grocery"
  if (data.startsWith('cat:')) {
    const category = data.substring(4) as 'Account' | 'Meal' | 'Grocery';
    await answerCallbackQuery(callbackId, `Category: ${category}`);

    // Save session in telegram_user_sessions
    await supabaseFetch('telegram_user_sessions', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: JSON.stringify({
        chat_id: String(chatId),
        state: 'awaiting_deposit_text',
        category: category,
        updated_at: new Date().toISOString()
      })
    });

    const categoryLabel = category === 'Account' ? 'Account (Fixed Cost)' : (category === 'Meal' ? 'Meal (Personal)' : 'Grocery');
    const ruleNote = category !== 'Grocery'
      ? `\n⚠️ <i>Note: For <b>${categoryLabel}</b>, Paid By must be a roommate name (cannot be Group Meal fund).</i>`
      : `\n💡 <i>Note: For Grocery, Paid By can be a roommate or Group Meal fund.</i>`;

    const promptText = `📝 <b>Category Selected: ${categoryLabel}</b>\n\nPlease send your deposit / bazar breakdown message. Example:\n\n<code>ajmain - Sim 70\nBegun 45\nAlu 50\nSosa:25\nTotal 190</code>${ruleNote}`;

    await editTelegramMessage(chatId, messageId, promptText, {
      inline_keyboard: [[{ text: '❌ Cancel', callback_data: 'cancel' }]]
    });
    return;
  }

  // Confirm Action via pending_bot_actions table
  if (data.startsWith('act:')) {
    const actionId = data.substring(4);
    await answerCallbackQuery(callbackId, 'Saving to database...');

    try {
      const actRes = await supabaseFetch(`pending_bot_actions?id=eq.${actionId}`);
      const actions: any[] = await actRes.json();

      if (!actions || actions.length === 0) {
        await editTelegramMessage(chatId, messageId, '⚠️ <b>Expired:</b> Confirmation expired. Please send the message again.');
        return;
      }

      const action = actions[0];

      // Check if hostel bot is still enabled
      const monthRes = await supabaseFetch(`months?id=eq.${action.month_id}`);
      const months: any[] = await monthRes.json();
      if (months && months[0]?.hostel_id) {
        const hostelRes = await supabaseFetch(`hostels?id=eq.${months[0].hostel_id}`);
        const hostels: any[] = await hostelRes.json();
        if (!hostels || hostels.length === 0 || hostels[0]?.bot_enabled !== true || hostels[0]?.status !== 'active' || hostels[0]?.deleted_at) {
          await editTelegramMessage(chatId, messageId, '⚠️ <b>Bot Disabled:</b> Telegram bot is disabled or locked for this hostel by Super Admin.\nContact <b>@nurhasan4421</b> to unlock.');
          return;
        }
      }

      // Meal Action
      if (action.type === 'meal') {
        const monthId = action.month_id;
        const dateStr = action.date;
        const meals = action.payload;

        const checkRes = await supabaseFetch(`daily_meals?month_id=eq.${monthId}&date=eq.${dateStr}`);
        const existingMeals: any[] = await checkRes.json();

        let finalMeals = { ...meals };
        if (existingMeals && existingMeals.length > 0) {
          // Replace with the newly confirmed input (or update keys)
          finalMeals = { ...(existingMeals[0].meals || {}), ...meals };
          await supabaseFetch(`daily_meals?id=eq.${existingMeals[0].id}`, {
            method: 'PATCH',
            body: JSON.stringify({ meals: finalMeals })
          });
        } else {
          await supabaseFetch('daily_meals', {
            method: 'POST',
            body: JSON.stringify({
              month_id: monthId,
              date: dateStr,
              meals: finalMeals
            })
          });
        }

        await supabaseFetch(`pending_bot_actions?id=eq.${actionId}`, { method: 'DELETE' });
        await supabaseFetch(`telegram_user_sessions?chat_id=eq.${chatId}`, { method: 'DELETE' });

        const mealLines = Object.entries(finalMeals)
          .map(([name, count]) => `• <b>${name}</b>: ${count} meal(s)`)
          .join('\n');

        const isUpdatedNotice = existingMeals && existingMeals.length > 0
          ? `\n<i>(Updated previous entry for this date)</i>\n`
          : '';

        const confirmedText = `✅ <b>Meals Saved Successfully!</b>\n\n📅 <b>${dateStr}</b>${isUpdatedNotice}\n${mealLines}\n\n<i>Updated on Ami Bachelor.</i>`;
        await editTelegramMessage(chatId, messageId, confirmedText);
        return;
      }

      // Expense / Deposit 4-field Action
      if (action.type === 'expense') {
        const monthId = action.month_id;
        const dateStr = action.date;
        const { category, paidBy, amount, description } = action.payload;

        await supabaseFetch('expenses', {
          method: 'POST',
          body: JSON.stringify({
            month_id: monthId,
            category,
            paidBy,
            amount,
            description,
            date: dateStr
          })
        });

        // Also if category is 'Meal' or 'Account' and paidBy is a person, log into food_deposits for accounting continuity
        if (category === 'Meal' || category === 'Account') {
          await supabaseFetch('food_deposits', {
            method: 'POST',
            body: JSON.stringify({
              month_id: monthId,
              person: paidBy,
              amount,
              date: dateStr
            })
          });
        }

        await supabaseFetch(`pending_bot_actions?id=eq.${actionId}`, { method: 'DELETE' });
        await supabaseFetch(`telegram_user_sessions?chat_id=eq.${chatId}`, { method: 'DELETE' });

        const confirmedText = `✅ <b>Transaction Saved Successfully!</b>\n\n📁 <b>Category:</b> ${category}\n👤 <b>Paid By:</b> ${paidBy}\n💰 <b>Amount:</b> ৳${amount}\n📅 <b>Date:</b> ${dateStr}\n\n<i>Recorded in expenses & account sheets.</i>`;
        await editTelegramMessage(chatId, messageId, confirmedText);
        return;
      }
    } catch (e: any) {
      console.error('Error applying action:', e);
      await editTelegramMessage(chatId, messageId, `⚠️ <b>Error:</b> ${e.message}`);
    }
    return;
  }
}

async function handleMessage(msg: any) {
  const chatId = msg.chat?.id;
  const text = (msg.text || '').trim();
  const chatTitle = msg.chat?.title || msg.from?.first_name || 'Personal Chat';

  if (!chatId || !text) return;

  // Ignore stale queued messages from before restart/update (older than 20 seconds)
  if (msg.date) {
    const ageSeconds = Math.floor(Date.now() / 1000) - msg.date;
    if (ageSeconds > 20 || ageSeconds < -10) {
      console.log(`Skipping stale queued message (${ageSeconds}s old):`, text);
      return;
    }
  }

  // 0. Restart / Refresh Command or Bottom Button
  if (
    text.startsWith('/restart') ||
    text.startsWith('/refresh') ||
    text.startsWith('/reset') ||
    text === '🔄 Restart' ||
    text === 'Restart'
  ) {
    await supabaseFetch(`telegram_user_sessions?chat_id=eq.${chatId}`, { method: 'DELETE' });
    const restartMsg = `🔄 <b>Bot Refreshed & Ready!</b>\n\nAll pending modes and sessions have been cleared.\nChoose an option below or send your update directly:`;
    await sendTelegramMessage(chatId, restartMsg, MAIN_REPLY_KEYBOARD);
    return;
  }

  // 0.1 Bot Reset Command: Disconnect current connected hostel
  if (text.startsWith('/botreset') || text.startsWith('/disconnect') || text.startsWith('/unlink')) {
    await supabaseFetch(`telegram_connections?chat_id=eq.${chatId}`, { method: 'DELETE' });
    await supabaseFetch(`telegram_user_sessions?chat_id=eq.${chatId}`, { method: 'DELETE' });
    await sendTelegramMessage(
      chatId,
      `🔌 <b>Hostel Disconnected Successfully!</b>\n\nThis Telegram chat has been unlinked from your hostel.\n\nTo connect to a hostel again, get your Telegram Link Code from the app and send:\n<code>/link TG-XXXXXX</code>`,
      MAIN_REPLY_KEYBOARD
    );
    return;
  }

  // 1. Command /start or /menu
  if (text.startsWith('/start') || text.startsWith('/menu')) {
    const blockStart = await getGlobalBotBlockReason();
    if (blockStart) {
      await sendTelegramMessage(chatId, blockStart, MAIN_REPLY_KEYBOARD);
      return;
    }
    const welcome = `👋 <b>Welcome to Ami Bachelor Bot!</b>\n\nUse the buttons below to record meals or expenses:`;
    await sendTelegramMessage(chatId, welcome, MAIN_REPLY_KEYBOARD);
    return;
  }

  const globalBlock = await getGlobalBotBlockReason();
  if (globalBlock) {
    await sendTelegramMessage(chatId, globalBlock, MAIN_REPLY_KEYBOARD);
    return;
  }

  // 2. Command /link <CODE>, /link@bot <CODE>, or direct code entry like TG-XXXXXX / XXXXXX
  const cleanText = text.trim();
  const directMatch = cleanText.match(/\b(TG-[A-Z0-9]{6})\b/i) || cleanText.match(/^([A-Z0-9]{6})$/i);
  const isLinkCommand = /^\/link(@[a-zA-Z0-9_]+)?\b/i.test(cleanText);

  if (isLinkCommand || directMatch) {
    let rawCode = '';
    if (isLinkCommand) {
      const parts = cleanText.split(/\s+/);
      if (parts.length < 2) {
        await sendTelegramMessage(chatId, '⚠️ Please provide your Telegram Link Code.\nExample: <code>/link TG-XXXXXX</code>');
        return;
      }
      rawCode = parts[1].trim();
    } else if (directMatch) {
      rawCode = directMatch[1];
    }

    let code = rawCode.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    // Auto prepend 'TG-' if user omitted it
    if (!code.startsWith('TG-') && code.length === 6) {
      code = `TG-${code}`;
    }

    const hostelRes = await supabaseFetch(`hostels?telegram_link_code=eq.${code}&deleted_at=is.null`);
    const hostels: any[] = await hostelRes.json();

    if (!hostels || hostels.length === 0) {
      await sendTelegramMessage(chatId, `❌ <b>Invalid or expired code:</b> <code>${code}</code>\nPlease check your <b>Settings & History</b> section in the Ami Bachelor app.`);
      return;
    }

    const hostel = hostels[0];

    // Strictly require Super Admin approval (bot_enabled === true) and active hostel status
    if (hostel.bot_enabled !== true || hostel.status !== 'active') {
      await sendTelegramMessage(
        chatId,
        `⚠️ <b>Bot Locked for this Hostel:</b>\n\nTelegram Bot is not unlocked for <b>${escapeTgHtml(hostel.name)}</b>.\n\nPlease contact <b>@nurhasan4421</b> to unlock bot access.`
      );
      return;
    }

    // Save or update connection
    await supabaseFetch(`telegram_connections?chat_id=eq.${chatId}`, { method: 'DELETE' });
    await supabaseFetch('telegram_connections', {
      method: 'POST',
      body: JSON.stringify({
        hostel_id: hostel.id,
        chat_id: String(chatId),
        chat_title: chatTitle,
        linked_by: msg.from?.username || msg.from?.first_name || 'Manager'
      })
    });

    await sendTelegramMessage(
      chatId,
      `🎉 <b>Successfully Connected!</b>\n\n🏢 <b>Hostel:</b> ${escapeTgHtml(hostel.name)}\n\nUse the buttons below to record daily meals or expenses anytime:`,
      MAIN_REPLY_KEYBOARD
    );
    return;
  }

  // 3. Find connected hostel for this chat
  const connRes = await supabaseFetch(`telegram_connections?chat_id=eq.${chatId}`);
  const conns: any[] = await connRes.json();

  if (!conns || conns.length === 0) {
    await sendTelegramMessage(
      chatId,
      `⚠️ <b>This chat is not connected to any hostel yet.</b>\n\nPlease get your <b>Telegram Link Code</b> from the Ami Bachelor app (under <i>Settings & History</i>) and send:\n<code>/link YOUR-CODE</code>`
    );
    return;
  }

  const hostelId = conns[0].hostel_id;

  // Check if hostel exists and bot is enabled
  const hostelRes = await supabaseFetch(`hostels?id=eq.${hostelId}`);
  const hostels: any[] = await hostelRes.json();
  if (!hostels || hostels.length === 0) {
    // Stale connection (hostel deleted or not found)
    await supabaseFetch(`telegram_connections?chat_id=eq.${chatId}`, { method: 'DELETE' });
    await sendTelegramMessage(
      chatId,
      `⚠️ <b>Connection Expired:</b> This hostel connection is no longer valid. Please reconnect using <code>/link YOUR-CODE</code>.`
    );
    return;
  }

  if (hostels[0]?.deleted_at) {
    await sendTelegramMessage(
      chatId,
      `⚠️ <b>Hostel Deleted:</b>\nThis hostel has been deleted. If restored by Super Admin, your Telegram link will resume automatically.`
    );
    return;
  }

  if (hostels[0]?.bot_enabled !== true || hostels[0]?.status !== 'active') {
    await sendTelegramMessage(
      chatId,
      `⚠️ <b>Telegram Bot is Disabled:</b>\nThis hostel's bot feature is locked by Super Admin.\n\nPlease contact <b>@nurhasan4421</b> to unlock.`
    );
    return;
  }

  // Fetch active month for this hostel
  const monthRes = await supabaseFetch(`months?hostel_id=eq.${hostelId}&order=created_at.desc&limit=1`);
  const months: any[] = await monthRes.json();

  if (!months || months.length === 0) {
    await sendTelegramMessage(chatId, '⚠️ No active month found for your hostel. Please create a month in the web app first.');
    return;
  }

  const activeMonth = months[0];

  // Fetch roommates
  const roomRes = await supabaseFetch(`roommates?month_id=eq.${activeMonth.id}`);
  const roommates: any[] = await roomRes.json();
  const roommateNames = (roommates || []).map((r: any) => r.name);

  if (roommateNames.length === 0) {
    await sendTelegramMessage(chatId, '⚠️ No flatmates found in your hostel month. Please add flatmates first.');
    return;
  }

  // 4. Handle bottom keyboard button taps: "🍽️ Record Meals" or "💰 Deposit / Expense"
  if (text === '🍽️ Record Meals' || text.startsWith('/meal')) {
    // Set active session for meal text
    await supabaseFetch('telegram_user_sessions', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: JSON.stringify({
        chat_id: String(chatId),
        state: 'awaiting_meal_text',
        category: null,
        updated_at: new Date().toISOString()
      })
    });
    const promptMeal = buildMealBlankFormat(roommateNames);
    await sendTelegramMessage(chatId, promptMeal);
    return;
  }

  if (text === '💰 Deposit / Expense' || text.startsWith('/deposit')) {
    const categoryMarkup = {
      inline_keyboard: [
        [
          { text: '🏦 Account (Fixed Cost)', callback_data: 'cat:Account' },
          { text: '🍚 Meal (Personal)', callback_data: 'cat:Meal' },
        ],
        [
          { text: '🛒 Grocery / Bazar', callback_data: 'cat:Grocery' },
          { text: '❌ Cancel', callback_data: 'cancel' }
        ]
      ]
    };
    const promptDeposit = `💰 <b>Deposit / Expense Entry</b>\n\nPlease select the transaction category:`;
    await sendTelegramMessage(chatId, promptDeposit, categoryMarkup);
    return;
  }

  // 5. Check active user session
  const sessionRes = await supabaseFetch(`telegram_user_sessions?chat_id=eq.${chatId}`);
  const sessions: any[] = await sessionRes.json();
  const currentSession = sessions?.[0];

  // If session is awaiting deposit text
  if (currentSession && currentSession.state === 'awaiting_deposit_text') {
    const selectedCategory: 'Account' | 'Meal' | 'Grocery' = currentSession.category || 'Grocery';
    const parsedExpense = parseBazarExpenseMessage(text, roommateNames, selectedCategory);

    if (parsedExpense) {
      if (selectedCategory !== 'Grocery' && parsedExpense.paidBy.toLowerCase() === 'meal') {
        await sendTelegramMessage(
          chatId,
          `⚠️ <b>Rule Violation:</b> For category <b>${selectedCategory}</b>, "Paid By" cannot be Meal (group fund). It must be a specific flatmate name (e.g. ${roommateNames.slice(0, 3).join(', ')}).\n\nPlease send the message again with a flatmate's name.`
        );
        return;
      }

      await promptExpenseConfirmation(chatId, activeMonth.id, parsedExpense);
      return;
    }
  }

  // If session is explicitly awaiting meal text
  if (currentSession && currentSession.state === 'awaiting_meal_text') {
    const mealParsed = parseMealMessage(text, roommateNames);
    if (mealParsed) {
      await promptMealConfirmation(chatId, activeMonth.id, mealParsed);
      return;
    }
  }

  // 6. Intelligent automatic parsing: prioritize Meal first if meal keywords or roommate pattern detected
  const isExplicitMealText = /\b(meal|mil|meals|khabar|kheyeche|traikh|tarikh)\b/i.test(text);
  const mealParsed = parseMealMessage(text, roommateNames);

  if (isExplicitMealText && mealParsed) {
    await promptMealConfirmation(chatId, activeMonth.id, mealParsed);
    return;
  }

  // 7. Try parsing as Bazar / Deposit if text looks like a deposit or has multi-line / total / expense keywords
  const isDepositIntent = /\b(deposit|joma|payment|taka|tk|total|mot|bazar|sim|begun|alu|mach|mangsho|dim)\b/i.test(text) || text.includes('\n');
  if (isDepositIntent) {
    let detectedCategory: 'Account' | 'Meal' | 'Grocery' = 'Grocery';
    if (/\b(account|fixed|rent|wifi|gas|current|bua)\b/i.test(text)) {
      detectedCategory = 'Account';
    } else if (/\b(meal\s*deposit|meal\s*personal|personal\s*meal)\b/i.test(text)) {
      detectedCategory = 'Meal';
    }

    const parsedExpense = parseBazarExpenseMessage(text, roommateNames, detectedCategory);
    if (parsedExpense) {
      if (detectedCategory !== 'Grocery' && parsedExpense.paidBy.toLowerCase() === 'meal') {
        parsedExpense.paidBy = roommateNames[0] || 'Manager';
      }
      await promptExpenseConfirmation(chatId, activeMonth.id, parsedExpense);
      return;
    }
  }

  // 8. Fallback to Meal parsed if detected
  if (mealParsed) {
    await promptMealConfirmation(chatId, activeMonth.id, mealParsed);
    return;
  }

  // 9. If unclear, prompt user
  await sendTelegramMessage(
    chatId,
    `🤔 <i>I didn't recognize that format.</i>\n\nPlease tap <b>🍽️ Record Meals</b> or <b>💰 Deposit / Expense</b> below, or tap <b>🔄 Restart</b> to refresh.`
  );
}

async function promptMealConfirmation(chatId: string | number, monthId: string, parsed: ParsedMealEntry) {
  // Check if meal history already exists for this date
  const checkRes = await supabaseFetch(`daily_meals?month_id=eq.${monthId}&date=eq.${parsed.dateStr}`);
  const existingRows: any[] = await checkRes.json();
  const hasExisting = existingRows && existingRows.length > 0 && existingRows[0]?.meals;

  let existingSummary = '';
  let buttonLabel = '✅ Correct, Send';

  if (hasExisting) {
    buttonLabel = '⚠️ Yes, Overwrite Entry';
    const oldEntries = Object.entries(existingRows[0].meals)
      .map(([name, count]) => `${escapeTgHtml(name)}: ${count}`)
      .join(', ');

    existingSummary = `\n⚠️ <b>Meal already updated on this date!</b>\n<i>Previous entry:</i> <code>${oldEntries || 'Recorded'}</code>\n<i>Your new input will overwrite the previous entry.</i>\n`;
  }

  const mealLines = Object.entries(parsed.meals)
    .map(([name, count]) => `• <b>${escapeTgHtml(name)}</b>: ${count} meal(s)`)
    .join('\n');

  const dateNotice = !parsed.hasExplicitDate
    ? `📅 <b>${parsed.displayDate}</b> <i>(Today - default)</i>`
    : `📅 <b>${parsed.displayDate}</b>`;

  const messageText = `🍽️ <b>Daily Meal Update Check</b>\n\n${dateNotice}${existingSummary}\n\n<b>New Input:</b>\n${mealLines}\n\n<b>Total Meals:</b> ${parsed.totalMeals}\n\n<i>${hasExisting ? 'Meal already exists on this date. Click below to confirm overwrite:' : 'Is this correct? Click below to confirm and update the sheet:'}</i>`;

  const insertRes = await supabaseFetch('pending_bot_actions', {
    method: 'POST',
    body: JSON.stringify({
      type: 'meal',
      month_id: monthId,
      date: parsed.dateStr,
      payload: parsed.meals
    })
  });
  const inserted: any[] = await insertRes.json();
  const actionId = inserted?.[0]?.id;

  const replyMarkup = {
    inline_keyboard: [
      [
        { text: buttonLabel, callback_data: `act:${actionId}` },
        { text: '❌ Cancel (Keep Previous)', callback_data: 'cancel' }
      ]
    ]
  };

  await sendTelegramMessage(chatId, messageText, replyMarkup);
}

async function promptExpenseConfirmation(chatId: string | number, monthId: string, parsed: ParsedExpenseEntry) {
  let calculationNote = '';
  if (parsed.isAmountMismatch) {
    calculationNote = `\n⚠️ <b>Calculation Notice:</b>\nStated Total: ৳${parsed.statedAmount} | Item Sum: ৳${parsed.calculatedAmount}\nUsing stated total: <b>৳${parsed.amount}</b>\n`;
  } else {
    calculationNote = `\n✅ <i>Sum verified: Items total exactly ৳${parsed.amount}</i>\n`;
  }

  const descPreview = parsed.description.length > 250
    ? parsed.description.substring(0, 245) + '...'
    : parsed.description;

  const messageText = `💰 <b>Deposit / Expense Check</b>\n\n📁 <b>Category:</b> ${escapeTgHtml(parsed.category)}\n👤 <b>Paid By:</b> ${escapeTgHtml(parsed.paidBy)}\n💵 <b>Amount:</b> ৳${parsed.amount}${calculationNote}\n📅 <b>Date:</b> ${escapeTgHtml(parsed.displayDate)}\n\n📝 <b>Description:</b>\n<pre>${escapeTgHtml(descPreview)}</pre>\n\n<i>Is this correct? Click below to record in expenses sheet:</i>`;

  const insertRes = await supabaseFetch('pending_bot_actions', {
    method: 'POST',
    body: JSON.stringify({
      type: 'expense',
      month_id: monthId,
      date: parsed.dateStr,
      payload: {
        category: parsed.category,
        paidBy: parsed.paidBy,
        amount: parsed.amount,
        description: parsed.description
      }
    })
  });
  const inserted: any[] = await insertRes.json();
  const actionId = inserted?.[0]?.id;

  const replyMarkup = {
    inline_keyboard: [
      [
        { text: '✅ Correct, Submit', callback_data: `act:${actionId}` },
        { text: '❌ Cancel', callback_data: 'cancel' }
      ]
    ]
  };

  await sendTelegramMessage(chatId, messageText, replyMarkup);
}
