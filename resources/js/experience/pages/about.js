import { gsap, reducedMotion } from '../gsap.js';
import { sound } from '../sound.js';
import { transitions } from '../transitions.js';

const HOLD = 8; // seconds each hall stays open while the page shows itself off
const RESUME_AFTER = 25; // seconds of quiet before the showcase cycle resumes

/**
 * About: an introduction beside three halls. One hall is open at a time, with its
 * story, a live count and a strip of real exhibits to jump straight into. Closed halls
 * read like book spines. The page cycles through the halls on its own (with a visible
 * timer) until a visitor takes over, then hands control back after a quiet spell.
 */
export function mountAbout(root) {
    const panels = Array.from(root.querySelectorAll('[data-vista-panel]'));
    if (!panels.length) return {};
    const tabs = Array.from(root.querySelectorAll('[data-vista-tab]'));

    let active = panels.findIndex((p) => p.classList.contains('is-active'));
    if (active < 0) active = 0;
    let timer = null;
    let kenBurns = null;
    let resume = null;

    const parts = panels.map((panel) => ({
        panel,
        media: panel.querySelector('[data-vista-media]'),
        img: panel.querySelector('[data-vista-img]'),
        preview: panel.querySelector('[data-vista-preview]'),
        line: panel.querySelector('[data-vista-line]'),
        count: panel.querySelector('[data-vista-count]'),
        stat: panel.querySelector('.vista__stat'),
        title: panel.querySelector('.vista__title'),
        copy: panel.querySelector('.vista__copy'),
        thumbs: Array.from(panel.querySelectorAll('.vista__thumb')),
        label: panel.querySelector('[data-peek-label]'),
        enter: panel.querySelector('.vista__enter'),
    }));
    const progress = tabs.map((tab) => tab.querySelector('[data-vista-progress]'));

    gsap.set([...parts.map((p) => p.line), ...progress].filter(Boolean), { scaleX: 0, transformOrigin: '0% 50%' });

    /* ---------------- Open a hall ---------------- */
    const open = (index, { auto = false } = {}) => {
        const changed = index !== active;
        active = index;
        panels.forEach((p, i) => {
            p.classList.toggle('is-active', i === index);
            p.setAttribute('aria-expanded', i === index ? 'true' : 'false');
        });
        tabs.forEach((t, i) => {
            t.classList.toggle('is-active', i === index);
            t.setAttribute('aria-pressed', i === index ? 'true' : 'false');
        });
        if (changed && !auto) sound.tick();

        const p = parts[index];
        hidePreview(p);

        // Slow Ken Burns on the open hall's picture.
        kenBurns?.kill();
        parts.forEach((q, i) => { if (i !== index && q.img) gsap.to(q.img, { scale: 1.18, duration: 1.2, ease: 'power3.out', overwrite: true }); });
        if (p.img && !reducedMotion) {
            kenBurns = gsap.fromTo(p.img, { scale: 1.14 }, { scale: 1.02, duration: HOLD + 6, ease: 'none', overwrite: true });
        }

        // Content choreography (only when it actually changes, to stay calm).
        if (changed || !p.revealed) {
            p.revealed = true;
            const stagger = [p.stat, p.title, p.copy, p.label].filter(Boolean);
            gsap.fromTo(stagger,
                { autoAlpha: 0, y: 26 },
                { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07, delay: 0.25, overwrite: true });
            if (p.thumbs.length) {
                gsap.fromTo(p.thumbs,
                    { autoAlpha: 0, y: 24, scale: 0.7 },
                    { autoAlpha: 1, y: 0, scale: 1, duration: 0.8, ease: 'back.out(1.8)', stagger: 0.06, delay: 0.45, overwrite: true });
            }
            if (p.enter) gsap.fromTo(p.enter, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out', delay: 0.6, overwrite: true });
            if (p.count) {
                const target = Number(p.count.dataset.vistaCount) || 0;
                const state = { v: 0 };
                gsap.to(state, {
                    v: target, duration: 1.4, ease: 'expo.out', delay: 0.35,
                    onUpdate: () => { p.count.textContent = Math.round(state.v); },
                });
            }
        }

        runTimer();
    };

    /* ---------------- Showcase timer ---------------- */
    let cycling = true;
    const runTimer = () => {
        timer?.kill();
        parts.forEach((q) => q.line && gsap.set(q.line, { scaleX: 0 }));
        progress.forEach((bar) => bar && gsap.set(bar, { scaleX: 0 }));
        const bars = [parts[active].line, progress[active]].filter(Boolean);
        if (!cycling) {
            gsap.to(bars, { scaleX: 1, duration: 0.6, ease: 'expo.out' });
            return;
        }
        timer = gsap.to(bars, {
            scaleX: 1,
            duration: HOLD,
            ease: 'none',
            onComplete: () => open((active + 1) % panels.length, { auto: true }),
        });
    };

    /** A visitor took over: stop cycling, and resume after a quiet spell. */
    const takeOver = () => {
        cycling = false;
        resume?.kill();
        resume = gsap.delayedCall(RESUME_AFTER, () => {
            cycling = true;
            runTimer();
        });
    };

    /* ---------------- Exhibit previews ---------------- */
    function showPreview(p, thumb) {
        if (!p.preview) return;
        if (p.preview.getAttribute('src') !== thumb.dataset.image) p.preview.src = thumb.dataset.image;
        gsap.to(p.preview, { autoAlpha: 1, scale: 1.04, duration: 0.7, ease: 'power2.out', overwrite: true });
        p.thumbs.forEach((t) => t.classList.toggle('is-hot', t === thumb));
        if (p.label) {
            p.label.textContent = thumb.dataset.title;
            p.label.classList.add('is-named');
        }
    }

    function hidePreview(p) {
        if (!p.preview) return;
        gsap.to(p.preview, { autoAlpha: 0, scale: 1.1, duration: 0.6, ease: 'power2.out', overwrite: true });
        p.thumbs.forEach((t) => t.classList.remove('is-hot'));
        if (p.label) {
            p.label.textContent = 'Step straight to';
            p.label.classList.remove('is-named');
        }
    }

    /* ---------------- Wiring ---------------- */
    parts.forEach((p, i) => {
        const { panel, media } = p;
        const mx = media && !reducedMotion ? gsap.quickTo(media, 'x', { duration: 0.9, ease: 'power3.out' }) : null;
        const my = media && !reducedMotion ? gsap.quickTo(media, 'y', { duration: 0.9, ease: 'power3.out' }) : null;
        let pressed = false;

        const follow = (e) => {
            const r = panel.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width;
            const py = (e.clientY - r.top) / r.height;
            panel.style.setProperty('--gx', `${px * 100}%`);
            panel.style.setProperty('--gy', `${py * 100}%`);
            mx?.((0.5 - px) * 30);
            my?.((0.5 - py) * 22);
        };

        panel.addEventListener('pointerenter', (e) => {
            if (e.pointerType !== 'mouse' || i === active) return;
            takeOver();
            open(i);
        });
        panel.addEventListener('pointerdown', (e) => {
            pressed = true;
            follow(e);
        });
        panel.addEventListener('pointermove', (e) => {
            // Mouse: always; touch: while the finger drags across the open hall.
            if (e.pointerType === 'mouse' || pressed) follow(e);
        });
        const release = () => {
            pressed = false;
            mx?.(0);
            my?.(0);
        };
        panel.addEventListener('pointerup', release);
        panel.addEventListener('pointercancel', release);
        panel.addEventListener('pointerleave', (e) => {
            release();
            if (e.pointerType === 'mouse') hidePreview(p);
        });

        // First tap opens a hall; tapping the open hall (outside its links) walks in.
        panel.addEventListener('click', (e) => {
            if (e.target.closest('a')) return;
            takeOver();
            if (i !== active) {
                open(i);
                return;
            }
            sound.tap?.();
            transitions.go(panel.dataset.href, { label: p.title?.textContent.trim() || '' });
        });
        panel.addEventListener('keydown', (e) => {
            if (e.target !== panel || (e.key !== 'Enter' && e.key !== ' ')) return;
            e.preventDefault();
            panel.click();
        });
        panel.addEventListener('focusin', () => {
            if (i !== active) {
                takeOver();
                open(i);
            }
        });

        // Exhibit thumbnails: hover (mouse) previews the piece across the whole hall.
        p.thumbs.forEach((thumb) => {
            if (!thumb.dataset.image) return;
            thumb.addEventListener('pointerenter', (e) => {
                if (e.pointerType !== 'mouse') return;
                takeOver();
                showPreview(p, thumb);
            });
            thumb.addEventListener('focus', () => showPreview(p, thumb));
            thumb.addEventListener('pointerdown', () => showPreview(p, thumb));
        });
    });

    tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => {
            takeOver();
            if (i === active) {
                transitions.go(panels[i].dataset.href, { label: parts[i].title?.textContent.trim() || '' });
                return;
            }
            open(i);
        });
    });

    /* ---------------- Entrance ---------------- */
    gsap.from(panels, {
        yPercent: 24,
        autoAlpha: 0,
        clipPath: 'inset(100% 0% 0% 0% round 28px)',
        duration: 1.5,
        ease: 'expo.out',
        stagger: 0.12,
        delay: 0.3,
        clearProps: 'clipPath',
    });

    root.querySelectorAll('[data-count]').forEach((el, k) => {
        const target = Number(el.dataset.count) || 0;
        const from = el.hasAttribute('data-plain') ? Math.max(0, target - 60) : 0;
        const state = { v: from };
        el.textContent = from;
        gsap.to(state, {
            v: target, duration: 1.8, ease: 'expo.out', delay: 0.7 + k * 0.1,
            onUpdate: () => { el.textContent = Math.round(state.v); },
        });
    });

    gsap.delayedCall(0.2, () => open(active, { auto: true }));

    return {
        api: {
            activate: (i) => {
                takeOver();
                open(i);
            },
        },
        destroy() {
            timer?.kill();
            resume?.kill();
            kenBurns?.kill();
        },
    };
}
