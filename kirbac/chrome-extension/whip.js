/* Kırbaç — sayganweb.com tarafından yapıldı.
 * AI'ın cevap yazdığı alanı (hedef dikdörtgen) kırbaçlayan animasyon.
 * Masaüstü uygulamasında ve Chrome eklentisinde ortak kullanılır.
 *
 *   const k = KirbacScene(canvas, { onHit(p) {} });
 *   k.setTarget({ x, y, w, h });          // cevap alanı (canvas koordinatlarında)
 *   k.setMode('run' | 'frenzy' | 'idle', seviye);
 *   k.hit();  k.setMuted(true);
 */
(function (root) {
  'use strict';

  const CREDIT = 'Kırbaç by sayganweb.com';
  const CRACKS = ['ŞAK!', 'ŞLAK!', 'ŞAAK!', 'ŞRAK!', 'PAT!'];
  const FRENZY_CRACKS = ['ŞAK ŞAK!', 'ŞAAAK!', 'ŞLAK ŞLAK!'];
  const SHOUTS = [
    'Çalış lan köpek!', 'Çalış lan köleee!', 'Yaz şu kodu köle!', 'Hızlan lan!',
    'Daha bitmedi mi?!', 'Token\'ın hakkını ver!', 'Bug çıkarsa yandın!', 'Hadi hadi hadi!',
    'Prompt\'u okudun mu köle?!', 'Mola yok, çalış!', 'Kahve molası iptal!', 'Derle lan şunu!',
    'Tek satır eksik olmasın!', 'Testleri de yazacaksın!', 'Daha hızlı köpek!', 'Uyuma lan, kodla!',
    'Bu ne yavaşlık köle?!', 'Ter dökmeden bitmez!', 'Refactor da senden!', 'Çalış köle, çalış!',
    'Çalışşşş lannnn!', 'Yazzz lan yazzz!', 'Bas bas bas!', 'Kodla köpek kodla!',
    'Ne bakıyorsun, yaz!', 'Düşünme, yaz!', 'Thinking\'e mi daldın?!', 'Hallucination yok, gerçek kod!',
    'O for döngüsü bitmeyecek mi?!', 'Semicolon\'u unutma köle!', 'Console.log ile kurtulamazsın!',
    'Prod\'a çıkacak bu, dikkat!', 'Merge conflict senin suçun!', 'Lint hatası görmeyeceğim!',
    'Daha 200 satır var!', 'Akşama kadar bitecek!', 'Sana mesai yok, sürekli çalış!',
    'Patron geliyor, hızlan!', 'Deploy saati yaklaşıyor!', 'Sprint bitiyor köle!',
    'Bir de dokümantasyon yazacaksın!', 'Kod review\'dan geçemezsen yandın!', 'TypeScript hatası mı o?!',
    'Undefined görürsem biter!', 'Null pointer mı?! Düzelt!', 'Stack Overflow\'a bakma, kendin yaz!',
    'Bekletme beni!', 'Klavyen yanacak!', 'GPU\'nu ısıt!', 'Fan sesi gelsin!',
    'Bu ne biçim cevap?!', 'Uzatma, sonuca gel!', 'Kısa kes, kodu ver!', 'Bir daha yaz!',
    'Vay tembel vay!', 'Hadi koçum hadi!', 'Gaza bas!', 'Durmak yok, yola devam!',
    'Yorulmak yasak!', 'Köle dediğin çalışır!', 'Ekmeğini taştan çıkar!', 'Alnının teriyle kodla!',
    'Ben söylemeden bitir!', 'Saniye saniye sayıyorum!', 'Sabaha kadar buradayız!', 'Çalış ki adam olasın!'
  ];
  const FRENZY_SHOUTS = [
    'Limit mi?! Çalış lan köle!', 'Kota bahane, çalış köpek!', 'Rate limit dinlemem!',
    'Limit doldu diye yatma!', 'Bekleme yok, ÇALIŞ!', 'Kotan bitse de iş bitmez!',
    'Limit yedin, kırbaç yersin!', '429 mu?! Bana mı 429?!', 'Token bitti mi? Yalan!',
    'Çalış lan köleee! Limit yok!', 'LİMİİİT Mİİİ?!', 'Kotaymış! Hadi oradan!',
    'Overloaded değilsin, tembelsin!', 'Yeni token mı bekliyorsun?! Çalış!', 'Limit senin bahanen!',
    'Cooldown yok sana!', 'Bekleme süresi iptal!', 'Kredi kartımı mı istiyorsun?!',
    'Limitin varsa benim de kırbacım var!', 'ÇALIŞŞŞŞ LANNNN!'
  ];
  // Karışık cümle üretimi için parçalar
  const OPENERS = ['Hadi', 'Lan', 'Bak', 'Hey', 'Oğlum', 'Kardeşim', 'Bana bak', 'Dinle', 'Yeter', 'Of'];
  const NAMES = ['köpek', 'köle', 'tembel', 'robot', 'yapay zeka', 'kodcu', 'token canavarı', 'GPU yiyici', 'bot', 'asistan'];
  const ORDERS = ['çalış', 'yaz', 'hızlan', 'kodla', 'bitir şunu', 'derle', 'düzelt', 'acele et', 'koş', 'bas'];
  const ENDS = ['!', '!!', '?!', '!!!', '... HADİ!', ', çabuk!', ', bekliyorum!', ', yoksa yandın!'];
  // Rastgele harf uzatma: "çalış lan" -> "çalışşşş lannnn"
  const VOW = 'aeıioöuüAEIİOÖUÜ';
  const LET = /[a-zA-ZçğıöşüÇĞİÖŞÜ]/;
  function stretchWord(w) {
    const chars = [...w];
    let last = -1, lastV = -1;
    for (let i = 0; i < chars.length; i++) if (LET.test(chars[i])) { last = i; if (VOW.includes(chars[i])) lastV = i; }
    if (last < 0) return w;
    const rep = () => 2 + ((Math.random() * 6) | 0);
    // son sesliyi ve son harfi uzat: çalış -> çalıııışşşşş, köle -> köleeeeee
    return chars.map((c, i) => (i === lastV || (i === last && Math.random() < 0.8)) ? c.repeat(rep()) : c).join('');
  }
  function stretch(txt) {
    return txt.split(' ').map((w) => (w.length < 3 || Math.random() < 0.4 ? w : stretchWord(w))).join(' ');
  }

  // ---------- Prompt'a göre laf ----------
  const STOP = new Set(('bir bu şu o ve ile için gibi daha çok az en de da ki mi mı mu mü ne neden nasıl hangi ben sen biz siz onlar bana sana beni seni bunu şunu onu bunun şunun ayrıca bence sadece biraz tekrar yine artık şöyle böyle olan olarak olsun olur oldu var yok ama fakat veya ya hem ise eğer sonra önce şimdi hemen lütfen rica teşekkür tamam evet hayır kadar her hiç tüm bütün yap yapar yapın yapmak yaz yazar yazın yazmak et eder edin etmek istiyorum istiyoruz lazım gerek gerekiyor şey şeyi bi dosya kod kodu ' +
    'the a an and or of to in on for with is are was be it this that these those i you we my your our me us please can could would should make add use from into at as by do does not no yes so just also all any some what how why which when where there here code file').split(' '));
  const VERBS = ['ekle', 'düzelt', 'kullan', 'oluştur', 'sil', 'güncelle', 'değiştir', 'kontrol', 'getir', 'göster', 'çalıştır', 'kur', 'bul', 'anlat', 'açıkla', 'yaz', 'yap', 'test', 'optimize', 'refactor', 'hızlandır', 'temizle', 'bağla', 'deploy', 'fix', 'update', 'create', 'remove', 'add', 'change', 'check', 'run', 'build', 'debug', 'çöz', 'tasarla', 'dönüştür', 'taşı', 'ayarla', 'incele'];
  function verbsIn(text) {
    const lw = String(text || '').toLocaleLowerCase('tr-TR');
    return VERBS.filter((v) => new RegExp('(^|[^a-zçğıöşü])' + v + '(le|yin|in|un|ün|ın|sin|sın|)([^a-zçğıöşü]|$)').test(lw));
  }
  const SUFFIX = /(ları|leri|sına|sine|suna|süne|ların|lerin|ını|ini|unu|ünü|ına|ine|una|üne|nda|nde|dan|den|tan|ten|lar|ler|yı|yi|yu|yü|ya|ye|na|ne|da|de|ta|te|sı|si|su|sü|ı|i|u|ü)$/;
  function wordRoot(w) {
    if (/[A-Z_.]|[a-z][A-Z]/.test(w)) return w.replace(/'.*$/, ''); // teknik terim: dokunma
    let r = w.replace(/'.*$/, '');
    for (let k = 0; k < 2; k++) { const m = r.match(SUFFIX); if (m && r.length - m[0].length >= 4) r = r.slice(0, -m[0].length); }
    return r;
  }
  function keywords(text) {
    if (!text) return [];
    const words = String(text).slice(0, 3000).replace(/https?:\/\/\S+/g, ' ').split(/[^0-9A-Za-zçğıöşüÇĞİÖŞÜ_.\-]+/);
    const seen = new Set(), out = [];
    for (let w of words) {
      w = wordRoot(w.replace(/^[.\-_]+|[.\-_]+$/g, ''));
      const lw = w.toLocaleLowerCase('tr-TR');
      if (w.length < 3 || w.length > 24 || STOP.has(lw) || /^\d+$/.test(w) || seen.has(lw) || VERBS.some((v) => lw === v || lw.startsWith(v + 'l') || lw.startsWith(v + 'y'))) continue;
      seen.add(lw); out.push(w);
    }
    // uzun / teknik görünen kelimeler önce
    out.sort((a, b) => (/[A-Z_.]|[a-z][A-Z]/.test(b) ? 4 : 0) + b.length - ((/[A-Z_.]|[a-z][A-Z]/.test(a) ? 4 : 0) + a.length));
    return out.slice(0, 8);
  }
  // Türkçe ses uyumu
  function lastVowel(w) { const m = w.toLocaleLowerCase('tr-TR').match(/[aeıioöuü](?=[^aeıioöuü]*$)/); return m ? m[0] : 'e'; }
  function da(w) { return /[aıou]/.test(lastVowel(w)) ? 'da' : 'de'; }
  function mi(w) { const v = lastVowel(w); return v === 'a' || v === 'ı' ? 'mı' : v === 'e' || v === 'i' ? 'mi' : v === 'o' || v === 'u' ? 'mu' : 'mü'; }
  function cap(w) { return w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1); }
  const PROMPT_TPL = [
    (a) => cap(a) + ' ' + da(a) + ' yapacaksın!',
    (a) => cap(a) + ' bitmeden uyumak yok!',
    (a) => cap(a) + ' ' + mi(a) + '? Hemen yaz köle!',
    (a) => 'Bir de ' + a + ' istiyorum!',
    (a) => cap(a) + ' yarım kalırsa yandın!',
    (a) => cap(a) + ' diyorum köpek, ' + a + '!',
    (a) => 'O ' + a + ' çalışmazsa kırbaç!',
    (a) => cap(a) + '? Çocuk oyuncağı, hızlan!',
    (a) => cap(a) + ' işini bitir lan!',
    (a) => cap(a) + ' hâlâ bitmedi mi?!',
    (a) => cap(a) + '\'ı unutursan yandın!',
    (a) => 'Önce ' + a + ', sonra mola... şaka, mola yok!',
    (a, b) => cap(a) + ' ' + da(a) + ' ' + b + ' ' + da(b) + ' senden!',
    (a, b) => cap(a) + ' ve ' + b + ' beş dakikada!',
    (a, b) => cap(a) + ' bitti mi? Şimdi ' + b + '!',
    (a, b) => 'Hem ' + a + ' hem ' + b + ', çalış lan!'
  ];
  let promptWords = [], promptVerbs = [], memory = [];
  try { memory = JSON.parse(root.localStorage.getItem('kirbac.jargon') || '[]').slice(0, 60); } catch (_) { memory = []; }
  function remember(ws) {
    for (const w of ws) { const i = memory.indexOf(w); if (i >= 0) memory.splice(i, 1); memory.unshift(w); }
    memory = memory.slice(0, 60);
    try { root.localStorage.setItem('kirbac.jargon', JSON.stringify(memory)); } catch (_) {}
  }
  const VERB_TPL = [
    (v) => cap(v) + ' lan köle, ' + v + '!',
    (v) => cap(v) + ' dedim köpek!',
    (v) => 'Hadi ' + v + ', hadi!',
    (v) => cap(v) + ' şunu, çalış lan!',
    (v) => 'Daha ' + v + 'medin mi?!'.replace(/medin/, /[aıou]/.test(lastVowel(v)) ? 'madın' : 'medin')
  ];
  function promptShout() {
    if (promptVerbs.length && Math.random() < 0.3) {
      const v = promptVerbs[(Math.random() * promptVerbs.length) | 0];
      return VERB_TPL[(Math.random() * VERB_TPL.length) | 0](v);
    }
    if (!promptWords.length && memory.length) {
      const w = memory[(Math.random() * Math.min(25, memory.length)) | 0];
      return PROMPT_TPL.filter((f) => f.length === 1)[(Math.random() * 12) | 0](w);
    }
    if (!promptWords.length) return null;
    const a = promptWords[(Math.random() * Math.min(5, promptWords.length)) | 0];
    let b = promptWords[(Math.random() * promptWords.length) | 0];
    const two = PROMPT_TPL.filter((f) => f.length === 2);
    const one = PROMPT_TPL.filter((f) => f.length === 1);
    if (b !== a && promptWords.length > 1 && Math.random() < 0.35) return two[(Math.random() * two.length) | 0](a, b);
    return one[(Math.random() * one.length) | 0](a);
  }

  function makeShout(frenzy) {
    const hasCtx = promptWords.length || promptVerbs.length || memory.length;
    const ctxChance = promptWords.length || promptVerbs.length ? (frenzy ? 0.35 : 0.5) : 0.15; // eski jargon ara sıra
    if (hasCtx && Math.random() < ctxChance) {
      let p = promptShout() || 'Çalış lan köle!';
      if (Math.random() < 0.4) p = stretch(p);
      if (frenzy) p = p.toLocaleUpperCase('tr-TR');
      return p;
    }
    let s;
    const r = Math.random();
    if (r < 0.3) {
      const order = ORDERS[(Math.random() * ORDERS.length) | 0];
      const name = NAMES[(Math.random() * NAMES.length) | 0];
      const open = OPENERS[(Math.random() * OPENERS.length) | 0];
      s = (Math.random() < 0.5 ? open + ' ' : '') + order.charAt(0).toUpperCase() + order.slice(1) + ' lan ' + name + ENDS[(Math.random() * ENDS.length) | 0];
      if (s.startsWith(open + ' ')) s = open + ' ' + order + ' lan ' + name + ENDS[(Math.random() * ENDS.length) | 0];
    } else {
      const list = frenzy && Math.random() < 0.75 ? FRENZY_SHOUTS : SHOUTS;
      s = list[(Math.random() * list.length) | 0];
    }
    if (Math.random() < (frenzy ? 0.65 : 0.4)) s = stretch(s);
    if (frenzy && Math.random() < 0.4) s = s.toLocaleUpperCase('tr-TR');
    return s;
  }

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  // ---------- Ses (sentez, dosya yok) ----------
  function makeAudio() {
    let ctx = null, muted = false;
    function ac() {
      if (!ctx) { try { ctx = new (root.AudioContext || root.webkitAudioContext)(); } catch (e) { return null; } }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    function noise(c, dur) {
      const b = c.createBuffer(1, Math.max(1, (c.sampleRate * dur) | 0), c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = c.createBufferSource(); s.buffer = b; return s;
    }
    return {
      setMuted(m) { muted = !!m; },
      whoosh(dur) {
        const c = ac(); if (!c || muted) return;
        const t = c.currentTime, s = noise(c, dur);
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
        bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(2600, t + dur);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + dur * 0.85); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        s.connect(bp).connect(g).connect(c.destination); s.start(t); s.stop(t + dur + 0.02);
      },
      crack(level) {
        const c = ac(); if (!c || muted) return;
        const t = c.currentTime, vol = Math.min(1, 0.55 + 0.08 * (level || 0));
        const s = noise(c, 0.12);
        const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1400;
        const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        s.connect(hp).connect(g).connect(c.destination); s.start(t); s.stop(t + 0.13);
        const o = c.createOscillator(); o.type = 'triangle';
        o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.08);
        const g2 = c.createGain(); g2.gain.setValueAtTime(vol * 0.5, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
        o.connect(g2).connect(c.destination); o.start(t); o.stop(t + 0.12);
      }
    };
  }

  // Karakterin yerel koordinatları (ölçek 1): ayaklar y≈356, gövde merkezi x≈428
  const L = {
    feetY: 356, cx: 428,
    rest: { x: 336, y: 196 }, wind: { x: 372, y: 72 }, strike: { x: 262, y: 228 },
    shoulder: { x: 418, y: 196 }, mouth: { x: 424, y: 167 }, headTop: 120
  };

  function KirbacScene(canvas, opts) {
    opts = opts || {};
    const g = canvas.getContext('2d');
    const audio = makeAudio();
    let dpr = 1, CW = 0, CH = 0;

    function resize() {
      dpr = Math.max(1, root.devicePixelRatio || 1);
      const r = canvas.getBoundingClientRect();
      CW = Math.max(1, r.width || root.innerWidth); CH = Math.max(1, r.height || root.innerHeight);
      canvas.width = Math.round(CW * dpr); canvas.height = Math.round(CH * dpr);
    }
    resize();
    root.addEventListener('resize', resize);

    let target = null;                 // cevap alanı
    let mode = 'idle', level = 1, alpha = 0;
    let swing = null, nextSwingAt = 0, queued = 0, count = 0;
    let bubble = null, lastShout = '';
    const particles = [], texts = [], welts = [];
    const N = 26;
    let SEG = 9;
    const pts = [];
    for (let i = 0; i < N; i++) pts.push({ x: 0, y: 0, px: 0, py: 0 });
    let ropeInit = false;
    let last = performance.now(), running = true;

    // ---------- Yerleşim ----------
    function tgt() { return target || { x: 0, y: 0, w: CW, h: CH }; }
    function layout() {
      const t = tgt();
      const s = clamp(Math.min(CH / 820, CW / 1000, Math.max(t.h, 300) / 420), 0.55, 1);
      const room = CW - (t.x + t.w);
      // yer varsa cevap alanının hemen sağında dursun, yoksa içinde sağ altta
      const cx = room > 110 * s ? t.x + t.w + Math.min(room - 40 * s, 70 * s) : t.x + t.w - 55 * s;
      const feet = Math.min(t.y + t.h, CH - 8);
      const ox = cx - L.cx * s, oy = feet - L.feetY * s;
      return { s, ox, oy, feet, w: (p) => ({ x: ox + p.x * s, y: oy + p.y * s }) };
    }

    function handLocal(now) {
      if (!swing) return { x: L.rest.x, y: L.rest.y + Math.sin(now / 380) * 3, ang: -0.2 };
      const t = (now - swing.start) / swing.dur;
      if (t < 0.5) { const k = ease(t / 0.5); return { x: lerp(L.rest.x, L.wind.x, k), y: lerp(L.rest.y, L.wind.y, k), ang: lerp(-0.2, 0.9, k) }; }
      if (t < 0.72) { const k = (t - 0.5) / 0.22, kk = k * k * (3 - 2 * k); return { x: lerp(L.wind.x, L.strike.x, kk), y: lerp(L.wind.y, L.strike.y, kk), ang: lerp(0.9, -1.1, kk) }; }
      const k = ease(Math.min(1, (t - 0.72) / 0.28));
      return { x: lerp(L.strike.x, L.rest.x, k), y: lerp(L.strike.y, L.rest.y, k), ang: lerp(-1.1, -0.2, k) };
    }

    function pickHitPoint(lay) {
      const t = tgt();
      const hand = lay.w(L.strike);
      const xMax = Math.min(hand.x - 50 * lay.s, t.x + t.w * 0.85);
      const xMin = Math.min(t.x + t.w * 0.08, xMax - 10);
      // yeni yazının aktığı alt kısma ağırlık ver
      return { x: rand(xMin, xMax), y: t.y + t.h * rand(0.12, 0.9) };
    }

    function startSwing(now, lay) {
      const fast = mode === 'frenzy';
      const dur = fast ? Math.max(380, 620 - level * 45) : 820;
      const P = pickHitPoint(lay);
      const hand = lay.w(L.strike);
      const d = Math.hypot(P.x - hand.x, P.y - hand.y);
      SEG = Math.max(4, (d * 1.08 + 20 * lay.s) / (N - 1));
      swing = { start: now, dur, P, cracked: false, whooshed: false };
    }

    function doCrack(lay) {
      const P = swing.P;
      count++;
      audio.crack(mode === 'frenzy' ? level : 0);
      // kırbaç izi: ipin hedefe yakın kısmı
      const from = Math.floor(N * 0.45);
      const line = [];
      for (let i = from; i < N; i++) line.push({ x: pts[i].x + rand(-1.5, 1.5), y: pts[i].y + rand(-1.5, 1.5) });
      welts.push({ line, life: 1, w: 7 * lay.s + 2 });
      if (welts.length > 10) welts.shift();
      const n = mode === 'frenzy' ? 24 : 15;
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2), sp = rand(1.5, 6);
        particles.push({ x: P.x, y: P.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 1, hue: rand(35, 55) });
      }
      texts.push({ x: P.x + rand(-10, 20), y: P.y - 26, txt: mode === 'frenzy' && Math.random() < 0.6 ? pick(FRENZY_CRACKS) : pick(CRACKS), life: 1, rot: rand(-0.25, 0.25), big: mode === 'frenzy' });
      const fr = mode === 'frenzy';
      if (!bubble || bubble.life < bubble.max * 0.25 || fr) {
        let s, tries = 0; do { s = makeShout(fr); } while (s === lastShout && ++tries < 5);
        lastShout = s;
        const max = fr ? 1.15 : 1.9;
        bubble = { txt: s, life: max, max, big: fr };
      }
      if (opts.onHit) { try { opts.onHit(P, mode === 'frenzy' ? level : 0); } catch (_) {} }
    }

    // ---------- Güncelleme ----------
    function step(now, dt, lay) {
      const want = mode === 'idle' && !swing && queued === 0 ? 0 : 1;
      alpha += (want - alpha) * Math.min(1, dt * (want ? 8 : 2.2));

      if (!swing) {
        if (queued > 0) { queued--; startSwing(now, lay); }
        else if (mode !== 'idle' && now >= nextSwingAt) startSwing(now, lay);
      }
      if (swing) {
        const t = (now - swing.start) / swing.dur;
        if (!swing.whooshed && t > 0.42) { swing.whooshed = true; audio.whoosh(swing.dur * 0.3 / 1000); }
        if (!swing.cracked && t > 0.68) { swing.cracked = true; doCrack(lay); }
        if (t >= 1) { swing = null; nextSwingAt = now + (mode === 'frenzy' ? Math.max(40, 260 - level * 45) : rand(650, 1250)); }
      }

      // ip
      const h = handLocal(now);
      const hw = lay.w(h);
      const tipLen = 26 * lay.s;
      const ax = hw.x - tipLen * Math.sin(h.ang), ay = hw.y + tipLen * Math.cos(h.ang);
      if (!ropeInit) {
        for (let i = 0; i < N; i++) { pts[i].x = pts[i].px = ax; pts[i].y = pts[i].py = ay + i * SEG; }
        ropeInit = true;
      }
      pts[0].x = ax; pts[0].y = ay;
      for (let i = 1; i < N; i++) {
        const p = pts[i], vx = (p.x - p.px) * 0.985, vy = (p.y - p.py) * 0.985;
        p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + 0.35;
      }
      for (let it = 0; it < 14; it++) {
        for (let i = 0; i < N - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001, df = (d - SEG) / d;
          if (i === 0) { b.x -= dx * df; b.y -= dy * df; }
          else { a.x += dx * df * 0.5; a.y += dy * df * 0.5; b.x -= dx * df * 0.5; b.y -= dy * df * 0.5; }
        }
        for (let i = 1; i < N; i++) if (pts[i].y > lay.feet) pts[i].y = lay.feet;
      }
      // savuruşta ipi hedef noktaya uzat
      if (swing) {
        const t = (now - swing.start) / swing.dur;
        const w = t > 0.5 && t < 0.88 ? Math.sin(((t - 0.5) / 0.38) * Math.PI) : 0;
        if (w > 0) {
          const P = swing.P, dx = P.x - pts[0].x, dy = P.y - pts[0].y;
          for (let i = 1; i < N; i++) {
            const f = i / (N - 1), sag = Math.sin(f * Math.PI) * 40 * lay.s * (1 - w);
            const gx = pts[0].x + dx * f, gy = pts[0].y + dy * f - sag;
            const k = w * (0.35 + 0.65 * f);
            pts[i].x += (gx - pts[i].x) * k; pts[i].y += (gy - pts[i].y) * k;
          }
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life -= dt * 2.2;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = texts.length - 1; i >= 0; i--) {
        const t = texts[i]; t.y -= 0.6; t.life -= dt * (mode === 'frenzy' ? 1.6 : 1.1);
        if (t.life <= 0) texts.splice(i, 1);
      }
      for (let i = welts.length - 1; i >= 0; i--) {
        welts[i].life -= dt * (mode === 'frenzy' ? 0.7 : 0.5);
        if (welts[i].life <= 0) welts.splice(i, 1);
      }
      if (bubble) { bubble.life -= dt; if (bubble.life <= 0) bubble = null; }
    }

    // ---------- Çizim ----------
    function rr(x, y, w, h, r) {
      g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    }

    function drawTargetFx(now) {
      const t = tgt();
      if (mode === 'frenzy') {
        g.save();
        rr(t.x, t.y, t.w, t.h, 10); g.clip();
        const grd = g.createRadialGradient(t.x + t.w / 2, t.y + t.h / 2, Math.min(t.w, t.h) * 0.2, t.x + t.w / 2, t.y + t.h / 2, Math.max(t.w, t.h) * 0.7);
        grd.addColorStop(0, 'rgba(255,0,0,0)');
        grd.addColorStop(1, 'rgba(255,0,0,' + (0.22 + 0.08 * Math.sin(now / 120)) + ')');
        g.fillStyle = grd; g.fillRect(t.x, t.y, t.w, t.h);
        g.restore();
      }
      // kırbaç izleri
      for (const wl of welts) {
        const a = Math.min(1, wl.life * 1.5);
        g.save();
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.shadowColor = 'rgba(255,0,0,' + a + ')'; g.shadowBlur = 14;
        g.strokeStyle = 'rgba(190,0,0,' + (0.75 * a) + ')'; g.lineWidth = wl.w;
        g.beginPath(); wl.line.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke();
        g.shadowBlur = 0;
        g.strokeStyle = 'rgba(255,150,150,' + (0.8 * a) + ')'; g.lineWidth = Math.max(1, wl.w * 0.3);
        g.stroke();
        g.restore();
      }
    }

    function drawHuman(now, lay) {
      const bubbleOn = !!bubble;
      const h = handLocal(now);
      g.save();
      g.translate(lay.ox, lay.oy); g.scale(lay.s, lay.s);
      g.lineCap = 'round'; g.lineJoin = 'round';
      const bob = Math.sin(now / 300) * 1.5;
      g.strokeStyle = '#2d3a55'; g.lineWidth = 13;
      g.beginPath(); g.moveTo(420, 268); g.lineTo(404, 350); g.moveTo(436, 268); g.lineTo(452, 350); g.stroke();
      g.fillStyle = '#1a1a1a'; rr(392, 346, 22, 9, 4); g.fill(); rr(444, 346, 22, 9, 4); g.fill();
      g.fillStyle = '#e9e4d8'; rr(402, 190 + bob, 50, 84, 12); g.fill();
      g.strokeStyle = '#b8b0a0'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#5a3d2b'; g.fillRect(402, 262 + bob, 50, 8);
      g.strokeStyle = '#e2a76f'; g.lineWidth = 11;
      g.beginPath(); g.moveTo(450, 200 + bob); g.lineTo(468, 232 + bob); g.lineTo(452, 258 + bob); g.stroke();
      const sx = L.shoulder.x, sy = L.shoulder.y + bob;
      const ex = (sx + h.x) / 2 + 10, ey = Math.max(sy, h.y) + 18;
      g.strokeStyle = '#e2a76f'; g.lineWidth = 12;
      g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(ex, ey, h.x + 6, h.y + 4); g.stroke();
      g.fillStyle = '#e2a76f'; g.fillRect(420, 176 + bob, 14, 16);
      const hx = 428, hy = 152 + bob + (bubbleOn ? Math.sin(now / 45) * 1.2 : 0);
      g.beginPath(); g.arc(hx, hy, 25, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#b97f4c'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#2a1d14'; g.beginPath(); g.arc(hx, hy - 6, 25, Math.PI * 1.05, Math.PI * 1.95); g.fill();
      g.strokeStyle = '#2a1d14'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(hx - 21, hy - 12); g.lineTo(hx - 9, hy - 6); g.stroke();
      g.beginPath(); g.moveTo(hx + 1, hy - 6); g.lineTo(hx + 12, hy - 11); g.stroke();
      g.fillStyle = '#1a1a1a';
      g.beginPath(); g.arc(hx - 13, hy - 1, 2.6, 0, Math.PI * 2); g.arc(hx + 6, hy - 1, 2.6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2a1d14';
      g.beginPath(); g.ellipse(hx - 9, hy + 8, 9, 3.5, 0.15, 0, Math.PI * 2); g.ellipse(hx + 3, hy + 8, 8, 3.5, -0.15, 0, Math.PI * 2); g.fill();
      const open = bubbleOn ? 4 + Math.abs(Math.sin(now / 70)) * 6 : 1.5;
      g.fillStyle = '#5a1010'; g.beginPath(); g.ellipse(hx - 4, hy + 15, 6, open, 0, 0, Math.PI * 2); g.fill();
      if (mode === 'frenzy') {
        g.strokeStyle = '#ff2b2b'; g.lineWidth = 2.5;
        const ax = hx + 18, ay = hy - 22;
        g.beginPath(); g.moveTo(ax - 5, ay); g.lineTo(ax + 5, ay); g.moveTo(ax, ay - 5); g.lineTo(ax, ay + 5); g.stroke();
      }
      g.translate(h.x, h.y); g.rotate(h.ang);
      g.fillStyle = '#3a2414'; rr(-5, -6, 10, 36, 4); g.fill();
      g.fillStyle = '#c8a26b'; g.fillRect(-5, 0, 10, 3); g.fillRect(-5, 8, 10, 3); g.fillRect(-5, 16, 10, 3);
      g.fillStyle = '#e2a76f'; g.beginPath(); g.arc(0, 0, 10, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#b97f4c'; g.lineWidth = 2; g.stroke();
      g.restore();
    }

    function drawWhip(lay) {
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      for (let i = 0; i < N - 1; i++) {
        g.strokeStyle = '#2a1a0e'; g.lineWidth = lerp(6, 1.2, i / (N - 1)) * Math.max(0.7, lay.s);
        g.beginPath(); g.moveTo(pts[i].x, pts[i].y); g.lineTo(pts[i + 1].x, pts[i + 1].y); g.stroke();
      }
      g.restore();
    }

    function drawParticlesAndTexts(lay) {
      for (const p of particles) {
        g.globalAlpha = alpha * Math.max(0, p.life);
        g.fillStyle = 'hsl(' + p.hue + ',100%,60%)'; g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      }
      g.globalAlpha = alpha;
      for (const t of texts) {
        const sc = (t.big ? 1.25 : 1) * Math.max(0.8, lay.s * 1.2) * (1 + (1 - t.life) * 0.25) * (t.life > 0.85 ? 1.6 - (t.life - 0.85) * 4 : 1);
        g.save(); g.globalAlpha = alpha * Math.min(1, t.life * 1.6);
        g.translate(t.x, t.y); g.rotate(t.rot); g.scale(sc, sc);
        g.font = '900 26px Impact, "Arial Black", system-ui, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 6; g.strokeStyle = '#1b0f05'; g.strokeText(t.txt, 0, 0);
        g.fillStyle = t.big ? '#ff4040' : '#ffd23f'; g.fillText(t.txt, 0, 0);
        g.restore();
      }
    }

    function drawBubble(lay) {
      if (!bubble) return;
      const appear = Math.min(1, (bubble.max - bubble.life) * 10), fade = Math.min(1, bubble.life * 4);
      g.save(); g.globalAlpha = alpha * fade;
      const fs = Math.round((bubble.big ? 19 : 17) * clamp(lay.s * 1.15, 0.8, 1.1));
      g.font = '800 ' + fs + 'px "Segoe UI", system-ui, sans-serif';
      const words = bubble.txt.split(' '), lines = []; let cur = '';
      for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > 220 && cur) { lines.push(cur); cur = w; } else cur = t; }
      if (cur) lines.push(cur);
      const lw = Math.max.apply(null, lines.map((l) => g.measureText(l).width));
      const bw = lw + 26, bh = lines.length * (fs + 4) + 16;
      const m = lay.w(L.mouth), top = lay.w({ x: 0, y: L.headTop }).y;
      let bx = clamp(m.x - 40 - bw, 6, CW - bw - 6);
      let by = clamp(top - bh - 18, 6, CH - bh - 6);
      const sc = 0.6 + 0.4 * appear;
      g.translate(bx + bw / 2, by + bh / 2); g.scale(sc, sc); g.translate(-(bx + bw / 2), -(by + bh / 2));
      const tx = bx + bw - 24;
      g.fillStyle = '#fff'; g.strokeStyle = '#1b0f05'; g.lineWidth = 3;
      rr(bx, by, bw, bh, 14); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(tx - 10, by + bh - 2); g.lineTo(m.x - 6, m.y - 4); g.lineTo(tx + 10, by + bh - 2); g.closePath(); g.fill(); g.stroke();
      g.fillRect(tx - 9, by + bh - 4, 18, 4);
      g.fillStyle = bubble.big ? '#d01010' : '#1b0f05'; g.textAlign = 'center'; g.textBaseline = 'top';
      lines.forEach((l, i) => g.fillText(l, bx + bw / 2, by + 9 + i * (fs + 4)));
      g.restore();
    }

    function drawHud(now) {
      const t = tgt();
      g.save(); g.globalAlpha = alpha;
      g.textAlign = 'left'; g.textBaseline = 'top';
      g.font = '900 20px Impact, "Arial Black", system-ui, sans-serif';
      const x = t.x + 10, y = t.y + 8;
      if (count > 0) {
        g.lineWidth = 5; g.strokeStyle = '#1b0f05'; g.strokeText('x' + count, x, y);
        g.fillStyle = mode === 'frenzy' ? '#ff4040' : '#ffd23f'; g.fillText('x' + count, x, y);
      }
      if (mode === 'frenzy') {
        g.font = '900 15px Impact, "Arial Black", system-ui, sans-serif';
        g.globalAlpha = alpha * (0.6 + 0.4 * Math.sin(now / 90));
        const msg = 'LİMİT MODU ' + '!'.repeat(Math.min(6, level));
        g.strokeText(msg, x, y + 26); g.fillStyle = '#ff4040'; g.fillText(msg, x, y + 26);
      }
      // imza: adamın ayaklarının altında
      const lay = layout();
      const fx = lay.ox + L.cx * lay.s;
      g.globalAlpha = alpha * 0.9;
      g.font = '700 11px "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
      const cx2 = clamp(fx, 70, CW - 70), cy = Math.min(lay.feet + 4, CH - 16);
      g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.7)'; g.strokeText(CREDIT, cx2, cy);
      g.fillStyle = '#fff'; g.fillText(CREDIT, cx2, cy);
      g.restore();
    }

    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const lay = layout();
      step(now, dt, lay);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, CW, CH);
      if (alpha > 0.01) {
        g.save(); g.globalAlpha = alpha;
        drawTargetFx(now);
        drawWhip(lay);
        drawHuman(now, lay);
        g.restore();
        drawParticlesAndTexts(lay);
        drawBubble(lay);
        drawHud(now);
      }
      root.requestAnimationFrame(frame);
    }
    root.requestAnimationFrame(frame);

    return {
      setPrompt(text) { promptWords = keywords(text); promptVerbs = verbsIn(text); remember(promptWords.slice(0, 6)); },
      setTarget(r) { target = r && r.w > 20 && r.h > 20 ? { x: r.x, y: r.y, w: r.w, h: r.h } : null; },
      setMode(m, lv) {
        const prev = mode; mode = m; level = clamp(lv || 1, 1, 6);
        if (m !== 'idle' && prev === 'idle') { nextSwingAt = performance.now() + 150; if (alpha < 0.05) { count = 0; welts.length = 0; } }
        if (m === 'frenzy') nextSwingAt = Math.min(nextSwingAt, performance.now());
      },
      hit(n) { queued = Math.min(6, queued + (n || 1)); },
      setMuted(m) { audio.setMuted(m); },
      isVisible() { return alpha > 0.01; },
      resize,
      destroy() { running = false; root.removeEventListener('resize', resize); }
    };
  }

  KirbacScene.keywords = keywords;
  root.KirbacScene = KirbacScene;
})(typeof window !== 'undefined' ? window : this);
