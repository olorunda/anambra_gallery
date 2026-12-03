import { gsap } from './gsap.js';
import { narrator } from './narrator.js';
import { transitions } from './transitions.js';
import { page, sleep, visitor, waitForPage } from './state.js';

const routes = window.__EXPERIENCE__?.routes || {};

class TourCancelled extends Error {}

const firstSentences = (text, count = 2) => {
    const sentences = String(text || '').replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+/g) || [];
    return sentences.slice(0, count).join(' ').trim();
};

const listToSpeech = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/**
 * Lines spoken over the map. Each one is drawn from that area's own description.
 * Edit freely: [lga id, narration].
 */
const MAP_HIGHLIGHTS = [
    ['awka-south', "We begin in Awka South. Its nine towns include Awka, the seat of government, and Amawbia, home of the Governor's Lodge."],
    ['onisha-north', 'To the west lies Onitsha North, a centre of trade on the River Niger, and home to the famous Onitsha Main Market.'],
    ['oyi', 'Oyi is home to the well-known Ogbunike Caves, and to vibrant festivals such as Ofala.'],
    ['aniocha', 'In Aniocha lies Nri, historically regarded as the cradle of Igbo civilisation.'],
    ['nnewi-north', 'And in the south, Nnewi is a heavily industrialised centre, alive with manufacturing and the trade of the Nkwo Nnewi main market.'],
];

/** Fixed narration (edit freely). */
const LINES = {
    welcome: (from) => `Welcome to Anambra, the Light of the Nation${from ? `, and a special welcome to our visitor from ${from}` : ''}. I'll be your guide for the next few minutes. You can pause, skip or stop me at any time using the controls below.`,
    mapIntro: 'This is Anambra State. Its twenty-one local government areas stretch from the River Niger in the west to Orumba in the east. Let me show you a few of them.',
    mapOutro: 'Touch any region on the map, at any time, to read its full story.',
    about: "Beyond the map, Anambra's story unfolds along three paths: the leaders of its Executive Council, the achievements reshaping the state, and its rich history and culture. Let's take each in turn.",
    membersHint: 'Touch any seat to call that member to the lectern, then choose View profile to read their story.',
    achievementsHint: 'Every card opens a full story, with photographs you can browse and expand.',
    culture: 'Finally, history and culture. Artefacts, festivals, sights and sounds, and the people of Anambra.',
    cultureOutro: 'Together they celebrate the heritage that makes Anambra unique. Touch any image to step inside its story.',
    farewell: 'That brings our tour to an end. Thank you for visiting. Touch any part of the map to keep exploring. Anambra welcomes you.',
};

/** Every fixed line the tour speaks: generated in the background at start-up so the tour starts instantly. */
export const warmLines = () => [
    LINES.welcome(),
    LINES.mapIntro,
    ...MAP_HIGHLIGHTS.map(([, line]) => line),
    LINES.mapOutro,
    LINES.about,
    LINES.membersHint,
    LINES.achievementsHint,
    LINES.culture,
    LINES.cultureOutro,
    LINES.farewell,
];

/**
 * The tour. Each stop names the page it needs and what to do there.
 * `t` gives: say(text), focus(selector), unfocus(), drift(seconds), api (the page's API), root.
 */
