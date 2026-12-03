import { gsap, Draggable, reducedMotion } from '../gsap.js';
import { sound } from '../sound.js';

const SLIDE_MS = 7000;

/** Full-bleed gallery: ambient color aura, clip-path wipes, filmstrip, and zoom/pan loupe lightbox. */
export function mountStory(root) {
    const stage = root.querySelector('[data-gallery]');
    if (!stage) return {};

    const frames = Array.from(stage.querySelectorAll('[data-frame]'));
    const bars = Array.from(stage.querySelectorAll('[data-gallery-go]'));
    const thumbs = Array.from(root.querySelectorAll('[data-gallery-thumb]'));
    const auraImg = root.querySelector('[data-story-aura] img');
    const counter = stage.querySelector('[data-gallery-current]');
    const lightbox = root.querySelector('[data-lightbox]');
    const lbViewport = lightbox?.querySelector('[data-lightbox-viewport]');
    const lbImg = lightbox?.querySelector('[data-lightbox-img]');
    const lbCount = lightbox?.querySelector('[data-lightbox-count]');
    const lbZoomVal = lightbox?.querySelector('[data-lb-zoom-val]');
    const images = JSON.parse(stage.dataset.images || '[]');

    // Escape the page's stacking context so the lightbox covers the top bar & dock too.
    if (lightbox) document.body.appendChild(lightbox);

    let current = 0;
    let swiped = false;
    let kenBurns = null;
    let lbIndex = 0;
    let zoom = 1;
    let lbDrag = null;
    stage.style.setProperty('--slide-ms', `${SLIDE_MS}ms`);

    const drift = (frame) => {
        kenBurns?.kill();
        const img = frame.querySelector('img');
        if (!img) return;
        const dir = Math.random() > 0.5 ? 1 : -1;
        kenBurns = gsap.fromTo(img, { scale: 1.16, xPercent: -2 * dir }, { scale: 1.02, xPercent: 2 * dir, duration: SLIDE_MS / 1000 + 2, ease: 'none' });
    };

    if (frames[0]) {
        gsap.from(stage, { clipPath: 'inset(10% 30% 10% 4% round 40px)', duration: 1.8, ease: 'expo.out', clearProps: 'clipPath' });
        drift(frames[0]);
    }

    // The placard slides in beside the exhibit.
    const placard = root.querySelector('[data-placard]');
    if (placard) gsap.from(placard, { x: 60, autoAlpha: 0, duration: 1.4, ease: 'expo.out', delay: 0.25 });

    // A gallery spotlight follows the visitor's finger (or mouse) across the picture.
    const light = stage.querySelector('.story__light');
    if (light && !reducedMotion) {
        gsap.set(light, { xPercent: -50, yPercent: -50 });
        const lx = gsap.quickTo(light, 'x', { duration: 0.7, ease: 'power3.out' });
        const ly = gsap.quickTo(light, 'y', { duration: 0.7, ease: 'power3.out' });
        let pressed = false;
        const follow = (e) => {
            const r = stage.getBoundingClientRect();
            lx(e.clientX - r.left);
            ly(e.clientY - r.top);
        };
        stage.addEventListener('pointerdown', (e) => { pressed = true; follow(e); gsap.to(light, { autoAlpha: 1, duration: 0.4 }); });
        stage.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse' && !pressed) return;
            follow(e);
            if (e.pointerType === 'mouse') gsap.to(light, { autoAlpha: 1, duration: 0.4, overwrite: 'auto' });
        });
        const dim = () => { pressed = false; gsap.to(light, { autoAlpha: 0, duration: 0.9, delay: 0.3, overwrite: 'auto' }); };
        stage.addEventListener('pointerup', dim);
        stage.addEventListener('pointercancel', dim);
        stage.addEventListener('pointerleave', dim);
    }

    // The story text scrolls inside the placard; soft fades show there is more.
    const scroller = root.querySelector('[data-story-scroll]');
    const syncScroll = () => {
        if (!scroller) return;
        const more = scroller.scrollHeight - scroller.clientHeight > 4;
        scroller.classList.toggle('has-more', more);
        scroller.classList.toggle('at-top', scroller.scrollTop < 4);
        scroller.classList.toggle('at-end', scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4);
    };
    scroller?.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', syncScroll);
    requestAnimationFrame(syncScroll);

    const syncAura = (index) => {
        if (!auraImg || !images[index]) return;
        gsap.to(auraImg, {
            opacity: 0,
            duration: 0.3,
            onComplete: () => {
                auraImg.src = images[index];
                gsap.to(auraImg, { opacity: 0.4, duration: 0.8, ease: 'power2.out' });
            },
        });
    };

    const updateBars = () => {
        bars.forEach((bar, i) => {
            bar.classList.remove('is-current');
            bar.classList.toggle('is-done', i < current);
        });
        if (bars[current]) {
            void bars[current].offsetWidth; // restart the CSS fill animation
            bars[current].classList.add('is-current');
        }
        thumbs.forEach((thumb, i) => {
            const active = i === current;
            thumb.classList.toggle('is-current', active);
            thumb.setAttribute('aria-selected', String(active));
        });
        if (counter) counter.textContent = String(current + 1).padStart(2, '0');
    };

    const go = (index, dir = index > current ? 1 : -1) => {
        if (frames.length < 2) return;
        index = (index + frames.length) % frames.length;
        if (index === current) return;
        const from = frames[current];
        const to = frames[index];
        current = index;
        sound.tick();

        gsap.killTweensOf([from, to]);
        frames.forEach((f) => f !== from && f !== to && f.classList.remove('is-current'));
        to.classList.add('is-current');
        gsap.set(to, { zIndex: 2 });
        gsap.set(from, { zIndex: 1 });

        gsap.timeline({ onComplete: () => from.classList.remove('is-current') })
            .fromTo(to, { clipPath: dir > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.inOut' }, 0)
            .fromTo(to.querySelector('img'), { scale: 1.35, xPercent: 8 * dir }, { scale: 1.16, xPercent: 0, duration: 1.4, ease: 'expo.out' }, 0)
            .to(from.querySelector('img'), { xPercent: -14 * dir, duration: 1.2, ease: 'expo.inOut' }, 0)
            .add(() => drift(to), 1.0);

        syncAura(index);
        updateBars();
        autoplay.restart(true);
    };

    const autoplay = gsap.delayedCall(SLIDE_MS / 1000, () => {
        go(current + 1, 1);
    });
    if (frames.length < 2) autoplay.kill();
    else updateBars();

    stage.querySelector('[data-gallery-next]')?.addEventListener('click', () => go(current + 1, 1));
    stage.querySelector('[data-gallery-prev]')?.addEventListener('click', () => go(current - 1, -1));
    bars.forEach((bar) => bar.addEventListener('click', () => go(Number(bar.dataset.galleryGo))));
    thumbs.forEach((thumb) => thumb.addEventListener('click', () => go(Number(thumb.dataset.galleryThumb))));

    // Swipe
    let startX = null;
    stage.addEventListener('pointerdown', (e) => { startX = e.clientX; });
    stage.addEventListener('pointerup', (e) => {
        if (startX === null) return;
        const dx = e.clientX - startX;
        startX = null;
        if (Math.abs(dx) > 60) {
            swiped = true;
            setTimeout(() => { swiped = false; }, 80);
            go(current + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
        }
    });

    /* ---------- Zoom & Pan Loupe Lightbox ---------- */
    const destroyPan = () => {
        lbDrag?.kill();
        lbDrag = null;
    };

    const setZoom = (nextZoom, animate = true) => {
        zoom = Math.max(1, Math.min(2.75, Number(nextZoom.toFixed(2))));
        if (lbZoomVal) lbZoomVal.textContent = `${Math.round(zoom * 100)}%`;
        lightbox?.classList.toggle('is-zoomed', zoom > 1);

        if (zoom <= 1) {
            destroyPan();
            gsap.to(lbImg, { scale: 1, x: 0, y: 0, duration: animate ? 0.35 : 0, ease: 'expo.out' });
            return;
        }

        gsap.to(lbImg, {
            scale: zoom,
            duration: animate ? 0.35 : 0,
            ease: 'expo.out',
            onComplete: () => {
                destroyPan();
                if (!lbImg || !lbViewport) return;
                const rect = lbImg.getBoundingClientRect();
                const maxX = Math.max(60, (rect.width - window.innerWidth * 0.72) / 2);
                const maxY = Math.max(60, (rect.height - window.innerHeight * 0.72) / 2);
                [lbDrag] = Draggable.create(lbImg, {
                    type: 'x,y',
                    inertia: true,
                    bounds: { minX: -maxX, maxX, minY: -maxY, maxY },
                    edgeResistance: 0.7,
                });
            },
        });
    };

    const showLightbox = (index) => {
        lbIndex = (index + images.length) % images.length;
        setZoom(1, false);
        lbImg.src = images[lbIndex];
        if (lbCount) lbCount.textContent = `${lbIndex + 1} / ${images.length}`;
    };

    const openLightbox = () => {
        if (!lightbox || !images.length || swiped) return;
        autoplay.pause();
        stage.classList.add('is-paused');
        showLightbox(current);
        gsap.timeline()
            .to(lightbox, { autoAlpha: 1, duration: 0.4 })
            .fromTo(lbImg, { scale: 0.85, y: 40, autoAlpha: 0 }, { scale: 1, y: 0, autoAlpha: 1, duration: 0.8, ease: 'expo.out' }, 0.05);
    };

    const closeLightbox = () => {
        destroyPan();
        setZoom(1, false);
        gsap.to(lightbox, { autoAlpha: 0, duration: 0.35 });
        stage.classList.remove('is-paused');
        if (frames.length > 1) autoplay.restart(true);
    };

    const stepLightbox = (dir) => {
        sound.tick();
        gsap.timeline()
            .to(lbImg, { autoAlpha: 0, x: -40 * dir, duration: 0.2, ease: 'power2.in' })
            .add(() => showLightbox(lbIndex + dir))
            .fromTo(lbImg, { x: 40 * dir }, { autoAlpha: 1, x: 0, duration: 0.5, ease: 'expo.out' });
    };

    stage.querySelector('[data-gallery-open]')?.addEventListener('click', openLightbox);
    frames.forEach((f) => f.addEventListener('click', openLightbox));
    lightbox?.querySelector('[data-lightbox-close]')?.addEventListener('click', closeLightbox);
    lightbox?.querySelector('[data-lightbox-prev]')?.addEventListener('click', () => stepLightbox(-1));
    lightbox?.querySelector('[data-lightbox-next]')?.addEventListener('click', () => stepLightbox(1));
    lightbox?.querySelector('[data-lb-zoom-in]')?.addEventListener('click', () => { sound.tick(); setZoom(zoom + 0.45); });
    lightbox?.querySelector('[data-lb-zoom-out]')?.addEventListener('click', () => { sound.tick(); setZoom(zoom - 0.45); });
    lightbox?.querySelector('[data-lb-zoom-reset]')?.addEventListener('click', () => { sound.tick(); setZoom(1); });

    lbImg?.addEventListener('dblclick', () => {
        sound.tick();
        setZoom(zoom > 1.1 ? 1 : 2.0);
    });

    lightbox?.addEventListener('wheel', (e) => {
        if (getComputedStyle(lightbox).visibility !== 'visible') return;
        e.preventDefault();
        setZoom(zoom + (e.deltaY < 0 ? 0.2 : -0.2), false);
    }, { passive: false });

    lightbox?.addEventListener('click', (e) => {
        if (e.target === lightbox || e.target === lbViewport) closeLightbox();
    });

    const onKey = (e) => {
        if (lightbox && getComputedStyle(lightbox).visibility === 'visible') {
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowRight') stepLightbox(1);
            if (e.key === 'ArrowLeft') stepLightbox(-1);
            if (e.key === '+' || e.key === '=') setZoom(zoom + 0.45);
            if (e.key === '-') setZoom(zoom - 0.45);
            if (e.key === '0') setZoom(1);
        } else {
            if (e.key === 'ArrowRight') go(current + 1, 1);
            if (e.key === 'ArrowLeft') go(current - 1, -1);
        }
    };
    document.addEventListener('keydown', onKey);

    return {
        destroy() {
            autoplay.kill();
            kenBurns?.kill();
            destroyPan();
            document.removeEventListener('keydown', onKey);
            window.removeEventListener('resize', syncScroll);
            lightbox?.remove();
        },
    };
}
