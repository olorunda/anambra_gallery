import { gsap, reducedMotion } from './gsap.js';

/**
 * Gallery lighting: the backdrop behaves like the lighting rig of a real exhibition hall
 * rather than a screensaver. Nothing moves on its own.
 *
 * - Each hall has its own lighting plot (key light, fill light, wall wash). Changing hall
 *   dims the room and brings the new plot up, marking the transition the way a museum
 *   uses light to pace sections.
 * - A touch leaves a brief, soft pool of light where the finger landed.
 * - While the narrator speaks, the key light swells gently with the voice.
 *
 * Positions are in viewport percentages; colours stay within the amber/cream palette.
 */
const PLOTS = {
    home: { key: [74, 18, 1.0, '#f59e0b'], fill: [12, 92, 0.55, '#b45309'], wash: 0.9, wall: 0.12 },
    about: { key: [50, 8, 0.85, '#fbbf24'], fill: [50, 108, 0.45, '#b45309'], wash: 0.7, wall: 0.08 },
    executive: { key: [30, 4, 0.95, '#fde68a'], fill: [90, 96, 0.4, '#b45309'], wash: 0.6, wall: 0.10 },
    members: { key: [50, 0, 1.05, '#fbbf24'], fill: [50, 112, 0.6, '#f59e0b'], wash: 0.8, wall: 0.12 },
    member: { key: [30, 4, 0.95, '#fde68a'], fill: [90, 96, 0.4, '#b45309'], wash: 0.6, wall: 0.10 },
    achievements: { key: [82, 6, 0.85, '#fde68a'], fill: [8, 70, 0.4, '#f59e0b'], wash: 0.6, wall: 0.07 },
    culture: { key: [20, 10, 0.95, '#f59e0b'], fill: [92, 90, 0.6, '#9a3412'], wash: 0.85, wall: 0.14 },
    story: { key: [28, 30, 0.75, '#fbbf24'], fill: [88, 100, 0.4, '#b45309'], wash: 0.5, wall: 0.07 },
};

class GalleryLighting {
    constructor() {
        this.root = null;
        this.audioGetter = () => 0;
        this.pool = [];
        this.poolIndex = 0;
        this.current = null;
    }

    start() {
        this.root = document.querySelector('[data-lighting]');
        if (!this.root) return;
        this.key = this.root.querySelector('[data-light="key"]');
        this.fill = this.root.querySelector('[data-light="fill"]');
        this.wash = this.root.querySelector('[data-light="wash"]');
        this.wall = this.root.querySelector('[data-light="wall"]');
        this.dimmer = this.root.querySelector('[data-light="dimmer"]');
        this.pool = Array.from(this.root.querySelectorAll('[data-touchlight]'));
        gsap.set([this.key, this.fill], { xPercent: -50, yPercent: -50 });
        gsap.set(this.pool, { xPercent: -50, yPercent: -50, autoAlpha: 0 });

        // The key light breathes with the narrator's voice (and only then).
        if (!reducedMotion) {
            const swell = gsap.quickTo(this.key, 'scale', { duration: 0.35, ease: 'power2.out' });
            let last = 0;
            gsap.ticker.add(() => {
                const level = Math.min(1, Math.max(0, Number(this.audioGetter()) || 0));
                if (Math.abs(level - last) < 0.01) return;
                last = level;
                swell(1 + level * 0.12);
            });
        }
    }

    setAudioGetter(fn) {
        if (typeof fn === 'function') this.audioGetter = fn;
    }

    /** Bring up the lighting plot for a hall; dims first when moving between halls. */
    setMood(pageName) {
        if (!this.root) return;
        const plot = PLOTS[pageName] || PLOTS.home;
        if (plot === this.current) return;
        const first = this.current === null;
        this.current = plot;

        const vw = window.innerWidth / 100;
        const vh = window.innerHeight / 100;
        const to = (el, [x, y, intensity, color]) => ({
            x: x * vw,
            y: y * vh,
            opacity: intensity,
            '--light': color,
        });

        if (reducedMotion || first) {
            gsap.set(this.key, to(this.key, plot.key));
            gsap.set(this.fill, to(this.fill, plot.fill));
            gsap.set(this.wash, { opacity: plot.wash });
            gsap.set(this.wall, { opacity: plot.wall });
            if (first && !reducedMotion) {
                gsap.from([this.key, this.fill, this.wash], { opacity: 0, duration: 2.4, ease: 'power2.out', stagger: 0.25 });
            }
            return;
        }

        gsap.timeline({ defaults: { overwrite: 'auto' } })
            .to(this.dimmer, { opacity: 0.55, duration: 0.45, ease: 'power2.in' })
            .to(this.key, { ...to(this.key, plot.key), duration: 2.2, ease: 'power3.inOut' }, 0.1)
            .to(this.fill, { ...to(this.fill, plot.fill), duration: 2.4, ease: 'power3.inOut' }, 0.15)
            .to(this.wash, { opacity: plot.wash, duration: 1.8, ease: 'power2.inOut' }, 0.2)
            .to(this.wall, { opacity: plot.wall, duration: 1.8, ease: 'power2.inOut' }, 0.2)
            .to(this.dimmer, { opacity: 0, duration: 1.6, ease: 'power2.out' }, 0.7);
    }

    /** A soft pool of light where the visitor touched. */
    ripple(clientX, clientY, strength = 1) {
        if (!this.pool.length || reducedMotion) return;
        const el = this.pool[this.poolIndex];
        this.poolIndex = (this.poolIndex + 1) % this.pool.length;
        gsap.killTweensOf(el);
        gsap.fromTo(el,
            { x: clientX, y: clientY, scale: 0.25, autoAlpha: Math.min(0.6, 0.38 * strength) },
            { scale: 0.9 + strength * 0.35, autoAlpha: 0, duration: 1.4, ease: 'expo.out' });
    }

    /** Re-place lights after a resize (positions are stored in pixels). */
    refresh() {
        const plot = this.current;
        if (!plot) return;
        const vw = window.innerWidth / 100;
        const vh = window.innerHeight / 100;
        gsap.set(this.key, { x: plot.key[0] * vw, y: plot.key[1] * vh });
        gsap.set(this.fill, { x: plot.fill[0] * vw, y: plot.fill[1] * vh });
    }
}

export const lighting = new GalleryLighting();

export function startLighting() {
    lighting.start();
    let timer = 0;
    window.addEventListener('resize', () => {
        clearTimeout(timer);
        timer = setTimeout(() => lighting.refresh(), 200);
    });
}