const STOPS = [
    {
        page: 'home',
        title: 'Welcome',
        async run(t) {
            const home = t.api?.get?.(visitor.hometown);
            await t.say(LINES.welcome(home?.name));
        },
    },
    {
        page: 'home',
        title: 'The map',
        async run(t) {
            await t.focus('[data-map-stage]');
            await t.say(LINES.mapIntro);
            t.unfocus();
            for (const [id, line] of MAP_HIGHLIGHTS) {
                t.api?.select(id);
                await sleep(700);
                await t.say(line);
            }
            const home = t.api?.get?.(visitor.hometown);
            if (home) {
                t.api.select(home.id);
                await sleep(700);
                await t.say(MAP_HIGHLIGHTS.some(([id]) => id === home.id)
                    ? `And ${home.name}, as you know, is your home. Welcome back.`
                    : `And here is ${home.name}: your home. Welcome back.`);
            }
            await t.say(LINES.mapOutro);
            t.api?.deselect();
        },
    },
    {
        page: 'about',
        title: 'About Anambra',
        async run(t) {
            await t.focus('[data-vista]');
            const cycle = [0, 1, 2].map((i) => gsap.delayedCall(1.5 + i * 3.4, () => t.api?.activate(i)));
            await t.say(LINES.about);
            cycle.forEach((c) => c.kill());
            t.unfocus();
        },
    },
    {
        page: 'executive',
        title: 'Executive Council',
        async run(t) {
            const name = t.root.querySelector('[data-listen-title]')?.textContent.trim();
            const position = t.root.querySelector('.exp-eyebrow')?.textContent.split('·').pop().trim() || 'Governor';
            const bio = firstSentences(t.root.querySelector('[data-listen-body]')?.textContent, 2);
            await t.focus('[data-portrait]');
            await t.say(name && name !== 'Executive Council'
                ? `Leading the state is ${name}, ${position} of Anambra State. ${bio}`
                : 'The Executive Council leads the government of Anambra State.');
            t.unfocus();
        },
    },
    {
        page: 'members',
        title: 'The Council',
        async run(t) {
            const count = t.api?.count?.() || 0;
            await t.focus('[data-chamber-stage]');
            const stopRollCall = count ? t.api.rollCall(2.6) : null;
            await t.say(count
                ? `Working alongside the Governor are the ${count} members of the State Executive Council, seated here as they meet in chamber. Each is responsible for a key part of the state's work.`
                : "Working alongside the Governor are the members of the State Executive Council, each responsible for a key part of the state's work.");
            if (count) await t.say(LINES.membersHint);
            stopRollCall?.();
            t.api?.deselect?.();
            t.unfocus();
        },
    },
    {
        page: 'achievements',
        title: 'Achievements',
        async run(t) {
            const categories = t.api?.categories?.() || [];
            await t.focus('[data-filters]');
            await t.say(categories.length
                ? `The state's achievements span ${categories.length} areas: ${listToSpeech(categories.map((c) => c.replace('&', 'and')))}. Use these filters to explore by theme.`
                : "Here are some of the milestones in the state's progress.");
            t.unfocus();
            const drift = t.drift(22);
            await t.say(LINES.achievementsHint);
            drift.kill();
        },
    },
    {
        page: 'culture',
        title: 'History & Culture',
        async run(t) {
            await t.focus('[data-filters]');
            await t.say(LINES.culture);
            t.unfocus();
            const drift = t.drift(22);
            await t.say(LINES.cultureOutro);
            drift.kill();
        },
    },
    {
        page: 'home',
        title: 'Farewell',
        async run(t) {
            await t.say(LINES.farewell);
        },
    },
];

class Tour {
    constructor() {
        this.running = false;
        this.runId = 0;
        this.scrollTween = null;
    }

    mount() {
        this.spot = document.querySelector('[data-spotlight]');
        this.hole = this.spot?.querySelector('.exp-spotlight__hole');
        this.toggleBtn = document.querySelector('[data-tour-toggle]');
        this.toggleLabel = this.toggleBtn?.querySelector('[data-tour-label]');

        this.toggleBtn?.addEventListener('click', () => (this.running ? this.stop() : this.start()));
        document.addEventListener('click', (e) => {
            if (e.target.closest('[data-tour-start]')) this.start();
        });

        // A visitor taking over (navigating themselves, or closing the narrator) ends the tour.
        transitions.onUserNav(() => this.stop());
        narrator.on((event) => event === 'stopped-by-user' && this.stop());
        window.addEventListener('wheel', () => this.scrollTween?.kill(), { passive: true });
        window.addEventListener('touchstart', () => this.scrollTween?.kill(), { passive: true });
    }

