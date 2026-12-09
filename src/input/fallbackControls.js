/**
 * Mobile-First Touch, Pointer & Keyboard Controller for the Starlit Pine & 3D Tarot Showcase.
 * - Dragging rotates the 3D Starlit Pine in Tree Mode, and smoothly tilts the 3D Tarot Card in Tarot Mode
 * - Tap raycasts ornaments on the tree
 * - Double-tap scatters/gathers star-sea (Tree Mode) or flips the Tarot card (Tarot Mode)
 * - Two-finger pinch/spread gathers/scatters the Starlit Pine on phones
 * - Full desktop keyboard shortcuts (1–9, ←/→, Enter/Space, F, H, M, Esc)
 */
export class FallbackControls {
  constructor(domElement, handlers) {
    this.dom = domElement;
    this.handlers = handlers;

    this.isPointerDown = false;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.lastDragX = 0;
    this.lastDragY = 0;
    this.pinchStartDist = 0;
    this.wasPinching = false;
    this.lastTapTime = 0;

    this._bindEvents();
  }

  _toNDC(clientX, clientY) {
    const rect = this.dom.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 2 - 1,
      y: -((clientY - rect.top) / rect.height) * 2 + 1,
    };
  }

  _bindEvents() {
    this._onKeyDown = (e) => {
      if (document.querySelector('dialog[open]')) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

      const key = e.key.toLowerCase();

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.handlers.onNext?.();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.handlers.onPrev?.();
      } else if (e.code === 'Space') {
        e.preventDefault();
        this.handlers.onSpace?.();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this.handlers.onEnter?.();
      } else if (key === 'f') {
        this.handlers.onFirework?.();
      } else if (key === 'h') {
        this.handlers.onToggleCinema?.();
      } else if (key === 'm') {
        this.handlers.onToggleMute?.();
      } else if (key === 'q') {
        this.handlers.onSpin?.(-0.65);
      } else if (key === 'e') {
        this.handlers.onSpin?.(0.65);
      } else if (key === 'escape') {
        this.handlers.onEscape?.();
      } else {
        const numIdx = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].indexOf(key);
        if (numIdx !== -1) {
          this.handlers.onSelectIndex?.(numIdx);
        }
      }
    };
    window.addEventListener('keydown', this._onKeyDown);

    this._onPointerMove = (e) => {
      if (e.isPrimary === false || this.wasPinching) return;
      const ndc = this._toNDC(e.clientX, e.clientY);
      this.handlers.onPointerMove?.(ndc.x, ndc.y);

      if (this.isPointerDown) {
        const dx = e.clientX - this.lastDragX;
        const dy = e.clientY - this.lastDragY;
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
        this.handlers.onDrag?.(dx, dy);
      }
    };

    this._onPointerDown = (e) => {
      if (e.isPrimary === false) return;
      if (e.button !== undefined && e.button !== 0) return;
      this.isPointerDown = true;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      const ndc = this._toNDC(e.clientX, e.clientY);
      this.handlers.onPointerMove?.(ndc.x, ndc.y);
    };

    this._onPointerUp = (e) => {
      if (e.isPrimary === false) return;
      if (!this.isPointerDown) return;
      this.isPointerDown = false;
      this.handlers.onDragEnd?.();
      if (this.wasPinching) return;

      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      if (Math.abs(dx) < 14 && Math.abs(dy) < 14) {
        const ndc = this._toNDC(e.clientX, e.clientY);
        const now = performance.now();
        if (now - this.lastTapTime < 310) {
          this.handlers.onDoubleTap?.(ndc.x, ndc.y);
          this.lastTapTime = 0;
        } else {
          this.lastTapTime = now;
          this.handlers.onTap?.(ndc.x, ndc.y);
        }
      }
    };

    this.dom.addEventListener('pointermove', this._onPointerMove);
    this.dom.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);

    // Two-finger mobile pinch / spread to gather or scatter the Starlit Pine
    this._onTouchStart = (e) => {
      if (e.touches.length === 2) {
        this.wasPinching = true;
        this.isPointerDown = false;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        this.pinchStartDist = Math.hypot(dx, dy);
      }
    };

    this._onTouchMove = (e) => {
      if (e.touches.length === 2 && this.pinchStartDist > 0) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const ratio = dist / this.pinchStartDist;
        if (ratio > 1.24) {
          this.pinchStartDist = dist;
          this.handlers.onPinchSpread?.('spread');
        } else if (ratio < 0.78) {
          this.pinchStartDist = dist;
          this.handlers.onPinchSpread?.('pinch');
        }
      }
    };

    this._onTouchEnd = (e) => {
      if (e.touches.length < 2) {
        this.pinchStartDist = 0;
      }
      if (e.touches.length === 0) {
        setTimeout(() => {
          this.wasPinching = false;
        }, 60);
      }
    };

    this.dom.addEventListener('touchstart', this._onTouchStart, { passive: true });
    this.dom.addEventListener('touchmove', this._onTouchMove, { passive: true });
    this.dom.addEventListener('touchend', this._onTouchEnd, { passive: true });
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    this.dom.removeEventListener('pointermove', this._onPointerMove);
    this.dom.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    this.dom.removeEventListener('touchstart', this._onTouchStart);
    this.dom.removeEventListener('touchmove', this._onTouchMove);
    this.dom.removeEventListener('touchend', this._onTouchEnd);
  }
}
