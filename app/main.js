// Kırbaç — sayganweb.com tarafından yapıldı.
// Claude Code / Cursor çalışırken, prompt'u yazdığın pencerenin cevap alanını kırbaçlar.
const { app, BrowserWindow, Tray, Menu, ipcMain, screen, dialog, nativeImage, shell } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFile } = require('child_process');

const PORT = 47777;
const HOST = '127.0.0.1';
const BASE = `http://${HOST}:${PORT}`;
const IDLE_TIMEOUT_MS = 4 * 60 * 1000;   // bu kadar süre olay gelmezse dur
const LIMIT_WINDOW_MS = 15 * 60 * 1000;  // bu süredeki limitler seviyeyi artırır
const IS_WIN = process.platform === 'win32';
const IS_MAC = process.platform === 'darwin';

// Kaldırma programı bu bayrakla çağırır: hook'ları temizle, açılışta başlatmayı kapat, çık.
const UNINSTALL_FLAG = process.argv.includes('--kaldir');
if (!UNINSTALL_FLAG && !app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// ---------------- Ayarlar ----------------
const cfgPath = () => path.join(app.getPath('userData'), 'config.json');
const WATCH_APPS = {
  cursor: { label: 'Cursor', re: 'cursor' },
  claude: { label: 'Claude', re: 'claude' },
  chatgpt: { label: 'ChatGPT', re: 'chatgpt' },
  gemini: { label: 'Gemini', re: 'gemini' },
  deepseek: { label: 'DeepSeek', re: 'deepseek' },
  grok: { label: 'Grok', re: 'grok' },
  copilot: { label: 'Copilot', re: 'copilot|m365copilot' },
  perplexity: { label: 'Perplexity', re: 'perplexity' },
  code: { label: 'VS Code', re: 'code|code - insiders' },
  antigravity: { label: 'Antigravity / Windsurf', re: 'antigravity|windsurf' },
  terminal: { label: 'Terminaller (Windows Terminal, PowerShell, CMD)', re: 'windowsterminal|powershell|pwsh|cmd|openconsole|conhost|wt' }
};
const DEFAULT_WATCH = { cursor: true, claude: true, chatgpt: true, gemini: true, deepseek: true, grok: true, copilot: true, perplexity: true, code: true, antigravity: true, terminal: true, browsers: true };
const BROWSERS_RE = '^(chrome|msedge|firefox|brave|opera|opera_gx|vivaldi|arc|zen|yandex)$';
const AI_TITLES_RE = '(chatgpt|gemini|deepseek|claude|grok|copilot|perplexity|mistral|le chat|poe|qwen|kimi)';
let cfg = { muted: false, zone: 'auto', foregroundOnly: true, watch: true, watchApps: Object.assign({}, DEFAULT_WATCH) };
function loadCfg() { try { cfg = Object.assign(cfg, JSON.parse(fs.readFileSync(cfgPath(), 'utf8'))); } catch (_) {} }
function saveCfg() { try { fs.mkdirSync(path.dirname(cfgPath()), { recursive: true }); fs.writeFileSync(cfgPath(), JSON.stringify(cfg, null, 2)); } catch (_) {} }

// ---------------- Öndeki pencereyi bulma (Windows) ----------------
// Kalıcı bir PowerShell süreci: "fg" -> öndeki pencere, "rect <hwnd>" -> o pencerenin konumu
const PS_SCRIPT = String.raw`
$ErrorActionPreference = 'SilentlyContinue'
Add-Type @"
using System; using System.Runtime.InteropServices;
public class KW {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int a, out RECT r, int s);
}
"@
[KW]::SetProcessDPIAware() | Out-Null
while ($true) {
  $line = [Console]::In.ReadLine()
  if ($line -eq $null) { break }
  $p = $line.Split(' ')
  if ($p[0] -eq 'fg') { $h = [KW]::GetForegroundWindow() } else { $h = [IntPtr]([Int64]$p[1]) }
  $alive = [KW]::IsWindow($h) -and [KW]::IsWindowVisible($h)
  $r = New-Object KW+RECT
  if ([KW]::DwmGetWindowAttribute($h, 9, [ref]$r, 16) -ne 0) { [KW]::GetWindowRect($h, [ref]$r) | Out-Null }
  $name = ''
  if ($p[0] -eq 'fg') {
    [uint32]$procId = 0
    [KW]::GetWindowThreadProcessId($h, [ref]$procId) | Out-Null
    try { $name = (Get-Process -Id $procId).ProcessName } catch {}
  }
  $fg = ([KW]::GetForegroundWindow() -eq $h)
  $min = [KW]::IsIconic($h)
  [Console]::Out.WriteLine('{"h":' + $h.ToInt64() + ',"x":' + $r.L + ',"y":' + $r.T + ',"w":' + ($r.R - $r.L) + ',"hh":' + ($r.B - $r.T) + ',"name":"' + $name + '","fg":' + $fg.ToString().ToLower() + ',"min":' + $min.ToString().ToLower() + ',"alive":' + $alive.ToString().ToLower() + '}')
  [Console]::Out.Flush()
}
`;

let ps = null, psQueue = [], psBuf = '', psStatus = IS_WIN ? 'başlatılıyor' : IS_MAC ? 'macOS (osascript)' : 'yok';

// macOS: öndeki pencere ve konumu (CGWindowList, ek izin gerektirmez)
const MAC_JXA = `
ObjC.import('AppKit');
ObjC.import('CoreGraphics');
function run(argv) {
  var mode = argv[0], wid = parseInt(argv[1] || '0', 10);
  var front = $.NSWorkspace.sharedWorkspace.frontmostApplication;
  var fpid = front.processIdentifier;
  var list = ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo(mode === 'fg' ? 17 : 8, mode === 'fg' ? 0 : wid))) || [];
  for (var i = 0; i < list.length; i++) {
    var w = list[i];
    if (mode === 'fg' && (w.kCGWindowOwnerPID !== fpid || w.kCGWindowLayer !== 0)) continue;
    if (mode !== 'fg' && w.kCGWindowNumber !== wid) continue;
    var b = w.kCGWindowBounds || {};
    return JSON.stringify({ h: w.kCGWindowNumber, x: b.X, y: b.Y, w: b.Width, hh: b.Height,
      name: w.kCGWindowOwnerName || '', fg: w.kCGWindowOwnerPID === fpid, min: !w.kCGWindowIsOnscreen, alive: true });
  }
  return JSON.stringify({ alive: false, name: ObjC.unwrap(front.localizedName) || '' });
}`;
function queryMac(cmd) {
  return new Promise((resolve) => {
    const [mode, id] = cmd.split(' ');
    execFile('/usr/bin/osascript', ['-l', 'JavaScript', '-e', MAC_JXA, mode, id || '0'], { timeout: 3000 }, (err, out) => {
      if (err) { psStatus = 'osascript hatası: ' + String(err.message).slice(0, 120); return resolve(null); }
      try { psStatus = 'çalışıyor (macOS)'; resolve(JSON.parse(String(out).trim())); } catch (_) { resolve(null); }
    });
  });
}
function startHelper() {
  if (!IS_WIN) return;
  try {
    const file = path.join(app.getPath('userData'), 'kirbac-pencere.ps1');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, PS_SCRIPT);
    ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', file], { windowsHide: true });
    ps.stdout.setEncoding('utf8');
    ps.stdout.on('data', (d) => {
      psBuf += d;
      let i;
      while ((i = psBuf.indexOf('\n')) >= 0) {
        const line = psBuf.slice(0, i).trim(); psBuf = psBuf.slice(i + 1);
        if (!line.startsWith('{')) continue;
        const cb = psQueue.shift();
        psStatus = 'çalışıyor';
        try { cb && cb(JSON.parse(line)); } catch (_) { cb && cb(null); }
      }
    });
    ps.stdin.on('error', () => {});
    ps.on('error', (e) => { psStatus = 'başlatılamadı: ' + e.message; ps = null; });
    ps.on('exit', (code) => { psStatus = 'kapandı (kod ' + code + ')'; ps = null; psQueue.splice(0).forEach((cb) => cb(null)); });
  } catch (_) { ps = null; }
}
function query(cmd) {
  if (IS_MAC) return queryMac(cmd);
  return new Promise((resolve) => {
    if (!ps) return resolve(null);
    const t = setTimeout(() => { const i = psQueue.indexOf(done); if (i >= 0) psQueue.splice(i, 1); resolve(null); }, 3000);
    function done(v) { clearTimeout(t); resolve(v); }
    psQueue.push(done);
    ps.stdin.write(cmd + '\n');
  });
}

