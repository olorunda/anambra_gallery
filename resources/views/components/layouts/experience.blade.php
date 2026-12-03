<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="exp-html">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>{{ $title ?? 'Anambra — Light of the Nation' }}</title>

    <meta name="theme-color" content="#1e1e1e">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <meta name="apple-mobile-web-app-title" content="Anambra Gallery">
    <meta name="msapplication-tap-highlight" content="no">

    <link rel="manifest" href="{{ asset('manifest.json') }}">
    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Karla:ital,wght@0,300..800;1,300..800&display=swap" rel="stylesheet">

    @php
        $experience = [
            'kiosk' => config('experience.kiosk'),
            'idleSeconds' => config('experience.idle_seconds'),
            'tts' => config('experience.tts'),
            'routes' => [
                'home' => route('home'),
                'about' => route('about'),
                'executive' => route('executive-council'),
                'members' => route('executive-council-members'),
                'achievements' => route('achievements'),
                'culture' => route('history-culture'),
            ],
        ];
    @endphp
    <script data-navigate-once>
        window.__EXPERIENCE__ = {{ Js::from($experience) }};
    </script>

    @vite(['resources/css/app.css', 'resources/js/app.js'])
    @stack('styles')

    <script data-navigate-once>
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('{{ asset('sw.js') }}').then((registration) => {
                    registration.addEventListener('updatefound', () => {
                        const worker = registration.installing;
                        worker.addEventListener('statechange', () => {
                            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
                                window.location.reload();
                            }
                        });
                    });
                }).catch(() => {});
            });
        }
    </script>
</head>
<body class="exp-body {{ config('experience.kiosk') ? 'is-kiosk' : '' }}" data-experience>

