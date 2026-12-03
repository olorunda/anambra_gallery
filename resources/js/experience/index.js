import { gsap, ScrollTrigger } from './gsap.js';
import { transitions } from './transitions.js';
import { revealPage } from './motion.js';
import { lighting, startLighting } from './lighting.js';
import { sound } from './sound.js';
import { narrator } from './narrator.js';
import { tour, warmLines } from './tour.js';
import { attract } from './attract.js';
import { setPage } from './state.js';
import { mountHome, homeWelcome } from './pages/home.js';
import { LGAS } from './data/lgas.js';
import { mountAbout } from './pages/about.js';
import { mountCollection } from './pages/collection.js';
import { mountStory } from './pages/story.js';
import { mountLeader } from './pages/leader.js';
import { mountChamber } from './pages/chamber.js';

const settings = window.__EXPERIENCE__ || {};

const PAGES = {
    home: mountHome,
    about: mountAbout,
    culture: mountCollection,
    achievements: mountCollection,
    members: mountChamber,
    story: mountStory,
    executive: mountLeader,
    member: mountLeader,
};

let current = null;

function dockKeyFor(pageName, root) {
    if (pageName === 'executive' || pageName === 'members' || pageName === 'member') return 'executive';
    if (pageName === 'story') {
        const crumb = (root?.dataset.crumb || '').toLowerCase();
        return crumb.includes('achievement') ? 'achievements' : 'culture';
    }
    if (pageName === 'about' || pageName === 'achievements' || pageName === 'culture' || pageName === 'home') {
        return pageName;
    }
    return 'home';
}

/* --------------------------------------------------------------------------
   Floating Exhibition Dock
   -------------------------------------------------------------------------- */
const dock = {
    el: null,
    pill: null,
    items: [],
    activeKey: null,

    install() {
        this.el = document.querySelector('[data-dock]');
        if (!this.el) return;
        this.pill = this.el.querySelector('[data-dock-pill]');
        this.items = Array.from(this.el.querySelectorAll('[data-dock-item]'));

        // General Back: retraces the visitor's path, else climbs to the parent hall.
        this.back = this.el.querySelector('[data-nav-back]');
        const syncBack = () => {
            if (this.back) this.back.disabled = !transitions.canGoBack();
        };
        this.back?.addEventListener('click', () => {
            sound.tick?.();
            transitions.back();
        });
        transitions.onTrail(syncBack);
        document.addEventListener('livewire:navigated', syncBack);
        syncBack();

        window.addEventListener('resize', () => this.movePill(false));
        narrator.on((event, state) => {
            if (event === 'state') {
                const hide = state !== 'hidden';
                gsap.to(this.el, {
                    yPercent: hide ? 170 : 0,
                    autoAlpha: hide ? 0 : 1,
                    duration: hide ? 0.45 : 0.7,
                    ease: hide ? 'power3.in' : 'expo.out',
                    overwrite: true,
                });
                if (!hide) requestAnimationFrame(() => this.movePill(false));
            }
        });
    },

    setActive(key, animate = true) {
        if (!this.el) return;
        this.activeKey = key;
        this.items.forEach((item) => {
            const active = item.dataset.dockItem === key;
            item.classList.toggle('is-active', active);
            item.setAttribute('aria-current', active ? 'page' : 'false');
        });
        this.movePill(animate);
    },

    movePill(animate = true) {
        if (!this.pill || !this.el) return;
        const active = this.items.find((item) => item.dataset.dockItem === this.activeKey);
        if (!active) return;
        const track = active.parentElement.getBoundingClientRect();
        const rect = active.getBoundingClientRect();
        if (!rect.width) return;
        gsap.to(this.pill, {
            x: rect.left - track.left - 6,
            width: rect.width,
            duration: animate ? 0.65 : 0,
            ease: 'expo.out',
        });
    },
};

/* --------------------------------------------------------------------------
   Scroll reading progress hairline
   -------------------------------------------------------------------------- */
function installScrollProgress() {
    const bar = document.querySelector('[data-scroll-progress] span');
    if (!bar) return;

    const update = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 12 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        bar.style.transform = `scaleX(${ratio})`;
    };

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    document.addEventListener('livewire:navigated', () => requestAnimationFrame(update));
    update();
}

/* --------------------------------------------------------------------------
   Page lifecycle (wire:navigate swaps the page; the chrome is @persist-ed)
   -------------------------------------------------------------------------- */
