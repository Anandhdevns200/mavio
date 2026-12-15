import {
  afterNextRender, AnimationCallbackEvent, Component, computed, DestroyRef, DOCUMENT, effect,
  ElementRef, inject, input, signal
} from '@angular/core';
import { QuoteModule, technicalQuotes } from './technical-quotes';

@Component({
  selector: 'app-technical-quote-carousel',
  templateUrl: './technical-quote-carousel.html',
  styleUrl: './technical-quote-carousel.scss'
})
export class TechnicalQuoteCarousel {
  readonly placement = input.required<QuoteModule>();
  private readonly position = signal(0);
  private readonly paused = signal(false);
  private readonly hovered = signal(false);
  private readonly focused = signal(false);
  private readonly visible = signal(false);
  private readonly pageVisible = signal(false);
  private readonly reducedMotion = signal(false);
  private readonly announcement = signal('');
  private swipeStart?: { x: number; y: number };

  protected readonly quotes = computed(() => technicalQuotes
    .filter(quote => quote.applicableModules.includes(this.placement()))
    .sort((a, b) => a.displayOrder - b.displayOrder));
  protected readonly index = computed(() => this.position() % Math.max(this.quotes().length, 1));
  protected readonly current = computed(() => this.quotes()[this.index()]);
  protected readonly duration = computed(() => {
    const words = this.current()?.quote.trim().split(/\s+/).length ?? 0;
    return words > 17 ? 15000 : 11000;
  });
  protected readonly rotating = computed(() => this.quotes().length > 1 && this.visible() &&
    this.pageVisible() && !this.paused() && !this.hovered() && !this.focused() && !this.reducedMotion());
  protected readonly status = this.announcement.asReadonly();
  protected readonly motionDisabled = this.reducedMotion.asReadonly();
  protected readonly isPaused = computed(() => this.paused() || this.reducedMotion());
  protected readonly quoteParts = computed(() => {
    const item = this.current();
    if (!item) return null;
    const offset = item.quote.indexOf(item.highlightedWords);
    return offset < 0
      ? { before: item.quote, highlight: '', after: '' }
      : {
          before: item.quote.slice(0, offset),
          highlight: item.highlightedWords,
          after: item.quote.slice(offset + item.highlightedWords.length)
        };
  });

  constructor() {
    const host = inject(ElementRef<HTMLElement>).nativeElement;
    const document = inject(DOCUMENT);
    const cleanup = inject(DestroyRef);

    afterNextRender(() => {
      const motion = document.defaultView?.matchMedia('(prefers-reduced-motion: reduce)');
      const syncMotion = () => this.reducedMotion.set(motion?.matches ?? false);
      const syncVisibility = () => this.pageVisible.set(!document.hidden);
      syncMotion();
      syncVisibility();
      motion?.addEventListener('change', syncMotion);
      document.addEventListener('visibilitychange', syncVisibility);
      const observer = typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entry]) => this.visible.set(entry.isIntersecting), { threshold: 0.2 })
        : undefined;
      observer?.observe(host);
      cleanup.onDestroy(() => {
        observer?.disconnect();
        motion?.removeEventListener('change', syncMotion);
        document.removeEventListener('visibilitychange', syncVisibility);
      });
    });

    effect(onCleanup => {
      if (!this.rotating()) return;
      const next = this.index() + 1;
      const timer = setTimeout(() => this.position.set(next), this.duration());
      onCleanup(() => clearTimeout(timer));
    });
  }

  protected pause(): void { this.paused.set(true); }
  protected play(): void { this.paused.set(false); }
  protected setHovered(value: boolean): void { this.hovered.set(value); }

  protected move(step: number): void {
    const count = this.quotes().length;
    if (count < 2) return;
    this.pause();
    this.position.set((this.index() + step + count) % count);
    this.announcement.set(`${this.current()?.authorName}, quote ${this.index() + 1} of ${count}`);
  }

  protected setFocused(event: FocusEvent): void {
    const section = event.currentTarget as HTMLElement;
    this.focused.set(event.type === 'focusin' || section.contains(event.relatedTarget as Node | null));
  }

  protected startSwipe(event: PointerEvent): void {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    this.pause();
    this.swipeStart = { x: event.clientX, y: event.clientY };
  }

  protected finishSwipe(event: PointerEvent): void {
    if (!this.swipeStart || event.pointerType !== 'touch') return;
    const dx = event.clientX - this.swipeStart.x;
    const dy = event.clientY - this.swipeStart.y;
    this.cancelSwipe();
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy)) this.move(dx < 0 ? 1 : -1);
  }

  protected cancelSwipe(): void { this.swipeStart = undefined; }

  protected fadeOut(event: AnimationCallbackEvent): void {
    const slide = event.target as HTMLElement;
    slide.inert = true;
    if (this.reducedMotion()) {
      event.animationComplete();
      return;
    }
    slide.classList.add('quote-leaving');
    void Promise.allSettled(slide.getAnimations().map(animation => animation.finished))
      .then(() => event.animationComplete());
  }
}
