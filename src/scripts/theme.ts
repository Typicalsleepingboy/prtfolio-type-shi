type ThemeMode = 'dark' | 'light';

const STORAGE_KEY = 'nd_theme';
const DARK_THEME_COLOR = '#111112';
const LIGHT_THEME_COLOR = '#F7F6F2';

function getCurrentTheme(): ThemeMode {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function syncThemeUi(theme: ThemeMode): void {
  const isLight = theme === 'light';
  const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.content = isLight ? LIGHT_THEME_COLOR : DARK_THEME_COLOR;
  }

  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((button) => {
    button.setAttribute('aria-pressed', String(isLight));
    button.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
    button.setAttribute('title', isLight ? 'Switch to dark mode' : 'Switch to light mode');
    button.querySelector('[data-theme-icon="sun"]')?.classList.toggle('hidden', isLight);
    button.querySelector('[data-theme-icon="moon"]')?.classList.toggle('hidden', !isLight);
  });
}

function applyTheme(theme: ThemeMode): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    return;
  }
  syncThemeUi(theme);
  window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
}

function announceTheme(theme: ThemeMode): void {
  const announcer = document.getElementById('live-announcer');
  if (!announcer) return;
  announcer.textContent = '';
  window.setTimeout(() => {
    announcer.textContent = theme === 'light' ? 'Switched to light mode.' : 'Switched to dark mode.';
  }, 20);
}

function spawnDiagonalRibbon(direction: 'to-light' | 'to-dark'): void {
  const ribbon = document.createElement('div');
  ribbon.setAttribute('aria-hidden', 'true');
  ribbon.className = `theme-splash-ribbon ${direction === 'to-light' ? 'is-to-light' : 'is-to-dark'}`;
  document.body.appendChild(ribbon);
  window.setTimeout(() => {
    ribbon.remove();
  }, 720);
}

export function initThemeToggle(): void {
  syncThemeUi(getCurrentTheme());

  let switching = false;

  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      if (switching) return;
      const nextTheme: ThemeMode = getCurrentTheme() === 'light' ? 'dark' : 'light';
      const direction = nextTheme === 'light' ? 'to-light' : 'to-dark';
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reducedMotion) {
        applyTheme(nextTheme);
        announceTheme(nextTheme);
        return;
      }

      switching = true;

      if (typeof document.startViewTransition === 'function') {
        const frontier = document.getElementById('theme-frontier');
        document.documentElement.dataset.themeTransition = direction;
        const transition = document.startViewTransition(() => {
          if (frontier) frontier.style.opacity = '1';
          applyTheme(nextTheme);
        });
        transition.ready
          .then(() => {
            if (frontier) frontier.style.opacity = '0';
          })
          .catch(() => {
            if (frontier) frontier.style.opacity = '0';
          });
        transition.finished.finally(() => {
          if (frontier) frontier.style.opacity = '0';
          delete document.documentElement.dataset.themeTransition;
          switching = false;
          announceTheme(nextTheme);
        });
        return;
      }

      spawnDiagonalRibbon(direction);
      window.setTimeout(() => {
        applyTheme(nextTheme);
      }, 220);
      window.setTimeout(() => {
        switching = false;
        announceTheme(nextTheme);
      }, 700);
    });
  });
}
