(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const themes = [
    { id: 'graphite', name: 'Graphite', background: '#0a0a0a', scheme: 'dark' },
    { id: 'blue', name: 'Blue', background: '#070b16', scheme: 'dark' },
    { id: 'green', name: 'Green', background: '#06100c', scheme: 'dark' },
    { id: 'rust', name: 'Rust', background: '#120a08', scheme: 'dark' },
    { id: 'paper', name: 'Paper', background: '#f6f6f4', scheme: 'light' },
  ];

  const applyTheme = (theme, persist = true) => {
    root.dataset.theme = theme.id;
    root.style.colorScheme = theme.scheme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.background);
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme.scheme);
    document.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
    if (persist) {
      try { localStorage.setItem('theme', theme.id); } catch {}
    }
  };

  const themeToggle = document.querySelector('[data-theme-toggle]');
  const themeLabel = document.querySelector('[data-theme-label]');
  let themeLabelTimer;
  if (themeToggle) {
    const currentTheme = () => themes.find((theme) => theme.id === root.dataset.theme) || themes[0];
    const updateThemeLabel = () => {
      themeToggle.setAttribute('aria-label', location.pathname === '/' ? `Switch colour theme (current: ${currentTheme().name})` : 'Chaitanya Sanapala, home');
    };
    updateThemeLabel();
    document.addEventListener('themechange', updateThemeLabel);
    themeToggle.addEventListener('click', (event) => {
      const header = document.querySelector('[data-site-header]');
      const isHomeHero = location.pathname === '/' && header?.hasAttribute('data-over-hero') && !header?.hasAttribute('data-solid');
      if (!isHomeHero || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const nextTheme = themes[(themes.indexOf(currentTheme()) + 1) % themes.length];
      const change = () => {
        applyTheme(nextTheme);
        if (!themeLabel) return;
        clearTimeout(themeLabelTimer);
        themeLabel.textContent = nextTheme.name;
        themeLabel.setAttribute('data-visible', '');
        themeLabelTimer = window.setTimeout(() => themeLabel.removeAttribute('data-visible'), 1200);
      };
      if (document.startViewTransition && !reduceMotion.matches) document.startViewTransition(change);
      else change();
    });
  }

  // Header glass treatment, active section marker and the compact menu.
  const header = document.querySelector('[data-site-header]');
  const nav = document.querySelector('[data-nav]');
  const navLinks = [...document.querySelectorAll('[data-nav-link]')];
  const hero = document.querySelector('[data-hero]');
  const menuButton = document.querySelector('[data-menu-button]');
  const mobileMenu = document.querySelector('[data-mobile-menu]');
  if (header && hero && header.hasAttribute('data-over-hero')) {
    const observer = new IntersectionObserver(([entry]) => {
      header.toggleAttribute('data-solid', !entry?.isIntersecting);
    }, { rootMargin: '-80px 0px 0px 0px' });
    observer.observe(hero);
  }

  const setActiveNav = (active) => {
    navLinks.forEach((link) => {
      if (!link.hash) return;
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };
  if (location.pathname === '/' && navLinks.length) {
    const tracked = navLinks
      .filter((link) => link.hash && link.pathname === location.pathname)
      .map((link) => ({ link, section: document.getElementById(link.hash.slice(1)) }))
      .filter(({ section }) => section);
    if ('IntersectionObserver' in window && tracked.length) {
      const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveNav(tracked.find(({ section }) => section === entry.target)?.link);
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      tracked.forEach(({ section }) => sectionObserver.observe(section));
    }
  }

  if (nav) {
    let frame = 0;
    let currentX = 0;
    let targetX = 0;
    const moveGlow = () => {
      currentX += (targetX - currentX) * .18;
      nav.style.setProperty('--mx', `${currentX}px`);
      if (Math.abs(targetX - currentX) > .5) frame = requestAnimationFrame(moveGlow);
      else frame = 0;
    };
    const pointGlow = (event, snap = false) => {
      targetX = event.clientX - nav.getBoundingClientRect().left;
      if (snap) currentX = targetX;
      if (!frame) frame = requestAnimationFrame(moveGlow);
    };
    nav.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse') return;
      pointGlow(event, true);
      nav.setAttribute('data-lit', '');
    });
    nav.addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse') pointGlow(event); });
    nav.addEventListener('pointerleave', () => nav.removeAttribute('data-lit'));
  }

  const closeMenu = (restoreFocus = false) => {
    if (!menuButton || !mobileMenu) return;
    menuButton.setAttribute('aria-expanded', 'false');
    header?.removeAttribute('data-menu-open');
    mobileMenu.hidden = true;
    const label = menuButton.querySelector('[data-menu-label]');
    if (label) label.textContent = 'Menu';
    if (restoreFocus) menuButton.focus();
  };
  menuButton?.addEventListener('click', () => {
    if (!mobileMenu) return;
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    header?.toggleAttribute('data-menu-open', open);
    mobileMenu.hidden = !open;
    const label = menuButton.querySelector('[data-menu-label]');
    if (label) label.textContent = open ? 'Close' : 'Menu';
  });
  mobileMenu?.querySelectorAll('[data-menu-link]').forEach((link) => link.addEventListener('click', () => closeMenu()));

  // Reveal copy once it enters the viewport. Content stays visible if observers are unavailable.
  const revealItems = [...document.querySelectorAll('[data-reveal]')];
  if (!reduceMotion.matches && 'IntersectionObserver' in window && revealItems.length) {
    root.setAttribute('data-reveal-ready', '');
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.setAttribute('data-revealed', '');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    revealItems.forEach((item) => revealObserver.observe(item));
  }

  // Email copy button with a clipboard fallback for local previews.
  document.querySelectorAll('[data-copy]').forEach((button) => {
    let resetTimer;
    button.addEventListener('click', async () => {
      const value = button.dataset.copy;
      try {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
        else {
          const input = document.createElement('textarea');
          input.value = value;
          input.style.position = 'fixed';
          input.style.opacity = '0';
          document.body.append(input);
          input.select();
          document.execCommand('copy');
          input.remove();
        }
      } catch {
        return;
      }
      clearTimeout(resetTimer);
      button.setAttribute('data-copied', '');
      const label = button.querySelector('[data-copy-label]');
      const status = button.parentElement?.querySelector('[data-copy-status]');
      if (label) label.textContent = 'Copied';
      if (status) status.textContent = 'Email address copied';
      resetTimer = window.setTimeout(() => {
        button.removeAttribute('data-copied');
        if (label) label.textContent = 'Copy';
        if (status) status.textContent = '';
      }, 1800);
    });
  });

  // Keyboard-accessible command palette.
  const dialog = document.querySelector('[data-command]');
  const query = dialog?.querySelector('[data-command-query]');
  const items = dialog ? [...dialog.querySelectorAll('[data-command-item]')] : [];
  const emptyState = dialog?.querySelector('[data-command-empty]');
  const closeButton = dialog?.querySelector('[data-command-close]');
  let commandOpener = null;

  const visibleItems = () => items.filter((item) => !item.hidden);
  const filterItems = () => {
    const term = (query?.value || '').trim().toLocaleLowerCase();
    items.forEach((item) => {
      item.hidden = !item.textContent.toLocaleLowerCase().includes(term);
      item.removeAttribute('data-highlighted');
    });
    const visible = visibleItems();
    visible[0]?.setAttribute('data-highlighted', 'true');
    if (emptyState) emptyState.hidden = visible.length > 0;
  };
  const openCommand = () => {
    if (!dialog || !query) return;
    commandOpener = document.activeElement;
    query.value = '';
    filterItems();
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    query.focus();
  };
  const closeCommand = () => {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  };
  query?.addEventListener('input', filterItems);
  closeButton?.addEventListener('click', closeCommand);
  items.forEach((item) => item.addEventListener('click', closeCommand));
  dialog?.addEventListener('close', () => {
    if (query) query.value = '';
    filterItems();
    if (commandOpener instanceof HTMLElement && commandOpener.isConnected) commandOpener.focus();
  });
  dialog?.addEventListener('click', (event) => { if (event.target === dialog) closeCommand(); });
  dialog?.addEventListener('keydown', (event) => {
    const visible = visibleItems();
    const active = document.activeElement;
    const selectedIndex = visible.indexOf(active);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = selectedIndex < 0
        ? 0
        : (selectedIndex + (event.key === 'ArrowDown' ? 1 : -1) + visible.length) % visible.length;
      visible.forEach((item) => item.removeAttribute('data-highlighted'));
      visible[next]?.setAttribute('data-highlighted', 'true');
      visible[next]?.focus();
    } else if (event.key === 'Enter' && active === query) {
      event.preventDefault();
      visible[0]?.click();
    }
  });
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (dialog?.open) closeCommand();
      else openCommand();
    }
    if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true' && !dialog?.open) closeMenu(true);
  });

  // Small atmospheric particle field, kept deliberately subtle so the type stays dominant.
  const canvas = document.querySelector('[data-particles]');
  const motionButton = document.querySelector('[data-motion-toggle]');
  const heroSection = document.querySelector('[data-hero]');
  if (canvas && heroSection && motionButton) {
    const context = canvas.getContext('2d');
    const particles = [];
    let animationFrame = 0;
    let paused = reduceMotion.matches;
    let width = 0;
    let height = 0;

    const updateMotionControl = () => {
      heroSection.dataset.motion = paused ? 'paused' : 'running';
      root.dataset.motion = paused ? 'paused' : 'running';
      motionButton.setAttribute('aria-pressed', String(paused));
      motionButton.setAttribute('aria-label', reduceMotion.matches ? 'Reduced motion enabled' : paused ? 'Resume animations' : 'Pause animations');
      motionButton.disabled = reduceMotion.matches;
      if (!paused) draw();
      else cancelAnimationFrame(animationFrame);
    };

    const resizeCanvas = () => {
      const rect = heroSection.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(110, Math.max(42, Math.round(width * height / 14500)));
      particles.length = 0;
      for (let index = 0; index < count; index += 1) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: Math.random() * 1.35 + .3,
          alpha: Math.random() * .32 + .08,
          drift: (Math.random() - .5) * .1,
          speed: Math.random() * .08 + .015,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const draw = () => {
      if (!context || paused) return;
      context.clearRect(0, 0, width, height);
      const rgb = getComputedStyle(root).getPropertyValue('--spark-rgb').trim() || '.85 .85 .88';
      const channels = rgb.split(/\s+/).map((channel) => Math.round(Math.max(0, Math.min(1, Number(channel))) * 255));
      const now = performance.now() * .001;
      particles.forEach((particle) => {
        particle.y -= particle.speed;
        particle.x += particle.drift;
        if (particle.y < -4) particle.y = height + 4;
        if (particle.x < -4) particle.x = width + 4;
        if (particle.x > width + 4) particle.x = -4;
        const alpha = particle.alpha * (.55 + Math.sin(now * .65 + particle.phase) * .45);
        context.beginPath();
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(${channels[0]}, ${channels[1]}, ${channels[2]}, ${alpha})`;
        context.fill();
      });
      animationFrame = requestAnimationFrame(draw);
    };

    window.addEventListener('resize', resizeCanvas, { passive: true });
    motionButton.addEventListener('click', () => {
      if (reduceMotion.matches) return;
      paused = !paused;
      updateMotionControl();
    });
    reduceMotion.addEventListener?.('change', () => {
      paused = reduceMotion.matches;
      updateMotionControl();
    });
    resizeCanvas();
    updateMotionControl();
  }

  // Keep role rotation still long enough to read when a pointer rests over it.
  const roleScroller = document.querySelector('[data-role-scroller]');
  if (roleScroller) {
    let pauseTimer;
    const pause = () => { clearTimeout(pauseTimer); roleScroller.setAttribute('data-reading', ''); };
    const resume = () => { roleScroller.removeAttribute('data-reading'); };
    roleScroller.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse' || reduceMotion.matches) return;
      pauseTimer = window.setTimeout(pause, 700);
    });
    roleScroller.addEventListener('pointerleave', () => { clearTimeout(pauseTimer); resume(); });
    roleScroller.addEventListener('pointercancel', () => { clearTimeout(pauseTimer); resume(); });
  }
})();
