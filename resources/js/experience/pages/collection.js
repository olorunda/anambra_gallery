import { gsap, Flip, ScrollTrigger, Draggable, reducedMotion } from '../gsap.js';
import { sound } from '../sound.js';

/**
 * Collection engine:
 * - Filter chips with live item counts & sliding gold indicator + FLIP re-layout
 * - Scroll-velocity kinetic skew physics in Grid mode
 * - Dual View Mode: Grid <-> 3D Horizontal Showcase Exhibition Rail (Draggable + Inertia)
 */
export function mountCollection(root) {
    const bar = root.querySelector('[data-filters]');
    const grid = root.querySelector('[data-collection]');
    const wrap = root.querySelector('[data-collection-wrap]') || grid?.parentElement;
    const viewToggle = root.querySelector('[data-view-toggle]');
    const showcaseNav = root.querySelector('[data-showcase-nav]');
    if (!grid) return {};

    const items = Array.from(grid.querySelectorAll('[data-item]'));
    const indicator = bar?.querySelector('[data-filter-indicator]');
    const buttons = bar ? Array.from(bar.querySelectorAll('[data-filter]')) : [];
    const viewButtons = viewToggle ? Array.from(viewToggle.querySelectorAll('[data-view]')) : [];

    let viewMode = 'grid';
    let draggable = null;
    let velocityTrigger = null;

    /* ---------- Filter count badges & indicator ---------- */
    if (buttons.length) {
        buttons.forEach((btn) => {
            const key = btn.dataset.filter;
            const count = key === 'all' ? items.length : items.filter((item) => item.dataset.category === key).length;
            const countEl = btn.querySelector('[data-filter-count]');
            if (countEl) countEl.textContent = String(count);
        });
    }

    const moveIndicator = (button, animate = true) => {
        if (!indicator || !button) return;
        const track = button.parentElement.getBoundingClientRect();
        const r = button.getBoundingClientRect();
        if (!r.width) return;
        gsap.to(indicator, {
            x: r.left - track.left - 6,
            width: r.width,
            duration: animate ? 0.7 : 0,
            ease: 'expo.out',
        });
    };

    if (buttons[0]) requestAnimationFrame(() => moveIndicator(buttons[0], false));

    /* ---------- Scroll-velocity kinetic skew in Grid mode ---------- */
    const skewSetter = !reducedMotion ? gsap.quickTo(items, 'skewY', { duration: 0.45, ease: 'power3.out' }) : null;
    const setupVelocity = () => {
        velocityTrigger?.kill();
        if (reducedMotion || viewMode !== 'grid' || !items.length) return;
        let clamp = gsap.utils.clamp(-3.2, 3.2);
        velocityTrigger = ScrollTrigger.create({
            onUpdate: (self) => {
                const skew = clamp(self.getVelocity() / -420);
                skewSetter?.(skew);
                if (Math.abs(skew) < 0.05) skewSetter?.(0);
            },
        });
    };
    setupVelocity();

    /* ---------- 3D Horizontal Showcase Mode ---------- */
    const visibleItems = () => items.filter((el) => !el.classList.contains('is-hidden-item'));

    const updateCoverflow = () => {
        if (viewMode !== 'showcase') return;
        const centerX = window.innerWidth / 2;
        visibleItems().forEach((item) => {
            const r = item.getBoundingClientRect();
            const itemCenter = r.left + r.width / 2;
            const dist = (itemCenter - centerX) / Math.max(320, window.innerWidth * 0.45);
            const clamped = Math.max(-1.4, Math.min(1.4, dist));
            const scale = 1 - Math.min(0.16, Math.abs(clamped) * 0.11);
            const rotY = -clamped * 9;
            const opacity = 1 - Math.min(0.45, Math.abs(clamped) * 0.25);
            gsap.set(item, { scale, rotateY: rotY, opacity, transformPerspective: 1200 });
        });
    };

    const getBounds = () => {
        const visible = visibleItems();
        if (!visible.length || !wrap) return { minX: 0, maxX: 0 };
        const totalWidth = grid.scrollWidth;
        const wrapWidth = wrap.clientWidth;
        const maxDrag = Math.max(0, totalWidth - wrapWidth + 80);
        return { minX: -maxDrag, maxX: 0 };
    };

    const destroyShowcase = () => {
        if (draggable) {
            draggable.kill();
            draggable = null;
        }
        gsap.set(grid, { clearProps: 'x,transform' });
        items.forEach((item) => gsap.set(item, { clearProps: 'scale,rotateY,opacity,skewY,transformPerspective' }));
    };

    const initShowcase = () => {
        destroyShowcase();
        if (viewMode !== 'showcase') return;

        // Ensure all visible items are shown cleanly
        visibleItems().forEach((item) => gsap.set(item, { autoAlpha: 1, y: 0, rotateX: 0, skewY: 0 }));

        const bounds = getBounds();
        gsap.set(grid, { x: 0 });
        [draggable] = Draggable.create(grid, {
            type: 'x',
            inertia: true,
            edgeResistance: 0.72,
            bounds,
            dragClickables: true,
            allowNativeTouchScrolling: false,
            onDrag: updateCoverflow,
            onThrowUpdate: updateCoverflow,
            onRelease: updateCoverflow,
        });
        updateCoverflow();
    };

    const nudgeShowcase = (dir) => {
        if (viewMode !== 'showcase' || !draggable) return;
        sound.tick();
        const step = Math.min(460, window.innerWidth * 0.55);
        const bounds = getBounds();
        const currentX = Number(gsap.getProperty(grid, 'x')) || 0;
        const nextX = Math.max(bounds.minX, Math.min(bounds.maxX, currentX - dir * step));
        gsap.to(grid, {
            x: nextX,
            duration: 0.75,
            ease: 'expo.out',
            onUpdate: updateCoverflow,
            onComplete: () => draggable.update(),
        });
    };

    const onWheel = (e) => {
        if (viewMode !== 'showcase' || !draggable) return;
        const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        if (Math.abs(delta) < 2) return;
        e.preventDefault();
        const bounds = getBounds();
        const currentX = Number(gsap.getProperty(grid, 'x')) || 0;
        const nextX = Math.max(bounds.minX, Math.min(bounds.maxX, currentX - delta * 1.15));
        gsap.to(grid, {
            x: nextX,
            duration: 0.35,
            ease: 'power2.out',
            overwrite: 'auto',
            onUpdate: updateCoverflow,
            onComplete: () => draggable?.update(),
        });
    };
    wrap?.addEventListener('wheel', onWheel, { passive: false });

    root.querySelector('[data-showcase-prev]')?.addEventListener('click', () => nudgeShowcase(-1));
    root.querySelector('[data-showcase-next]')?.addEventListener('click', () => nudgeShowcase(1));

    const setViewMode = (mode) => {
        if (mode === viewMode) return;
        viewMode = mode;
        sound.tick();

        viewButtons.forEach((b) => {
            const active = b.dataset.view === mode;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
        });

        const isShowcase = mode === 'showcase';
        wrap?.classList.toggle('is-showcase-wrap', isShowcase);
        grid.classList.toggle('is-showcase', isShowcase);
        if (showcaseNav) showcaseNav.hidden = !isShowcase;

        if (isShowcase) {
            velocityTrigger?.kill();
            skewSetter?.(0);
            initShowcase();
            gsap.fromTo(visibleItems(), { autoAlpha: 0, y: 26 }, {
                autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.04, ease: 'expo.out', onComplete: updateCoverflow,
            });
        } else {
            destroyShowcase();
            setupVelocity();
            ScrollTrigger.refresh();
        }
    };

    viewToggle?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-view]');
        if (btn) setViewMode(btn.dataset.view);
    });

    /* ---------- Category Filtering ---------- */
    bar?.addEventListener('click', (e) => {
        const button = e.target.closest('[data-filter]');
        if (!button || button.classList.contains('is-active')) return;
        sound.tick();

        buttons.forEach((b) => {
            b.classList.toggle('is-active', b === button);
            b.setAttribute('aria-pressed', String(b === button));
        });
        moveIndicator(button);
        button.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });

        const filter = button.dataset.filter;

        if (viewMode === 'showcase') {
            items.forEach((item) => {
                const show = filter === 'all' || item.dataset.category === filter;
                item.classList.toggle('is-hidden-item', !show);
            });
            initShowcase();
            return;
        }

        const state = Flip.getState(items, { props: 'opacity' });

        items.forEach((item) => {
            const show = filter === 'all' || item.dataset.category === filter;
            item.classList.toggle('is-hidden-item', !show);
            if (show) gsap.set(item, { autoAlpha: 1, y: 0, rotateX: 0, scale: 1 });
        });

        Flip.from(state, {
            duration: 0.9,
            ease: 'expo.inOut',
            stagger: 0.025,
            absolute: true,
            nested: true,
            onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.7, rotate: -3 }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.9, ease: 'expo.out', stagger: 0.04 }),
            onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.7, duration: 0.5, ease: 'power3.in' }),
            onComplete: () => ScrollTrigger.refresh(),
        });
    });

    const onResize = () => {
        if (bar) moveIndicator(bar.querySelector('.is-active') || buttons[0], false);
        if (viewMode === 'showcase') initShowcase();
    };
    window.addEventListener('resize', onResize);

    return {
        api: {
            /** Used by the guided tour to demonstrate the filters. */
            filter: (key) => bar?.querySelector(`[data-filter="${key}"]`)?.click(),
            categories: () => buttons.filter((b) => b.dataset.filter !== 'all').map((b) => b.querySelector('span')?.textContent.trim() || b.textContent.trim()),
            count: () => items.length,
        },
        destroy() {
            velocityTrigger?.kill();
            destroyShowcase();
            wrap?.removeEventListener('wheel', onWheel);
            window.removeEventListener('resize', onResize);
        },
    };
}
