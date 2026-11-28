(() => {
  const root = document.documentElement;


  const themes = [
    { id: 'graphite', name: 'Midnight Prism', background: '#101018', scheme: 'dark' },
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
  function currentIndex() {
    return Math.max(0, themes.findIndex(theme => theme.id === root.dataset.theme));
  }
  function updateControl() {
    themeToggle?.setAttribute('aria-label', 'Change color theme. Current theme is ' + themes[currentIndex()].name);
  }
  applyTheme(themes[currentIndex()], false);
  updateControl();
  themeToggle?.addEventListener('click', () => {
    const next = themes[(currentIndex() + 1) % themes.length];
    applyTheme(next);
    updateControl();
    document.querySelector('[data-theme-label]').textContent = next.name;
  });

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
          const copied = document.execCommand('copy');
          input.remove();
          button.focus();
          if (!copied) throw new Error();
        }
      } catch {
        button.parentElement.querySelector('[data-copy-status]').textContent = 'Select the email address to copy it manually.';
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
    if (dialog && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (dialog?.open) closeCommand();
      else openCommand();
    }

  });

})();
