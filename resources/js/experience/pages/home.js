import { gsap, SplitText, reducedMotion } from '../gsap.js';
import { LGAS, MAP_VIEWBOX, lgaById } from '../data/lgas.js';
import { countUp } from '../motion.js';
import { narrator } from '../narrator.js';
import { lighting } from '../lighting.js';
import { sound } from '../sound.js';
import { visitor, setHometown } from '../state.js';
import { mountReader } from '../reader.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const CAPITAL = 'awka-south';
const SMALL_LABELS = new Set(['dunukofia', 'onisha-south', 'onisha-north', 'nijikoka', 'ekwusigo', 'idemili-north', 'idemili-south', 'aniocha']);
const HEADINGS = new Set(['overview', 'economy', 'climate', 'geography', 'history', 'demography', 'demographics', 'boundaries', 'population', 'transportation', 'economy & culture', 'geography & climate', 'ekwulobia', 'culture']);
const ORDER = [...LGAS].sort((a, b) => a.name.localeCompare(b.name)).map((l) => l.id);
const ZONE_LABELS = { north: 'Anambra North', central: 'Anambra Central', south: 'Anambra South' };

/** The spoken welcome after a visitor picks their hometown (also pre-generated at start-up). */
export const homeWelcome = (name) => `Welcome home to ${name}! It's wonderful to have you here. Explore its story, or touch anywhere on the map to visit the rest of Anambra.`;

/** What "Listen" reads for an area (also prefetched when the area is selected). */
const lgaSpeech = (lga) => `${lga.name}. ${lga.description.replace(/\n+/g, '. ')}`;

const el = (tag, attrs = {}, parent) => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    parent?.appendChild(node);
    return node;
};

/** Text with blank-line paragraphs and one-word headings → HTML. */
function formatDescription(text) {
    const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return text.split(/\n{2,}/).map((chunk) => {
        const lines = chunk.trim().split('\n');
        const first = lines[0].trim().replace(/:$/, '');
        if (HEADINGS.has(first.toLowerCase())) {
            const body = lines.slice(1).join(' ').trim();
            return `<h4>${escape(first)}</h4>${body ? `<p>${escape(body)}</p>` : ''}`;
        }
        return `<p>${escape(chunk.trim().replace(/\n/g, ' '))}</p>`;
    }).join('');
}

/** Pull a headline population figure out of the description, if it has one. */
function findPopulation(text) {
    const match = text.match(/[^.]*?(?:population|residents|people)[^.]*?(\d{1,3}(?:,\d{3})+)/i)
        || text.match(/(\d{1,3}(?:,\d{3})+)\s*(?:people|residents)/i);
    if (!match) return null;
    const sentence = match[0];
    const value = Number(match[1].replace(/,/g, ''));
    const note = /2006/.test(sentence) ? '2006 census' : /20\d\d/.test(sentence) ? `${sentence.match(/20\d\d/)[0]} estimate` : 'Estimate';
    return { value, note };
}

