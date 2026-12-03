import { gsap, reducedMotion } from '../gsap.js';
import { sound } from '../sound.js';
import { narrator } from '../narrator.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}) => {
    const node = document.createElementNS(SVG_NS, name);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    return node;
};

/** Rows for a chamber of n seats: enough to read as a parliament, few enough to stay legible. */
const rowsFor = (n) => (n <= 4 ? 1 : n <= 12 ? 2 : n <= 24 ? 3 : n <= 40 ? 4 : 5);

/** Split n seats across rows in proportion to each row's radius (largest remainder). */
function allocate(n, radii) {
    const total = radii.reduce((a, r) => a + r, 0);
    const raw = radii.map((r) => (n * r) / total);
    const counts = raw.map(Math.floor);
    let left = n - counts.reduce((a, c) => a + c, 0);
    raw.map((v, i) => [v - counts[i], i])
        .sort((a, b) => b[0] - a[0])
        .forEach(([, i]) => {
            if (left > 0) {
                counts[i] += 1;
                left -= 1;
            }
        });
    return counts;
}

/**
 * Parliament chamber: members take concentric hemicycle benches facing a lectern where
 * the Governor presides. Touching a seat calls that member to the lectern; touching it
 * again (or "View profile") opens their page. When nobody is interacting, a roll call
 * cycles through the members.
 */
