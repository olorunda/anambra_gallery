import { gsap } from './gsap.js';
import { sound } from './sound.js';

/**
 * Cinematic 4-blade architectural shutter transitions. Links marked [data-nav]
 * are intercepted, four staggered obsidian-and-gold blades cascade across the screen,
 * Livewire swaps the page behind them, and the shutter opens once mounted.
 */
class Transitions {
    constructor() {
        this.busy = false;
        this.covered = false;
        this.listeners = new Set();
        this.trail = [];
        this.trailListeners = new Set();
    }

    install() {
        this.curtain = document.querySelector('[data-curtain]');
        this.blades = Array.from(this.curtain.querySelectorAll('.exp-curtain__blade'));
        this.mark = this.curtain.querySelector('.exp-curtain__mark');
        this.label = this.curtain.querySelector('[data-curtain-label]');
        gsap.set(this.blades, { yPercent: 105 });

        document.addEventListener('click', (event) => {
            const link = event.target.closest('a[data-nav]');
            if (!link || event.defaultPrevented) return;
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;

            const url = new URL(link.href, window.location.href);
            if (url.origin !== window.location.origin) return;
            event.preventDefault();

            // Components may veto (e.g. first tap on an About panel only expands it).
            const veto = new CustomEvent('exp:beforenav', { cancelable: true, detail: { url: url.href } });
            if (!link.dispatchEvent(veto)) return;

            this.listeners.forEach((fn) => fn({ url: url.href, byUser: true }));
            this.go(url.href, {
                label: link.dataset.navLabel || link.querySelector('h2, h3, span')?.textContent?.trim(),
                direction: link.dataset.direction === 'back' ? -1 : 1,
            });
        });
    }

    /** Subscribe to user-initiated navigations (the tour uses this to stop). */
    onUserNav(fn) {
        this.listeners.add(fn);
    }

    async go(url, { label = '', direction = 1, back = false } = {}) {
        if (this.busy) return;
        const target = new URL(url, window.location.href);
        if (target.pathname === window.location.pathname && target.search === window.location.search) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        if (!back) {
            this.trail.push(window.location.href);
            if (this.trail.length > 40) this.trail.shift();
            this.emitTrail();
        }

        this.busy = true;
        this.direction = direction;
        this.label.textContent = label || '';
        sound.whoosh(direction);
        await this.cover(direction);
        this.covered = true;

        // Failsafe: never leave the visitor behind a closed curtain.
        clearTimeout(this.failsafe);
        this.failsafe = setTimeout(() => this.reveal(), 9000);

        window.Livewire.navigate(target.href);
    }

    /* ------------------------------------------------------------ back button */

    /** Where "Back" leads when the visitor has no trail yet: the page's parent hall. */
    parentOf(pathname) {
        const path = pathname.replace(/\/+$/, '') || '/';
        const parents = [
            [/^\/executive-council-member\//, '/executive-council-members'],
            [/^\/executive-council-members$/, '/executive-council'],
            [/^\/executive-council$/, '/about'],
            [/^\/achievement\//, '/achievements'],
            [/^\/artifact\//, '/history-culture'],
            [/^\/(about|achievements|history-culture)$/, '/'],
        ];
        const hit = parents.find(([pattern]) => pattern.test(path));
        return hit ? hit[1] : null;
    }

    canGoBack() {
        return this.trail.length > 0 || this.parentOf(window.location.pathname) !== null;
    }

    back() {
        if (this.busy) return;
        let url = null;
        while (this.trail.length && !url) {
            const previous = this.trail.pop();
            if (new URL(previous).pathname !== window.location.pathname) url = previous;
        }
        url = url || this.parentOf(window.location.pathname);
        this.emitTrail();
        if (!url) return;
        this.listeners.forEach((fn) => fn({ url, byUser: true }));
        this.go(url, { direction: -1, back: true, label: 'Back' });
    }

    /** Forget the visitor's path (the attract screen calls this between visitors). */
    resetTrail() {
        this.trail = [];
        this.emitTrail();
    }

    onTrail(fn) {
        this.trailListeners.add(fn);
    }

    emitTrail() {
        this.trailListeners.forEach((fn) => fn(this.canGoBack()));
    }

    cover(direction = 1) {
        const from = direction > 0 ? 105 : -105;
        this.curtain.classList.add('is-active');
        return new Promise((resolve) => {
            gsap.timeline({ onComplete: resolve })
                .set(this.blades, { yPercent: from })
                .set(this.mark, { autoAlpha: 0, y: 20, scale: 0.92 })
                .to(this.blades, {
                    yPercent: 0,
                    duration: 0.55,
                    ease: 'curtain',
                    stagger: { each: 0.045, from: direction > 0 ? 'start' : 'end' },
                })
                .to(this.mark, { autoAlpha: 1, y: 0, scale: 1, duration: 0.38, ease: 'expo.out' }, 0.34)
                .to({}, { duration: 0.08 });
        });
    }

    /** Lift the blades (if covered). Resolves when the page is visible. */
    reveal() {
        clearTimeout(this.failsafe);
        this.busy = false;
        if (!this.covered) return Promise.resolve();
        this.covered = false;

        const to = this.direction > 0 ? -105 : 105;
        return new Promise((resolve) => {
            gsap.timeline({
                onComplete: () => {
                    this.curtain.classList.remove('is-active');
                    resolve();
                },
            })
                .to(this.mark, { autoAlpha: 0, y: -18, scale: 0.96, duration: 0.25, ease: 'power2.in' })
                .to(this.blades, {
                    yPercent: to,
                    duration: 0.62,
                    ease: 'curtain',
                    stagger: { each: 0.04, from: this.direction > 0 ? 'start' : 'end' },
                }, 0.12);
        });
    }
}

export const transitions = new Transitions();
