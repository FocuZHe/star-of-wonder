/**
 * Mobile-First Touch, Pointer & Keyboard Controller for the Starlit Pine & 3D Tarot Showcase.
 * - Dragging rotates the 3D Starlit Pine in Tree Mode, and smoothly tilts the 3D Tarot Card in Tarot Mode
 * - Tap raycasts ornaments on the tree
 * - Double-tap scatters/gathers star-sea (Tree Mode) or flips the Tarot card (Tarot Mode)
 * - Two-finger pinch / mouse wheel zooms the Starlit Pine (0.5x–1.3x) or inspects the 3D Card (1.0x–1.3x spring-back)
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
    this.isPinching = false;
    this.pinchLastDist = 0;
    this.wasPinching = false;
    this.lastTapTime = 0;
    this._pinchReleaseTimer = null;
    this._wheelEndTimer = null;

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
      if (e.isPrimary === false || this.wasPinching || this.isPinching) return;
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
      if (e.isPrimary === false || this.isPinching) return;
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
      if (this.wasPinching || this.isPinching) return;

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

    // Continuous smooth two-finger pinch-to-zoom (prevents native mobile browser page zoom)
    this._onTouchStart = (e) => {
      if (e.touches.length === 2) {
        clearTimeout(this._pinchReleaseTimer);
        this.isPinching = true;
        this.wasPinching = true;
        if (this.isPointerDown) {
          this.isPointerDown = false;
          this.handlers.onDragEnd?.();
        }
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        this.pinchLastDist = Math.hypot(dx, dy);
        this.handlers.onPinchStart?.();
      }
    };

    this._onTouchMove = (e) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
      }
      if (e.touches.length === 2 && this.isPinching && this.pinchLastDist > 0) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const scaleFactor = dist / this.pinchLastDist;
        this.pinchLastDist = dist;
        if (Number.isFinite(scaleFactor) && scaleFactor > 0.5 && scaleFactor < 2.0) {
          this.handlers.onPinchZoom?.(scaleFactor);
        }
      }
    };

    this._onTouchEnd = (e) => {
      if (this.isPinching && e.touches.length < 2) {
        this.isPinching = false;
        this.pinchLastDist = 0;
        this.handlers.onPinchEnd?.();
      }
      if (e.touches.length === 0) {
        clearTimeout(this._pinchReleaseTimer);
        this._pinchReleaseTimer = setTimeout(() => {
          this.wasPinching = false;
        }, 90);
      }
    };

    // Prevent Safari/iOS WKWebView gesture zoom from hijacking canvas two-finger pinch
    this._onGesture = (e) => {
      e.preventDefault();
    };

    // Desktop wheel / trackpad pinch zoom
    this._onWheel = (e) => {
      if (document.querySelector('dialog[open]')) return;
      if (!this.handlers.onWheelZoom) return;
      const factor = Math.exp(-e.deltaY * 0.0012);
      if (!Number.isFinite(factor)) return;
      const handled = this.handlers.onWheelZoom(factor);
      if (handled !== false) {
        e.preventDefault();
        clearTimeout(this._wheelEndTimer);
        this._wheelEndTimer = setTimeout(() => {
          this.handlers.onWheelZoomEnd?.();
        }, 180);
      }
    };

    this.dom.addEventListener('touchstart', this._onTouchStart, { passive: true });
    this.dom.addEventListener('touchmove', this._onTouchMove, { passive: false });
    this.dom.addEventListener('touchend', this._onTouchEnd, { passive: true });
    this.dom.addEventListener('touchcancel', this._onTouchEnd, { passive: true });
    this.dom.addEventListener('gesturestart', this._onGesture, { passive: false });
    this.dom.addEventListener('gesturechange', this._onGesture, { passive: false });
    this.dom.addEventListener('wheel', this._onWheel, { passive: false });
  }

  dispose() {
    clearTimeout(this._pinchReleaseTimer);
    clearTimeout(this._wheelEndTimer);
    window.removeEventListener('keydown', this._onKeyDown);
    this.dom.removeEventListener('pointermove', this._onPointerMove);
    this.dom.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    this.dom.removeEventListener('touchstart', this._onTouchStart);
    this.dom.removeEventListener('touchmove', this._onTouchMove);
    this.dom.removeEventListener('touchend', this._onTouchEnd);
    this.dom.removeEventListener('touchcancel', this._onTouchEnd);
    this.dom.removeEventListener('gesturestart', this._onGesture);
    this.dom.removeEventListener('gesturechange', this._onGesture);
    this.dom.removeEventListener('wheel', this._onWheel);
  }
}