export function mountChamber(root) {
    const stage = root.querySelector('[data-chamber-stage]');
    const floor = root.querySelector('[data-chamber-floor]');
    const seatLayer = root.querySelector('[data-chamber-seats]');
    const seats = Array.from(root.querySelectorAll('[data-seat]'));
    const lectern = root.querySelector('[data-lectern]');
    if (!stage || !lectern) return {};

    const card = lectern.querySelector('[data-lectern-card]');
    const ui = {
        img: lectern.querySelector('[data-lectern-img]'),
        eyebrow: lectern.querySelector('[data-lectern-eyebrow]'),
        name: lectern.querySelector('[data-lectern-name]'),
        role: lectern.querySelector('[data-lectern-role]'),
        bio: lectern.querySelector('[data-lectern-bio]'),
        link: lectern.querySelector('[data-lectern-link]'),
        linkLabel: lectern.querySelector('[data-lectern-link-label]'),
        listen: lectern.querySelector('[data-lectern-listen]'),
    };
    const presiding = {
        img: ui.img?.getAttribute('src') || '',
        eyebrow: ui.eyebrow?.textContent || '',
        name: ui.name?.textContent || '',
        role: ui.role?.textContent || '',
        href: ui.link?.dataset.defaultHref || ui.link?.href || '',
        label: ui.linkLabel?.textContent || '',
    };

    let geo = null; // last computed geometry
    let positions = []; // per seat: { x, y, row }
    let active = -1;
    let link = null;
    let rollTimer = null;
    let idleCall = null;
    let swap = null;

    /* ------------------------------------------------------------------ layout */
    function layout() {
        const W = stage.clientWidth;
        const H = stage.clientHeight;
        const n = seats.length;
        if (!W || !H || !n) return null;

        const stacked = H > W * 0.95;
        const rows = rowsFor(n);
        const R = stacked ? Math.min(W / 2 - 18, H * 0.48) : Math.min(W / 2 - 28, H * 0.97);
        const innerFrac = rows === 1 ? (stacked ? 0.5 : 0.7) : stacked ? 0.3 : 0.58;
        const band = R * (1 - innerFrac);
        const pitch = band / rows;

        let d = Math.min(stacked ? 128 : 150, pitch * 0.74);
        let labelH = d >= 84 ? 56 : 0;
        if (labelH) d = Math.min(d, pitch - labelH - 6);

        const radii = Array.from({ length: rows }, (_, i) => R - d / 2 - 6 - (rows - 1 - i) * pitch); // front row first
        const counts = allocate(n, radii);
        const pad = (14 * Math.PI) / 180;
        const sweep = Math.PI - pad * 2;

        // Seats must not collide along their own bench.
        radii.forEach((r, i) => {
            if (counts[i] > 1) d = Math.min(d, ((r * sweep) / (counts[i] - 1)) * 0.86);
        });
        if (d < 84) labelH = 0;

        // Portrait totems: benches above, lectern below, the pair centred in the stage.
        const lecternH = 400;
        const cy = stacked
            ? Math.max(R + 12, (H - (R + labelH + 40 + lecternH)) / 2 + R)
            : H - (labelH ? labelH * 0.6 : 10) - 6;
        const cx = W / 2;

        // Seats ordered by precedence: front row first, nearest the lectern first.
        const slots = [];
        radii.forEach((r, row) => {
            const c = counts[row];
            for (let k = 0; k < c; k += 1) {
                const theta = c === 1 ? Math.PI / 2 : Math.PI - pad - (sweep * k) / (c - 1);
                const spacing = c === 1 ? r * sweep : (r * sweep) / (c - 1);
                slots.push({ row, theta, r, spacing, x: cx + r * Math.cos(theta), y: cy - r * Math.sin(theta) });
            }
        });
        slots.sort((a, b) => a.row - b.row || Math.abs(a.theta - Math.PI / 2) - Math.abs(b.theta - Math.PI / 2));

        const hollow = radii[0] - d / 2 - labelH - 8;
        return { W, H, R, cx, cy, d, labelH, radii, slots, hollow, stacked, rows };
    }

    function place(g) {
        stage.style.setProperty('--seat', `${g.d}px`);
        stage.classList.toggle('is-stacked', g.stacked);
        stage.classList.toggle('has-labels', g.labelH > 0);
        positions = g.slots.slice(0, seats.length);
        seats.forEach((seat, i) => {
            const s = positions[i];
            seat.style.left = `${s.x}px`;
            seat.style.top = `${s.y}px`;
            const lw = Math.max(110, Math.min(230, s.spacing * 0.94));
            const shift = Math.max(0, 8 - (s.x - lw / 2)) - Math.max(0, s.x + lw / 2 - (g.W - 8));
            seat.style.setProperty('--label-w', `${lw}px`);
            seat.style.setProperty('--label-shift', `${shift}px`);
            seat.dataset.row = String(s.row);
        });

        if (g.stacked) {
            lectern.style.left = `${g.cx}px`;
            lectern.style.top = `${g.cy + g.labelH * 0.7 + 30}px`;
            lectern.style.bottom = 'auto';
            lectern.style.width = `${Math.min(g.W - 24, 760)}px`;
        } else {
            // Fit the card inside the hollow of the hemicycle.
            const w = Math.max(320, Math.min(660, g.hollow * 1.32));
            lectern.style.left = `${g.cx}px`;
            lectern.style.top = 'auto';
            lectern.style.bottom = `${g.H - g.cy + Math.min(40, g.hollow * 0.08)}px`;
            lectern.style.width = `${w}px`;
            lectern.style.setProperty('--lectern-max-h', `${Math.sqrt(Math.max(0, g.hollow ** 2 - (w / 2) ** 2))}px`);
        }
    }

    function drawFloor(g) {
        floor.setAttribute('viewBox', `0 0 ${g.W} ${g.H}`);
        floor.replaceChildren();
        const defs = el('defs');
        const grad = el('radialGradient', { id: 'chamber-floor-grad', cx: g.cx, cy: g.cy, r: g.R + 40, gradientUnits: 'userSpaceOnUse' });
        grad.append(
            el('stop', { offset: '0', 'stop-color': '#f59e0b', 'stop-opacity': '0.16' }),
            el('stop', { offset: '0.55', 'stop-color': '#f59e0b', 'stop-opacity': '0.05' }),
            el('stop', { offset: '1', 'stop-color': '#f59e0b', 'stop-opacity': '0' }),
        );
        const glow = el('filter', { id: 'chamber-glow', x: '-50%', y: '-50%', width: '200%', height: '200%' });
        glow.append(el('feGaussianBlur', { stdDeviation: '4' }));
        defs.append(grad, glow);
        floor.append(defs);

        const arc = (r) => `M ${g.cx - r} ${g.cy} A ${r} ${r} 0 0 1 ${g.cx + r} ${g.cy}`;

        floor.append(el('path', { d: `${arc(g.R + 30)} Z`, fill: 'url(#chamber-floor-grad)', class: 'chamber-floor__well' }));

        const benches = el('g', { class: 'chamber-floor__benches' });
        g.radii.forEach((r) => {
            benches.append(el('path', { d: arc(r), class: 'chamber-floor__bench', 'stroke-width': g.d * 0.82 }));
            benches.append(el('path', { d: arc(r + g.d * 0.47), class: 'chamber-floor__rail' }));
        });
        floor.append(benches);

        floor.append(el('path', { d: arc(Math.max(40, g.hollow + 4)), class: 'chamber-floor__hollow' }));
        floor.append(el('path', { d: arc(g.R + 14), class: 'chamber-floor__rim' }));

        const ticks = el('g', { class: 'chamber-floor__ticks' });
        for (let deg = 0; deg <= 180; deg += 4) {
            const t = (deg * Math.PI) / 180;
            const r1 = g.R + 20;
            const r2 = r1 + (deg % 20 === 0 ? 14 : 6);
            ticks.append(el('line', {
                x1: g.cx + r1 * Math.cos(t), y1: g.cy - r1 * Math.sin(t),
                x2: g.cx + r2 * Math.cos(t), y2: g.cy - r2 * Math.sin(t),
            }));
        }
        floor.append(ticks);

        link = el('path', { class: 'chamber-floor__link', d: '' });
        const linkGlow = el('path', { class: 'chamber-floor__link chamber-floor__link--glow', d: '', filter: 'url(#chamber-glow)' });
        floor.append(linkGlow, link);
        link.glow = linkGlow;
    }

    function render() {
        geo = layout();
        if (!geo) return;
        place(geo);
        drawFloor(geo);
        if (active >= 0) drawLink(active, false);
    }

    /* ---------------------------------------------------------- the lectern link */
    function lecternRect() {
        const s = stage.getBoundingClientRect();
        const c = card.getBoundingClientRect();
        return { left: c.left - s.left, right: c.right - s.left, top: c.top - s.top, bottom: c.bottom - s.top };
    }

    function drawLink(i, animate = true) {
        if (!link || !geo || !positions[i]) return;
        const p = positions[i];
        const c = lecternRect();
        const cxCard = (c.left + c.right) / 2;
        let d;
        if (p.y < c.top - 20) {
            // Seat above the lectern: arc down into the top of the card.
            // Starts beneath the member's name so it never runs through the label.
            const sy = p.y + geo.d / 2 + geo.labelH + 4;
            const ex = Math.max(c.left + 40, Math.min(c.right - 40, cxCard + (p.x - cxCard) * 0.35));
            d = `M ${p.x} ${sy} C ${p.x} ${(sy + c.top) / 2}, ${ex} ${c.top - 60}, ${ex} ${c.top}`;
        } else {
            // Seat beside the lectern: sweep in to the nearer side of the card.
            const ex = p.x < cxCard ? c.left : c.right;
            const ey = (c.top + c.bottom) / 2;
            const dir = Math.sign(ex - p.x) || 1;
            const sx = p.x + dir * (geo.d / 2 + 6);
            d = `M ${sx} ${p.y} C ${sx + dir * 80} ${p.y}, ${ex - dir * 80} ${ey}, ${ex} ${ey}`;
        }
        [link, link.glow].forEach((path) => {
            path.setAttribute('d', d);
            gsap.killTweensOf(path);
            if (animate && !reducedMotion) {
                gsap.fromTo(path, { drawSVG: '0% 0%', autoAlpha: 1 }, { drawSVG: '0% 100%', duration: 0.9, ease: 'expo.out' });
            } else {
                gsap.set(path, { drawSVG: '0% 100%', autoAlpha: 1 });
            }
        });
    }

    function hideLink() {
        if (!link) return;
        [link, link.glow].forEach((path) => gsap.to(path, { drawSVG: '100% 100%', duration: 0.5, ease: 'power2.in' }));
    }

    function fillLectern(data) {
        if (ui.img) {
            ui.img.hidden = !data.img;
            if (data.img) ui.img.src = data.img;
        }
        if (ui.eyebrow) ui.eyebrow.textContent = data.eyebrow;
        if (ui.name) ui.name.textContent = data.name;
        if (ui.role) ui.role.textContent = data.role;
        if (ui.bio) {
            ui.bio.textContent = data.bio || '';
            ui.bio.hidden = !data.bio;
        }
        if (ui.link) ui.link.href = data.href;
        if (ui.linkLabel) ui.linkLabel.textContent = data.label;
        if (ui.listen) ui.listen.hidden = !data.listen;
    }

    function swapLectern(data) {
        swap?.kill();
        if (reducedMotion) {
            fillLectern(data);
            return;
        }
        const parts = card.querySelectorAll('.lectern__text > *');
        const portrait = card.querySelector('.lectern__portrait');
        swap = gsap.timeline()
            .to(parts, { autoAlpha: 0, y: -14, duration: 0.22, ease: 'power2.in', stagger: 0.02 })
            .to(portrait, { scale: 0.86, autoAlpha: 0, duration: 0.22, ease: 'power2.in' }, 0)
            .add(() => fillLectern(data))
            .fromTo(portrait, { scale: 1.12, autoAlpha: 0, clipPath: 'circle(0% at 50% 50%)' },
                { scale: 1, autoAlpha: 1, clipPath: 'circle(50% at 50% 50%)', duration: 0.8, ease: 'expo.out' })
            .fromTo(parts, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'expo.out', stagger: 0.05 }, '<0.05');
    }

    /* ---------------------------------------------------------------- selection */
    function select(i, { quiet = false } = {}) {
        if (i === active || !seats[i]) return;
        if (narrator.owner === 'listen') narrator.stop();
        active = i;
        const seat = seats[i];
        seats.forEach((s, k) => {
            s.classList.toggle('is-active', k === i);
            s.setAttribute('aria-current', k === i ? 'true' : 'false');
        });
        stage.classList.add('has-active');
        if (!quiet) sound.tick();

        // Prepare what "Listen" will read for this member.
        narrator.prefetch(seat.dataset.bio ? `${seat.dataset.name}. ${seat.dataset.bio}` : `${seat.dataset.name}. `);
        swapLectern({
            img: seat.dataset.img,
            eyebrow: `Seat ${String(i + 1).padStart(2, '0')} · Has the floor`,
            name: seat.dataset.name,
            role: seat.dataset.role,
            bio: seat.dataset.bio,
            href: seat.dataset.href,
            label: 'View profile',
            listen: true,
        });
        // Wait for the lectern to settle before measuring its anchor.
        gsap.delayedCall(reducedMotion ? 0 : 0.3, () => active === i && drawLink(i));
        if (!reducedMotion) {
            gsap.fromTo(seat.querySelector('.seat__ring'), { '--pulse': 0 }, { '--pulse': 1, duration: 1.1, ease: 'expo.out' });
        }
    }

    function deselect() {
        if (active < 0) return;
        if (narrator.owner === 'listen') narrator.stop();
        active = -1;
        seats.forEach((s) => {
            s.classList.remove('is-active');
            s.setAttribute('aria-current', 'false');
        });
        stage.classList.remove('has-active');
        hideLink();
        swapLectern({ ...presiding, bio: '', listen: false });
    }

    /* ----------------------------------------------------------------- roll call */
    function stopRollCall() {
        rollTimer?.kill();
        rollTimer = null;
    }

    function rollCall(interval = 5) {
        stopRollCall();
        const next = () => {
            select((active + 1) % seats.length, { quiet: true });
            rollTimer = gsap.delayedCall(interval, next);
        };
        next();
        return stopRollCall;
    }

    /** After a quiet spell the chamber holds its own roll call (kiosk attract behaviour). */
    function touched() {
        stopRollCall();
        idleCall?.kill();
        idleCall = gsap.delayedCall(14, () => rollCall(5));
    }

    /* -------------------------------------------------------------- interaction */
    const cleanups = [];
    const on = (target, type, fn, opts) => {
        target.addEventListener(type, fn, opts);
        cleanups.push(() => target.removeEventListener(type, fn, opts));
    };

    seats.forEach((seat, i) => {
        // Seats only call the member to the lectern; "View profile" opens their page.
        on(seat, 'click', () => {
            touched();
            select(i);
        });
        on(seat, 'pointerenter', (e) => {
            if (e.pointerType !== 'mouse') return;
            touched();
            select(i);
        });
        on(seat, 'focus', () => {
            touched();
            select(i);
        });
    });
    on(lectern, 'pointerdown', touched);
    on(stage, 'pointerdown', (e) => {
        if (!e.target.closest('[data-seat], [data-lectern]')) {
            touched();
            deselect();
        }
    });

    // Gentle depth parallax for mouse users: floor, benches and lectern drift at different rates.
    if (!reducedMotion) {
        const fx = gsap.quickTo(floor, 'x', { duration: 1, ease: 'power3.out' });
        const sx = gsap.quickTo(seatLayer, 'x', { duration: 1, ease: 'power3.out' });
        const sy = gsap.quickTo(seatLayer, 'y', { duration: 1, ease: 'power3.out' });
        const lx = gsap.quickTo(card, 'x', { duration: 1, ease: 'power3.out' });
        on(stage, 'pointermove', (e) => {
            if (e.pointerType !== 'mouse') return;
            const r = stage.getBoundingClientRect();
            const nx = (e.clientX - r.left) / r.width - 0.5;
            const ny = (e.clientY - r.top) / r.height - 0.5;
            fx(nx * -8);
            sx(nx * 14);
            sy(ny * 8);
            lx(nx * -10);
        });
        on(stage, 'pointerleave', () => {
            fx(0);
            sx(0);
            sy(0);
            lx(0);
        });
    }

    let resizeFrame = 0;
    const onResize = () => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(render);
    };
    on(window, 'resize', onResize);

    /* ---------------------------------------------------------------- entrance */
    render();

    if (geo && !reducedMotion) {
        const tl = gsap.timeline({ delay: 0.25 });
        tl.from(floor.querySelector('.chamber-floor__well'), { autoAlpha: 0, scale: 0.6, transformOrigin: `${geo.cx}px ${geo.cy}px`, duration: 1.6, ease: 'expo.out' }, 0)
            .from(floor.querySelectorAll('.chamber-floor__bench, .chamber-floor__rail, .chamber-floor__hollow, .chamber-floor__rim'),
                { drawSVG: '50% 50%', duration: 1.6, ease: 'expo.inOut', stagger: 0.08 }, 0)
            .from(floor.querySelectorAll('.chamber-floor__ticks line'), { autoAlpha: 0, duration: 0.4, stagger: { each: 0.012, from: 'center' } }, 0.5)
            .from(lectern, { autoAlpha: 0, y: 50, duration: 1.2, ease: 'expo.out' }, 0.35)
            .from(lectern.querySelector('.lectern__glow'), { scale: 0.3, autoAlpha: 0, duration: 1.6, ease: 'expo.out' }, 0.5);

        // Members file in from the lectern and take their seats, most senior first.
        const anchor = { x: geo.cx, y: geo.stacked ? geo.cy + 60 : geo.cy - 60 };
        seats.forEach((seat, i) => {
            const p = positions[i];
            tl.from(seat, {
                x: anchor.x - p.x,
                y: anchor.y - p.y,
                scale: 0.2,
                autoAlpha: 0,
                duration: 1.3,
                ease: 'expo.out',
            }, 0.7 + i * 0.07);
        });
        tl.fromTo(root.querySelectorAll('.seat__label'), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out', stagger: 0.04, clearProps: 'opacity,visibility,transform' }, 0.7 + seats.length * 0.07 + 0.3);
        // A ripple of light along the benches once everyone is seated.
        tl.to(root.querySelectorAll('.seat__ring'), {
            keyframes: { '--pulse': [0, 1, 0] },
            duration: 0.9,
            ease: 'sine.inOut',
            stagger: { each: 0.06, from: 'center' },
        });
    }

    touched();

    return {
        api: {
            count: () => seats.length,
            select,
            deselect,
            /** Used by the guided tour: cycles the floor through every member. */
            rollCall,
            stopRollCall,
        },
        destroy() {
            stopRollCall();
            idleCall?.kill();
            swap?.kill();
            cancelAnimationFrame(resizeFrame);
            cleanups.forEach((fn) => fn());
        },
    };
}
