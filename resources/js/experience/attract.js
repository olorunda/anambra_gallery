import { transitions } from './transitions.js';
import { gsap, SplitText } from './gsap.js';
import { narrator } from './narrator.js';
import { tour } from './tour.js';
import { page, setHometown } from './state.js';
import { lighting } from './lighting.js';
import { sound } from './sound.js';

const settings = window.__EXPERIENCE__ || {};

const TICKER_ITEMS = [
    '21 Local Government Areas',
    '9th-Century Igbo-Ukwu Bronze Heritage',
    'Ogbunike Caves · Natural Wonder',
    'Awka · Blacksmiths & Seat of Governance',
    'Onitsha · Commercial Gateway on the Niger',
];

/**
 * Full-screen welcome that greets visitors on start-up and returns after the
 * kiosk has been left alone. Real exhibits drift behind the title with a "Now showing"
 * card naming each one; tapping the card opens that exhibit, tapping anywhere else
 * unlocks audio and enters the gallery.
 */
class Attract {
    constructor() {
        this.isOpen = false;
        this.listeners = new Set();
        this.tickerTimer = null;
        this.tickerIndex = 0;
    }

    mount() {
        this.el = document.querySelector('[data-attract]');
        if (!this.el) return;
        this.slides = Array.from(this.el.querySelectorAll('.attract__slide'));
        this.content = this.el.querySelector('.attract__content');
        this.title = this.el.querySelector('[data-attract-title]');
        this.ticker = this.el.querySelector('[data-attract-ticker] span');
        this.showcase = this.el.querySelector('[data-attract-showcase]');
        this.showcaseParts = {
            kind: this.el.querySelector('[data-showcase-kind]'),
            title: this.el.querySelector('[data-showcase-title]'),
            caption: this.el.querySelector('[data-showcase-caption]'),
            dots: Array.from(this.el.querySelectorAll('[data-showcase-dots] i')),
        };
        this.showcaseUrl = null;

        let startX = 0;
        let startY = 0;
        let dragging = false;
        let lastRipple = 0;

        this.el.addEventListener('pointerdown', (e) => {
            if (!this.isOpen || this.closing) return;
            startX = e.clientX;
            startY = e.clientY;
            dragging = true;
            narrator.unlock();
            lighting.ripple(e.clientX, e.clientY, 1.15);
        });

        this.el.addEventListener('pointermove', (e) => {
            if (!this.isOpen || this.closing || !dragging) return;
            const now = performance.now();
            if (now - lastRipple > 70) {
                lastRipple = now;
                lighting.ripple(e.clientX, e.clientY, 0.75);
            }
        });

        this.el.addEventListener('pointerup', (e) => {
            if (!this.isOpen || this.closing || !dragging) return;
            dragging = false;
            const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
            const onButton = !!e.target.closest('button');
            if (dist >= 18 && !onButton) return; // drag-to-stir only

            narrator.unlock();
            if (settings.kiosk) narrator.preload();
            const wantsTour = !!e.target.closest('[data-attract-tour]');
            const exhibit = e.target.closest('[data-attract-showcase]') ? this.showcaseUrl : null;
            sound.portal();
            lighting.ripple(e.clientX, e.clientY, 2.2);
            this.close(e.clientX, e.clientY).then(() => {
                if (wantsTour) tour.start();
                else if (exhibit) transitions.go(exhibit, { label: this.showcaseParts.title?.textContent || '' });
            });
        });

        this.el.addEventListener('pointercancel', () => { dragging = false; });

        this.installIdleTimer();
    }

    onClose(fn) {
        this.listeners.add(fn);
    }

    startTicker() {
        this.tickerTimer?.kill();
        if (!this.ticker) return;
        this.tickerIndex = 0;
        this.ticker.textContent = TICKER_ITEMS[0];

        const cycle = () => {
            this.tickerIndex = (this.tickerIndex + 1) % TICKER_ITEMS.length;
            const nextText = TICKER_ITEMS[this.tickerIndex];
            gsap.timeline()
                .to(this.ticker, { y: -14, autoAlpha: 0, duration: 0.35, ease: 'power2.in' })
                .add(() => {
                    this.ticker.textContent = nextText;
                })
                .fromTo(this.ticker, { y: 14, autoAlpha: 0 }, {
                    y: 0,
                    autoAlpha: 1,
                    duration: 0.65,
                    ease: 'expo.out',
                    scrambleText: { text: nextText, chars: 'upperCase', revealDelay: 0.15, speed: 0.5 },
                });
            this.tickerTimer = gsap.delayedCall(3.8, cycle);
        };
        this.tickerTimer = gsap.delayedCall(3.6, cycle);
    }