// ---------------- Hook'suz izleyici ----------------
// Enter'a basınca ve sonra ekranda kendiliğinden yazı akınca kırbaçlar.
let extLast = 0;
let watcher = null, watchStatus = IS_WIN ? 'kapalı' : IS_MAC ? 'macOS’ta henüz yok (hook ve Chrome eklentisi çalışır)' : 'yok', watchBuf = '';
function watchPattern() {
  const parts = Object.keys(WATCH_APPS).filter((k) => cfg.watchApps[k]).map((k) => WATCH_APPS[k].re);
  return parts.length ? '^(' + parts.join('|') + ')$' : '^$';
}
function writeBom(file, text) { fs.writeFileSync(file, '\uFEFF' + text, 'utf8'); }
function stopWatcher() { if (watcher) { try { watcher.kill(); } catch (_) {} watcher = null; } }
function startWatcher() {
  stopWatcher();
  if (!IS_WIN || !cfg.watch) { if (IS_WIN) watchStatus = 'kapalı'; return; }
  try {
    const dir = app.getPath('userData');
    fs.mkdirSync(dir, { recursive: true });
    const cs = path.join(dir, 'kirbac-izleyici.cs');
    const ps1 = path.join(dir, 'kirbac-izleyici.ps1');
    writeBom(cs, fs.readFileSync(path.join(__dirname, 'watcher.cs'), 'utf8'));
    const q = (x) => x.replace(/'/g, "''");
    const pat = q(watchPattern());
    const brow = q(cfg.watchApps.browsers ? BROWSERS_RE : '^$');
    const titles = q(AI_TITLES_RE);
    writeBom(ps1, `$ErrorActionPreference = 'Stop'\r\n$code = Get-Content -Raw -Encoding UTF8 -LiteralPath '${cs.replace(/'/g, "''")}'\r\nAdd-Type -TypeDefinition $code -ReferencedAssemblies System.Drawing\r\n[KWatch]::Run('${pat}', '${brow}', '${titles}')\r\n`);
    watchStatus = 'başlatılıyor';
    const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', ps1], { windowsHide: true });
    watcher = p;
    p.stdout.setEncoding('utf8');
    let errText = '';
    p.stderr.on('data', (d) => { errText = (errText + d).slice(-400); });
    p.stdout.on('data', (d) => {
      watchBuf += d;
      let i;
      while ((i = watchBuf.indexOf('\n')) >= 0) {
        const line = watchBuf.slice(0, i).trim(); watchBuf = watchBuf.slice(i + 1);
        if (!line.startsWith('{')) continue;
        let m; try { m = JSON.parse(line); } catch (_) { continue; }
        onWatch(m);
      }
    });
    p.on('error', (e) => { watchStatus = 'başlatılamadı: ' + e.message; });
    p.on('exit', (code) => {
      if (watcher === p) { watcher = null; watchStatus = 'durdu (kod ' + code + ')' + (errText ? ': ' + errText.trim() : ''); sessions.delete('watch'); push(); }
    });
  } catch (e) { watchStatus = 'hata: ' + e.message; }
}
function onWatch(m) {
  if (m.ev === 'ready') { watchStatus = 'çalışıyor'; return; }
  if (m.ev === 'enter') { logEvent('Enter (' + m.name + (m.title ? ' — ' + m.title.slice(0, 40) : '') + ')', 'izleyici'); return; }
  if (m.ev === 'capfail') { logEvent('pencere içeriği okunamadı', 'izleyici'); return; }
  if (m.ev === 'zone') {
    if (!targetWin || String(targetWin.h) !== String(m.h) || !targetWin.dip || !m.ww) return;
    const W = targetWin.dip.width, H = targetWin.dip.height, k = W / m.ww;
    let x = m.x * k - 12, y = m.y * k - 12, w = m.w * k + 24, h = m.hh * k + 24;
    // çok küçükse merkezini koruyarak büyüt
    if (w < 240) { x -= (240 - w) / 2; w = 240; }
    if (h < 140) { y -= (140 - h) / 2; h = 140; }
    x = Math.max(0, Math.min(x, W - 60)); y = Math.max(0, Math.min(y, H - 60));
    w = Math.min(w, W - x); h = Math.min(h, H - y);
    targetWin.watchZone = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
    push({ target: targetWin.watchZone });
    return;
  }
  if (m.ev === 'start') {
    // Chrome eklentisi bu sekmeyi zaten kırbaçlıyorsa ikinci kez vurma
    if (m.browser && Date.now() - extLast < 6000) { logEvent('tarayıcı: eklenti hallediyor', 'izleyici'); return; }
    logEvent('start (' + m.name + ')', 'izleyici');
    sessions.set('watch', Date.now());
    setTargetHwnd(m.h, m.name, 'watch');
    push();
  } else if (m.ev === 'stop') {
    logEvent('stop' + (m.why ? ' (' + m.why + ')' : ''), 'izleyici');
    sessions.delete('watch');
    push();
  }
}

// ---------------- Hedef ----------------
let targetWin = null;   // { h, name, src, dip:{x,y,width,height}, fg, min, alive }

function toDip(info) {
  const r = { x: info.x, y: info.y, width: info.w, height: info.hh };
  try { return IS_WIN ? screen.screenToDipRect(null, r) : r; } catch (_) { return r; }
}

const EDITORS = /^(cursor|code|code - insiders|windsurf|idea64|pycharm64|webstorm64|devenv|zed)$/i;
// Pencere içindeki cevap alanı (pencereye göre)
function zoneFor(w, h) {
  const name = (targetWin && targetWin.name) || '';
  const src = (targetWin && targetWin.src) || '';
  const top = 34, bottom = 26;
  if (cfg.zone !== 'auto') return { x: 6, y: top, w: w - 12, h: h - top - bottom };
  // izleyici yazının aktığı yeri bulduysa tam oraya vur
  if (targetWin && targetWin.watchZone) return targetWin.watchZone;
  if (src === 'claude' && EDITORS.test(name)) {
    // Editörün alttaki entegre terminali
    return { x: Math.round(w * 0.18), y: Math.round(h * 0.56), w: Math.round(w * 0.82) - 8, h: Math.round(h * 0.44) - bottom };
  }
  return { x: 6, y: top, w: w - 12, h: h - top - bottom };
}

async function captureTarget(src) {
  const info = await query('fg');
  if (info && info.alive && info.w > 200 && info.hh > 150) {
    const same = targetWin && String(targetWin.h) === String(info.h);
    targetWin = { h: info.h, name: info.name, src, dip: toDip(info), fg: true, min: false, alive: true, watchZone: same ? targetWin.watchZone : null };
  } else {
    // pencere bulunamadı: farenin olduğu ekranın tamamı
    targetWin = null; lastBounds = '';
  }
  layoutWindow();
}

async function setTargetHwnd(h, name, src) {
  const info = await query('rect ' + h);
  if (info && info.alive && info.w > 200 && info.hh > 150) {
    const same = targetWin && String(targetWin.h) === String(h);
    targetWin = { h, name, src, dip: toDip(info), fg: info.fg, min: info.min, alive: true, watchZone: same ? targetWin.watchZone : null };
    lastBounds = '';
    layoutWindow();
  }
}

async function refreshTarget() {
  if (!targetWin) return;
  const info = await query('rect ' + targetWin.h);
  if (!info) return;
  targetWin.alive = info.alive; targetWin.fg = info.fg; targetWin.min = info.min;
  if (info.alive && !info.min) targetWin.dip = toDip(info);
  layoutWindow();
}

// ---------------- Durum ----------------
const sessions = new Map();
let limitHits = [], frenzyUntil = 0, testUntil = 0;
let win = null, tray = null, rendererVisible = false;

function currentState() {
  const now = Date.now();
  limitHits = limitHits.filter((t) => now - t < LIMIT_WINDOW_MS);
  if (now < frenzyUntil) return { mode: 'frenzy', level: Math.max(1, limitHits.length) };
  if (sessions.size > 0 || now < testUntil) return { mode: 'run', level: 1 };
  return { mode: 'idle', level: 1 };
}

function targetHidden() {
  if (!targetWin) return false;
  if (!targetWin.alive || targetWin.min) return true;
  return cfg.foregroundOnly && !targetWin.fg;
}

let lastSent = '';
function push(extra) {
  const st = currentState();
  const hidden = targetHidden();
  const s = Object.assign({}, st, { mode: hidden ? 'idle' : st.mode, muted: cfg.muted }, extra || {});
  if (hidden) delete s.hit;
  if (s.mode !== 'idle' || s.hit) showWindow();
  const key = s.mode + s.level + s.muted + JSON.stringify(s.target || '');
  if (!extra && key === lastSent) return;
  lastSent = key;
  if (win && !win.isDestroyed()) win.webContents.send('state', s);
  updateTray();
}

let lastBounds = '';
function layoutWindow() {
  if (!win || win.isDestroyed()) return;
  let b;
  if (targetWin && targetWin.dip) b = targetWin.dip;
  else b = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
  b = { x: Math.round(b.x), y: Math.round(b.y), width: Math.max(200, Math.round(b.width)), height: Math.max(150, Math.round(b.height)) };
  const key = JSON.stringify(b) + (targetWin && targetWin.name) + cfg.zone;
  if (key === lastBounds) return;
  lastBounds = key;
  win.setBounds(b);
  push({ target: zoneFor(b.width, b.height) });
}

function sessionId(body) {
  try { const j = JSON.parse(body); return String(j.session_id || j.conversation_id || 'default'); } catch (_) { return 'default'; }
}
const looksLikeLimit = (b) => /rate_limit|rate limit|usage limit|billing_error|quota|overloaded|limit reached|resource_exhausted|429/i.test(b || '');

const eventLog = [];
function logEvent(ev, src) {
  const d = new Date();
  eventLog.unshift(`${d.toLocaleTimeString('tr-TR')}  ${src || '?'} → ${ev}`);
  eventLog.length = Math.min(eventLog.length, 8);
}
function onEvent(ev, body, src) {
  const now = Date.now();
  if (ev !== 'limit' || src) logEvent(ev, src);
  const id = sessionId(body);
  switch (ev) {
    case 'start': {
      sessions.set(id, now);
      captureTarget(src || '');
      let prompt = '';
      try { const j = JSON.parse(body); prompt = String(j.prompt || j.user_prompt || j.text || '').slice(0, 3000); } catch (_) {}
      push(prompt ? { prompt } : undefined);
      break;
    }
    case 'hit':
      sessions.set(id, now);
      push({ hit: 1 });
      break;
    case 'stop':
    case 'fail':
      sessions.delete(id);
      if (looksLikeLimit(body)) return onEvent('limit', '', src);
      push();
      break;
    case 'cursor-stop': {
      sessions.delete(id);
      let status = ''; try { status = JSON.parse(body).status || ''; } catch (_) {}
      if (status === 'error' || looksLikeLimit(body)) return onEvent('limit', '', src);
      push();
      break;
    }
    case 'limit': {
      limitHits.push(now);
      const level = Math.min(6, limitHits.length);
      frenzyUntil = Math.max(frenzyUntil, now + 8000 + level * 4000);
      push({ hit: 2 });
      break;
    }
  }
}

setInterval(() => {
  const now = Date.now();
  for (const [id, t] of sessions) if (id !== 'watch' && now - t > IDLE_TIMEOUT_MS) sessions.delete(id);
  if (currentState().mode !== 'idle') refreshTarget();
  push();
  if (currentState().mode === 'idle' && !rendererVisible && win && win.isVisible()) win.hide();
}, 400);

// ---------------- HTTP sunucusu ----------------
function startServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, BASE);
    const ev = url.pathname.replace(/^\/+/, '');
    const src = url.searchParams.get('src') || '';
    let body = '';
    req.on('data', (c) => { if (body.length < 2e6) body += c; });
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      if (['start', 'stop', 'hit', 'limit', 'fail', 'cursor-stop'].includes(ev)) onEvent(ev, body, src);
      if (ev === 'ext') {
        extLast = Date.now();
        if (sessions.has('watch') && targetWin && /^(chrome|msedge|firefox|brave|opera|opera_gx|vivaldi|arc|zen|yandex)$/i.test(targetWin.name || '')) { sessions.delete('watch'); push(); }
      }
      res.end(ev === 'ping' ? '{"ok":true,"app":"kirbac","by":"sayganweb.com"}' : '{"continue":true,"suppressOutput":true}');
    });
  });
  server.on('error', (e) => { dialog.showErrorBox('Kırbaç', `Port ${PORT} kullanılamıyor (${e.code}). Kırbaç zaten açık olabilir.`); app.quit(); });
  server.listen(PORT, HOST);
}

