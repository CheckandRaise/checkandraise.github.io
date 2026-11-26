(() => {
  if (!('IntersectionObserver' in window)) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) return;

  const blocks = document.querySelectorAll([
    '.home-panel', '.featured-section .section-heading', '.publication-card',
    '.sport-card', '.civ-copy', '.leader-grid', '.misc-section-heading', '.game-card',
    '.photo-location-card', '.photo-album-heading', '.photo-card'
  ].join(', '));
  if (!blocks.length) return;

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const block = entry.target;
      observer.unobserve(block);
      if (reducedMotion.matches || block.matches(':focus-within')) continue;

      // A multi-column photo wall fills down each column, not across each row.
      const rect = entry.boundingClientRect;
      const viewport = document.documentElement.clientWidth;
      const offset = rect.left + rect.width / 2 - viewport / 2;
      const direction = Math.abs(offset) < viewport * 0.08 ? 'up' : offset < 0 ? 'left' : 'right';
      block.dataset.reveal = direction;
    }
  });

  const clearReveal = event => {
    if (event.animationName === 'scroll-arrive') delete event.target.dataset.reveal;
  };
  document.addEventListener('animationend', clearReveal);
  document.addEventListener('animationcancel', clearReveal);
  blocks.forEach(block => observer.observe(block));
})();
