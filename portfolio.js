(() => {
  const root = document.documentElement;
  const themeBtn = document.querySelector('#theme');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const sound = typeof Soundscape === 'function' ? new Soundscape() : null;

  // Theme toggle
  function paintTheme() {
    const dark = root.dataset.theme === 'dark';
    if (themeBtn) {
      themeBtn.textContent = dark ? '☀ Light' : '☾ Dark';
      themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    }
    if (themeMeta) themeMeta.content = dark ? '#181d1b' : '#f4f5f0';
  }

  themeBtn?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('tanveer-theme', root.dataset.theme); } catch {}
    paintTheme();
    sound?.play('theme');
  });
  paintTheme();

  // Remove intro curtain from DOM after exit animation
  const intro = document.querySelector('.site-intro');
  if (intro) {
    const cleanupIntro = () => intro.remove();
    intro.addEventListener('animationend', (e) => {
      if (e.animationName === 'intro-exit') cleanupIntro();
    });
    setTimeout(cleanupIntro, 2200);
  }

  // Scroll reveal choreography
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if (motion.matches && 'IntersectionObserver' in window) {
    const targets = [
      ...document.querySelectorAll(
        '.intro,.portrait,.section-intro,.project,.repo,.archive,.story .sticky,.timeline article,.skills>div,#contact .wrap>small,#contact h2,#contact p,#contact .actions,footer'
      )
    ];
    targets.forEach((el, index) => {
      el.classList.add('motion-item');
      el.style.setProperty('--stagger', `${(index % 4) * 75}ms`);
    });
    root.classList.add('motion-ready');

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -5% 0px' }
    );
    targets.forEach((el) => observer.observe(el));
  }

  // rAF-throttled scroll progress bar
  const progress = document.querySelector('.progress');
  let maxScroll = Math.max(0, root.scrollHeight - innerHeight);
  let ticking = false;

  function renderProgress() {
    ticking = false;
    if (!progress) return;
    const ratio = maxScroll > 0 ? Math.min(1, scrollY / maxScroll) : 0;
    progress.style.transform = `scaleX(${ratio})`;
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(renderProgress);
    }
  }

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener(
    'resize',
    () => {
      maxScroll = Math.max(0, root.scrollHeight - innerHeight);
      onScroll();
    },
    { passive: true }
  );
  renderProgress();

  // Copy email
  const status = document.querySelector('#status');
  document.querySelector('#copy')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('bhatttanveer516@gmail.com');
      if (status) status.textContent = 'Email copied.';
      sound?.play('success');
    } catch {
      if (status) status.textContent = 'bhatttanveer516@gmail.com';
    }
  });

  // Subtle nav click sound when audio is enabled
  document.querySelectorAll('nav a').forEach((link) => {
    link.addEventListener('click', () => sound?.play('nav'));
  });

  // Auto-start audio + manual mute/unmute toggle
  const audioBtn = document.querySelector('#audio');
  if (sound) {
    let userMuted = false;
    let wasPlayingBeforeHide = false;

    const syncAudioBtn = (on) => {
      if (!audioBtn) return;
      audioBtn.setAttribute('aria-pressed', String(on));
      audioBtn.textContent = on ? 'Sound on' : 'Sound off';
    };

    const removeAutoStart = () => {
      window.removeEventListener('pointerdown', autoStart);
      window.removeEventListener('keydown', autoStart);
    };

    const autoStart = async (event) => {
      if (userMuted || sound.active) {
        removeAutoStart();
        return;
      }
      if (event?.target?.closest?.('#audio')) return;
      const ok = await sound.enable();
      if (ok) {
        sound.unmute();
        syncAudioBtn(true);
        removeAutoStart();
      }
    };

    autoStart();
    window.addEventListener('pointerdown', autoStart, { passive: true });
    window.addEventListener('keydown', autoStart, { passive: true });

    audioBtn?.addEventListener('click', async () => {
      removeAutoStart();
      if (sound.active) {
        userMuted = true;
        sound.mute();
        syncAudioBtn(false);
      } else {
        userMuted = false;
        const ok = await sound.enable();
        if (ok) {
          sound.unmute();
          sound.play('on');
        }
        syncAudioBtn(ok);
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        wasPlayingBeforeHide = sound.active;
        if (sound.active) sound.mute();
      } else if (wasPlayingBeforeHide && !userMuted) {
        sound.unmute();
      }
    });
  }

  // Mobile horizontal card slider dot sync
  if ('IntersectionObserver' in window) {
    document.querySelectorAll('[data-slider]').forEach((track) => {
      const key = track.dataset.slider;
      const dots = [...document.querySelectorAll(`[data-dots="${key}"] .dot`)];
      const slides = [...track.children];
      if (!dots.length || !slides.length) return;

      const setActive = (idx) => {
        dots.forEach((dot, i) => dot.classList.toggle('is-active', i === idx));
      };

      const slideObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const idx = slides.indexOf(entry.target);
              if (idx !== -1) setActive(idx);
            }
          });
        },
        { root: track, threshold: 0.6 }
      );
      slides.forEach((slide) => slideObserver.observe(slide));

      dots.forEach((dot, idx) => {
        dot.addEventListener('click', () => {
          slides[idx]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
        });
      });
    });
  }

})();