// ---------------- Pencere ----------------
function createWindow() {
  win = new BrowserWindow({
    width: 800, height: 600,
    transparent: true, frame: false, resizable: false, movable: false,
    alwaysOnTop: true, skipTaskbar: true, focusable: false, hasShadow: false,
    show: false, backgroundColor: '#00000000',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true);
  if (IS_MAC) win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadFile(path.join(__dirname, 'overlay.html'));
  win.webContents.on('did-finish-load', () => { lastSent = ''; lastBounds = ''; layoutWindow(); push(); });
}
function showWindow() {
  if (win && !win.isDestroyed() && !win.isVisible()) { win.showInactive(); win.setAlwaysOnTop(true, 'screen-saver'); }
}
ipcMain.on('visible', (_e, v) => { rendererVisible = v; });

// ---------------- Hook kurulumu ----------------
const CURL = IS_WIN ? 'curl.exe' : 'curl';
const cmd = (ev, src) => `${CURL} -s -m 3 --data-binary "@-" "${BASE}/${ev}?src=${src}"`;
const isOurs = (h) => h && typeof h.command === 'string' && h.command.includes(`${HOST}:${PORT}`);

function readJson(p, fallback) {
  if (!fs.existsSync(p)) return fallback;
  const txt = fs.readFileSync(p, 'utf8').replace(/^﻿/, '');
  if (!txt.trim()) return fallback;
  return JSON.parse(txt);
}
function writeJsonWithBackup(p, obj) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  if (fs.existsSync(p)) fs.copyFileSync(p, p + '.kirbac-yedek');
  fs.writeFileSync(p, JSON.stringify(obj, null, 2));
}
const claudePath = () => path.join(os.homedir(), '.claude', 'settings.json');
const cursorPath = () => path.join(os.homedir(), '.cursor', 'hooks.json');