@persist('experience-chrome')
<div class="exp-chrome">
    {{-- Living backdrop: real-time WebGL liquid-gold currents, drifting aurora, force-field particles and film grain --}}
    {{-- Gallery lighting: a still, lit hall. Light changes only with the hall, a touch or the narrator's voice. --}}
    <div class="exp-backdrop" data-lighting aria-hidden="true">
        <div class="exp-light exp-light--wall" data-light="wall"></div>
        <div class="exp-light exp-light--wash" data-light="wash"></div>
        <div class="exp-light exp-light--key" data-light="key"></div>
        <div class="exp-light exp-light--fill" data-light="fill"></div>
        <div class="exp-light exp-light--horizon"></div>
        <span class="exp-touchlight" data-touchlight></span>
        <span class="exp-touchlight" data-touchlight></span>
        <span class="exp-touchlight" data-touchlight></span>
        <span class="exp-touchlight" data-touchlight></span>
        <div class="exp-grain"></div>
        <div class="exp-vignette"></div>
        <div class="exp-light exp-light--dimmer" data-light="dimmer"></div>
    </div>

    {{-- Viewport-top reading progress hairline --}}
    <div class="exp-progress" data-scroll-progress aria-hidden="true"><span></span></div>

    {{-- Minimal floating corner seal & active hall badge (zero top bar chrome) --}}
    <div class="exp-badge" data-topbar>
        <a href="{{ route('home') }}" class="exp-badge__brand" data-nav aria-label="Home">
            <span class="exp-badge__seal"><img src="{{ asset('logo.png') }}" alt="Anambra State seal"></span>
            <span class="exp-badge__name">Anambra</span>
        </a>
        <span class="exp-badge__sep" aria-hidden="true"></span>
        <span class="exp-badge__crumb" data-crumb aria-live="polite"></span>
    </div>

    {{-- Unified lower-reach floating exhibition dock (Halls + Guided Tour + Sound) --}}
    <nav class="exp-dock" data-dock aria-label="Exhibition halls">
        <div class="exp-dock__track">
            <span class="exp-dock__pill" data-dock-pill aria-hidden="true"></span>
            <button type="button" class="exp-dock__back" data-nav-back aria-label="Go back" disabled>
                <x-exp.icon name="arrow-left" :size="20" />
                <span>Back</span>
            </button>
            <span class="exp-dock__sep" aria-hidden="true"></span>
            <a href="{{ route('home') }}" class="exp-dock__item" data-nav data-dock-item="home" data-nav-label="Home" aria-label="Home: the map of Anambra">
                <x-exp.icon name="home" :size="20" />
                <span>Home</span>
            </a>
            <a href="{{ route('about') }}" class="exp-dock__item" data-nav data-dock-item="about" data-nav-label="Explore Anambra">
                <x-exp.icon name="grid" :size="20" />
                <span>Explore</span>
            </a>
            <a href="{{ route('executive-council') }}" class="exp-dock__item" data-nav data-dock-item="executive" data-nav-label="Executive Council">
                <x-exp.icon name="users" :size="20" />
                <span>Council</span>
            </a>
            <a href="{{ route('achievements') }}" class="exp-dock__item" data-nav data-dock-item="achievements" data-nav-label="Achievements">
                <x-exp.icon name="award" :size="20" />
                <span>Progress</span>
            </a>
            <a href="{{ route('history-culture') }}" class="exp-dock__item" data-nav data-dock-item="culture" data-nav-label="History & Culture">
                <x-exp.icon name="landmark" :size="20" />
                <span>Heritage</span>
            </a>

            <span class="exp-dock__sep" aria-hidden="true"></span>

            <button type="button" class="exp-dock__tour exp-pill--tour" data-tour-toggle>
                <span class="exp-pill__ring"></span>
                <x-exp.icon name="headphones" :size="18" />
                <span data-tour-label>Tour</span>
            </button>
            <button type="button" class="exp-dock__sound exp-sound" data-sound-toggle aria-pressed="true" aria-label="Mute exhibition soundscape">
                <span class="exp-sound__eq" aria-hidden="true">
                    <span></span><span></span><span></span><span></span>
                </span>
            </button>
        </div>
    </nav>

    {{-- 4-blade kinetic architectural shutter --}}
    <div class="exp-curtain" data-curtain aria-hidden="true">
        <div class="exp-curtain__blades">
            <div class="exp-curtain__blade"></div>
            <div class="exp-curtain__blade"></div>
            <div class="exp-curtain__blade"></div>
            <div class="exp-curtain__blade"></div>
        </div>
        <div class="exp-curtain__mark">
            <img src="{{ asset('logo.png') }}" alt="">
            <small class="exp-curtain__eyebrow">Entering Hall</small>
            <span data-curtain-label></span>
        </div>
    </div>

    {{-- Tour spotlight --}}
    <div class="exp-spotlight" data-spotlight aria-hidden="true"><div class="exp-spotlight__hole"></div></div>

    {{-- Narrator dock --}}
    <aside class="narrator" data-narrator data-state="hidden" aria-live="polite">
        <div class="narrator__orb">
            <canvas data-narrator-orb width="160" height="160"></canvas>
        </div>
        <div class="narrator__body">
            <div class="narrator__meta">
                <span class="narrator__mode" data-narrator-mode>Narrator</span>
                <span class="narrator__step" data-narrator-step></span>
            </div>
            <p class="narrator__caption" data-narrator-caption></p>
            <div class="narrator__progress"><span data-narrator-progress></span></div>
        </div>
        <div class="narrator__controls">
            <button type="button" class="narrator__btn" data-narrator-toggle aria-label="Pause">
                <x-exp.icon name="pause" :size="22" class="is-pause" />
                <x-exp.icon name="play" :size="22" class="is-play" />
            </button>
            <button type="button" class="narrator__btn" data-narrator-skip aria-label="Skip">
                <x-exp.icon name="skip" :size="22" />
            </button>
            <button type="button" class="narrator__btn narrator__btn--stop" data-narrator-stop aria-label="Stop">
                <x-exp.icon name="close" :size="22" />
            </button>
        </div>
    </aside>

    {{-- Attract screen: shown on start-up and after the kiosk sits idle --}}
    <section class="attract" data-attract aria-label="Welcome">
        @php
            $attractSlides = ! empty($attractShowcase) ? $attractShowcase : [
                ['kind' => 'History & Culture', 'title' => 'Artefacts, festivals and people', 'caption' => 'The heritage of Anambra.', 'image' => asset('Culture.jpg'), 'url' => route('history-culture')],
                ['kind' => 'Achievements', 'title' => 'A state on the move', 'caption' => 'Roads, hospitals, schools and more.', 'image' => asset('Achievements.jpg'), 'url' => route('achievements')],
                ['kind' => 'Executive Council', 'title' => 'The people leading Anambra', 'caption' => 'Meet the State Executive Council.', 'image' => asset('Executive.jpg'), 'url' => route('executive-council')],
            ];
        @endphp
        <div class="attract__slides" aria-hidden="true">
            @foreach ($attractSlides as $slide)
                <div class="attract__slide"
                     style="background-image:url('{{ $slide['image'] }}')"
                     data-kind="{{ $slide['kind'] }}"
                     data-title="{{ $slide['title'] }}"
                     data-caption="{{ $slide['caption'] }}"
                     data-url="{{ $slide['url'] }}"></div>
            @endforeach
        </div>
        <div class="attract__shade"></div>

        <div class="attract__content">
            <div class="attract__seal">
                <svg class="attract__ring attract__ring--outer" viewBox="0 0 200 200" aria-hidden="true">
                    <defs><path id="attract-ring-path" d="M100,100 m-86,0 a86,86 0 1,1 172,0 a86,86 0 1,1 -172,0"/></defs>
                    <text><textPath href="#attract-ring-path" textLength="540" lengthAdjust="spacing">PROUDLY ANAMBRA · LIGHT OF THE NATION ·</textPath></text>
                </svg>
                <svg class="attract__ring attract__ring--mid" viewBox="0 0 200 200" aria-hidden="true">
                    <circle cx="100" cy="100" r="71" fill="none" stroke="rgba(251, 191, 36, 0.45)" stroke-width="1" stroke-dasharray="3 7" />
                    <circle cx="100" cy="29" r="3" fill="#fbbf24" />
                    <circle cx="100" cy="171" r="3" fill="#fbbf24" />
                </svg>
                <svg class="attract__ring attract__ring--inner" viewBox="0 0 200 200" aria-hidden="true">
                    <circle cx="100" cy="100" r="57" fill="none" stroke="rgba(253, 230, 138, 0.3)" stroke-width="1" stroke-dasharray="16 10 4 10" />
                </svg>
                <img src="{{ asset('logo.png') }}" alt="Anambra State seal">
            </div>
            <p class="attract__eyebrow" data-attract-eyebrow>Welcome to the Experience Centre</p>
            <h1 class="attract__title" data-attract-title>Anambra</h1>
            <p class="attract__subtitle" data-attract-subtitle>The Light of the Nation</p>
            <div class="attract__ticker" data-attract-ticker aria-live="off">
                <span>21 Local Government Areas</span>
            </div>

            <div class="attract__actions">
                <button type="button" class="exp-cta exp-cta--gold" data-attract-explore>
                    <x-exp.icon name="hand" :size="24" />
                    <span>Touch to explore</span>
                </button>
                <button type="button" class="exp-cta exp-cta--ghost" data-attract-tour>
                    <x-exp.icon name="headphones" :size="24" />
                    <span>Take the guided tour</span>
                </button>
            </div>
        </div>

        {{-- Now showing: names the exhibit behind the title; touching it goes straight there --}}
        <button type="button" class="attract__showcase" data-attract-showcase>
            <span class="attract__showcase-eyebrow"><span class="attract__showcase-dot"></span>Now showing &middot; <span data-showcase-kind></span></span>
            <span class="attract__showcase-title" data-showcase-title></span>
            <span class="attract__showcase-caption" data-showcase-caption></span>
            <span class="attract__showcase-foot">
                <span class="attract__showcase-go">See this exhibit <x-exp.icon name="arrow-right" :size="16" /></span>
                <span class="attract__showcase-dots" data-showcase-dots>
                    @foreach ($attractSlides as $slide)<i></i>@endforeach
                </span>
            </span>
        </button>

        <div class="attract__touch" aria-hidden="true">
            <span></span><span></span><span></span>
        </div>
    </section>

</div>
@endpersist

<main class="exp-main" id="exp-main">
    {{ $slot }}
</main>

@stack('scripts')
</body>
</html>
