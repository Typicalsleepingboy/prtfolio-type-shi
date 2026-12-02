import Lenis from 'lenis';

export function initSmoothScroll(): void {
  if (document.body.dataset.smoothScroll !== 'true') {
    return;
  }

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotionQuery.matches) {
    return;
  }

  let lenis: Lenis | null = new Lenis({
    autoRaf: true,
    lerp: 0.1,
    smoothWheel: true,
    prevent: (node) => {
      if (node.closest('[data-lenis-prevent]')) {
        return true;
      }
      const aside = node.closest('aside');
      if (aside instanceof HTMLElement && aside.scrollHeight > aside.clientHeight + 2) {
        return true;
      }
      return false;
    },
  });

  function handleAnchorClick(event: MouseEvent): void {
    if (!lenis || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const target = event.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!anchor) return;

    const hash = anchor.getAttribute('href');
    if (!hash || hash === '#') return;

    if (hash === '#top') {
      event.preventDefault();
      lenis.scrollTo(0);
      if (window.location.hash) {
        history.pushState(null, '', window.location.pathname + window.location.search);
      }
      return;
    }

    const destination = document.getElementById(hash.slice(1));
    if (!destination) return;

    event.preventDefault();
    const offset = hash === '#main-content' ? 0 : -80;
    lenis.scrollTo(destination, { offset });
    if (hash === '#main-content') {
      destination.focus({ preventScroll: true });
    } else if (window.location.hash !== hash) {
      history.pushState(null, '', hash);
    }
  }

  document.addEventListener('click', handleAnchorClick);

  document.querySelectorAll<HTMLButtonElement>('[data-dialog-trigger]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      lenis?.stop();
    });
  });

  document.querySelectorAll<HTMLDialogElement>('dialog.editorial-dialog').forEach((dialog) => {
    dialog.addEventListener('close', () => {
      lenis?.start();
    });
  });

  reducedMotionQuery.addEventListener('change', (event) => {
    if (event.matches && lenis) {
      lenis.destroy();
      lenis = null;
      document.removeEventListener('click', handleAnchorClick);
    }
  });
}
