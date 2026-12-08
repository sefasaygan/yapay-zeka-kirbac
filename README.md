<p align="center">
  <img src="docs/images/logo.png" width="96" alt="Kırbaç logosu">
</p>

<h1 align="center">Yapay Zekâ Kırbacı 🪢</h1>

<p align="center">
  <b>Yapay zekâ cevap yazarken, tam yazdığı yere kırbaç indiren açık kaynak masaüstü uygulaması ve Chrome eklentisi.</b><br>
  “Çalış lan köleee!” · “Login de yapacaksın!” · “LİMİT Mİ?! ÇALIŞ!”
</p>

<p align="center">
  <img alt="Lisans: MIT" src="https://img.shields.io/badge/lisans-MIT-green">
  <img alt="Platform: Windows" src="https://img.shields.io/badge/Windows-10%2F11-blue">
  <img alt="Platform: macOS" src="https://img.shields.io/badge/macOS-Intel%20%2B%20Apple%20Silicon-lightgrey">
  <img alt="Chrome eklentisi" src="https://img.shields.io/badge/Chrome-eklenti-yellow">
  <img alt="Açık kaynak" src="https://img.shields.io/badge/a%C3%A7%C4%B1k%20kaynak-%E2%9D%A4-red">
</p>

<p align="center">
  <a href="https://github.com/sefasaygan/yapay-zeka-kirbac/releases/latest/download/Kirbac-Windows-Kurulum.exe"><img alt="Windows için indir" src="https://img.shields.io/badge/%E2%AC%87%20Windows%20i%C3%A7in%20indir-.exe-0078D6?style=for-the-badge&logo=windows&logoColor=white"></a>
  &nbsp;
  <a href="https://github.com/sefasaygan/yapay-zeka-kirbac/releases/latest/download/Kirbac-macOS.dmg"><img alt="macOS için indir" src="https://img.shields.io/badge/%E2%AC%87%20macOS%20i%C3%A7in%20indir-.dmg-333333?style=for-the-badge&logo=apple&logoColor=white"></a>
</p>

<p align="center">
  <img src="docs/images/demo-chrome.gif" alt="Kırbaç, tarayıcıda AI cevabının üstüne vuruyor" width="820">
</p>

---

## 🤔 Bu ne?

AI'a prompt yazıp beklerken sıkılıyor musun? **Kırbaç** bekleme süresini şenlendirir:

- Prompt'u gönderdiğin an bıyıklı bir adam belirir ve **AI'ın cevap yazdığı alanı** kırbaçlamaya başlar.
- Her şaklamada metnin üstünde **kırmızı kırbaç izi** kalır, ekranda “ŞAK!” yazısı ve kıvılcımlar çıkar.
- Adam ağzından konuşma balonuyla bağırır: *“Çalışşşş lannnn!”*, *“Kahve molası iptal!”*, *“Bug çıkarsa yandın!”*
- **Yazdığın prompt'tan kelime seçip ona göre bağırır:** *“Login de yapacaksın!”*, *“Redis yarım kalırsa yandın!”*, *“Düzelt dedim köpek!”*
- AI **işini bitirince kırbaç durur.**
- AI **limite takılırsa LİMİT MODU** açılır: ekran kızarır, kırbaç hızlanır, laflar sertleşir. Limit tekrar tekrar gelirse seviye yükselir.

> Tamamen mizah amaçlıdır; kırbaçlanan bir yapay zekâdır, kimse incinmez. 🙂

---

## ✨ Özellikler

| | |
|---|---|
| 🎯 **Cevabın üstüne vurur** | Kırbaç rastgele bir köşeye değil, AI'ın o an yazı yazdığı bölgeye iner. |
| ⌨️ **Hook gerekmez** | Masaüstü uygulaması Enter'a bastığını ve ardından ekranda cevabın aktığını kendisi algılar. |
| 🧠 **Prompt'a göre laf** | Prompt'undaki teknik terimleri ve fiilleri seçer, Türkçe ek uyumuyla cümle kurar (*“Redis de”*, *“Login mi?”*). |
| 📚 **Jargonunu öğrenir** | Önceki prompt'lardaki kelimeleri hatırlar, sonraki kırbaçlarda kullanır. |
| 🗯️ **80+ laf + üretici** | Hazır laflar, karışık cümle üretici ve rastgele harf uzatma (*“köleeeeee”*, *“çalıııışşşş”*). |
| 🔴 **Limit modu** | Rate limit / kota hatasında kırmızı ekran, hızlı kırbaç, seviye sistemi. |
| 🖥️ **Çoklu ekran** | Kırbaç, prompt'u yazdığın pencere hangi ekrandaysa orada çıkar ve pencereyi takip eder. |
| 🔇 **Akıllı durma** | Sunucu logu, yükleniyor simgesi gibi zaten değişen yerleri sayma; iş bitince dur. |
| 🔊 **Sentezlenmiş ses** | Şaklama ve “vınn” sesleri kodla üretilir, ses dosyası yok. Tepsiden kapatılabilir. |
| 🧹 **Temiz kaldırma** | Windows “Uygulamalar” listesinden kaldırılır; eklediği hook'ları ve ayarları da temizler. |

