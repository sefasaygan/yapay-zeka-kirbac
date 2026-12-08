// Kırbaç — sayganweb.com tarafından yapıldı.
// AI cevap üretirken o cevabın üstüne kırbaç vurur; limit mesajı görünce LİMİT MODU.
(function () {
  'use strict';
  if (window.__kirbacLoaded) return;
  window.__kirbacLoaded = true;

  const STOP_SEL = [
    'button[aria-label*="Stop" i]', 'button[aria-label*="Durdur" i]',
    '[data-testid="stop-button"]', 'button[aria-label*="Yanıtı durdur" i]',
    'button[aria-label*="Stop generating" i]', 'button[aria-label*="Oluşturmayı durdur" i]'
  ].join(',');
  const LIMIT_RE = /(usage limit|rate limit|limit reached|reached your limit|out of free messages|message limit|limitine ulaştın|kullanım limit|too many requests|try again (later|in))/i;

  // Şu an cevap yazılan eleman
  function lastOf(sel) { const l = document.querySelectorAll(sel); return l.length ? l[l.length - 1] : null; }
  function findResponse() {
    return document.querySelector('[data-is-streaming="true"]') ||                    // claude.ai
      lastOf('[data-message-author-role="assistant"]') ||                             // ChatGPT
      lastOf('model-response message-content, model-response') ||                    // Gemini
      lastOf('.font-claude-response, .font-claude-message') ||
      lastOf('.ds-markdown, .message-bubble, .prose') ||                              // DeepSeek / Grok / Perplexity
      document.querySelector('main') ||
      document.querySelector('main');
  }

  // Son kullanıcı mesajı (prompt'a göre laf için)
  function lastUserText() {
    const el = lastOf('[data-testid="user-message"]') ||              // claude.ai
      lastOf('[data-message-author-role="user"]') ||                    // ChatGPT
      lastOf('user-query, .query-text');                                 // Gemini
    return el ? (el.innerText || el.textContent || '').slice(0, 3000) : '';
  }

  // Tuval
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:2147483647;pointer-events:none;';
  document.documentElement.appendChild(canvas);

  let el = null;
  const scene = window.KirbacScene(canvas, {
    onHit(_p, level) {
      if (!el || !el.animate) return;
      const a = 3 + level * 1.5;
      el.animate([
        { transform: 'translate(0,0)' },
        { transform: `translate(${-a}px,${a * 0.4}px) rotate(-0.3deg)` },
        { transform: `translate(${a}px,${-a * 0.3}px) rotate(0.3deg)` },
        { transform: 'translate(0,0)' }
      ], { duration: 220, easing: 'ease-out' });
    }
  });

  function updateTarget() {
    el = findResponse();
    if (!el) { scene.setTarget(null); return; }
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight, vw = window.innerWidth;
    let top = Math.max(0, r.top), bottom = Math.min(vh, r.bottom);
    // cevap çok kısa / ekran dışında ise görünen son 260px'i hedefle
    if (bottom - top < 120) { bottom = Math.min(vh - 90, Math.max(r.bottom, 200)); top = Math.max(0, bottom - 260); }
    const left = Math.max(0, r.left), right = Math.min(vw, r.right);
    scene.setTarget({ x: left, y: top, w: right - left, h: bottom - top });
  }

  // Durum
  let lastPing = 0;
  let streaming = false, limitLevel = 0, frenzyUntil = 0, limitTimes = [];
  function applyMode() {
    const now = Date.now();
    if (now < frenzyUntil) scene.setMode('frenzy', limitLevel);
    else scene.setMode(streaming ? 'run' : 'idle');
  }
  function onLimit() {
    const now = Date.now();
    limitTimes = limitTimes.filter((t) => now - t < 15 * 60 * 1000);
    limitTimes.push(now);
    limitLevel = Math.min(6, limitTimes.length);
    frenzyUntil = now + 8000 + limitLevel * 4000;
    scene.hit(2);
    applyMode();
  }

  setInterval(() => {
    const now = !!document.querySelector(STOP_SEL);
    if (now !== streaming) {
      streaming = now;
      if (now) { const u = lastUserText(); if (u) scene.setPrompt(u); }
    }
    applyMode();
    if (streaming || Date.now() < frenzyUntil || scene.isVisible()) updateTarget();
    if (streaming && Date.now() - lastPing > 1000) {
      lastPing = Date.now();
      try { chrome.runtime.sendMessage({ kirbacExt: 1 }); } catch (_) {}
    }
  }, 150);

  let lastLimit = 0;
  new MutationObserver((muts) => {
    if (Date.now() - lastLimit < 15000) return;
    for (const m of muts) for (const n of m.addedNodes) {
      if (n.nodeName === 'SCRIPT' || n.nodeName === 'STYLE' || n === canvas) continue;
      const t = (n.textContent || '').slice(0, 600);
      if (t && LIMIT_RE.test(t)) { lastLimit = Date.now(); onLimit(); return; }
    }
  }).observe(document.body, { childList: true, subtree: true });
})();
