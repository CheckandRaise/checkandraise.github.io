(() => {
  const video = document.querySelector('video.profile-photo');
  if (!video) return;

  const controls = video.nextElementSibling;
  const play = controls.querySelector('.portrait-play');
  const sound = controls.querySelector('.portrait-sound');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function update() {
    controls.classList.toggle('is-playing', !video.paused);
    controls.classList.toggle('is-audible', !video.muted);
    play.setAttribute('aria-label', video.paused ? play.dataset.play : play.dataset.pause);
    sound.querySelector('span').textContent = video.muted ? sound.dataset.roar : sound.dataset.mute;
  }

  function silence() {
    video.muted = true;
    video.loop = !motion.matches;
    update();
  }

  function start() {
    video.play().catch(() => {
      // Some mobile browsers require an explicit tap even for a muted video.
      if (video.paused) silence();
    });
  }

  function fallback() {
    controls.hidden = true;
    const link = video.querySelector('a');
    const still = new Image();
    still.src = video.poster;
    still.alt = video.getAttribute('aria-label');
    still.className = 'profile-photo';
    link.replaceChildren(still);
    video.replaceWith(link);
  }

  if (video.error) return fallback();
  video.addEventListener('error', fallback, { once: true });
  video.controls = false;
  controls.hidden = false;
  video.addEventListener('play', update);
  video.addEventListener('pause', update);
  play.addEventListener('click', () => video.paused ? start() : video.pause());

  // One audible pass from the wind-up, then return to the quiet portrait.
  sound.addEventListener('click', () => {
    if (!video.muted) return silence();
    video.loop = false;
    video.currentTime = 0.8;
    video.muted = false;
    update();
    start();
  });
  video.addEventListener('ended', () => {
    silence();
    if (!motion.matches) start();
  });

  function applyPreference() {
    silence();
    if (motion.matches) video.pause();
    else start();
  }
  motion.addEventListener('change', applyPreference);
  applyPreference();
})();