function stripClaude(s) {
  if (!s.hooks) return s;
  for (const ev of Object.keys(s.hooks)) {
    s.hooks[ev] = (s.hooks[ev] || []).map((grp) => Object.assign({}, grp, { hooks: (grp.hooks || []).filter((h) => !isOurs(h)) })).filter((grp) => grp.hooks.length > 0);
    if (s.hooks[ev].length === 0) delete s.hooks[ev];
  }
  if (Object.keys(s.hooks).length === 0) delete s.hooks;
  return s;
}
function stripCursor(s) {
  if (!s.hooks) return s;
  for (const ev of Object.keys(s.hooks)) {
    s.hooks[ev] = (s.hooks[ev] || []).filter((h) => !isOurs(h));
    if (s.hooks[ev].length === 0) delete s.hooks[ev];
  }
  return s;
}
function connectClaude() {
  const s = stripClaude(readJson(claudePath(), {}));
  s.hooks = s.hooks || {};
  const add = (ev, c, matcher) => {
    const grp = { hooks: [{ type: 'command', command: c, timeout: 5 }] };
    if (matcher !== undefined) grp.matcher = matcher;
    (s.hooks[ev] = s.hooks[ev] || []).push(grp);
  };
  add('UserPromptSubmit', cmd('start', 'claude'));
  add('PostToolUse', cmd('hit', 'claude'), '*');
  add('Stop', cmd('stop', 'claude'));
  add('StopFailure', cmd('fail', 'claude'));
  writeJsonWithBackup(claudePath(), s);
}
function connectCursor() {
  const s = stripCursor(readJson(cursorPath(), { version: 1, hooks: {} }));
  s.version = s.version || 1;
  s.hooks = s.hooks || {};
  const add = (ev, c) => (s.hooks[ev] = s.hooks[ev] || []).push({ command: c });
  add('beforeSubmitPrompt', cmd('start', 'cursor'));
  add('afterFileEdit', cmd('hit', 'cursor'));
  add('stop', cmd('cursor-stop', 'cursor'));
  writeJsonWithBackup(cursorPath(), s);
}
function disconnectAll() {
  for (const [p, strip] of [[claudePath(), stripClaude], [cursorPath(), stripCursor]]) {
    if (fs.existsSync(p)) writeJsonWithBackup(p, strip(readJson(p, {})));
  }
}
function isConnected(p) { try { return fs.existsSync(p) && fs.readFileSync(p, 'utf8').includes(`${HOST}:${PORT}`); } catch (_) { return false; } }
function safely(fn, okMsg) {
  try { fn(); updateTray(); if (okMsg) dialog.showMessageBox({ type: 'info', title: 'Kırbaç', message: okMsg }); }
  catch (e) { dialog.showErrorBox('Kırbaç', 'Ayar dosyası okunamadı/yazılamadı, hiçbir şey değiştirilmedi:\n' + e.message); }
}

