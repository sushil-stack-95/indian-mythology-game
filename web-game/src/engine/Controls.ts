import { FlightInput } from './FlightPhysics';

export interface SmartActionEvent {
  type: 'tap' | 'hold_release';
  holdDurationSec: number;
}

/**
 * Simplified 2-Input Mobile Controls + Desktop Keyboard/Mouse Fallback:
 * - Input 1: Dynamic Floating Glide Pad (Left 55% of screen)
 * - Input 2: Smart Action Button (Bottom-Right thumb zone: Tap = Flap/Wing Gust, Hold = Sun Dive, Release = Talon Strike)
 */
export class TwoInputControls {
  private steerTouchId: number | null = null;
  private steerOriginX = 0;
  private steerOriginY = 0;
  private steerCurrentX = 0;
  private steerCurrentY = 0;
  private readonly maxPadRadiusPx = 68;
  private readonly deadzone = 0.08;

  private keys = new Set<string>();
  private invertY = false;

  // Smart Action state
  private actionHeld = false;
  private actionHoldTime = 0;
  private pendingTapFlap = false;
  private pendingActionEvents: SmartActionEvent[] = [];

  // Visual telemetry for HUD glide pad indicator
  public glidePadVisual = { active: false, originX: 0, originY: 0, knobX: 0, knobY: 0 };

  private canvas: HTMLElement;
  private actionBtn: HTMLElement | null = null;

  constructor(canvas: HTMLElement) {
    this.canvas = canvas;
    this.bindEvents();
  }

  public setInvertY(invert: boolean): void {
    this.invertY = invert;
  }

  public bindActionButton(btn: HTMLElement): void {
    this.actionBtn = btn;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.startActionHold();
    });
    btn.addEventListener('pointerup', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.endActionHold();
    });
    btn.addEventListener('pointercancel', () => this.endActionHold());
  }

  private bindEvents(): void {
    // Left 55% Dynamic Floating Glide Pad
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.target !== this.canvas) return;
      const isLeftZone = e.clientX <= window.innerWidth * 0.58;
      if (isLeftZone && this.steerTouchId === null) {
        this.steerTouchId = e.pointerId;
        this.steerOriginX = e.clientX;
        this.steerOriginY = e.clientY;
        this.steerCurrentX = e.clientX;
        this.steerCurrentY = e.clientY;
        this.glidePadVisual = {
          active: true,
          originX: e.clientX,
          originY: e.clientY,
          knobX: e.clientX,
          knobY: e.clientY
        };
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.steerTouchId) {
        this.steerCurrentX = e.clientX;
        this.steerCurrentY = e.clientY;
        const dx = e.clientX - this.steerOriginX;
        const dy = e.clientY - this.steerOriginY;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(dist, this.maxPadRadiusPx);
        const angle = Math.atan2(dy, dx);
        this.glidePadVisual.knobX = this.steerOriginX + Math.cos(angle) * clamped;
        this.glidePadVisual.knobY = this.steerOriginY + Math.sin(angle) * clamped;
      }
    });

    const releaseSteer = (e: PointerEvent) => {
      if (e.pointerId === this.steerTouchId) {
        this.steerTouchId = null;
        this.glidePadVisual.active = false;
      }
    };
    window.addEventListener('pointerup', releaseSteer);
    window.addEventListener('pointercancel', releaseSteer);

    // Desktop Keyboard controls
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        this.keys.add(code);
        if (code === 'Space' || code === 'ShiftLeft' || code === 'KeyJ') {
          this.startActionHold();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      this.keys.delete(code);
      if (code === 'Space' || code === 'ShiftLeft' || code === 'KeyJ') {
        this.endActionHold();
      }
    });
  }

  private startActionHold(): void {
    if (!this.actionHeld) {
      this.actionHeld = true;
      this.actionHoldTime = 0;
      if (this.actionBtn) this.actionBtn.classList.add('active');
    }
  }

  private endActionHold(): void {
    if (!this.actionHeld) return;
    const heldFor = this.actionHoldTime;
    this.actionHeld = false;
    this.actionHoldTime = 0;
    if (this.actionBtn) this.actionBtn.classList.remove('active');

    if (heldFor < 0.24) {
      this.pendingTapFlap = true;
      this.pendingActionEvents.push({ type: 'tap', holdDurationSec: heldFor });
    } else {
      this.pendingActionEvents.push({ type: 'hold_release', holdDurationSec: heldFor });
    }
  }

  private applyCurve(val: number): number {
    const abs = Math.abs(val);
    if (abs < this.deadzone) return 0;
    const normalized = (abs - this.deadzone) / (1 - this.deadzone);
    return Math.sign(val) * Math.pow(Math.min(1, normalized), 1.6);
  }

  public sampleFlightInput(dt: number): FlightInput {
    if (this.actionHeld) {
      this.actionHoldTime += dt;
    }

    let rawX = 0;
    let rawY = 0;

    // Touch Glide Pad
    if (this.steerTouchId !== null) {
      rawX = (this.steerCurrentX - this.steerOriginX) / this.maxPadRadiusPx;
      // Dragging UP on screen (negative deltaY) = climb (+1), unless inverted
      const verticalDrag = -(this.steerCurrentY - this.steerOriginY) / this.maxPadRadiusPx;
      rawY = this.invertY ? -verticalDrag : verticalDrag;
    }

    // Keyboard overlay
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) rawX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) rawX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) rawY += this.invertY ? -1 : 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) rawY += this.invertY ? 1 : -1;

    rawX = Math.max(-1, Math.min(1, rawX));
    rawY = Math.max(-1, Math.min(1, rawY));

    const flapTriggered = this.pendingTapFlap;
    this.pendingTapFlap = false;

    return {
      steerX: this.applyCurve(rawX),
      steerY: this.applyCurve(rawY),
      isDiving: this.actionHeld && this.actionHoldTime >= 0.2,
      flapTriggered
    };
  }

  public consumeActionEvents(): SmartActionEvent[] {
    if (this.pendingActionEvents.length === 0) return [];
    const copy = [...this.pendingActionEvents];
    this.pendingActionEvents.length = 0;
    return copy;
  }

  public isHoldingDive(): boolean {
    return this.actionHeld && this.actionHoldTime >= 0.2;
  }
}
