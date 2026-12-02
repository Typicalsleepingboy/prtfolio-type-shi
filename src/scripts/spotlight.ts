export function initCardSpotlight(): void {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    return;
  }

  let activeCard: HTMLElement | null = null;
  let pendingX = 0;
  let pendingY = 0;
  let rafId: number | null = null;

  function flushSpotlight(): void {
    rafId = null;
    if (!activeCard) return;
    const rect = activeCard.getBoundingClientRect();
    const x = pendingX - rect.left;
    const y = pendingY - rect.top;
    activeCard.style.setProperty('--spotlight-x', `${Math.round(x)}px`);
    activeCard.style.setProperty('--spotlight-y', `${Math.round(y)}px`);
  }

  document.addEventListener(
    'pointermove',
    (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const card = target.closest<HTMLElement>('[data-spotlight-card]');
      if (!card) {
        activeCard = null;
        return;
      }
      activeCard = card;
      pendingX = event.clientX;
      pendingY = event.clientY;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flushSpotlight);
      }
    },
    { passive: true }
  );
}
