import { gsap, SplitText, ScrollTrigger, reducedMotion } from './gsap.js';

const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Headline: words rise out of masked lines, with a slight tilt. */
export function splitHeading(el, { delay = 0, chars = false } = {}) {
    const split = SplitText.create(el, {
        type: chars ? 'lines,words,chars' : 'lines,words',
        mask: 'lines',
        linesClass: 'split-line',
        autoSplit: true,
        onSplit(self) {
            gsap.set(el, { autoAlpha: 1 });
            return gsap.from(chars ? self.chars : self.words, {
                yPercent: 120,
                rotate: chars ? 0 : 6,
                rotateX: chars ? -80 : 0,
                transformOrigin: '0% 100%',
                duration: 1.2,
                ease: 'expo.out',
                stagger: chars ? 0.03 : 0.07,
                delay,
            });
        },
    });
    return split;
}

/**
 * Entrance choreography shared by every page:
 * split headlines, staggered [data-reveal] blocks and scroll-batched [data-item]s.
 */
export function revealPage(root, { delay = 0.15 } = {}) {
    root.querySelectorAll('[data-split]').forEach((el, i) => splitHeading(el, { delay: delay + i * 0.1 }));

    const reveals = root.querySelectorAll('[data-reveal]');
    if (reveals.length) {
        gsap.fromTo(reveals,
            { autoAlpha: 0, y: 40, filter: 'blur(8px)' },
            { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out', stagger: 0.08, delay: delay + 0.25, clearProps: 'filter' });
    }

    const items = root.querySelectorAll('[data-item]');
    if (items.length) {
        gsap.set(items, { autoAlpha: 0, y: 90, rotateX: -14, scale: 0.94, transformPerspective: 1200, transformOrigin: '50% 0%' });
        ScrollTrigger.batch(items, {
            start: 'top 92%',
            once: true,
            onEnter: (batch) => gsap.to(batch, {
                autoAlpha: 1, y: 0, rotateX: 0, scale: 1,
                duration: 1.2, ease: 'expo.out', stagger: 0.08, delay: 0.2,
                overwrite: true,
            }),
        });
    }

    enableTilt(root);
    enableMagnetic(root);
    enablePress(root);
}

/** 3D tilt + moving glare & luminous border glow on cards (mouse/pen); a soft press effect on touch. */
export function enableTilt(root) {
    if (reducedMotion) return;
    root.querySelectorAll('[data-tilt]').forEach((card) => {
        if (!card.querySelector('.tile__glare')) {
            const glare = document.createElement('span');
            glare.className = 'tile__glare';
            card.appendChild(glare);
        }

        const rx = gsap.quickTo(card, 'rotateX', { duration: 0.6, ease: 'power3.out' });
        const ry = gsap.quickTo(card, 'rotateY', { duration: 0.6, ease: 'power3.out' });
        gsap.set(card, { transformPerspective: 1000 });

        card.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse') return;
            const r = card.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width;
            const py = (e.clientY - r.top) / r.height;
            rx((0.5 - py) * 10);
            ry((px - 0.5) * 12);
            card.style.setProperty('--gx', `${px * 100}%`);
            card.style.setProperty('--gy', `${py * 100}%`);
            card.style.setProperty('--bx', `${px * 100}%`);
            card.style.setProperty('--by', `${py * 100}%`);
        });
        card.addEventListener('pointerleave', () => {
            rx(0);
            ry(0);
        });
    });
}

/** Buttons that lean towards the cursor. */
export function enableMagnetic(root) {
    if (!finePointer || reducedMotion) return;
    root.querySelectorAll('[data-magnetic]').forEach((el) => {
        const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
        const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
        el.addEventListener('pointermove', (e) => {
            const r = el.getBoundingClientRect();
            x((e.clientX - r.left - r.width / 2) * 0.25);
            y((e.clientY - r.top - r.height / 2) * 0.35);
        });
        el.addEventListener('pointerleave', () => {
            x(0);
            y(0);
        });
    });
}

/** Touch feedback for big tappable surfaces. */
export function enablePress(root) {
    root.querySelectorAll('[data-tilt], .vista__panel').forEach((el) => {
        el.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse') return;
            gsap.to(el, { scale: 0.97, duration: 0.25, ease: 'power2.out' });
        });
        const release = () => gsap.to(el, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)' });
        el.addEventListener('pointerup', release);
        el.addEventListener('pointercancel', release);
        el.addEventListener('pointerleave', release);
    });
}

/** Count a number up from zero. */
export function countUp(el, value, { duration = 1.6, delay = 0 } = {}) {
    const state = { v: 0 };
    return gsap.to(state, {
        v: value,
        duration,
        delay,
        ease: 'expo.out',
        onUpdate: () => { el.textContent = Math.round(state.v).toLocaleString('en-NG'); },
    });
}
