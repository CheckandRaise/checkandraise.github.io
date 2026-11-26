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
      const block = entry.target;
      if (!entry.isIntersecting) {
        if (block.hasAttribute('data-reveal')) continue;
        // Photo walls fill down each column, so use the actual on-screen position.
        const rect = entry.boundingClientRect;
        const viewport = document.documentElement.clientWidth;
        const offset = rect.left + rect.width / 2 - viewport / 2;
        block.dataset.reveal = Math.abs(offset) < viewport * 0.08 ? 'up' : offset < 0 ? 'left' : 'right';
        block.dataset.revealPending = '';
        continue;
      }

      observer.unobserve(block);
      // Leave initially visible content alone; only staged blocks need to animate.
      if (reducedMotion.matches || block.matches(':focus-within')) delete block.dataset.reveal;
      delete block.dataset.revealPending;
    }
  }, { rootMargin: '0px 0px -32px 0px' });

  const clearReveal = event => {
    if (event.animationName === 'scroll-arrive') delete event.target.dataset.reveal;
  };
  document.addEventListener('animationend', clearReveal);
  document.addEventListener('animationcancel', clearReveal);
  blocks.forEach(block => observer.observe(block));
})();