export function mountHome(root) {
    const layout = root.querySelector('.home');
    const svg = root.querySelector('[data-map]');
    const overlaySvg = root.querySelector('[data-map-overlay]') || svg;
    const stage = root.querySelector('[data-map-stage]');
    const tilt = root.querySelector('[data-map-tilt]');
    const hint = root.querySelector('[data-map-hint]');
    const zoneBar = root.querySelector('[data-zone-bar]');
    const zoneButtons = Array.from(root.querySelectorAll('[data-zone]'));
    const resetBtn = root.querySelector('[data-map-reset]');

    const panel = root.querySelector('[data-lga-panel]');
    const defaultView = panel.querySelector('[data-panel-default]');
    const detailView = panel.querySelector('[data-panel-detail]');
    const nameEl = panel.querySelector('[data-lga-name]');
    const indexEl = panel.querySelector('[data-lga-index]');
    const zoneEl = panel.querySelector('[data-lga-zone]');
    const hqEl = panel.querySelector('[data-lga-hq]');
    const bodyEl = panel.querySelector('[data-lga-body]');
    const reader = mountReader(panel, detailView);
    const statEl = panel.querySelector('[data-lga-stat]');
    const popEl = panel.querySelector('[data-lga-pop]');
    const popNote = panel.querySelector('[data-lga-pop-note]');
    const chips = panel.querySelector('[data-lga-chips]');
    const listenBtn = panel.querySelector('[data-listen-lga]');
    const pickerView = panel.querySelector('[data-panel-picker]');
    const pickerChips = panel.querySelector('[data-hometown-chips]');
    const homeCta = defaultView.querySelector('.hometown-cta');
    const homeBadge = panel.querySelector('[data-hometown-badge]');
    const homeName = panel.querySelector('[data-hometown-name]');
    const greeting = panel.querySelector('[data-lga-greeting]');

    /* ---------- build the 3D relief SVG ---------- */
    svg.setAttribute('viewBox', MAP_VIEWBOX);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    if (overlaySvg !== svg) {
        overlaySvg.setAttribute('viewBox', MAP_VIEWBOX);
        overlaySvg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    }

    const defs = el('defs', {}, svg);
    defs.innerHTML = `
        <linearGradient id="lga-selected" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#fde68a"/>
            <stop offset=".45" stop-color="#fbbf24"/>
            <stop offset="1" stop-color="#d97706"/>
        </linearGradient>
        <linearGradient id="lga-gloss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#fff" stop-opacity=".45"/>
            <stop offset=".5" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>
        <filter id="lga-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="28"/></filter>
        <radialGradient id="lga-sweep">
            <stop offset="0" stop-color="#fde68a" stop-opacity=".55"/>
            <stop offset="1" stop-color="#f59e0b" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="lga-cursor-spot" gradientUnits="userSpaceOnUse" cx="672" cy="680" r="240">
            <stop offset="0" stop-color="#fbbf24" stop-opacity="0.24"/>
            <stop offset="0.55" stop-color="#f59e0b" stop-opacity="0.08"/>
            <stop offset="1" stop-color="#f59e0b" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="lga-river-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#fde68a" stop-opacity="0.2"/>
            <stop offset="0.5" stop-color="#fbbf24" stop-opacity="0.75"/>
            <stop offset="1" stop-color="#d97706" stop-opacity="0.25"/>
        </linearGradient>`;

    // Delicate cartographic coordinate grid reticle
    const grid = el('g', { class: 'lga-grid', 'aria-hidden': 'true' }, svg);
    for (let x = 160; x <= 1200; x += 260) {
        el('line', { x1: x, y1: 20, x2: x, y2: 1340, class: 'lga-grid__line' }, grid);
    }
    for (let y = 160; y <= 1200; y += 260) {
        el('line', { x1: 20, y1: y, x2: 1320, y2: y, class: 'lga-grid__line' }, grid);
    }

    // Soft ambient shadow + 2 extruded relief depth strata
    const silhouette = el('g', { 'aria-hidden': 'true' }, svg);
    LGAS.forEach((l) => el('polygon', { points: l.points, class: 'lga-silhouette' }, silhouette));

    const reliefDeep = el('g', { 'aria-hidden': 'true', transform: 'translate(0, 24)', class: 'lga-relief lga-relief--deep' }, svg);
    const reliefMid = el('g', { 'aria-hidden': 'true', transform: 'translate(0, 12)', class: 'lga-relief lga-relief--mid' }, svg);
    LGAS.forEach((l) => {
        el('polygon', { points: l.points }, reliefDeep);
        el('polygon', { points: l.points }, reliefMid);
    });

    // Luminous River Niger contour along western border (Anambra West -> Onitsha -> Ogbaru)
    const river = el('path', {
        d: 'M 72,145 Q 145,420 205,710 T 120,1040 Q 60,1190 12,1350',
        class: 'lga-river',
        'aria-hidden': 'true',
    }, svg);

    const shapes = el('g', {}, svg);
    const groups = new Map();
    LGAS.forEach((l) => {
        const g = el('g', { class: 'lga', 'data-lga': l.id, 'data-lga-zone': l.zone, tabindex: '0', role: 'button', 'aria-label': l.name }, shapes);
        el('polygon', { points: l.points, class: 'lga__shape' }, g);
        el('polygon', { points: l.points, class: 'lga__spot' }, g);
        el('polygon', { points: l.points, class: 'lga__gloss' }, g);
        el('polygon', { points: l.points, class: 'lga__line' }, g);
        groups.set(l.id, g);
    });

    const waves = el('g', { 'aria-hidden': 'true', 'pointer-events': 'none' }, svg);

    // Dynamic golden connection arc from Awka South capital to selected LGA
    const arcGroup = el('g', { 'aria-hidden': 'true', 'pointer-events': 'none' }, overlaySvg);
    const arcPath = el('path', { class: 'lga-arc', d: '', opacity: 0 }, arcGroup);
    const arcOrb = el('circle', { r: 7, class: 'lga-arc__orb', opacity: 0 }, arcGroup);

    const labels = el('g', { 'aria-hidden': 'true' }, overlaySvg);
    const labelEls = new Map();
    LGAS.forEach((l) => {
        const [x, y, rot] = l.label;
        const text = el('text', {
            x, y,
            class: `lga-label${SMALL_LABELS.has(l.id) ? ' is-small' : ''}`,
            transform: rot ? `rotate(${rot} ${x} ${y})` : '',
        }, labels);
        const words = l.name.split(' ');
        const lineHeight = SMALL_LABELS.has(l.id) ? 21 : 29;
        words.forEach((word, i) => {
            const tspan = el('tspan', { x, dy: i === 0 ? -((words.length - 1) * lineHeight) / 2 : lineHeight }, text);
            tspan.textContent = word;
        });
        labelEls.set(l.id, text);
    });

    // Awka South State Capital beacon
    const capital = lgaById[CAPITAL].label;
    const capBeacon = el('g', { class: 'lga-capital', transform: `translate(${capital[0]} ${capital[1] - 42})`, 'aria-hidden': 'true' }, overlaySvg);
    el('circle', { r: 20, class: 'lga-capital__halo' }, capBeacon);
    el('polygon', { points: '0,-11 3,-3 11,-3 4.5,2 7,10 0,5 -7,10 -4.5,2 -11,-3 -3,-3', class: 'lga-capital__star' }, capBeacon);

    const pinAnchor = el('g', { 'pointer-events': 'none' }, overlaySvg);
    const pin = el('g', { class: 'lga-pin', opacity: 0 }, pinAnchor);
    const pinRings = [0, 1, 2].map(() => el('circle', { r: 12, class: 'lga-pin__ring' }, pin));
    el('circle', { r: 9, class: 'lga-pin__core' }, pin);

    // "Home" marker: a small gold tag under the visitor's own area.
    // (Positioned by the anchor; GSAP animates the inner group, which owns its own transform.)
    const homeAnchor = el('g', { 'pointer-events': 'none' }, overlaySvg);
    const homeMarker = el('g', { class: 'lga-home', opacity: 0 }, homeAnchor);
    el('rect', { x: -58, y: -17, width: 118, height: 34, rx: 17, class: 'lga-home__tag' }, homeMarker);
    const homeIcon = el('path', { d: 'M-34 2 l9 -8 l9 8 M-31 0 v8 h12 v-8', class: 'lga-home__icon' }, homeMarker);
    homeIcon.setAttribute('fill', 'none');
    const homeText = el('text', { x: 14, y: 1, class: 'lga-home__text' }, homeMarker);
    homeText.textContent = 'HOME';

    /* ---------- chips ---------- */
    chips.innerHTML = ORDER.map((id) => `<button type="button" class="lga-chip" data-chip="${id}" data-chip-zone="${lgaById[id].zone}">${lgaById[id].name}</button>`).join('');
    if (pickerChips) {
        pickerChips.innerHTML = ORDER.map((id) => `<button type="button" class="lga-chip lga-chip--home" data-home-chip="${id}">${lgaById[id].name}</button>`).join('');
    }

    /* ---------- intro choreography ---------- */
    const distance = (l) => Math.hypot(l.label[0] - capital[0], l.label[1] - capital[1]);
    const byDistance = [...LGAS].sort((a, b) => distance(a) - distance(b));
    const lines = byDistance.map((l) => groups.get(l.id).querySelector('.lga__line'));
    const fills = byDistance.map((l) => groups.get(l.id).querySelector('.lga__shape'));

    const intro = gsap.timeline({ delay: 0.2 });
    intro
        .from(root.querySelector('[data-ghost]'), { xPercent: -12, autoAlpha: 0, duration: 2.4, ease: 'expo.out' }, 0)
        .from(stage.querySelector('.map-stage__halo'), { scale: 0.3, autoAlpha: 0, duration: 2, ease: 'expo.out' }, 0)
        .from(tilt, { rotateX: 38, rotateZ: -6, scale: 0.86, y: 60, duration: 2.4, ease: 'expo.out' }, 0)
        .from([reliefDeep, reliefMid], { opacity: 0, duration: 1.4, stagger: 0.15, ease: 'expo.out' }, 0.3)
        .from(river, { drawSVG: '0%', opacity: 0, duration: 1.8, ease: 'power2.out' }, 0.35)
        .from(lines, { drawSVG: '50% 50%', duration: 1.4, ease: 'power3.inOut', stagger: 0.045 }, 0.1)
        .from(fills, { opacity: 0, duration: 1, ease: 'power2.out', stagger: 0.04 }, 0.6)
        .from(silhouette, { opacity: 0, duration: 1.6 }, 0.8)
        .fromTo(labels.children, { opacity: 0 }, { opacity: 1, duration: 0.75, ease: 'power2.out', stagger: 0.02 }, 0.9)
        .from(capBeacon, { scale: 0, opacity: 0, duration: 0.9, ease: 'back.out(1.8)' }, 1.5)
        .from(hint, { autoAlpha: 0, y: 30, scale: 0.8, duration: 0.9, ease: 'back.out(1.8)' }, 1.8);

    /* ---------- state ---------- */
    let selected = null;
    let activeZone = 'all';
    let interacted = false;
    let titleSplit = null;
    let arcAnim = null;

    const syncResetButton = () => {
        if (resetBtn) resetBtn.hidden = !selected && activeZone === 'all';
    };

    const dismissHint = () => {
        if (interacted) return;
        interacted = true;
        gsap.to(hint, { autoAlpha: 0, y: 20, duration: 0.4, ease: 'power2.in' });
    };

    // Idle shimmer: until someone touches the map, regions softly light up in turn.
    const shimmer = gsap.delayedCall(3.2, function pulse() {
        if (!selected) {
            const pool = activeZone === 'all' ? LGAS : LGAS.filter((l) => l.zone === activeZone);
            const target = pool[Math.floor(Math.random() * pool.length)];
            if (target) {
                const g = groups.get(target.id);
                g.classList.add('is-pulse');
                gsap.delayedCall(1.1, () => g.classList.remove('is-pulse'));
            }
        }
        shimmer.restart(true);
    });

    // Gentle parallax tilt + live SVG proximity spotlight on mouse hover
    const tiltX = gsap.quickTo(tilt, 'rotateY', { duration: 1.2, ease: 'power3.out' });
    const tiltY = gsap.quickTo(tilt, 'rotateX', { duration: 1.2, ease: 'power3.out' });
    const cursorSpot = defs.querySelector('#lga-cursor-spot');
    const onMove = (e) => {
        if (reducedMotion) return;
        const rect = svg.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0 && cursorSpot) {
            const svgX = ((e.clientX - rect.left) / rect.width) * 1344;
            const svgY = ((e.clientY - rect.top) / rect.height) * 1359;
            cursorSpot.setAttribute('cx', svgX.toFixed(1));
            cursorSpot.setAttribute('cy', svgY.toFixed(1));
        }
        if (e.pointerType !== 'mouse' || selected) return;
        const r = stage.getBoundingClientRect();
        tiltX(((e.clientX - r.left) / r.width - 0.5) * 8);
        tiltY(-((e.clientY - r.top) / r.height - 0.5) * 6);
    };
    stage.addEventListener('pointermove', onMove);

    /** A ring of light radiates from the chosen region and washes over its neighbours. */
    function lightWave(origin) {
        const [ox, oy] = origin.label;
        const ring = el('circle', { cx: ox, cy: oy, r: 10, fill: 'none', stroke: '#fbbf24', 'stroke-width': 6 }, waves);
        const glow = el('circle', { cx: ox, cy: oy, r: 10, fill: 'url(#lga-sweep)' }, waves);
        gsap.timeline({ onComplete: () => { ring.remove(); glow.remove(); } })
            .to(ring, { attr: { r: 1100, 'stroke-width': 0.5 }, opacity: 0, duration: 1.8, ease: 'expo.out' }, 0)
            .to(glow, { attr: { r: 420 }, opacity: 0, duration: 1.4, ease: 'expo.out' }, 0);

        LGAS.forEach((l) => {
            if (l.id === origin.id) return;
            const d = Math.hypot(l.label[0] - ox, l.label[1] - oy);
            const shape = groups.get(l.id).querySelector('.lga__shape');
            gsap.fromTo(shape, { fill: 'rgba(245, 158, 11, 0.38)' }, {
                fill: 'rgba(254, 251, 236, 0.025)', duration: 0.9, delay: d / 1500, ease: 'power2.out', clearProps: 'fill',
            });
        });
    }

    /** Draw a glowing connection arc from Awka South capital to the chosen region. */
    function drawCapitalArc(target) {
        arcAnim?.kill();
        if (!target || target.id === CAPITAL) {
            gsap.to([arcPath, arcOrb], { opacity: 0, duration: 0.3 });
            return;
        }
        const [x1, y1] = capital;
        const [x2, y2] = target.label;
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2 - Math.min(180, Math.hypot(x2 - x1, y2 - y1) * 0.28);
        const d = `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
        arcPath.setAttribute('d', d);

        arcAnim = gsap.timeline()
            .set(arcPath, { opacity: 1 })
            .fromTo(arcPath, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.95, ease: 'expo.out' })
            .fromTo(arcOrb, { opacity: 0 }, {
                opacity: 1,
                duration: 0.2,
                motionPath: { path: arcPath, align: arcPath, alignOrigin: [0.5, 0.5] },
            }, 0.15)
            .to(arcOrb, {
                duration: 1.9,
                ease: 'power1.inOut',
                repeat: 1,
                motionPath: { path: arcPath, align: arcPath, alignOrigin: [0.5, 0.5] },
            }, 0.15);
    }

    function applyZoneFilter(zone) {
        activeZone = zone;
        zoneButtons.forEach((btn) => {
            const active = btn.dataset.zone === zone;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', String(active));
        });
        svg.classList.toggle('has-zone-filter', zone !== 'all');

        const matching = [];
        LGAS.forEach((l) => {
            const match = zone === 'all' || l.zone === zone;
            const g = groups.get(l.id);
            const label = labelEls.get(l.id);
            g.classList.toggle('is-zone-match', zone !== 'all' && match);
            g.classList.toggle('is-zone-dim', zone !== 'all' && !match);
            label.classList.toggle('is-zone-dim', zone !== 'all' && !match);
            if (match) matching.push(g.querySelector('.lga__shape'));
        });

        chips.querySelectorAll('[data-chip]').forEach((chip) => {
            const match = zone === 'all' || chip.dataset.chipZone === zone;
            chip.classList.toggle('is-hidden-chip', !match);
        });

        if (zone !== 'all' && matching.length) {
            gsap.fromTo(matching, { fill: 'rgba(251, 191, 36, 0.42)' }, {
                fill: 'rgba(245, 158, 11, 0.16)', duration: 0.85, stagger: 0.04, ease: 'power2.out', clearProps: 'fill',
            });
        }
        syncResetButton();
    }

    function renderDetail(lga) {
        const position = ORDER.indexOf(lga.id) + 1;
        indexEl.textContent = `${String(position).padStart(2, '0')} / ${ORDER.length}`;
        if (zoneEl) zoneEl.textContent = ZONE_LABELS[lga.zone] || 'Anambra';
        if (hqEl) hqEl.textContent = lga.hq || lga.name;

        if (greeting) {
            const isHome = lga.id === visitor.hometown;
            greeting.hidden = !isHome;
            if (isHome) gsap.fromTo(greeting, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out', delay: 0.2 });
        }

        titleSplit?.revert();
        nameEl.textContent = lga.name;
        titleSplit = SplitText.create(nameEl, { type: 'chars', mask: 'chars' });
        gsap.from(titleSplit.chars, { yPercent: 110, duration: 0.9, ease: 'expo.out', stagger: 0.025 });

        const population = findPopulation(lga.description);
        statEl.hidden = !population;
        if (population) {
            popNote.textContent = population.note;
            countUp(popEl, population.value, { delay: 0.2 });
        }

        bodyEl.innerHTML = formatDescription(lga.description);
        reader.reset();
        gsap.from(bodyEl.children, { autoAlpha: 0, y: 24, duration: 0.8, ease: 'expo.out', stagger: 0.05, delay: 0.15 });
    }

    function select(id, { fromTour = false } = {}) {
        const lga = lgaById[id];
        if (!lga) return;
        dismissHint();
        if (!fromTour && narrator.owner === 'lga') narrator.stop();

        const previous = selected;
        selected = id;
        svg.classList.add('has-selection');
        overlaySvg.classList.add('has-selection');
        layout.classList.add('has-selection');
        syncResetButton();

        if (previous && previous !== id) {
            groups.get(previous).classList.remove('is-selected');
            labelEls.get(previous).classList.remove('is-selected');
            gsap.to([groups.get(previous), labelEls.get(previous)], { y: 0, duration: 0.6, ease: 'expo.out' });
        }

        const g = groups.get(id);
        const lbl = labelEls.get(id);
        shapes.appendChild(g); // paint on top
        labels.appendChild(lbl); // keep selected label on top
        g.classList.add('is-selected');
        lbl.classList.add('is-selected');
        gsap.fromTo([g, lbl], { y: 0 }, { y: -16, duration: 0.9, ease: 'elastic.out(1, 0.6)' });
        lightWave(lga);
        drawCapitalArc(lga);
        narrator.prefetch(lgaSpeech(lga));

        // Tactile sound + WebGL/particle spark at region's screen position
        sound.selectLga(ORDER.indexOf(id));
        const gRect = g.getBoundingClientRect();
        if (gRect.width > 0) {
            const cx = gRect.left + gRect.width / 2;
            const cy = gRect.top + gRect.height / 2;
            lighting.ripple(cx, cy, 1.35);
        }

        // Camera: lean & gently zoom towards the chosen region.
        const [lx, ly] = lga.label;
        const nx = (lx / 1344) - 0.5;
        const ny = (ly / 1359) - 0.5;
        gsap.to(tilt, {
            rotateY: nx * 11,
            rotateX: -ny * 9,
            scale: 1.09,
            xPercent: Math.max(-7, Math.min(7, -nx * 14)),
            yPercent: Math.max(-7, Math.min(7, -ny * 14)),
            duration: 1.3,
            ease: 'expo.out',
        });

        // Pin drops in above the label.
        gsap.killTweensOf([pin, ...pinRings]);
        pinAnchor.setAttribute('transform', `translate(${lx} ${ly - 62})`);
        gsap.timeline()
            .fromTo(pin, { opacity: 0, y: -60 }, { opacity: 1, y: 0, duration: 0.7, ease: 'bounce.out' })
            .add(() => {
                pinRings.forEach((ring, i) => gsap.fromTo(ring, { attr: { r: 10 }, opacity: 0.9 }, {
                    attr: { r: 58 }, opacity: 0, duration: 2.1, ease: 'expo.out', repeat: 2, delay: i * 0.7,
                }));
            });

        // Panel
        if (detailView.hidden) {
            closePicker({ silent: true });
            gsap.timeline()
                .to([defaultView, pickerView].filter((v) => v && !v.hidden), { autoAlpha: 0, y: -20, duration: 0.35, ease: 'power2.in' })
                .add(() => {
                    defaultView.hidden = true;
                    if (pickerView) pickerView.hidden = true;
                    detailView.hidden = false;
                    renderDetail(lga);
                })
                .fromTo(detailView, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out' });
        } else {
            gsap.timeline()
                .to(bodyEl, { autoAlpha: 0, y: -16, filter: 'blur(6px)', duration: 0.3, ease: 'power2.in' })
                .add(() => renderDetail(lga))
                .to(bodyEl, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.6, ease: 'expo.out', clearProps: 'filter' });
        }
    }

    function deselect() {
        if (!selected) return;
        groups.get(selected).classList.remove('is-selected');
        labelEls.get(selected).classList.remove('is-selected');
        gsap.to([groups.get(selected), labelEls.get(selected)], { y: 0, duration: 0.6, ease: 'expo.out' });
        selected = null;
        svg.classList.remove('has-selection');
        overlaySvg.classList.remove('has-selection');
        layout.classList.remove('has-selection');
        arcAnim?.kill();
        gsap.to([arcPath, arcOrb], { opacity: 0, duration: 0.3 });
        gsap.killTweensOf(pinRings);
        gsap.to(pin, { opacity: 0, duration: 0.3 });
        gsap.to(tilt, { rotateX: 0, rotateY: 0, scale: 1, xPercent: 0, yPercent: 0, duration: 1.2, ease: 'expo.out' });
        syncResetButton();

        gsap.timeline()
            .to(detailView, { autoAlpha: 0, y: 20, duration: 0.3, ease: 'power2.in' })
            .add(() => {
                detailView.hidden = true;
                defaultView.hidden = false;
                syncHomeBadge();
            })
            .fromTo(defaultView, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'expo.out' })
            .from(chips.children, { autoAlpha: 0, y: 12, stagger: 0.015, duration: 0.5, ease: 'expo.out' }, '<0.1');
    }

    /* ---------- "Where are you from?" ---------- */
    let picking = false;

    function placeHomeMarker(animate = true) {
        const lga = lgaById[visitor.hometown];
        if (!lga) {
            gsap.to(homeMarker, { opacity: 0, duration: 0.3 });
            return;
        }
        const [lx, ly] = lga.label;
        const offset = SMALL_LABELS.has(lga.id) ? 30 : 40;
        homeAnchor.setAttribute('transform', `translate(${lx} ${ly + offset + (lga.name.includes(' ') ? 14 : 0)})`);
        overlaySvg.appendChild(homeAnchor);
        if (animate && !reducedMotion) {
            gsap.fromTo(homeMarker, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.9, ease: 'back.out(2)' });
        } else {
            gsap.set(homeMarker, { opacity: 1 });
        }
    }

    function syncHomeBadge() {
        const lga = lgaById[visitor.hometown];
        if (homeCta) homeCta.hidden = !!lga;
        if (homeBadge) homeBadge.hidden = !lga;
        if (lga && homeName) homeName.textContent = lga.name;
    }

    function openPicker() {
        if (!pickerView || picking) return;
        picking = true;
        sound.tick();
        dismissHint();
        layout.classList.add('is-picking');
        const from = [defaultView, detailView].filter((v) => !v.hidden);
        gsap.timeline()
            .to(from, { autoAlpha: 0, y: -20, duration: 0.3, ease: 'power2.in' })
            .add(() => {
                from.forEach((v) => { v.hidden = true; });
                pickerView.hidden = false;
            })
            .fromTo(pickerView, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'expo.out' })
            .from(pickerChips.children, { autoAlpha: 0, y: 12, stagger: 0.015, duration: 0.5, ease: 'expo.out' }, '<0.1');
        // Invite a touch: every region glows briefly, in a wave from the capital.
        lightWave(lgaById[CAPITAL]);
    }

    function closePicker({ silent = false } = {}) {
        if (!picking) return;
        picking = false;
        layout.classList.remove('is-picking');
        if (silent) return;
        gsap.timeline()
            .to(pickerView, { autoAlpha: 0, y: 20, duration: 0.3, ease: 'power2.in' })
            .add(() => {
                pickerView.hidden = true;
                (selected ? detailView : defaultView).hidden = false;
                syncHomeBadge();
            })
            .fromTo(selected ? detailView : defaultView, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'expo.out' });
    }

    function chooseHome(id) {
        const lga = lgaById[id];
        if (!lga) return;
        setHometown(id);
        sound.portal?.();
        placeHomeMarker();
        syncHomeBadge();
        if (selected === id) renderDetail(lga);
        else select(id);
        // A short spoken welcome (never over the guided tour).
        if (narrator.owner !== 'tour') {
            narrator.speak(homeWelcome(lga.name), { owner: 'lga', mode: 'Welcome', step: lga.name });
        }
    }

    const step = (dir) => {
        const pool = activeZone === 'all' ? ORDER : ORDER.filter((id) => lgaById[id].zone === activeZone);
        const i = pool.indexOf(selected);
        select(pool[(i + dir + pool.length) % pool.length]);
    };

    /* ---------- events ---------- */
    const onClick = (e) => {
        if (e.target.closest('[data-hometown-open]')) {
            openPicker();
            return;
        }
        if (e.target.closest('[data-hometown-cancel]')) {
            sound.tick();
            closePicker();
            return;
        }
        if (e.target.closest('[data-hometown-visit]')) {
            select(visitor.hometown);
            return;
        }
        const homeChip = e.target.closest('[data-home-chip]');
        if (homeChip) {
            chooseHome(homeChip.dataset.homeChip);
            return;
        }
        const g = e.target.closest('[data-lga]');
        if (g) {
            if (picking) chooseHome(g.dataset.lga);
            else select(g.dataset.lga);
        }
        const chip = e.target.closest('[data-chip]');
        if (chip) select(chip.dataset.chip);
        const zBtn = e.target.closest('[data-zone]');
        if (zBtn) {
            sound.tick();
            applyZoneFilter(zBtn.dataset.zone);
        }
        if (e.target.closest('[data-map-reset]')) {
            sound.tick();
            applyZoneFilter('all');
            deselect();
        }
    };
    const onKey = (e) => {
        const g = e.target.closest?.('[data-lga]');
        if (g && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            select(g.dataset.lga);
        }
    };
    const onOver = (e) => {
        const g = e.target.closest('[data-lga]');
        if (g && e.pointerType === 'mouse') dismissHint();
    };
    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKey);
    svg.addEventListener('pointerover', onOver);
    panel.querySelector('[data-lga-close]').addEventListener('click', deselect);
    panel.querySelector('[data-lga-prev]').addEventListener('click', () => step(-1));
    panel.querySelector('[data-lga-next]').addEventListener('click', () => step(1));

    listenBtn.addEventListener('click', () => {
        if (!selected) return;
        if (narrator.owner === 'lga') {
            narrator.stop();
            return;
        }
        const lga = lgaById[selected];
        narrator.speak(lgaSpeech(lga), { owner: 'lga', mode: 'Listening', step: lga.name });
    });
    const offNarrator = narrator.on((event) => {
        if (event === 'start' || event === 'end' || event === 'state') {
            listenBtn.classList.toggle('is-speaking', narrator.owner === 'lga');
        }
    });

    // A returning visitor (same session) still sees their home marked.
    syncHomeBadge();
    if (visitor.hometown) placeHomeMarker(false);

    return {
        api: {
            select: (id) => select(id, { fromTour: true }),
            deselect,
            get: (id) => lgaById[id],
            hometown: () => visitor.hometown,
        },
        destroy() {
            reader();
            shimmer.kill();
            arcAnim?.kill();
            gsap.killTweensOf(pinRings);
            offNarrator();
            stage.removeEventListener('pointermove', onMove);
            if (narrator.owner === 'lga') narrator.stop();
        },
    };
}