// Test: 2 sn sonra öndeki pencereyi kırbaçla (bu sürede pencereye geç)
function testOn(ms, limit) {
  setTimeout(async () => {
    await captureTarget('');
    if (limit) onEvent('limit', ''); else { testUntil = Date.now() + ms; push(); }
  }, 2000);
}

// ---------------- Kaldırma ----------------
function uninstallSelf() {
  if (IS_MAC) {
    const r = dialog.showMessageBoxSync({ type: 'question', buttons: ['Kaldır', 'Vazgeç'], defaultId: 1, cancelId: 1, title: 'Kırbaç', message: 'Kırbaç kaldırılsın mı?', detail: 'Claude Code ve Cursor hook’ları temizlenecek, uygulama Çöp Sepeti’ne taşınacak.' });
    if (r !== 0) return;
    try { disconnectAll(); } catch (_) {}
    try { app.setLoginItemSettings({ openAtLogin: false }); } catch (_) {}
    try { fs.rmSync(app.getPath('userData'), { recursive: true, force: true }); } catch (_) {}
    const bundle = path.resolve(process.execPath, '..', '..', '..');
    if (app.isPackaged && bundle.endsWith('.app')) shell.trashItem(bundle).catch(() => {}).finally(() => app.quit());
    else app.quit();
    return;
  }
  const dir = path.dirname(process.execPath);
  const un = fs.readdirSync(dir).find((f) => /^(Kaldir|Uninstall .*)\.exe$/i.test(f));
  if (!app.isPackaged || !un) {
    dialog.showMessageBox({ type: 'info', title: 'Kırbaç', message: 'Kaldırıcı bulunamadı. Windows Ayarlar → Uygulamalar → Kırbaç → Kaldır yolunu kullan.' });
    return;
  }
  const r = dialog.showMessageBoxSync({ type: 'question', buttons: ['Kaldır', 'Vazgeç'], defaultId: 1, cancelId: 1, title: 'Kırbaç', message: 'Kırbaç kaldırılsın mı?', detail: 'Claude Code ve Cursor hook’ları da temizlenecek.' });
  if (r !== 0) return;
  try { disconnectAll(); app.setLoginItemSettings({ openAtLogin: false }); } catch (_) {}
  spawn(path.join(dir, un), [], { detached: true, stdio: 'ignore' }).unref();
  app.quit();
}

