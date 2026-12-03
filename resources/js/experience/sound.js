import { narrator } from './narrator.js';

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const STORAGE_KEY = 'anambra.sound.enabled';

class SoundEngine {
    constructor() {
        this.ctx = null;
        this.master = null;
        this.enabled = this.readInitialState();
        this.toggleBtn = null;
    }

    readInitialState() {
        try {
            const saved = window.sessionStorage?.getItem(STORAGE_KEY);
            return saved === null ? true : saved === '1';
        } catch {
            return true;
        }
    }

    mount() {
        this.toggleBtn = document.querySelector('[data-sound-toggle]');
        this.syncButton();
        this.toggleBtn?.addEventListener('click', () => {
            this.toggle();
            if (this.enabled) this.tick();
        });

        narrator.on(() => this.updateDucking());
    }

    syncButton() {
        if (!this.toggleBtn) return;
        this.toggleBtn.classList.toggle('is-muted', !this.enabled);
        this.toggleBtn.setAttribute('aria-pressed', String(this.enabled));
        this.toggleBtn.setAttribute('aria-label', this.enabled ? 'Mute exhibition soundscape' : 'Enable exhibition soundscape');
    }

    toggle() {
        this.enabled = !this.enabled;
        try {
            window.sessionStorage?.setItem(STORAGE_KEY, this.enabled ? '1' : '0');
        } catch {
            // ignore storage errors
        }
        this.syncButton();
        this.updateDucking();
    }

    ensureContext() {
        if (!this.enabled) return null;
        try {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return null;
                this.ctx = new AudioCtx();
                this.master = this.ctx.createGain();
                this.master.gain.value = narrator.speaking ? 0.14 : 0.4;
                this.master.connect(this.ctx.destination);
            }
            if (this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        } catch {
            return null;
        }
    }

    updateDucking() {
        if (!this.ctx || !this.master) return;
        const target = !this.enabled ? 0 : narrator.speaking ? 0.14 : 0.4;
        this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }

    playTone(freq, { type = 'sine', duration = 0.25, gain = 0.12, attack = 0.01, slideTo = null } = {}) {
        const ctx = this.ensureContext();
        if (!ctx || !this.master) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(gain, now + attack);
        env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(env);
        env.connect(this.master);
        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    /** Soft warm glass/marimba pluck for taps and navigation buttons. */
    tap() {
        this.playTone(392.0, { type: 'triangle', duration: 0.14, gain: 0.075, slideTo: 440.0 });
    }

    /** Subtle crisp tactile click for filters, carousel snaps, and zoom steps. */
    tick() {
        this.playTone(659.25, { type: 'sine', duration: 0.07, gain: 0.055, attack: 0.004, slideTo: 523.25 });
    }

    /** Resonant bronze-chime harmonic scaled to the selected LGA index. */
    selectLga(index = 0) {
        const base = PENTATONIC[Math.abs(index) % PENTATONIC.length];
        this.playTone(base, { type: 'sine', duration: 0.55, gain: 0.14, attack: 0.012 });
        this.playTone(base * 1.5, { type: 'triangle', duration: 0.42, gain: 0.05, attack: 0.018 });
    }

    /** Silky filtered air + warm low harmonic swell for architectural hall transitions. */
    whoosh(direction = 1) {
        const ctx = this.ensureContext();
        if (!ctx || !this.master) return;
        const now = ctx.currentTime;
        const duration = 0.55;
        const bufferSize = Math.floor(ctx.sampleRate * duration);
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

        const source = ctx.createBufferSource();
        source.buffer = noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 1.6;
        const startHz = direction > 0 ? 220 : 900;
        const endHz = direction > 0 ? 950 : 240;
        filter.frequency.setValueAtTime(startHz, now);
        filter.frequency.exponentialRampToValueAtTime(endHz, now + duration);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.09, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.master);
        source.start(now);
        source.stop(now + duration);

        this.playTone(direction > 0 ? 196.0 : 164.81, { type: 'sine', duration: 0.45, gain: 0.06, attack: 0.06 });
    }

    /** Lush major-9th chord bloom when entering from the Attract screen. */
    portal() {
        const chord = [261.63, 329.63, 392.0, 493.88, 587.33];
        chord.forEach((freq, i) => {
            setTimeout(() => {
                this.playTone(freq, { type: 'sine', duration: 1.25, gain: 0.075, attack: 0.03 });
            }, i * 55);
        });
    }
}

export const sound = new SoundEngine();