    async start() {
        if (this.running) return;
        narrator.unlock();
        this.running = true;
        const id = ++this.runId;
        this.setButton(true);

        try {
            for (let i = 0; i < STOPS.length; i++) {
                const stop = STOPS[i];
                this.label = `Stop ${i + 1} of ${STOPS.length} · ${stop.title}`;
                await this.goTo(stop, id);
                await stop.run(this.helpers(id));
                this.check(id);
            }
        } catch (error) {
            if (!(error instanceof TourCancelled)) console.error('[tour]', error);
        } finally {
            if (this.runId === id) this.finish(true);
        }
    }

    stop() {
        if (!this.running) return;
        this.runId++;
        if (narrator.owner === 'tour') narrator.stop();
        this.finish(false);
    }

    finish(completed) {
        this.running = false;
        this.unfocus();
        this.scrollTween?.kill();
        this.setButton(false);
        if (completed) narrator.stop();
    }

    check(id) {
        if (id !== this.runId) throw new TourCancelled();
    }

    async goTo(stop, id) {
        this.check(id);
        if (page.name !== stop.page) {
            window.scrollTo({ top: 0 });
            transitions.go(routes[stop.page], { label: stop.title });
            await waitForPage(stop.page);
            this.check(id);
            await sleep(1300); // let the page's entrance play
        } else if (window.scrollY > 0) {
            gsap.to(window, { scrollTo: 0, duration: 1, ease: 'expo.inOut' });
            await sleep(900);
        }
        this.check(id);
    }

    helpers(id) {
        return {
            api: page.api,
            root: page.root,
            say: async (text) => {
                this.check(id);
                const result = await narrator.speak(text, { owner: 'tour', mode: 'Guided tour', step: this.label, keepOpen: true });
                if (result === 'cancelled') {
                    if (this.runId === id) this.stop();
                    throw new TourCancelled();
                }
                this.check(id);
            },
            focus: (selector) => this.focus(selector),
            unfocus: () => this.unfocus(),
            drift: (seconds) => {
                this.scrollTween?.kill();
                const max = document.documentElement.scrollHeight - window.innerHeight;
                this.scrollTween = gsap.to(window, { scrollTo: Math.max(0, max * 0.7), duration: seconds, ease: 'sine.inOut' });
                return this.scrollTween;
            },
        };
    }

    async focus(selector) {
        const target = page.root?.querySelector(selector);
        if (!target || !this.hole) return;

        const rect0 = target.getBoundingClientRect();
        if (rect0.top < 0 || rect0.top > window.innerHeight * 0.6) {
            await new Promise((resolve) => gsap.to(window, { scrollTo: { y: target, offsetY: 120 }, duration: 0.9, ease: 'expo.inOut', onComplete: resolve }));
        }

        const r = target.getBoundingClientRect();
        const pad = 16;
        const top = Math.max(8, r.top - pad);
        const left = Math.max(8, r.left - pad);
        const width = Math.min(window.innerWidth - 16, r.right + pad) - left;
        const height = Math.min(window.innerHeight - 16, r.bottom + pad) - top;

        const visible = Number(gsap.getProperty(this.spot, 'opacity')) > 0.5;
        gsap.to(this.hole, { top, left, width, height, duration: visible ? 0.9 : 0, ease: 'expo.inOut' });
        gsap.to(this.spot, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' });
    }

    unfocus() {
        if (this.spot) gsap.to(this.spot, { autoAlpha: 0, duration: 0.5, ease: 'power2.out' });
    }

    setButton(on) {
        this.toggleBtn?.classList.toggle('is-on', on);
        if (this.toggleLabel) this.toggleLabel.textContent = on ? 'End' : 'Tour';
    }
}

export const tour = new Tour();
