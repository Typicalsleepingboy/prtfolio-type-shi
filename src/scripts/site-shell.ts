export function initSiteShell(options: { trackSections?: boolean } = {}): void {
  const announcer = document.getElementById('live-announcer');

  function announce(message: string): void {
    if (!announcer) return;
    announcer.textContent = '';
    window.setTimeout(() => {
      announcer.textContent = message;
    }, 20);
  }

  const menuToggle = document.getElementById('mobile-menu-toggle');
  const menuPanel = document.getElementById('mobile-nav-panel');
  const menuIconOpen = document.getElementById('mobile-menu-icon-open');
  const menuIconClose = document.getElementById('mobile-menu-icon-close');
  const menuLabel = document.getElementById('mobile-menu-label');

  function setMobileMenuOpen(open: boolean): void {
    if (!menuToggle || !menuPanel) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuPanel.hidden = !open;
    menuIconOpen?.classList.toggle('hidden', open);
    menuIconClose?.classList.toggle('hidden', !open);
    if (menuLabel) menuLabel.textContent = open ? 'Close' : 'Menu';
  }

  menuToggle?.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    setMobileMenuOpen(!isOpen);
  });

  menuPanel?.querySelectorAll('a[href]').forEach((link) => {
    link.addEventListener('click', () => setMobileMenuOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuToggle?.getAttribute('aria-expanded') === 'true') {
      setMobileMenuOpen(false);
      menuToggle.focus();
    }
  });

  if (options.trackSections) {
    const navSectionIds = ['about', 'experience', 'education', 'skills'];
    const navLinks = document.querySelectorAll<HTMLAnchorElement>(
      '[data-nav-link], [data-mobile-nav-link]'
    );

    function setActiveSection(activeId: string | null): void {
      navLinks.forEach((link) => {
        const targetId = link.dataset.navLink || link.dataset.mobileNavLink;
        const isActive = Boolean(activeId && targetId === activeId);
        link.dataset.active = String(isActive);
        if (isActive) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }

    if ('IntersectionObserver' in window) {
      const visibleRatios = new Map<string, number>();
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            visibleRatios.set(
              entry.target.id,
              entry.isIntersecting ? entry.intersectionRatio : 0
            );
          });
          let bestId: string | null = null;
          let bestRatio = 0;
          navSectionIds.forEach((id) => {
            const ratio = visibleRatios.get(id) ?? 0;
            if (ratio > bestRatio) {
              bestRatio = ratio;
              bestId = id;
            }
          });
          if (bestId) {
            setActiveSection(bestId);
          } else {
            const firstSection = document.getElementById(navSectionIds[0]);
            if (firstSection && firstSection.getBoundingClientRect().top > window.innerHeight * 0.5) {
              setActiveSection(null);
            }
          }
        },
        {
          rootMargin: '-18% 0px -58% 0px',
          threshold: [0, 0.15, 0.35, 0.6],
        }
      );

      navSectionIds.forEach((id) => {
        const section = document.getElementById(id);
        if (section) observer.observe(section);
      });
    }
  }

  function fallbackCopyText(text: string): boolean {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const exec = Reflect.get(document, 'execCommand');
    let copied = false;
    try {
      copied = typeof exec === 'function' && Boolean(exec.call(document, 'copy'));
    } catch {
      copied = false;
    }
    document.body.removeChild(textarea);
    return copied;
  }

  async function copyToClipboard(text: string): Promise<boolean> {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        return fallbackCopyText(text);
      }
    }
    return fallbackCopyText(text);
  }

  function setCopyButtonState(
    button: HTMLButtonElement,
    state: 'idle' | 'copied' | 'error'
  ): void {
    button.dataset.state = state;
    const idleIcon = button.querySelector('[data-copy-icon="idle"]');
    const copiedIcon = button.querySelector('[data-copy-icon="copied"]');
    const errorIcon = button.querySelector('[data-copy-icon="error"]');
    const labelEl = button.querySelector('[data-copy-text]');
    idleIcon?.classList.toggle('hidden', state !== 'idle');
    copiedIcon?.classList.toggle('hidden', state !== 'copied');
    errorIcon?.classList.toggle('hidden', state !== 'error');
    if (labelEl) {
      labelEl.textContent =
        state === 'copied' ? 'Copied' : state === 'error' ? 'Copy failed' : 'Copy';
    }
  }

  document.querySelectorAll<HTMLButtonElement>('[data-copy-button]').forEach((button) => {
    let resetTimer: number | undefined;
    button.addEventListener('click', async () => {
      const value = button.dataset.copyValue ?? '';
      const label = button.dataset.copyLabel ?? 'Contact detail';
      const ok = await copyToClipboard(value);
      window.clearTimeout(resetTimer);
      if (ok) {
        setCopyButtonState(button, 'copied');
        announce(`${label} copied to clipboard.`);
      } else {
        setCopyButtonState(button, 'error');
        announce(`Unable to copy ${label}. Use the direct link instead.`);
      }
      resetTimer = window.setTimeout(() => {
        setCopyButtonState(button, 'idle');
      }, 2400);
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-dialog-trigger]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const dialogId = trigger.dataset.dialogTrigger;
      if (!dialogId) return;
      const dialog = document.getElementById(dialogId);
      if (dialog instanceof HTMLDialogElement) {
        dialog.showModal();
      }
    });
  });

  document.querySelectorAll<HTMLDialogElement>('dialog.editorial-dialog').forEach((dialog) => {
    dialog.querySelectorAll('[data-dialog-close]').forEach((closeEl) => {
      closeEl.addEventListener('click', () => dialog.close());
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        dialog.close();
      }
    });
  });

  const expToggle = document.getElementById('experience-toggle');
  const expExtra = document.getElementById('experience-extra');
  const expLabel = document.getElementById('experience-toggle-label');
  const expIconDown = document.getElementById('experience-icon-down');
  const expIconUp = document.getElementById('experience-icon-up');

  expToggle?.addEventListener('click', () => {
    if (!expExtra) return;
    const isExpanded = expToggle.getAttribute('aria-expanded') === 'true';
    const nextExpanded = !isExpanded;
    const moreCount = expToggle.getAttribute('data-more-count') ?? '';
    expToggle.setAttribute('aria-expanded', String(nextExpanded));
    expExtra.hidden = !nextExpanded;
    expIconDown?.classList.toggle('hidden', nextExpanded);
    expIconUp?.classList.toggle('hidden', !nextExpanded);
    if (expLabel) {
      expLabel.textContent = nextExpanded
        ? 'Show less experience'
        : `Show all experience (${moreCount} more)`;
    }
    announce(
      nextExpanded
        ? `Showing ${moreCount} additional experience entries.`
        : 'Collapsed additional experience entries.'
    );
  });

  const waveCanvases = Array.from(
    document.querySelectorAll<HTMLCanvasElement>('[data-halftone-wave]')
  );
  const waveToggle = document.getElementById('wave-motion-toggle');
  const wavePauseIcon = document.getElementById('wave-icon-pause');
  const wavePlayIcon = document.getElementById('wave-icon-play');
  const waveLabel = document.getElementById('wave-motion-label');

  if (waveCanvases.length > 0) {
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let userPaused = reducedMotionQuery.matches;
    let animFrameId: number | null = null;
    let startTime = performance.now();
    let pausedElapsed = 0;
    const visibleCanvases = new Set<HTMLCanvasElement>();

    const canvasContexts = waveCanvases
      .map((canvas) => {
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        const logicalWidth = canvas.width;
        const logicalHeight = canvas.height;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(logicalWidth * dpr);
        canvas.height = Math.round(logicalHeight * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return {
          canvas,
          ctx,
          width: logicalWidth,
          height: logicalHeight,
          isFooter: canvas.dataset.waveDensity === 'footer',
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    function renderWaveFrame(
      entry: (typeof canvasContexts)[number],
      elapsedSeconds: number
    ): void {
      const { ctx, width, height, isFooter } = entry;
      const isLight = document.documentElement.dataset.theme === 'light';
      ctx.clearRect(0, 0, width, height);

      const glow = ctx.createRadialGradient(
        width * 0.56,
        height * 0.48,
        width * 0.04,
        width * 0.54,
        height * 0.5,
        width * 0.42
      );
      if (isLight) {
        glow.addColorStop(
          0,
          isFooter ? 'rgba(31, 110, 74, 0.1)' : 'rgba(31, 110, 74, 0.11)'
        );
        glow.addColorStop(0.6, 'rgba(31, 110, 74, 0.03)');
        glow.addColorStop(1, 'rgba(247, 246, 242, 0)');
      } else {
        glow.addColorStop(
          0,
          isFooter ? 'rgba(92, 184, 138, 0.11)' : 'rgba(130, 198, 158, 0.12)'
        );
        glow.addColorStop(0.6, 'rgba(77, 163, 120, 0.035)');
        glow.addColorStop(1, 'rgba(17, 17, 18, 0)');
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      const step = 9.5;
      const cx = width * 0.5;
      const cy = height * 0.52;
      const rx = width * 0.44;
      const ry = height * 0.43;
      const cosA = Math.cos(-0.15);
      const sinA = Math.sin(-0.15);
      const phase = elapsedSeconds * 0.78;

      for (let y = step * 0.5; y < height; y += step) {
        for (let x = step * 0.5; x < width; x += step) {
          const dx = x - cx;
          const dy = y - cy;
          const rdx = dx * cosA - dy * sinA;
          const rdy = dx * sinA + dy * cosA;
          const nx = rdx / rx;
          const ny = rdy / ry;
          const angle = Math.atan2(ny, nx);
          const organicLimit =
            1 +
            0.085 * Math.sin(angle * 3 + 0.6) +
            0.055 * Math.cos(angle * 2 - 1.15);
          const dist = Math.hypot(nx, ny) / organicLimit;
          if (dist >= 1) continue;

          const envelope = Math.pow(1 - Math.pow(dist, 2.05), 0.9);
          const warp =
            0.24 * Math.sin(ny * 3.1 - phase * 0.55) +
            0.14 * Math.cos(nx * 2.4 + phase * 0.35);
          const bandCoord = nx * 1.15 + ny * 0.54 + warp;
          const wave = 0.5 + 0.5 * Math.sin(bandCoord * 7.8 - phase * 1.4);
          const intensity = envelope * (0.2 + 0.8 * Math.pow(wave, 1.55));
          if (intensity < 0.055) continue;

          const radius = 0.65 + intensity * (isFooter ? 2.75 : 3.25);
          const r = isLight ? Math.round(92 - intensity * 62) : Math.round(78 + intensity * 144);
          const g = isLight ? Math.round(145 - intensity * 42) : Math.round(142 + intensity * 100);
          const b = isLight ? Math.round(118 - intensity * 46) : Math.round(108 + intensity * 114);
          const alpha = isLight
            ? Math.min(0.62, 0.14 + intensity * 0.5)
            : Math.min(0.95, 0.24 + intensity * 0.74);

          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function syncWaveToggleUI(): void {
      if (!waveToggle) return;
      waveToggle.setAttribute('aria-pressed', String(userPaused));
      waveToggle.setAttribute(
        'aria-label',
        userPaused ? 'Play ambient wave animation' : 'Pause ambient wave animation'
      );
      wavePauseIcon?.classList.toggle('hidden', userPaused);
      wavePlayIcon?.classList.toggle('hidden', !userPaused);
      if (waveLabel) {
        waveLabel.textContent = userPaused ? 'Play' : 'Pause';
      }
    }

    function stopLoop(): void {
      if (animFrameId !== null) {
        cancelAnimationFrame(animFrameId);
        animFrameId = null;
      }
    }

    let lastDraw = 0;

    function tick(now: number): void {
      if (userPaused || document.hidden || visibleCanvases.size === 0) {
        stopLoop();
        return;
      }
      if (now - lastDraw >= 32) {
        lastDraw = now;
        const elapsed = (now - startTime) / 1000;
        pausedElapsed = elapsed;
        canvasContexts.forEach((entry) => {
          if (visibleCanvases.has(entry.canvas)) {
            renderWaveFrame(entry, elapsed);
          }
        });
      }
      animFrameId = requestAnimationFrame(tick);
    }

    function startLoop(): void {
      if (userPaused || document.hidden || visibleCanvases.size === 0) return;
      if (animFrameId !== null) return;
      startTime = performance.now() - pausedElapsed * 1000;
      animFrameId = requestAnimationFrame(tick);
    }

    canvasContexts.forEach((entry) => renderWaveFrame(entry, 0));
    syncWaveToggleUI();

    window.addEventListener('themechange', () => {
      canvasContexts.forEach((entry) => renderWaveFrame(entry, pausedElapsed));
    });

    if ('IntersectionObserver' in window) {
      const waveObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const target = entry.target as HTMLCanvasElement;
            if (entry.isIntersecting) {
              visibleCanvases.add(target);
            } else {
              visibleCanvases.delete(target);
            }
          });
          if (visibleCanvases.size > 0) {
            startLoop();
          } else {
            stopLoop();
          }
        },
        { threshold: 0.05 }
      );
      waveCanvases.forEach((canvas) => waveObserver.observe(canvas));
    } else {
      waveCanvases.forEach((canvas) => visibleCanvases.add(canvas));
      startLoop();
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    });

    reducedMotionQuery.addEventListener('change', (event) => {
      userPaused = event.matches;
      syncWaveToggleUI();
      if (userPaused) {
        stopLoop();
      } else {
        startLoop();
      }
    });

    waveToggle?.addEventListener('click', () => {
      userPaused = !userPaused;
      syncWaveToggleUI();
      if (userPaused) {
        stopLoop();
        announce('Ambient wave animation paused.');
      } else {
        startLoop();
        announce('Ambient wave animation playing.');
      }
    });
  }

  document.querySelectorAll<HTMLElement>('[data-github-graph]').forEach((container) => {
    const tooltip = container.querySelector<HTMLElement>('[data-gh-tooltip]');
    if (!tooltip) return;

    function showTooltipFor(cell: HTMLElement): void {
      const label = cell.dataset.ghDay;
      if (!label || !tooltip) return;
      tooltip.textContent = label;
      tooltip.hidden = false;

      const containerRect = container.getBoundingClientRect();
      const cellRect = cell.getBoundingClientRect();
      const tipRect = tooltip.getBoundingClientRect();

      const rawLeft = cellRect.left - containerRect.left + cellRect.width / 2 - tipRect.width / 2;
      const clampedLeft = Math.max(8, Math.min(rawLeft, containerRect.width - tipRect.width - 8));
      const top = Math.max(8, cellRect.top - containerRect.top - tipRect.height - 8);

      tooltip.style.transform = `translate3d(${Math.round(clampedLeft)}px, ${Math.round(top)}px, 0)`;
    }

    function hideTooltip(): void {
      if (!tooltip) return;
      tooltip.hidden = true;
    }

    container.addEventListener('pointerover', (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.dataset.ghDay) {
        showTooltipFor(target);
      }
    });

    container.addEventListener('pointerout', (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.dataset.ghDay) {
        hideTooltip();
      }
    });

    container.addEventListener('click', (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.dataset.ghDay) {
        showTooltipFor(target);
      } else {
        hideTooltip();
      }
    });
  });

  const floatingCta = document.querySelector<HTMLElement>('[data-floating-work-cta]');
  const contactSection = document.getElementById('contact');
  if (floatingCta && contactSection && 'IntersectionObserver' in window) {
    const contactObserver = new IntersectionObserver(
      (entries) => {
        const isContactVisible = entries.some((entry) => entry.isIntersecting);
        floatingCta.classList.toggle('opacity-0', isContactVisible);
        floatingCta.classList.toggle('translate-y-2', isContactVisible);
        floatingCta.classList.toggle('pointer-events-none', isContactVisible);
        floatingCta.setAttribute('aria-hidden', String(isContactVisible));
        const link = floatingCta.querySelector<HTMLAnchorElement>('a');
        if (link) {
          link.tabIndex = isContactVisible ? -1 : 0;
        }
      },
      { threshold: 0.25 }
    );
    contactObserver.observe(contactSection);
  }
}