// ---------------- Sorun giderme ----------------
function runShell(file, args, input) {
  return new Promise((resolve) => {
    try {
      const p = spawn(file, args, { windowsHide: true });
      let out = '';
      p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
      p.on('error', (e) => resolve('HATA: ' + e.message));
      p.on('exit', () => resolve(out.trim()));
      if (input) p.stdin.end(input); else p.stdin.end();
      setTimeout(() => { try { p.kill(); } catch (_) {} resolve(out.trim() || 'zaman aşımı'); }, 8000);
    } catch (e) { resolve('HATA: ' + e.message); }
  });
}
async function diagnose() {
  const pingCmd = `${CURL} -s -m 3 --data-binary "@-" "${BASE}/ping"`;
  const viaCmd = IS_WIN ? await runShell('cmd.exe', ['/d', '/c', pingCmd], '{}') : await runShell('sh', ['-c', pingCmd], '{}');
  const viaPs = IS_WIN ? await runShell('powershell.exe', ['-NoProfile', '-Command', pingCmd], '{}') : '-';
  const fg = await query('fg');
  const ok = (t) => (/"ok":true/.test(t) ? 'TAMAM' : 'SORUN → ' + t.slice(0, 160));
  const lines = [
    'Kırbaç — sayganweb.com',
    '',
    'Claude Code bağlı: ' + (isConnected(claudePath()) ? 'evet' : 'HAYIR') + '   (' + claudePath() + ')',
    'Cursor bağlı: ' + (isConnected(cursorPath()) ? 'evet' : 'HAYIR') + '   (' + cursorPath() + ')',
    'Hook komutu CMD ile: ' + ok(viaCmd),
    'Hook komutu PowerShell ile: ' + (IS_WIN ? ok(viaPs) : '-'),
    'Hook’suz izleyici: ' + watchStatus + (cfg.watch ? '' : ' (menüden kapalı)'),
    'Pencere bulucu: ' + psStatus + (fg ? `  (şu an öndeki: ${fg.name || '?'})` : ''),
    'Ekranlar: ' + screen.getAllDisplays().map((d, i) => `#${i + 1} ${d.size.width}x${d.size.height} @${d.scaleFactor}x`).join(', '),
    '',
    'Son gelen sinyaller:',
    ...(eventLog.length ? eventLog : ['(henüz hiç sinyal gelmedi — Claude Code/Cursor hook’u çalışmıyor demektir)'])
  ];
  const r = dialog.showMessageBoxSync({ type: 'info', title: 'Kırbaç — Sorun gider', message: 'Durum raporu', detail: lines.join('\n'), buttons: ['Tamam', 'Panoya kopyala'] });
  if (r === 1) require('electron').clipboard.writeText(lines.join('\n'));
}

