# 🍎 Yapay Zekâ Kırbacı — macOS

macOS sürümü Intel ve Apple Silicon (M1/M2/M3/M4) Mac'lerde çalışır. macOS 11 ve üstü gerekir.

## ⬇️ İndir

👉 [**Kirbac-macOS.dmg — indir**](https://github.com/sefasaygan/yapay-zeka-kirbac/releases/latest/download/Kirbac-macOS.dmg)

Tüm sürümler: [Releases](https://github.com/sefasaygan/yapay-zeka-kirbac/releases)

## 📦 Kurulum

1. `.dmg` dosyasını aç, **Kirbac** simgesini **Uygulamalar** (Applications) klasörüne sürükle.
2. Uygulamalar klasöründe **Kirbac**'a **sağ tıkla → Aç → Aç** de.
   - Uygulama Apple tarafından imzalanmadığı için ilk açılışta bu adım gerekir.
   - “Açılamıyor” uyarısı çıkarsa: **Sistem Ayarları → Gizlilik ve Güvenlik** → en altta **“Yine de Aç”**.
   - Hâlâ açılmazsa Terminal'de bir kez şunu çalıştır:
     ```bash
     xattr -cr /Applications/Kirbac.app
     ```
3. Ekranın üstündeki **menü çubuğunda** sarı kırbaç simgesi belirir. Kırbaç Dock'ta görünmez.

## 🔗 Bağlama

Menü çubuğundaki kırbaç simgesine tıkla:

- **Claude Code'a bağla** → `~/.claude/settings.json` içine hook ekler
- **Cursor'a bağla** → `~/.cursor/hooks.json` içine hook ekler (sonra Cursor'u yeniden başlat)
- **Test: 2 sn sonra öndeki pencereyi kırbaçla** → tıkla, 2 sn içinde terminale/Cursor'a geç

Bağladıktan sonra Claude Code'da ya da Cursor'da prompt gönderdiğin an, prompt'u yazdığın pencereye kırbaç iner; cevap bitince durur. Rate limit / kota hatası gelirse **LİMİT MODU** açılır.

## 🌐 Tarayıcı (claude.ai, ChatGPT, Gemini, DeepSeek, Grok…)

Chrome eklentisi macOS'ta da aynen çalışır:
`chrome://extensions` → **Geliştirici modu** → **Paketlenmemiş öğe yükle** → depodaki `chrome-extension` klasörü.

## ✅ macOS'ta neler var?

| Özellik | macOS |
|---|---|
| Claude Code hook'u (prompt → kırbaç, bitince dur, limit modu) | ✅ |
| Cursor hook'u | ✅ |
| Kırbacın prompt yazılan pencereye inmesi, çoklu ekran | ✅ |
| Prompt'a göre laflar, jargon öğrenme, 80+ laf | ✅ |
| Chrome eklentisi (tarayıcıdaki AI siteleri) | ✅ |
| Hook gerektirmeyen otomatik algılama (ChatGPT / Claude masaüstü uygulamaları) | ⏳ yakında (şimdilik yalnızca Windows) |

## 🗑️ Kaldırma

Menü çubuğu simgesi → **Kırbaç'ı kaldır**. Hook'ları ve ayarları temizler, uygulamayı Çöp Sepeti'ne taşır.

Elle kaldırmak istersen: önce menüden **Bağlantıları kaldır**, sonra `/Applications/Kirbac.app`'i Çöp Sepeti'ne sürükle.

---

<sub>Kırbaç — <a href="https://sayganweb.com">sayganweb.com</a> tarafından yapıldı. MIT lisanslı, açık kaynak.</sub>
