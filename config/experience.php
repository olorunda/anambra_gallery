<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Experience Centre (kiosk) settings
    |--------------------------------------------------------------------------
    |
    | kiosk:        hardens the public site for an unattended touch screen
    |               (no context menu, no accidental text selection / drag).
    | idle_seconds: after this many seconds without a touch the app resets to
    |               the attract screen. Set to 0 to disable.
    |
    */

    'kiosk' => (bool) env('EXPERIENCE_KIOSK', true),

    'idle_seconds' => (int) env('EXPERIENCE_IDLE_SECONDS', 120),

    /*
    |--------------------------------------------------------------------------
    | Guided tour voice-over (Kokoro TTS)
    |--------------------------------------------------------------------------
    |
    | Kokoro runs entirely in the browser (WebGPU when available, otherwise
    | WebAssembly). The model is downloaded once from the Hugging Face hub and
    | then served from the browser cache. If it cannot load, the narrator
    | falls back to the operating system's built-in speech voice.
    |
    */

    'tts' => [
        'model' => env('EXPERIENCE_TTS_MODEL', 'onnx-community/Kokoro-82M-v1.0-ONNX'),
        'voice' => env('EXPERIENCE_TTS_VOICE', 'af_heart'),
        'speed' => (float) env('EXPERIENCE_TTS_SPEED', 1.0),
    ],

];