// ---------------- Tepsi ----------------
function updateTray() {
  if (!tray) return;
  const st = currentState();
  const where = targetWin && targetWin.name ? ` (${targetWin.name})` : '';
  const label = st.mode === 'frenzy' ? `LİMİT MODU seviye ${st.level}${where}` : st.mode === 'run' ? 'Kırbaçlanıyor' + where : 'Bekliyor';
  tray.setToolTip('Kırbaç (sayganweb.com) — ' + label);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Kırbaç — sayganweb.com tarafından yapıldı', click: () => shell.openExternal('https://sayganweb.com') },
    { label: 'Durum: ' + label, enabled: false },
    { label: 'Son sinyal: ' + (eventLog[0] || 'yok'), enabled: false },
    { type: 'separator' },
    { label: 'Test: 2 sn sonra öndeki pencereyi kırbaçla', click: () => testOn(8000, false) },
    { label: 'Test: 2 sn sonra limit modu', click: () => testOn(0, true) },
    { label: 'Sorun gider (durum raporu)…', click: () => diagnose() },
    { label: 'Şimdi durdur', click: () => { sessions.clear(); frenzyUntil = 0; testUntil = 0; push(); } },
    { type: 'separator' },
    { label: (isConnected(claudePath()) ? '✓ ' : '') + 'Claude Code’a bağla', click: () => safely(connectClaude, 'Claude Code’a bağlandı. Yeni açılan Claude Code oturumlarında, prompt yazdığın pencereye kırbaç iner.') },
    { label: (isConnected(cursorPath()) ? '✓ ' : '') + 'Cursor’a bağla', click: () => safely(connectCursor, 'Cursor’a bağlandı. Cursor’da prompt gönderince sohbet paneline kırbaç iner. Olmazsa Cursor’u yeniden başlat.') },
    { label: 'Bağlantıları kaldır', click: () => safely(disconnectAll, 'Kırbaç hook’ları kaldırıldı.') },
    { type: 'separator' },
    ...(IS_WIN ? [] : [{ label: 'Otomatik algılama: macOS’ta yakında (hook + Chrome eklentisi çalışır)', enabled: false }]),
    ...(!IS_WIN ? [] : [{ label: 'Otomatik algıla (hook gerekmez): Enter → cevap akarken kırbaçla', type: 'checkbox', checked: cfg.watch, click: (i) => { cfg.watch = i.checked; saveCfg(); startWatcher(); updateTray(); } }]),
    ...(!IS_WIN ? [] : [{ label: 'Otomatik algılanan uygulamalar', submenu: Object.keys(WATCH_APPS).map((k) => ({ label: WATCH_APPS[k].label, type: 'checkbox', checked: !!cfg.watchApps[k], click: (i) => { cfg.watchApps[k] = i.checked; saveCfg(); startWatcher(); } })).concat([
      { type: 'separator' },
      { label: 'Tarayıcıda AI siteleri (sekme başlığından: ChatGPT, Gemini, DeepSeek, Claude, Grok…)', type: 'checkbox', checked: !!cfg.watchApps.browsers, click: (i) => { cfg.watchApps.browsers = i.checked; saveCfg(); startWatcher(); } }
    ]) }]),
    { type: 'separator' },
    { label: 'Ses', type: 'checkbox', checked: !cfg.muted, click: (i) => { cfg.muted = !i.checked; saveCfg(); push({}); } },
    { label: 'Vurulacak yer', submenu: [
      { label: 'Otomatik (yazının aktığı yer)', type: 'radio', checked: cfg.zone === 'auto', click: () => { cfg.zone = 'auto'; saveCfg(); lastBounds = ''; layoutWindow(); } },
      { label: 'Pencerenin tamamı', type: 'radio', checked: cfg.zone === 'full', click: () => { cfg.zone = 'full'; saveCfg(); lastBounds = ''; layoutWindow(); } }
    ] },
    { label: 'Sadece o pencere öndeyken göster', type: 'checkbox', checked: cfg.foregroundOnly, click: (i) => { cfg.foregroundOnly = i.checked; saveCfg(); push(); } },
    { label: IS_MAC ? 'Mac açılışında başlat' : 'Windows açılışında başlat', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: (i) => app.setLoginItemSettings({ openAtLogin: i.checked }) },
    { type: 'separator' },
    { label: 'Kırbaç’ı kaldır (uninstall)…', click: uninstallSelf },
    { label: 'Çıkış', click: () => app.quit() }
  ]));
}

