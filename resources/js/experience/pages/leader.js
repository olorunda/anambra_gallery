import { gsap, reducedMotion } from '../gsap.js';
import { transitions } from '../transitions.js';
import { sound } from '../sound.js';

/**
 * Leader portrait (Governor and council members): the arched portrait rises under its
 * picture light, gently tilts with the visitor's hand, and can be swiped to meet the
 * previous / next member. The council roll names whoever a finger rests on.
 */
export function mountLeader(root) {
    const leader = root.querySelector('[data-leader]');
    const portrait = root.querySelector('[data-portrait]');
    if (!leader || !portrait) return {};

    const plate = portrait.querySelector('.leader__plate');
    const frame = portrait.querySelector('[data-leader-frame]');
    const img = frame?.querySelector('img');
    const rings = portrait.querySelector('[data-leader-rings]');
    const nameplate = portrait.querySelector('[data-nameplate]');
    const badge = portrait.querySelector('.leader__badge');
    const swipeHint = portrait.querySelector('.leader__swipe');
    const cleanups = [];

    /* ---------------- Entrance ---------------- */
    const tl = gsap.timeline({ delay: 0.15 });
    if (rings) {
        tl.from(rings.querySelectorAll('circle'), { drawSVG: '50% 50%', duration: 2, ease: 'expo.inOut', stagger: 0.15 }, 0)
            .from(rings, { rotate: -40, scale: 0.85, duration: 2.2, ease: 'expo.out' }, 0);
    }
    tl.from(plate, { scale: 0.92, autoAlpha: 0, duration: 1.2, ease: 'expo.out' }, 0.1)
        .from(frame, { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 40px 40px)', duration: 1.5, ease: 'expo.inOut', clearProps: 'clipPath' }, 0.15)
        .from(img, { scale: 1.35, duration: 2.2, ease: 'expo.out' }, 0.25);
    if (nameplate) tl.from(nameplate, { y: 30, autoAlpha: 0, duration: 1, ease: 'expo.out' }, 1.0);
    if (badge) tl.from(badge, { scale: 0, rotate: -180, autoAlpha: 0, duration: 1.2, ease: 'back.out(1.6)' }, 0.9);
    if (swipeHint) tl.from(swipeHint, { autoAlpha: 0, duration: 1 }, 1.6);

    /* ---------------- Roll: centre the current member and name the touched one ---------------- */
    const track = root.querySelector('[data-roll-track]');
    const seats = Array.from(root.querySelectorAll('[data-roll-seat]'));
    const rollName = root.querySelector('[data-roll-name]');
    const current = seats.find((s) => s.classList.contains('is-current'));
    if (track && current) {
        requestAnimationFrame(() => {
            track.scrollLeft = current.offsetLeft - track.clientWidth / 2 + current.offsetWidth / 2;
        });
    }
    if (seats.length) {
        // Explicit end values: a remount mid-animation must never freeze the seats small.
        gsap.fromTo(seats,
            { scale: 0.4, autoAlpha: 0, transition: 'none' },
            { scale: 1, autoAlpha: 1, duration: 0.8, ease: 'back.out(1.8)', stagger: 0.04, delay: 0.7, clearProps: 'transform,transition,opacity,visibility' });
    }
    const showName = (seat) => {
        if (!rollName) return;
        const text = seat ? `${seat.dataset.name} · ${seat.dataset.role}` : (current ? current.dataset.name : '');
        if (rollName.textContent === text) return;
        gsap.timeline()
            .to(rollName, { autoAlpha: 0, y: -6, duration: 0.15, ease: 'power2.in' })
            .add(() => { rollName.textContent = text; })
            .to(rollName, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'expo.out' });
    };
    seats.forEach((seat) => {
        seat.addEventListener('pointerenter', () => showName(seat));
        seat.addEventListener('pointerdown', () => showName(seat));
        seat.addEventListener('focus', () => showName(seat));
        seat.addEventListener('pointerleave', () => showName(null));
    });

    /* ---------------- Bio scroll fades ---------------- */
    const scroller = root.querySelector('[data-leader-scroll]');
    const syncScroll = () => {
        if (!scroller) return;
        scroller.classList.toggle('has-more', scroller.scrollHeight - scroller.clientHeight > 4);
        scroller.classList.toggle('at-top', scroller.scrollTop < 4);
        scroller.classList.toggle('at-end', scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4);
    };
    if (scroller) {
        scroller.addEventListener('scroll', syncScroll, { passive: true });
        window.addEventListener('resize', syncScroll);
        cleanups.push(() => window.removeEventListener('resize', syncScroll));
        requestAnimationFrame(syncScroll);
    }

    /* ---------------- Tilt + swipe on the portrait ---------------- */
    const prevUrl = leader.dataset.prevUrl;
    const nextUrl = leader.dataset.nextUrl;
    let startX = null;
    let startY = 0;

    const tiltX = !reducedMotion && frame ? gsap.quickTo(frame, 'rotateY', { duration: 0.7, ease: 'power3.out' }) : null;
    const tiltY = !reducedMotion && frame ? gsap.quickTo(frame, 'rotateX', { duration: 0.7, ease: 'power3.out' }) : null;
    const plateX = !reducedMotion && plate ? gsap.quickTo(plate, 'x', { duration: 0.8, ease: 'power3.out' }) : null;
    const plateY = !reducedMotion && plate ? gsap.quickTo(plate, 'y', { duration: 0.8, ease: 'power3.out' }) : null;
    const slide = frame ? gsap.quickTo(frame, 'x', { duration: 0.5, ease: 'power3.out' }) : null;
    if (frame) gsap.set(frame, { transformPerspective: 1100 });

    const settle = () => {
        tiltX?.(0);
        tiltY?.(0);
        plateX?.(0);
        plateY?.(0);
        slide?.(0);
    };

    portrait.addEventListener('pointerdown', (e) => {
        startX = e.clientX;
        startY = e.clientY;
    });
    portrait.addEventListener('pointermove', (e) => {
        const r = portrait.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        if (e.pointerType === 'mouse' || startX !== null) {
            tiltX?.(nx * 10);
            tiltY?.(-ny * 8);
            plateX?.(-nx * 18);
            plateY?.(-ny * 18);
        }
        // While a finger drags sideways, the portrait follows it a little.
        if (startX !== null && Math.abs(e.clientX - startX) > Math.abs(e.clientY - startY)) {
            const dx = e.clientX - startX;
            const allowed = (dx < 0 && nextUrl) || (dx > 0 && prevUrl);
            slide?.(allowed ? dx * 0.35 : dx * 0.08);
        }
    });
    const release = (e) => {
        if (startX === null) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        startX = null;
        settle();
        if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        const url = dx < 0 ? nextUrl : prevUrl;
        if (!url) return;
        sound.tick?.();
        transitions.go(url, {
            label: (dx < 0 ? leader.dataset.nextName : leader.dataset.prevName) || '',
            direction: dx < 0 ? 1 : -1,
        });
    };
    portrait.addEventListener('pointerup', release);
    portrait.addEventListener('pointercancel', () => { startX = null; settle(); });
    portrait.addEventListener('pointerleave', (e) => {
        if (startX !== null) release(e);
        else settle();
    });

    return {
        destroy() {
            cleanups.forEach((fn) => fn());
        },
    };
}
