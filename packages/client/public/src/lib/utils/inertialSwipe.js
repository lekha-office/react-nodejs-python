// @ts-check
/**
 * Momentum + elastic rubber-band overscroll helper for horizontal touch/drag carousels.
 */
export class InertialSwipe {
  constructor() {
    /** @private @type {HTMLElement | null} */
    this.el = null;
    /** @private @type {number | null} */
    this.animId = null;
    /** @private */
    this.startX = 0;
    /** @private */
    this.lastX = 0;
    /** @private */
    this.lastTime = 0;
    /** @private */
    this.velocity = 0;
  }

  /** @param {HTMLElement} el */
  bind(el) {
    this.unbind();
    this.el = el;
  }

  unbind() {
    this.stopAnimation();
    this.el = null;
  }

  /** @param {number} clientX */
  start(clientX) {
    this.stopAnimation();
    this.startX = clientX;
    this.lastX = clientX;
    this.lastTime = performance.now();
    this.velocity = 0;
  }

  /**
   * @param {number} clientX
   * @param {number} scrollStartLeft
   * @returns {number}
   */
  applyDrag(clientX, scrollStartLeft) {
    if (!this.el) return scrollStartLeft;
    const now = performance.now();
    const dt = Math.max(1, now - this.lastTime);
    const dx = clientX - this.lastX;
    this.velocity = dx / dt;
    this.lastX = clientX;
    this.lastTime = now;

    const maxScroll = Math.max(0, this.el.scrollWidth - this.el.clientWidth);
    const rawTarget = scrollStartLeft - (clientX - this.startX);
    if (rawTarget < 0) return rawTarget * 0.35;
    if (rawTarget > maxScroll) return maxScroll + (rawTarget - maxScroll) * 0.35;
    return rawTarget;
  }

  end() {
    if (!this.el) return;
    const el = this.el;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);

    if (el.scrollLeft < 0) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
      return;
    }
    if (el.scrollLeft > maxScroll) {
      el.scrollTo({ left: maxScroll, behavior: 'smooth' });
      return;
    }

    let v = this.velocity * 16;
    const step = () => {
      if (Math.abs(v) < 0.4) {
        this.animId = null;
        return;
      }
      el.scrollLeft = Math.max(0, Math.min(maxScroll, el.scrollLeft - v));
      v *= 0.92;
      this.animId = requestAnimationFrame(step);
    };
    if (Math.abs(v) >= 0.4 && typeof requestAnimationFrame === 'function') {
      this.animId = requestAnimationFrame(step);
    }
  }

  /** @private */
  stopAnimation() {
    if (this.animId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }
}