    /**
     * @param {{ returnHome?: boolean }} options  returnHome: reset the kiosk to the map
     *        (used when the screen has been left alone, never on a page load/reload).
     */
    open({ returnHome = false } = {}) {
        if (!this.el || this.isOpen) return;
        this.isOpen = true;
        this.closing = false;

        tour.stop();
        narrator.stop();
        transitions.resetTrail();
        setHometown(null);
        if (returnHome && page.name !== 'home' && settings.routes?.home) window.Livewire?.navigate(settings.routes.home);

        this.el.classList.add('is-open');
        this.split?.revert();
        this.split = SplitText.create(this.title, { type: 'chars', charsClass: 'attract-char' });

        gsap.killTweensOf([this.el, this.content]);
        gsap.set(this.content, { autoAlpha: 1, scale: 1 });
        gsap.timeline()
            .fromTo(this.el, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(150% at 50% 50%)', duration: 1.4, ease: 'expo.inOut' })
            .from('.attract__seal', { scale: 0, rotate: -120, duration: 1.6, ease: 'expo.out' }, 0.5)
            .from('[data-attract-eyebrow]', { autoAlpha: 0, letterSpacing: '1.2em', duration: 1.6, ease: 'expo.out' }, 0.8)
            .from(this.split.chars, { yPercent: 110, rotateX: -90, autoAlpha: 0, transformOrigin: '50% 100%', duration: 1.4, ease: 'expo.out', stagger: 0.06 }, 0.9)
            .from('[data-attract-subtitle]', { autoAlpha: 0, y: 30, duration: 1.2, ease: 'expo.out' }, 1.4)
            .from('[data-attract-ticker]', { autoAlpha: 0, y: 20, duration: 1.0, ease: 'expo.out' }, 1.5)
            .from('.attract__actions > *', { autoAlpha: 0, y: 40, duration: 1, ease: 'expo.out', stagger: 0.12 }, 1.6);

        this.startTicker();

        // Real exhibits drift behind the title (slow Ken Burns), each named by the showcase card.
        this.slideshow?.kill();
        gsap.set(this.slides, { autoAlpha: 0 });
        const hold = 7;
        const tl = gsap.timeline({ repeat: -1 });
        this.slides.forEach((slide, i) => {
            const at = i * hold;
            tl.fromTo(slide, { autoAlpha: 0, scale: 1.16, xPercent: i % 2 ? 2.5 : -2.5 }, { autoAlpha: 0.62, scale: 1.02, xPercent: 0, duration: hold + 2, ease: 'none' }, at)
                .call(() => this.showSlide(i), null, at + 0.4)
                .to(slide, { autoAlpha: 0, duration: 2 }, at + hold);
        });
        this.slideshow = tl;
        if (this.showcase) gsap.fromTo(this.showcase, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'expo.out', delay: 1.9 });
    }

    /** Name the exhibit currently behind the title. */
    showSlide(i) {
        const slide = this.slides[i];
        if (!slide || !this.showcase) return;
        const { kind, title, caption, dots } = this.showcaseParts;
        this.showcaseUrl = slide.dataset.url || null;
        dots.forEach((dot, k) => dot.classList.toggle('is-active', k === i));
        const text = [kind, title, caption].filter(Boolean);
        gsap.timeline()
            .to(text, { autoAlpha: 0, y: -10, duration: 0.3, ease: 'power2.in', stagger: 0.04 })
            .add(() => {
                if (kind) kind.textContent = slide.dataset.kind || '';
                if (title) title.textContent = slide.dataset.title || '';
                if (caption) {
                    caption.textContent = slide.dataset.caption || '';
                    caption.hidden = !slide.dataset.caption;
                }
            })
            .fromTo(text, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out', stagger: 0.07 });
    }

    close(x = window.innerWidth / 2, y = window.innerHeight / 2) {
        if (!this.isOpen) return Promise.resolve();
        this.closing = true;
        this.tickerTimer?.kill();
        return new Promise((resolve) => {
            gsap.timeline({
                onComplete: () => {
                    this.isOpen = false;
                    this.closing = false;
                    this.el.classList.remove('is-open');
                    this.slideshow?.kill();
                    this.resetIdle();
                    this.listeners.forEach((fn) => fn());
                    resolve();
                },
            })
                .to(this.content, { scale: 1.08, autoAlpha: 0, duration: 0.5, ease: 'power2.in' })
                .to(this.el, { clipPath: `circle(0% at ${x}px ${y}px)`, duration: 1.1, ease: 'expo.inOut' }, 0.1);
        });
    }

    installIdleTimer() {
        const seconds = Number(settings.idleSeconds) || 0;
        if (!settings.kiosk || seconds <= 0) return;

        this.idle = gsap.delayedCall(seconds, () => {
            // Never interrupt a tour or a story being read aloud.
            if (tour.running || narrator.speaking) this.resetIdle();
            else this.open({ returnHome: true });
        });
        ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach((type) =>
            window.addEventListener(type, () => this.resetIdle(), { passive: true }));
    }

    resetIdle() {
        if (!this.isOpen) this.idle?.restart(true);
    }
}

export const attract = new Attract();
