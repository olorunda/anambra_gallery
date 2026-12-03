/**
 * Kokoro TTS worker. Keeps the 82M-parameter model off the main thread so the
 * animations stay smooth while speech is being synthesised.
 *
 * in:  { type: 'load', model }            -> out: progress… then { type: 'ready', device }
 * in:  { type: 'generate', id, text, voice, speed } -> out: { type: 'audio', id, audio, sampleRate }
 */
import { KokoroTTS } from 'kokoro-js';

let tts = null;
let loading = null;
let queue = Promise.resolve();

const post = (message, transfer) => self.postMessage(message, transfer || []);

async function pickDevice() {
    try {
        if (self.navigator?.gpu) {
            const adapter = await self.navigator.gpu.requestAdapter();
            if (adapter) return { device: 'webgpu', dtype: 'fp32' };
        }
    } catch {
        // fall through to wasm
    }
    return { device: 'wasm', dtype: 'q8' };
}

/** The first synthesis compiles GPU shaders (~10 s). Do it before anyone is listening. */
async function warmUp(voice) {
    await tts.generate('Welcome.', { voice });
}

function load(model, voice) {
    if (loading) return loading;

    loading = (async () => {
        const files = new Map();
        const progress_callback = (event) => {
            if (event.status === 'progress' && event.file) {
                files.set(event.file, { loaded: event.loaded || 0, total: event.total || 0 });
                let loaded = 0;
                let total = 0;
                files.forEach((f) => { loaded += f.loaded; total += f.total; });
                post({ type: 'progress', progress: total ? loaded / total : 0 });
            }
        };

        const preferred = await pickDevice();
        let device = preferred.device;
        try {
            tts = await KokoroTTS.from_pretrained(model, { ...preferred, progress_callback });
            await warmUp(voice);
        } catch (error) {
            if (preferred.device === 'wasm') throw error;
            // WebGPU can be advertised but unusable (drivers, blocklists): retry on wasm.
            device = 'wasm';
            tts = await KokoroTTS.from_pretrained(model, { device: 'wasm', dtype: 'q8', progress_callback });
            await warmUp(voice);
        }
        post({ type: 'ready', device });
    })().catch((error) => {
        loading = null;
        post({ type: 'error', message: String(error?.message || error) });
        throw error;
    });

    return loading;
}

/*
 * Kokoro sessions are not re-entrant, so requests run one at a time. Speech a visitor
 * is waiting for ('high') always runs before background preparation ('low'), and
 * stale background work can be dropped.
 */
const queues = { high: [], low: [] };
let busy = false;

async function pump() {
    if (busy) return;
    const job = queues.high.shift() || queues.low.shift();
    if (!job) return;
    busy = true;
    try {
        await load(job.model, job.voice);
        const result = await tts.generate(job.text, { voice: job.voice, speed: job.speed });
        const audio = new Float32Array(result.audio);
        post({ type: 'audio', id: job.id, audio, sampleRate: result.sampling_rate }, [audio.buffer]);
    } catch (error) {
        post({ type: 'failed', id: job.id, message: String(error?.message || error) });
    } finally {
        busy = false;
        pump();
    }
}

self.addEventListener('message', (event) => {
    const data = event.data || {};

    if (data.type === 'load') {
        load(data.model, data.voice).catch(() => {});
        return;
    }

    if (data.type === 'generate') {
        const lane = data.priority === 'low' ? queues.low : queues.high;
        lane.push(data);
        pump();
        return;
    }

    if (data.type === 'promote') {
        // A visitor now needs something that was queued as background work.
        const i = queues.low.findIndex((job) => job.id === data.id);
        if (i >= 0) queues.high.push(...queues.low.splice(i, 1));
        return;
    }

    if (data.type === 'drop-low') {
        queues.low.splice(0).forEach((job) => post({ type: 'failed', id: job.id, message: 'dropped' }));
    }
});