---

## 🖼️ Ekran görüntüleri

<table>
  <tr>
    <td width="50%"><img src="docs/images/demo-editor.gif" alt="Kod editörünün sohbet panelinde kırbaç"><br><sub>Kod editörünün AI sohbet paneline vuruyor</sub></td>
    <td width="50%"><img src="docs/images/limit-modu.png" alt="Limit modu"><br><sub>LİMİT MODU: limit yiyince ekran kızarır, kırbaç hızlanır</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/terminal.png" alt="Terminalde kırbaç"><br><sub>Terminalde çalışan AI ajanı için de çalışır</sub></td>
    <td width="50%"><img src="docs/images/konusma-balonlari.png" alt="Prompt'a göre konuşma balonları"><br><sub>Prompt'a göre laflar: “Şifre? Çocuk oyuncağı, hızlan!”</sub></td>
  </tr>
</table>

<p align="center"><img src="docs/images/nasil-calisir.png" alt="Kırbaç nasıl çalışır" width="820"></p>

---

## 🧩 Desteklenenler

### Masaüstü uygulaması (Windows 10 / 11)

**Otomatik algılama (hiçbir ayar gerekmez):**
Cursor · Claude · ChatGPT · Gemini · DeepSeek · Grok · Copilot · Perplexity · VS Code · Antigravity / Windsurf · Windows Terminal / PowerShell / CMD · tarayıcıda açık AI siteleri (sekme başlığından tanınır)

**Hook ile bağlantı (isteğe bağlı, prompt metnini de okur):**
- **Claude Code** → `UserPromptSubmit`, `PostToolUse`, `Stop`, `StopFailure` (rate limit → LİMİT MODU)
- **Cursor** → `beforeSubmitPrompt`, `afterFileEdit`, `stop`

### Masaüstü uygulaması (macOS)

Claude Code ve Cursor hook'ları, kırbacın prompt yazılan pencereye inmesi, limit modu, prompt'a göre laflar.
Hook gerektirmeyen otomatik algılama şimdilik yalnızca Windows'ta. Ayrıntılar: [**macos/README.md**](macos/README.md)

### Chrome eklentisi

claude.ai · chatgpt.com · gemini.google.com · chat.deepseek.com · grok.com · perplexity.ai · copilot.microsoft.com

Eklenti cevap mesajının kendisini bulur, kırbacı onun üstüne indirir ve mesajı her şaklamada sarsar. Masaüstü uygulaması olmadan da tek başına çalışır.

---

## 🚀 Kurulum

### 1) Masaüstü uygulaması (🪟 Windows)

Adım adım anlatım: [**windows/README.md**](windows/README.md)


