import { gsap } from './gsap.js';
import { chunkText, prepareForSpeech, quickStart } from './lexicon.js';
import workerPath from './tts.worker.js?worker&url';

const config = window.__EXPERIENCE__?.tts || {};
const MODEL = config.model || 'onnx-community/Kokoro-82M-v1.0-ONNX';
const VOICE = config.voice || 'af_heart';
const SPEED = Number(config.speed) || 1;
/**
 * The narrator only ever speaks with the Kokoro voice. If a visitor asks before the
 * model is ready, wait for it (with progress); if it still isn't up after this long,
 * show the captions silently rather than switch voices.
 */
const KOKORO_WAIT_MS = 90000;

/* --------------------------------------------------------------------------
   Audio cache: every line Kokoro has spoken is kept (memory + Cache Storage), so
   tour lines and stories that repeat for each visitor play instantly.
   -------------------------------------------------------------------------- */
const AUDIO_CACHE = 'narrator-audio-v1';
const MEMORY_LIMIT = 40;

/** Small, fast, non-cryptographic string hash (works on plain-http kiosks too). */
function hashKey(str) {
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
        const ch = str.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

const persistent = {
    store: null,
    open() {
        if (!('caches' in window)) return Promise.resolve(null);
        this.store ??= caches.open(AUDIO_CACHE).catch(() => null);
        return this.store;
    },
    url: (key) => `${window.location.origin}/__narrator-audio/${hashKey(key)}`,
    async get(key) {
        try {
            const cache = await this.open();
            const res = await cache?.match(this.url(key));
            if (!res) return null;
            const sampleRate = Number(res.headers.get('x-sample-rate')) || 24000;
            const pcm = new Int16Array(await res.arrayBuffer());
            const audio = new Float32Array(pcm.length);
            for (let i = 0; i < pcm.length; i++) audio[i] = pcm[i] / 32767;
            return { audio, sampleRate };
        } catch {
            return null;
        }
    },
    async put(key, { audio, sampleRate }) {
        try {
            const cache = await this.open();
            if (!cache) return;
            const pcm = new Int16Array(audio.length);
            for (let i = 0; i < audio.length; i++) pcm[i] = Math.max(-1, Math.min(1, audio[i])) * 32767;
            await cache.put(this.url(key), new Response(pcm.buffer, { headers: { 'content-type': 'application/octet-stream', 'x-sample-rate': String(sampleRate) } }));
        } catch {
            // Storage full or unavailable: speech still works, just not cached.
        }
    },
};

/* --------------------------------------------------------------------------
   Kokoro engine (runs in a Web Worker)
   -------------------------------------------------------------------------- */

/**
 * Browsers only start workers from the page's own origin. When the bundle is
 * served from elsewhere (Vite dev server, a CDN via ASSET_URL) we start a tiny
 * same-origin bootstrap that imports the real worker.
 */
function createWorker() {
    const url = new URL(workerPath, import.meta.url);
    if (url.origin === window.location.origin) {
        return new Worker(url, { type: 'module' });
    }
    const shim = new Blob([`import ${JSON.stringify(url.href)};`], { type: 'text/javascript' });
    return new Worker(URL.createObjectURL(shim), { type: 'module' });
}
class KokoroEngine {
    constructor() {
        this.worker = null;
        this.ready = false;
        this.failed = false;
        this.progress = 0;
        this.pending = new Map();
        this.seq = 0;
        this.readyPromise = null;
        this.onProgress = () => {};
    }

    load() {
        if (this.readyPromise) return this.readyPromise;

        this.readyPromise = new Promise((resolve, reject) => {
            try {
                this.worker = createWorker();
            } catch (error) {
                this.failed = true;
                reject(error);
                return;
            }

            const fail = (error) => {
                this.failed = true;
                this.pending.forEach((p) => p.reject(error));
                this.pending.clear();
                reject(error);
            };

            this.worker.onerror = (event) => fail(new Error(event.message || 'TTS worker crashed'));
            this.worker.onmessage = ({ data }) => {
                switch (data.type) {
                    case 'progress':
                        this.progress = data.progress;
                        this.onProgress(data.progress);
                        break;
                    case 'ready':
                        this.ready = true;
                        this.device = data.device;
                        resolve();
                        break;
                    case 'error':
                        fail(new Error(data.message));
                        break;
                    case 'audio':
                    case 'failed': {
                        const request = this.pending.get(data.id);
                        if (!request) break;
                        this.pending.delete(data.id);
                        if (data.type === 'audio') request.resolve({ audio: data.audio, sampleRate: data.sampleRate });
                        else request.reject(new Error(data.message));
                        break;
                    }
                }
            };

            this.worker.postMessage({ type: 'load', model: MODEL, voice: VOICE });
        });

        this.readyPromise.catch((error) => console.warn('[narrator] Kokoro unavailable: captions only.', error));
        return this.readyPromise;
    }

    /** Returns { id, promise }. 'high' = a visitor is waiting; 'low' = background preparation. */
    generate(text, priority = 'high') {
        const id = ++this.seq;
        const promise = new Promise((resolve, reject) => {
            this.pending.set(id, { resolve, reject });
            this.worker.postMessage({ type: 'generate', id, text, voice: VOICE, speed: SPEED, model: MODEL, priority });
        });
        return { id, promise };
    }

    promote(id) {
        this.worker?.postMessage({ type: 'promote', id });
    }
}

/* --------------------------------------------------------------------------
   Narrator
   -------------------------------------------------------------------------- */
class Narrator {
    constructor() {
        this.kokoro = new KokoroEngine();
        this.ctx = null;
        this.analyser = null;
        this.freq = null;
        this.level = 0;
        this.state = 'hidden';
        this.token = null;
        this.endCurrent = null;
        this.current = null;
        this.listeners = new Set();
        this.mounted = false;
        this.memory = new Map(); // cache key -> { promise, job }
    }

    /* ---------- lifecycle ---------- */

    mount() {
        if (this.mounted) return;
        this.el = document.querySelector('[data-narrator]');
        if (!this.el) return;
        this.mounted = true;

        this.caption = this.el.querySelector('[data-narrator-caption]');
        this.modeEl = this.el.querySelector('[data-narrator-mode]');
        this.stepEl = this.el.querySelector('[data-narrator-step]');
        this.bar = this.el.querySelector('[data-narrator-progress]');
        this.orb = this.el.querySelector('[data-narrator-orb]');
        this.orbCtx = this.orb.getContext('2d');

        this.el.querySelector('[data-narrator-toggle]').addEventListener('click', () => (this.state === 'paused' ? this.resume() : this.pause()));
        this.el.querySelector('[data-narrator-skip]').addEventListener('click', () => this.skip());
        this.el.querySelector('[data-narrator-stop]').addEventListener('click', () => {
            this.stop();
            this.emit('stopped-by-user');
        });

        this.kokoro.onProgress = (p) => {
            if (this.state === 'loading') this.setCaptionText(`Preparing the narrator's voice… ${Math.round(p * 100)}%`);
        };

        const loop = () => {
            this.drawOrb();
            this.updateWords();
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }

    /** Must run inside a user gesture at least once (browser autoplay rules). */
    unlock() {
        try {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                this.ctx = new AudioCtx();
                this.analyser = this.ctx.createAnalyser();
                this.analyser.fftSize = 128;
                this.analyser.smoothingTimeConstant = 0.8;
                this.analyser.connect(this.ctx.destination);
                this.freq = new Uint8Array(this.analyser.frequencyBinCount);
            }
            if (this.ctx.state === 'suspended' && this.state !== 'paused') this.ctx.resume();
        } catch {
            // Web Audio unavailable: captions still show.
        }
    }

    preload() {
        if (!window.Worker) return;
        this.kokoro.load().catch(() => {});
    }

    /** Starts loading the voice if needed; resolves once Kokoro can speak. */
    whenReady() {
        if (!window.Worker) return Promise.reject(new Error('Web Workers unavailable'));
        return this.kokoro.load();
    }

    /**
     * Prepare speech in the background so it starts instantly when asked for.
     * Only the opening pieces by default: the rest is generated while those play.
     */
    prefetch(input, { pieces = 2 } = {}) {
        if (!this.kokoro.ready) return;
        const text = Array.isArray(input) ? input.join(' ') : String(input || '');
        this.chunksFor(text).slice(0, pieces).forEach((c) => this.getAudio(c.spoken, 'low').catch(() => {}));
    }

    chunksFor(text) {
        return quickStart(chunkText(text)).map((display) => ({ display, spoken: prepareForSpeech(display) }));
    }

    /** Cached audio for a piece of speech: memory, then disk, then Kokoro. */
    getAudio(spoken, priority = 'high') {
        const key = `${MODEL}|${VOICE}|${SPEED}|${spoken}`;
        const hit = this.memory.get(key);
        if (hit) {
            // Refresh LRU position, and hurry it along if a visitor is now waiting.
            this.memory.delete(key);
            this.memory.set(key, hit);
            if (priority === 'high' && hit.job) this.kokoro.promote(hit.job.id);
            return hit.promise;
        }

        const entry = { job: null, promise: null };
        entry.promise = (async () => {
            const stored = await persistent.get(key);
            if (stored) return stored;
            entry.job = this.kokoro.generate(spoken, priority);
            const result = await entry.job.promise;
            entry.job = null;
            persistent.put(key, result);
            return result;
        })();
        entry.promise.catch(() => this.memory.delete(key));

        this.memory.set(key, entry);
        if (this.memory.size > MEMORY_LIMIT) this.memory.delete(this.memory.keys().next().value);
        return entry.promise;
    }

    on(fn) {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
    }

    emit(event, detail) {
        this.listeners.forEach((fn) => fn(event, detail));
    }

    get speaking() {
        return this.state === 'speaking' || this.state === 'loading' || this.state === 'paused';
    }

    /* ---------- public API ---------- */

    /**
     * Speak text (or an array of paragraphs). Resolves with 'done', 'skipped' or 'cancelled'.
     * opts: { mode: 'Guided tour' | 'Listening', step: '2 / 8', keepOpen: bool }
     */
    async speak(input, opts = {}) {
        this.mount();
        this.unlock();
        this.cancelCurrent();

        const text = Array.isArray(input) ? input.join(' ') : String(input || '');
        const chunks = this.chunksFor(text);
        if (!chunks.length) return 'done';

        const token = { cancelled: false, skipped: false };
        this.token = token;
        this.owner = opts.owner || null;
        this.chunkCount = chunks.length;
        this.show(opts);
        this.emit('start', opts);

        const audio = [];
        let useKokoro = false;
        const fetchAudio = (i) => {
            if (i >= chunks.length || !useKokoro) return null;
            if (!audio[i]) {
                audio[i] = this.getAudio(chunks[i].spoken, 'high');
                audio[i].catch(() => {});
            }
            return audio[i];
        };

        try {
            // Kokoro is preloaded at start-up; only a visitor who asks in the first
            // moments waits here (with a progress caption).
            if (!this.kokoro.ready && window.Worker && !this.kokoro.failed) await this.waitForVoice(token);
            // One voice per speech: never switch engines half-way through.
            useKokoro = this.kokoro.ready;

            for (let i = 0; i < chunks.length; i++) {
                if (token.cancelled || token.skipped) break;
                this.chunkIndex = i;
                fetchAudio(i);
                fetchAudio(i + 1);
                await this.playChunk(chunks[i], audio[i], token);
            }
        } finally {
            if (this.token === token) {
                this.token = null;
                this.current = null;
                this.owner = null;
                if (!opts.keepOpen || token.cancelled) this.hide();
                else this.setState('waiting');
            }
            this.emit('end', opts);
        }

        return token.cancelled ? 'cancelled' : token.skipped ? 'skipped' : 'done';
    }

    pause() {
        if (!this.token) return;
        this.setState('paused');
        if (this.current?.engine === 'kokoro') this.ctx?.suspend();
        if (this.current?.engine === 'silent') this.current.pausedAt = performance.now();
    }

    resume() {
        if (!this.token) return;
        this.setState(this.current ? 'speaking' : 'loading');
        if (this.current?.engine === 'kokoro') this.ctx?.resume();
        if (this.current?.engine === 'silent' && this.current.pausedAt) {
            this.current.start += performance.now() - this.current.pausedAt;
            this.current.pausedAt = null;
        }
    }

    /** End the current speech and let whoever is waiting move on. */
    skip() {
        if (!this.token) return;
        this.token.skipped = true;
        this.resumeEngines();
        this.endCurrent?.();
    }

    /** Stop everything and close the dock. */
    stop() {
        this.cancelCurrent();
        this.owner = null;
        this.hide();
    }

    /* ---------- internals ---------- */

    cancelCurrent() {
        if (this.token) {
            this.token.cancelled = true;
            this.resumeEngines();
            this.endCurrent?.();
        }
    }

    resumeEngines() {
        if (this.ctx?.state === 'suspended') this.ctx.resume();
    }

    async waitForVoice(token) {
        if (this.kokoro.ready || this.kokoro.failed || !window.Worker) return;

        this.setState('loading');
        this.setCaptionText(`Preparing the narrator's voice… ${Math.round(this.kokoro.progress * 100)}%`);
        this.kokoro.load().catch(() => {});

        let timer;
        let check;
        const timeout = new Promise((resolve) => { timer = setTimeout(resolve, KOKORO_WAIT_MS); });
        const cancelled = new Promise((resolve) => {
            check = setInterval(() => (token.cancelled || token.skipped) && resolve(), 150);
        });

        await Promise.race([this.kokoro.readyPromise.catch(() => {}), timeout, cancelled]);
        clearTimeout(timer);
        clearInterval(check);
    }

    async playChunk(chunk, audioPromise, token) {
        this.renderCaption(chunk.display);

        if (audioPromise) {
            try {
                if (this.state !== 'paused') this.setState('loading');
                const { audio, sampleRate } = await audioPromise;
                if (token.cancelled || token.skipped) return;
                await this.playBuffer(audio, sampleRate, token);
                return;
            } catch (error) {
                if (token.cancelled || token.skipped) return;
                console.warn('[narrator] Kokoro generation failed, falling back.', error);
            }
        }

        await this.playSilent(chunk.display, token);
    }

    playBuffer(samples, sampleRate, token) {
        return new Promise((resolve) => {
            if (!this.ctx) {
                resolve();
                return;
            }
            const buffer = this.ctx.createBuffer(1, samples.length, sampleRate);
            buffer.copyToChannel(samples, 0);
            const source = this.ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(this.analyser);

            const finish = () => {
                source.onended = null;
                try { source.stop(); } catch { /* already stopped */ }
                source.disconnect();
                this.endCurrent = null;
                resolve();
            };
            source.onended = finish;
            this.endCurrent = finish;

            this.current = { engine: 'kokoro', start: this.ctx.currentTime, duration: buffer.duration };
            if (this.state === 'paused') this.ctx.suspend();
            else this.setState('speaking');
            if (token.cancelled) finish();
            else source.start();
        });
    }

    playSilent(text, token) {
        // No audio available at all: still show the captions at reading pace.
        return new Promise((resolve) => {
            const duration = Math.max(2, text.split(/\s+/).length / 2.8);
            this.current = { engine: 'silent', start: performance.now(), duration };
            const tick = () => {
                if (token.cancelled || token.skipped) return resolve();
                if (this.state !== 'paused' && performance.now() - this.current.start > duration * 1000) return resolve();
                setTimeout(tick, 100);
            };
            this.endCurrent = resolve;
            if (this.state !== 'paused') this.setState('speaking');
            tick();
        });
    }

    /* ---------- UI ---------- */

    setState(state) {
        this.state = state;
        if (this.el) this.el.dataset.state = state;
        this.emit('state', state);
    }

    show({ mode = 'Narrator', step = '' } = {}) {
        if (!this.el) return;
        this.modeEl.textContent = mode;
        this.stepEl.textContent = step;
        if (this.state === 'hidden') {
            gsap.fromTo(this.el, { yPercent: 160, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out' });
        }
        this.setState('loading');
    }

    hide() {
        if (!this.el || this.state === 'hidden') return;
        this.setState('hidden');
        gsap.to(this.el, { yPercent: 160, autoAlpha: 0, duration: 0.6, ease: 'expo.in' });
        this.bar.style.width = '0%';
    }

    setCaptionText(text) {
        if (!this.caption) return;
        this.caption.textContent = text;
        this.words = null;
    }

    renderCaption(text) {
        if (!this.caption) return;
        const words = text.split(/\s+/);
        this.caption.innerHTML = words.map((w) => `<span class="w">${w.replace(/</g, '&lt;')}</span>`).join(' ');
        this.words = Array.from(this.caption.querySelectorAll('.w'));
        // Weight by length so long words take longer, like real speech.
        let total = 0;
        this.wordStops = words.map((w) => (total += w.length + 1));
        this.wordTotal = total;
        this.lastWord = -1;
        gsap.fromTo(this.caption, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' });
    }

    chunkProgress() {
        const c = this.current;
        if (!c) return 0;
        if (c.engine === 'kokoro') return Math.min(1, (this.ctx.currentTime - c.start) / c.duration);
        if (c.engine === 'silent') return Math.min(1, ((c.pausedAt || performance.now()) - c.start) / (c.duration * 1000));
        return 0;
    }

    updateWords() {
        if (!this.token || !this.current) return;
        const p = this.chunkProgress();
        if (this.bar && this.chunkCount) this.bar.style.width = `${((this.chunkIndex + p) / this.chunkCount) * 100}%`;
        if (!this.words?.length) return;

        const target = p * this.wordTotal;
        let index = this.wordStops.findIndex((stop) => stop >= target);
        if (index < 0) index = this.words.length - 1;
        if (index === this.lastWord) return;
        this.lastWord = index;
        this.words.forEach((w, i) => {
            w.classList.toggle('is-said', i <= index);
            w.classList.toggle('is-now', i === index);
        });
    }

    drawOrb() {
        if (!this.orbCtx || this.state === 'hidden') return;

        const canvas = this.orb;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const size = canvas.clientWidth * dpr;
        if (canvas.width !== size) {
            canvas.width = size;
            canvas.height = size;
        }
        const g = this.orbCtx;
        const c = size / 2;
        const t = performance.now() / 1000;

        // Audio level
        let target = 0;
        if (this.state === 'speaking') {
            if (this.current?.engine === 'kokoro' && this.analyser) {
                this.analyser.getByteFrequencyData(this.freq);
                let sum = 0;
                for (let i = 0; i < this.freq.length; i++) sum += this.freq[i];
                target = Math.min(1, (sum / this.freq.length / 255) * 2.4);
            } else {
                target = 0.35 + 0.25 * Math.sin(t * 9) * Math.sin(t * 3.3);
            }
        }
        this.level += (target - this.level) * 0.22;
        const lv = this.level;

        g.clearRect(0, 0, size, size);

        // Halo
        const halo = g.createRadialGradient(c, c, size * 0.1, c, c, size * 0.5);
        halo.addColorStop(0, `rgba(251,191,36,${0.35 + lv * 0.4})`);
        halo.addColorStop(1, 'rgba(245,158,11,0)');
        g.fillStyle = halo;
        g.fillRect(0, 0, size, size);

        // Waveform ring
        const base = size * (0.27 + lv * 0.05);
        g.beginPath();
        const points = 72;
        for (let i = 0; i <= points; i++) {
            const a = (i / points) * Math.PI * 2;
            const bin = this.freq ? this.freq[i % this.freq.length] / 255 : 0;
            const wobble = Math.sin(a * 5 + t * 2.4) * 0.02 + Math.sin(a * 3 - t * 1.7) * 0.015;
            const r = base * (1 + wobble + (this.state === 'speaking' ? bin * 0.28 * lv : 0));
            const x = c + Math.cos(a) * r;
            const y = c + Math.sin(a) * r;
            i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        const core = g.createRadialGradient(c - base * 0.35, c - base * 0.4, base * 0.1, c, c, base * 1.1);
        core.addColorStop(0, '#fef3c7');
        core.addColorStop(0.45, '#fbbf24');
        core.addColorStop(1, '#b45309');
        g.fillStyle = core;
        g.fill();

        // Orbiting arcs
        g.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
            const r = size * (0.36 + k * 0.045);
            const start = t * (0.8 + k * 0.5) * (k % 2 ? -1 : 1) + k;
            g.beginPath();
            g.arc(c, c, r, start, start + Math.PI * (0.35 + lv * 0.5));
            g.strokeStyle = `rgba(253,230,138,${0.25 + lv * 0.5 - k * 0.06})`;
            g.lineWidth = dpr * (1.6 - k * 0.3);
            g.stroke();
        }

        // Loading progress arc
        if (this.state === 'loading') {
            const p = this.kokoro.ready ? (t % 1) : Math.max(0.04, this.kokoro.progress);
            g.beginPath();
            g.arc(c, c, size * 0.47, -Math.PI / 2 + (this.kokoro.ready ? t * 4 : 0), -Math.PI / 2 + (this.kokoro.ready ? t * 4 + 1.4 : p * Math.PI * 2));
            g.strokeStyle = '#fbbf24';
            g.lineWidth = dpr * 2.5;
            g.stroke();
        }
    }
}

export const narrator = new Narrator();
