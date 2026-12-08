// Kırbaç — sayganweb.com
// Masaüstü uygulamasına "bu sekmeyi eklenti kırbaçlıyor" bilgisini iletir (çift kırbaç olmasın).
chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.kirbacExt) fetch('http://127.0.0.1:47777/ext', { method: 'POST', body: '{}' }).catch(() => {});
});