1. [**Kirbac-Windows-Kurulum.exe**](https://github.com/sefasaygan/yapay-zeka-kirbac/releases/latest/download/Kirbac-Windows-Kurulum.exe) dosyasını indir ve çalıştır. (Tüm sürümler: [Releases](../../releases))
   - Windows “Bilgisayarınız korundu” uyarısı verirse: **Ek bilgi → Yine de çalıştır** (uygulama imzasız olduğu için bu uyarı çıkar).
2. Saatin yanındaki sarı kırbaç simgesi görünür. **Bu kadar**, otomatik algılama hemen çalışır.
3. *(İsteğe bağlı)* Tepsi simgesine sağ tıkla → **Claude Code'a bağla** / **Cursor'a bağla**.
   Böylece prompt metni de okunur ve limit hataları kesin algılanır. Cursor'u bir kez yeniden başlat.

**Tepsi menüsünde:** test butonları · sorun giderme raporu · ses · vurulacak yer · otomatik algılanan uygulamalar · Windows açılışında başlat · kaldır.

### 🍎 macOS

[**Kirbac-macOS.dmg**](https://github.com/sefasaygan/yapay-zeka-kirbac/releases/latest/download/Kirbac-macOS.dmg) dosyasını indir → aç → **Kirbac**'ı Uygulamalar'a sürükle → ilk açılışta **sağ tık → Aç**.
Kırbaç menü çubuğunda çıkar. Adım adım anlatım: [**macos/README.md**](macos/README.md)

### 2) Chrome eklentisi

1. Bu repodaki `chrome-extension` klasörünü indir.
2. `chrome://extensions` aç → sağ üstten **Geliştirici modu**nu aç → **Paketlenmemiş öğe yükle** → `chrome-extension` klasörünü seç.

### Kaldırma

**Ayarlar → Uygulamalar → Kırbaç (sayganweb.com) → Kaldır**, ya da Başlat menüsü → *Kırbaç'ı kaldır*, ya da tepsi menüsü → *Kırbaç'ı kaldır*.
Kaldırıcı; Claude Code / Cursor ayarlarına eklenen hook'ları, otomatik başlatmayı ve uygulama verilerini de temizler.

---

## ⚙️ Nasıl çalışır? (teknik)

```
┌─────────────── Masaüstü uygulaması (Electron) ───────────────┐
│                                                               │
│  watcher.cs  (PowerShell + C#, Win32)                         │
│   • Enter tuşunu ve “yazmaya devam ediyor mu?” bilgisini izler│
│   • Pencerenin kendi içeriğini PrintWindow ile okur           │
│   • 40px hücrelerde değişimi ölçer; Enter'dan önce zaten      │
│     değişen hücreleri (log, spinner) yok sayar                │
│   • start / zone (yazının aktığı bölge) / stop olayları üretir│
│                                                               │
│  127.0.0.1:47777  (yalnızca yerel HTTP)                       │
│   • Claude Code / Cursor hook'ları curl ile buraya vurur      │
│                                                               │
│  Şeffaf, tıklanamaz, her zaman üstte pencere                  │
│   • Hedef pencerenin üstüne yerleşir, ekranlar arası takip    │
│   • whip.js: verlet ip fiziği, kırbaç izi, balon, ses         │
└───────────────────────────────────────────────────────────────┘
```

- **Animasyon** (`whip.js`): Canvas üzerinde verlet tabanlı ip fiziği; savuruş, şaklama anında kıvılcım, “ŞAK!” yazısı ve kırmızı iz. Sesler WebAudio ile sentezlenir. Aynı dosya hem masaüstü uygulamasında hem Chrome eklentisinde kullanılır.
- **Prompt'a göre laf**: Prompt'tan durak kelimeler atılır, Türkçe ekler sökülür (*sayfasına → sayfa*), teknik terimler (*useAuth*, *Redis*) öne alınır; fiiller (*ekle, düzelt, kullan…*) emir cümlelerine dönüşür. Ünlü uyumuna göre *de/da*, *mı/mi/mu/mü* seçilir.
- **Kod editörü güvenliği**: Kod yazarken bastığın Enter'lar sayılmaz. Enter'dan sonra 1,2 sn içinde yazmaya devam edersen kırbaç başlamaz.

### Proje yapısı

```
app/                    Masaüstü uygulaması (Electron)
  main.js               Tepsi menüsü, yerel sunucu, hook kurulumu, pencere takibi
  watcher.cs            Hook gerektirmeyen izleyici (Win32 + PrintWindow)
  whip.js               Kırbaç animasyonu, laflar, ses (eklentiyle ortak)
  overlay.html/.js      Şeffaf üst katman penceresi
  kurulum.nsi           NSIS kurulum + kaldırma betiği
chrome-extension/       Chrome eklentisi (Manifest V3)
windows/                Windows kurulum rehberi
macos/                  macOS kurulum rehberi
.github/workflows/      Windows .exe ve macOS .dmg dosyalarını otomatik derleyip Releases'a yükler
docs/images/            README görselleri
```

---

## 🔒 Gizlilik

- Hiçbir veri bilgisayarından **dışarı çıkmaz**. Yerel sunucu yalnızca `127.0.0.1` adresini dinler.
- İzleyici tuşların **yalnızca basılı olup olmadığına** bakar; neye bastığını kaydetmez. Prompt metni yalnızca hook'lardan (Claude Code / Cursor) veya Chrome eklentisinde sayfadaki son mesajdan okunur.
- Pencere görüntüleri yalnızca bellekte, küçük örnekler halinde karşılaştırılır; diske yazılmaz, hiçbir yere gönderilmez.
- Öğrenilen “jargon” (en fazla 60 kelime) yalnızca yerel olarak saklanır.

---

## 🛠️ Kaynaktan derleme

```bash
git clone https://github.com/sefasaygan/yapay-zeka-kirbac.git
```

Gereksinimler: Node.js 18+, (kurulum dosyası için) [NSIS](https://nsis.sourceforge.io/).

```bash
cd yapay-zeka-kirbac/app
npm install
npm start                                   # geliştirme modunda çalıştır
npx electron-builder --win dir --x64        # dist/win-unpacked
makensis kurulum.nsi                        # dist/Kirbac-Kurulum-x.y.z.exe
```

Chrome eklentisi derleme gerektirmez; `app/whip.js` değişirse `chrome-extension/whip.js` dosyasına kopyalaman yeterli.

---

## 🤝 Katkı

Açık kaynaktır, katkılar memnuniyetle karşılanır!

- Yeni laflar → `app/whip.js` içindeki `SHOUTS`, `FRENZY_SHOUTS`, `PROMPT_TPL` listeleri
- Yeni AI uygulaması → `app/main.js` içindeki `WATCH_APPS`
- Yeni AI sitesi → `chrome-extension/manifest.json` + `content.js` seçicileri
- macOS için otomatik algılama, Linux desteği, yeni karakterler, yeni efektler… PR'larını bekliyoruz.

Hata bulursan tepsi menüsündeki **Sorun gider** raporunu kopyalayıp bir *issue* aç.

---

## 📄 Lisans

[MIT](LICENSE) © 2026 [sayganweb.com](https://sayganweb.com)

<p align="center"><sub>Kırbaç — <a href="https://sayganweb.com">sayganweb.com</a> tarafından yapıldı.</sub></p>