app.whenReady().then(() => {
  if (IS_MAC && app.dock) app.dock.hide();
  if (UNINSTALL_FLAG) {
    try { disconnectAll(); } catch (_) {}
    try { app.setLoginItemSettings({ openAtLogin: false }); } catch (_) {}
    app.exit(0);
    return;
  }
  loadCfg();
  // eski sürümün hook'larını güncel komutla yenile
  try { if (isConnected(claudePath())) connectClaude(); } catch (_) {}
  try { if (isConnected(cursorPath())) connectCursor(); } catch (_) {}
  cfg.watchApps = Object.assign({}, DEFAULT_WATCH, cfg.watchApps || {});
  startHelper();
  startWatcher();
  startServer();
  createWindow();
  const icon = nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 16, height: 16 });
  tray = new Tray(icon);
  tray.on('click', () => tray.popUpContextMenu());
  updateTray();
  if (!cfg.welcomed) {
    cfg.welcomed = true; saveCfg();
    tray.displayBalloon && tray.displayBalloon({ title: 'Kırbaç hazır — sayganweb.com', content: 'Saatin yanındaki simgeye sağ tıkla → “Claude Code’a bağla” / “Cursor’a bağla”.' });
  }
});
app.on('second-instance', () => testOn(5000, false));
app.on('window-all-closed', (e) => e.preventDefault());
app.on('before-quit', () => { try { ps && ps.kill(); } catch (_) {} stopWatcher(); });
