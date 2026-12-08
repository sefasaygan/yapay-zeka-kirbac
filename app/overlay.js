// Kırbaç — sayganweb.com
(function () {
  const scene = window.KirbacScene(document.getElementById('c'));
  window.kirbac.onState((s) => {
    if (s.muted !== undefined) scene.setMuted(s.muted);
    if (s.target) scene.setTarget(s.target);
    if (s.prompt) scene.setPrompt(s.prompt);
    if (s.mode) scene.setMode(s.mode, s.level);
    if (s.hit) scene.hit(s.hit);
  });
  setInterval(() => window.kirbac.visible(scene.isVisible()), 500);
})();
