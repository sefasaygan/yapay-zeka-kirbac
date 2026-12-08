// Kırbaç — sayganweb.com
// Hook gerektirmeyen izleyici (C# 5, Windows PowerShell 5.1 Add-Type ile derlenir).
//  1) İzlenen bir uygulamada Enter'a basılır ve ardından 1.2 sn yazmaya devam edilmezse
//     -> prompt gönderildi: "start".
//  2) Pencerenin KENDİ içeriği (PrintWindow) hücre hücre izlenir; Enter'dan ÖNCE de zaten
//     değişen hücreler (log, spinner, önceki iş) yok sayılır.
//  3) Kalan hücrelerde değişiklik sürdükçe kırbaç devam eder, yazının aktığı bölge "zone"
//     olarak bildirilir. Değişiklik durunca -> "stop".
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;

public static class KWatch
{
    [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int vk);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
    [DllImport("user32.dll")] static extern bool IsWindow(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint flags);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out RECT r, int s);

    const int CELL = 40;              // hücre boyu (px)
    const int STEP = 5;               // hücre içi örnekleme aralığı (px)
    const int CELL_MIN_DIFF = 3;      // hücre "değişti" sayılması için farklı örnek sayısı
    const int CONFIRM_MS = 1200;      // Enter'dan sonra bu süre yazılmazsa prompt gönderildi say
    const int BASELINE_MS = 5000;     // Enter'dan önceki bu sürede değişen hücreler yok sayılır
    const int QUIET_MS = 4500;        // bu kadar süre gerçek değişiklik yoksa dur
    const int FIRST_QUIET_MS = 15000; // ilk cevap gelene kadar beklenecek süre
    const int MAX_MS = 20 * 60 * 1000;
    const int ZONE_KEEP_MS = 3000;

    class WinState
    {
        public int W, H, Cols, Rows, Sx, Sy;
        public byte[] Prev;
        public long[] LastChange;   // hücre en son ne zaman değişti
        public bool[] Baseline;     // Enter anında "zaten değişiyordu"
        public long[] LastReal;
        public long LastUsed;
        public Bitmap Bmp;
    }
    static readonly Dictionary<long, WinState> states = new Dictionary<long, WinState>();

    static void Emit(string json) { Console.Out.WriteLine(json); Console.Out.Flush(); }
    static string Esc(string s) { return (s ?? "").Replace("\\", "\\\\").Replace("\"", "'").Replace("\r", " ").Replace("\n", " "); }

    static string ProcName(IntPtr h)
    {
        try { uint pid; GetWindowThreadProcessId(h, out pid); return Process.GetProcessById((int)pid).ProcessName; }
        catch { return ""; }
    }
    static string Title(IntPtr h)
    {
        StringBuilder sb = new StringBuilder(512);
        try { GetWindowText(h, sb, 512); } catch { }
        return sb.ToString();
    }

    static WinState GetState(IntPtr h, int w, int hh, long now)
    {
        WinState s;
        if (!states.TryGetValue(h.ToInt64(), out s) || s.W != w || s.H != hh)
        {
            if (s != null && s.Bmp != null) s.Bmp.Dispose();
            s = new WinState();
            s.W = w; s.H = hh;
            s.Cols = Math.Max(1, w / CELL); s.Rows = Math.Max(1, hh / CELL);
            s.Sx = CELL / STEP; s.Sy = CELL / STEP;
            int n = s.Cols * s.Rows;
            s.LastChange = new long[n]; s.LastReal = new long[n]; s.Baseline = new bool[n];
            for (int i = 0; i < n; i++) { s.LastChange[i] = -1000000; s.LastReal[i] = -1000000; }
            s.Bmp = new Bitmap(w, hh, PixelFormat.Format32bppArgb);
            states[h.ToInt64()] = s;
            if (states.Count > 6)
            {
                long oldest = 0, ot = long.MaxValue;
                foreach (KeyValuePair<long, WinState> kv in states) if (kv.Value.LastUsed < ot && kv.Key != h.ToInt64()) { ot = kv.Value.LastUsed; oldest = kv.Key; }
                WinState o = states[oldest]; if (o.Bmp != null) o.Bmp.Dispose(); states.Remove(oldest);
            }
        }
        s.LastUsed = now;
        return s;
    }

    static byte[] Capture(IntPtr h, WinState s)
    {
        try
        {
            using (Graphics g = Graphics.FromImage(s.Bmp))
            {
                IntPtr hdc = g.GetHdc();
                bool ok;
                try { ok = PrintWindow(h, hdc, 2); } finally { g.ReleaseHdc(hdc); }
                if (!ok) return null;
            }
            BitmapData d = s.Bmp.LockBits(new Rectangle(0, 0, s.W, s.H), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            try
            {
                int per = s.Sx * s.Sy;
                byte[] outp = new byte[s.Cols * s.Rows * per];
                byte[] row = new byte[d.Stride];
                long sum = 0;
                for (int cy = 0; cy < s.Rows; cy++)
                    for (int sy = 0; sy < s.Sy; sy++)
                    {
                        int py = cy * CELL + sy * STEP;
                        Marshal.Copy(new IntPtr(d.Scan0.ToInt64() + (long)py * d.Stride), row, 0, d.Stride);
                        for (int cx = 0; cx < s.Cols; cx++)
                        {
                            int b = (cy * s.Cols + cx) * per + sy * s.Sx;
                            for (int sx = 0; sx < s.Sx; sx++)
                            {
                                int i = (cx * CELL + sx * STEP) * 4;
                                byte q = (byte)(((row[i] + row[i + 1] * 2 + row[i + 2]) >> 2) >> 4);
                                outp[b + sx] = q; sum += q;
                            }
                        }
                    }
                if (sum == 0) return null; // tamamen siyah: yakalanamadı
                return outp;
            }
            finally { s.Bmp.UnlockBits(d); }
        }
        catch { return null; }
    }

    // Bir kare: değişen hücreleri işaretle. counting=true ise baseline dışı değişenleri say.
    // Döner: gerçek değişen hücre sayısı, -1 yakalanamadı
    static int StepWin(IntPtr h, long now, bool counting)
    {
        RECT wr;
        if (!IsWindow(h) || IsIconic(h) || !GetWindowRect(h, out wr)) return -1;
        int w = wr.R - wr.L, hh = wr.B - wr.T;
        if (w < 120 || hh < 120 || w > 10000 || hh > 10000) return -1;
        WinState s = GetState(h, w, hh, now);
        byte[] cur = Capture(h, s);
        if (cur == null) return -1;
        int real = 0;
        if (s.Prev != null && s.Prev.Length == cur.Length)
        {
            int per = s.Sx * s.Sy;
            for (int c = 0; c < s.Cols * s.Rows; c++)
            {
                int diff = 0, o = c * per;
                for (int k = 0; k < per; k++) if (cur[o + k] != s.Prev[o + k]) { diff++; if (diff >= CELL_MIN_DIFF) break; }
                if (diff < CELL_MIN_DIFF) continue;
                s.LastChange[c] = now;
                if (counting && !s.Baseline[c]) { s.LastReal[c] = now; real++; }
            }
        }
        s.Prev = cur;
        return real;
    }

    static void TakeBaseline(IntPtr h, long now)
    {
        WinState s;
        if (!states.TryGetValue(h.ToInt64(), out s)) return;
        for (int c = 0; c < s.Cols * s.Rows; c++) { s.Baseline[c] = now - s.LastChange[c] < BASELINE_MS; s.LastReal[c] = -1000000; }
    }

    static string ZoneJson(IntPtr h, long now)
    {
        WinState s;
        if (!states.TryGetValue(h.ToInt64(), out s)) return null;
        int minX = int.MaxValue, minY = int.MaxValue, maxX = -1, maxY = -1;
        for (int c = 0; c < s.Cols * s.Rows; c++)
        {
            if (now - s.LastReal[c] > ZONE_KEEP_MS) continue;
            int cx = c % s.Cols, cy = c / s.Cols;
            if (cx < minX) minX = cx; if (cy < minY) minY = cy;
            if (cx > maxX) maxX = cx; if (cy > maxY) maxY = cy;
        }
        if (maxX < 0) return null;
        RECT wr, vr;
        GetWindowRect(h, out wr);
        if (DwmGetWindowAttribute(h, 9, out vr, Marshal.SizeOf(typeof(RECT))) != 0) vr = wr;
        int x = minX * CELL - (vr.L - wr.L), y = minY * CELL - (vr.T - wr.T);
        return "{\"ev\":\"zone\",\"h\":" + h.ToInt64() + ",\"x\":" + x + ",\"y\":" + y + ",\"w\":" + ((maxX - minX + 1) * CELL) +
               ",\"hh\":" + ((maxY - minY + 1) * CELL) + ",\"ww\":" + (vr.R - vr.L) + ",\"wh\":" + (vr.B - vr.T) + "}";
    }

    // procPattern: doğrudan izlenen uygulama süreçleri
    // browserPattern: tarayıcı süreçleri; bunlarda pencere başlığı titlePattern'e uymalı
    public static void Run(string procPattern, string browserPattern, string titlePattern)
    {
        SetProcessDPIAware();
        Regex procRx = new Regex(procPattern, RegexOptions.IgnoreCase);
        Regex browRx = new Regex(browserPattern, RegexOptions.IgnoreCase);
        Regex titleRx = new Regex(titlePattern, RegexOptions.IgnoreCase);
        Stopwatch sw = Stopwatch.StartNew();
        long lastKey = -100000, enterAt = -1, startAt = 0, lastReal = 0, lastSample = 0, lastZone = 0, lastLearn = 0, lastCapOk = 0, lastTitleCheck = 0;
        bool active = false, enterDown = false, capFailed = false;
        IntPtr target = IntPtr.Zero, pendingH = IntPtr.Zero, cachedH = IntPtr.Zero;
        string cachedName = "", cachedTitle = "", pendingName = "", targetName = "", lastZoneJson = "";
        bool cachedWatched = false, cachedBrowser = false;
        for (int vk = 1; vk < 255; vk++) GetAsyncKeyState(vk);
        Emit("{\"ev\":\"ready\"}");

        while (true)
        {
            long now = sw.ElapsedMilliseconds;

            // --- klavye ---
            short es = GetAsyncKeyState(0x0D);
            bool enterNow = (es & 0x8000) != 0;
            bool enterPressed = (enterNow && !enterDown) || ((es & 0x0001) != 0 && !enterDown);
            enterDown = enterNow;
            bool shift = (GetAsyncKeyState(0x10) & 0x8000) != 0;
            for (int vk = 8; vk < 255; vk++)
            {
                if (vk == 0x0D || (vk >= 0x10 && vk <= 0x12) || (vk >= 0xA0 && vk <= 0xA5) || vk == 0x5B || vk == 0x5C) continue;
                if ((GetAsyncKeyState(vk) & 0x8001) != 0) lastKey = now;
            }

            // --- öndeki pencere ---
            IntPtr fg = GetForegroundWindow();
            if (fg != cachedH || now - lastTitleCheck > 1000)
            {
                if (fg != cachedH) { cachedH = fg; cachedName = ProcName(fg); }
                lastTitleCheck = now;
                cachedBrowser = cachedName.Length > 0 && browRx.IsMatch(cachedName);
                cachedTitle = cachedBrowser ? Title(fg) : "";
                cachedWatched = cachedName.Length > 0 && (procRx.IsMatch(cachedName) || (cachedBrowser && titleRx.IsMatch(cachedTitle)));
            }

            if (enterPressed && !shift && cachedWatched)
            {
                pendingH = fg; pendingName = cachedName; enterAt = now;
                TakeBaseline(fg, now);
                Emit("{\"ev\":\"enter\",\"h\":" + fg.ToInt64() + ",\"name\":\"" + Esc(cachedName) + "\",\"title\":\"" + Esc(cachedTitle) + "\"}");
            }
            // Enter'dan sonra yazmaya devam ettiyse (kod editöründe yeni satır) iptal
            if (enterAt >= 0 && lastKey > enterAt) enterAt = -1;
            if (enterAt >= 0 && now - enterAt >= CONFIRM_MS)
            {
                enterAt = -1;
                target = pendingH; targetName = pendingName;
                startAt = now; lastReal = now; lastZoneJson = ""; capFailed = false; lastCapOk = now;
                if (!active)
                {
                    active = true;
                    Emit("{\"ev\":\"start\",\"h\":" + target.ToInt64() + ",\"name\":\"" + Esc(targetName) + "\",\"browser\":" + (cachedBrowser ? "true" : "false") + "}");
                }
            }

            // --- izleme ---
            if (active)
            {
                if (now - lastSample >= 450)
                {
                    lastSample = now;
                    int real = StepWin(target, now, true);
                    if (real < 0)
                    {
                        if (!IsWindow(target)) { active = false; Emit("{\"ev\":\"stop\",\"why\":\"pencere kapandı\"}"); }
                        else if (!capFailed && now - lastCapOk > 3000) { capFailed = true; Emit("{\"ev\":\"capfail\"}"); }
                    }
                    else
                    {
                        lastCapOk = now;
                        if (real > 0) lastReal = now;
                    }
                    if (active && now - lastZone >= 900)
                    {
                        lastZone = now;
                        string z = ZoneJson(target, now);
                        if (z != null && z != lastZoneJson) { lastZoneJson = z; Emit(z); }
                    }
                }
                long quiet = (lastReal - startAt < 1000) ? FIRST_QUIET_MS : QUIET_MS;
                // yakalanamıyorsa ilk bekleme süresi kadar kırbaçla, sonra dur
                if (active && (now - lastReal > quiet || now - startAt > MAX_MS))
                {
                    active = false;
                    Emit("{\"ev\":\"stop\",\"why\":\"" + (capFailed ? "yakalanamadı" : "bitti") + "\"}");
                }
            }
            else if (cachedWatched && now - lastLearn >= 500)
            {
                // boşta: öndeki pencerede hangi hücrelerin kendiliğinden değiştiğini takip et
                lastLearn = now;
                StepWin(fg, now, false);
            }
            Thread.Sleep(40);
        }
    }
}