function mountPage() {
    const root = document.querySelector('[data-page]');
    if (!root || current?.root === root) return;
    unmountPage();

    let instance = {};
    const ctx = gsap.context(() => {
        revealPage(root, { delay: transitions.covered ? 0.45 : 0.15 });
        try {
            instance = PAGES[root.dataset.page]?.(root) || {};
        } catch (error) {
            console.error('[experience] page failed to mount', error);
        }
    }, root);

    current = { root, ctx, instance };
    setCrumb(root.dataset.crumb || '');
    setPage(root.dataset.page, root, instance.api);
    lighting.setMood(root.dataset.page);
    dock.setActive(dockKeyFor(root.dataset.page, root));
    transitions.reveal();
    requestAnimationFrame(() => ScrollTrigger.refresh());
    prefetchPage(root);
}

function unmountPage() {
    if (!current) return;
    try {
        current.instance.destroy?.();
    } catch (error) {
        console.error(error);
    }
    current.ctx.revert();
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    current = null;
}

function remountPage() {
    unmountPage();
    mountPage();
}

/* --------------------------------------------------------------------------
   Chrome
   -------------------------------------------------------------------------- */
let crumbText = null;
function setCrumb(text) {
    const crumb = document.querySelector('[data-crumb]');
    if (!crumb || text === crumbText) return;
    crumbText = text;
    gsap.timeline()
        .to(crumb, { autoAlpha: 0, y: -10, duration: 0.25, ease: 'power2.in' })
        .add(() => { crumb.textContent = text; })
        .fromTo(crumb, { y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out' });
}

function installListen() {
    const sync = () => document.querySelectorAll('[data-listen]').forEach((btn) => btn.classList.toggle('is-speaking', narrator.owner === 'listen'));
    narrator.on(sync);

    document.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-listen]');
        if (!btn) return;
        if (narrator.owner === 'listen') {
            narrator.stop();
            return;
        }
        const root = btn.closest('[data-page]');
        const { title, text } = listenText(root);
        tour.stop();
        narrator.speak(text, { owner: 'listen', mode: 'Listening', step: title });
    });
}

/** What "Listen" reads on a page: shared with prefetching so the audio matches exactly. */
function listenText(root) {
    const title = root?.querySelector('[data-listen-title]')?.textContent.trim() || '';
    const body = root?.querySelector('[data-listen-body]')?.innerText.trim() || '';
    return { title, text: title || body ? `${title}. ${body}` : '' };
}

/** Prepare the page's story audio as soon as the page has revealed (so Listen is instant). */
let pagePrefetch = null;
function prefetchPage(root) {
    pagePrefetch?.kill();
    pagePrefetch = gsap.delayedCall(1.6, () => {
        const { text } = listenText(root);
        if (text) narrator.prefetch(text);
    });
}

function installGlobalFeedback() {
    document.addEventListener('pointerdown', (e) => {
        narrator.unlock();
        if (!attract.isOpen) {
            lighting.ripple(e.clientX, e.clientY, 0.9);
        }
    }, { passive: true });

    document.addEventListener('click', (e) => {
        if (e.target.closest('a[data-nav], .exp-cta, .exp-pill, .exp-roundbtn, .exp-chipbtn, .exp-filters__btn, .exp-view-btn, .zone-pill')) {
            sound.tap();
        }
    });
}

function installKioskGuards() {
    if (!settings.kiosk) return;
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('dragstart', (e) => e.preventDefault());
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    window.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
}

/* --------------------------------------------------------------------------
   Boot
   -------------------------------------------------------------------------- */
function boot() {
    transitions.install();
    narrator.mount();
    sound.mount();
    tour.mount();
    attract.mount();
    attract.onClose(remountPage);
    dock.install();
    installScrollProgress();
    startLighting();
    lighting.setAudioGetter(() => narrator.level);
    installListen();
    installGlobalFeedback();
    installKioskGuards();

    document.addEventListener('livewire:navigating', unmountPage);
    document.addEventListener('livewire:navigated', mountPage);

    gsap.from('[data-topbar] > *', { autoAlpha: 0, y: -24, duration: 1.2, ease: 'expo.out', stagger: 0.1, delay: 0.2 });
    gsap.from('[data-dock]', { autoAlpha: 0, y: 40, duration: 1.1, ease: 'expo.out', delay: 0.35 });

    mountPage();

    // Handy for on-site checks from the browser console: __experience.tour.start()
    window.__experience = { narrator, tour, attract, transitions, lighting, sound };

    // Greet visitors on start-up at the map; a reload elsewhere stays on that page
    // (the welcome screen still returns after the kiosk is left alone).
    if (settings.kiosk && current?.root?.dataset.page === 'home') attract.open();

    // Load the Kokoro voice straight away, then prepare the lines every visitor hears
    // (the tour and the hometown welcomes) so the narrator always answers instantly.
    // Generated audio is kept on disk, so after the first run this is just a cache read.
    narrator.whenReady().then(() => {
        prefetchPage(current?.root);
        [...warmLines(), ...LGAS.map((l) => homeWelcome(l.name))].forEach((line) => narrator.prefetch(line, { pieces: Infinity }));
    }).catch(() => {});
}

boot();
