// @ts-check

/**
 * Lightweight, zero-rerender GPU-composited 3D Liquid Glass tilt and specular
 * catchlight controller. Uses a single delegated pointer listener throttled by
 * requestAnimationFrame, and automatically no-ops on coarse touch devices or
 * when `prefers-reduced-motion: reduce` is enabled.
 *
 * @returns {() => void} Cleanup function removing all event listeners.
 */
export function initLiquidGlass() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const supportsHover = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
  if (reducedMotion || !supportsHover) {
    return () => {};
  }

  /** @type {HTMLElement | null} */
  let activeEl = null;
  let rafId = 0;
  let pointerX = 0;
  let pointerY = 0;

  /** @param {HTMLElement | null} el */
  function resetCard(el) {
    if (!el) return;
    el.style.removeProperty('--glass-x');
    el.style.removeProperty('--glass-y');
    el.style.removeProperty('--tilt-x');
    el.style.removeProperty('--tilt-y');
    el.removeAttribute('data-glass-active');
  }

  function flushFrame() {
    rafId = 0;
    if (!activeEl) return;
    const rect = activeEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const relX = Math.max(0, Math.min(rect.width, pointerX - rect.left));
    const relY = Math.max(0, Math.min(rect.height, pointerY - rect.top));
    const normX = relX / rect.width - 0.5;
    const normY = relY / rect.height - 0.5;

    // Gentle optical tilt capped at +/- 2.6deg so typography stays razor-sharp
    const tiltY = (-normY * 5.2).toFixed(2);
    const tiltX = (normX * 5.2).toFixed(2);

    activeEl.style.setProperty('--glass-x', `${Math.round(relX)}px`);
    activeEl.style.setProperty('--glass-y', `${Math.round(relY)}px`);
    activeEl.style.setProperty('--tilt-x', `${tiltX}deg`);
    activeEl.style.setProperty('--tilt-y', `${tiltY}deg`);
    activeEl.setAttribute('data-glass-active', 'true');
  }

  /** @param {PointerEvent} e */
  function onPointerMove(e) {
    if (e.pointerType === 'touch') return;
    const target = /** @type {HTMLElement | null} */ (e.target);
    const card = /** @type {HTMLElement | null} */ (target?.closest?.('.glass-interactive') || null);

    if (card !== activeEl) {
      resetCard(activeEl);
      activeEl = card;
    }

    if (!activeEl) return;
    pointerX = e.clientX;
    pointerY = e.clientY;
    if (!rafId) {
      rafId = window.requestAnimationFrame(flushFrame);
    }
  }

  function onPointerLeaveWindow() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    resetCard(activeEl);
    activeEl = null;
  }

  document.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('blur', onPointerLeaveWindow, { passive: true });
  document.addEventListener('mouseleave', onPointerLeaveWindow, { passive: true });

  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    resetCard(activeEl);
    activeEl = null;
    document.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('blur', onPointerLeaveWindow);
    document.removeEventListener('mouseleave', onPointerLeaveWindow);
  };
}
