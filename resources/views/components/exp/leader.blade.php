@props([
    'name',
    'role' => null,
    'eyebrow' => null,
    'image' => null,
    'council' => ['roll' => [], 'position' => 0, 'total' => 0, 'prev' => null, 'next' => null],
    'backUrl',
    'backLabel' => 'Back',
    'seal' => false,
])
@php
    $pad = fn ($n) => str_pad($n, 2, '0', STR_PAD_LEFT);
    $initials = collect(preg_split('/\s+/', trim($name)))
        ->reject(fn ($w) => in_array(rtrim(strtolower($w), '.'), ['dr', 'prof', 'mr', 'mrs', 'ms', 'chief', 'sir', 'hon', 'engr', 'barr', 'arc'], true))
        ->take(2)->map(fn ($w) => mb_strtoupper(mb_substr($w, 0, 1)))->implode('');
@endphp
<article class="leader" data-leader
         @if ($council['prev']) data-prev-url="{{ $council['prev']['url'] }}" data-prev-name="{{ $council['prev']['name'] }}" @endif
         @if ($council['next']) data-next-url="{{ $council['next']['url'] }}" data-next-name="{{ $council['next']['name'] }}" @endif>
    @if ($image)
        <div class="story__aura leader__aura" aria-hidden="true"><img src="{{ $image }}" alt=""></div>
    @endif

    {{-- Portrait: an arched frame under a picture light, with a brass name plate --}}
    <div class="leader__portrait" data-portrait>
        <svg class="leader__rings" viewBox="0 0 200 200" aria-hidden="true" data-leader-rings>
            <circle cx="100" cy="100" r="98" />
            <circle cx="100" cy="100" r="86" />
            <circle cx="100" cy="100" r="74" stroke-dasharray="2 6" />
        </svg>
        <div class="leader__plate" aria-hidden="true"></div>
        <div class="leader__frame" data-leader-frame>
            @if ($image)
                <img src="{{ $image }}" alt="Portrait of {{ $name }}" draggable="false">
            @else
                <span class="leader__initials">{{ $initials }}</span>
            @endif
            <span class="leader__lamp" aria-hidden="true"></span>
        </div>

        @if ($seal)
            <div class="leader__badge" aria-hidden="true"><img src="{{ asset('logo.png') }}" alt=""></div>
        @endif

        <div class="leader__nameplate" data-nameplate>
            @if ($council['position'])
                <span class="leader__nameplate-num">{{ $pad($council['position']) }}<small>/{{ $pad($council['total']) }}</small></span>
            @endif
            <span class="leader__nameplate-role">{{ $role }}</span>
        </div>

        @if ($council['prev'] || $council['next'])
            <p class="leader__swipe" aria-hidden="true"><x-exp.icon name="hand" :size="16" /> Swipe the portrait to meet the next member</p>
        @endif
    </div>

    {{-- The story of the person --}}
    <div class="leader__text">
        <div class="leader__top" data-reveal>
            <a href="{{ $backUrl }}" class="exp-back" data-nav>
                <x-exp.icon name="arrow-left" :size="18" /><span>{{ $backLabel }}</span>
            </a>
            @if ($council['position'])
                <span class="leader__index">Council <b>{{ $pad($council['position']) }}</b> of {{ $pad($council['total']) }}</span>
            @endif
        </div>

        @if ($eyebrow)
            <p class="exp-eyebrow exp-eyebrow--gold leader__eyebrow" data-reveal>{{ $eyebrow }}</p>
        @endif
        <h1 class="leader__name {{ mb_strlen($name) > 30 ? 'leader__name--long' : '' }}" data-split data-listen-title>{{ $name }}</h1>
        <div class="story__rule" data-reveal aria-hidden="true"><span></span></div>

        <div class="reader leader__reader" data-reader data-reveal>
            <div class="leader__scroll reader__scroll" data-reader-scroll>
                <div class="leader__bio exp-prose" data-listen-body>{{ $slot }}</div>
            </div>
            <div class="reader__rail" data-reader-rail aria-hidden="true"><span></span></div>
            <button type="button" class="reader__cue" data-reader-cue aria-label="Scroll to read more">
                <span class="reader__hand" aria-hidden="true"><x-exp.icon name="hand" :size="18" /></span>
                <span data-reader-cue-label>Swipe to read more</span>
                <svg class="reader__chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </button>
        </div>

        <div class="leader__actions" data-reveal>
            {{ $actions ?? '' }}
            <button type="button" class="exp-chipbtn exp-chipbtn--lg story__listen" data-listen>
                <span class="story__listen-icon"><x-exp.icon name="volume" :size="20" /></span>
                <span>Listen</span>
                <span class="story__eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
            </button>
        </div>

        {{-- The council roll: every member, one touch away --}}
        @if (count($council['roll']) > 1)
            <nav class="roll" aria-label="The Executive Council" data-reveal>
                <div class="roll__head">
                    <span class="roll__label">The Council</span>
                    <span class="roll__name" data-roll-name>{{ collect($council['roll'])->firstWhere('current', true)['name'] ?? 'Choose a member' }}</span>
                </div>
                <div class="roll__body">
                    @if ($council['prev'])
                        <a href="{{ $council['prev']['url'] }}" class="roll__arrow" data-nav data-direction="back" data-nav-label="{{ $council['prev']['name'] }}" aria-label="Previous: {{ $council['prev']['name'] }}"><x-exp.icon name="arrow-left" :size="20" /></a>
                    @else
                        <span class="roll__arrow is-disabled" aria-hidden="true"><x-exp.icon name="arrow-left" :size="20" /></span>
                    @endif

                    <div class="roll__track" data-roll-track>
                        @foreach ($council['roll'] as $person)
                            <a href="{{ $person['url'] }}" class="roll__seat {{ $person['current'] ? 'is-current' : '' }}" data-nav data-nav-label="{{ $person['name'] }}"
                               data-roll-seat data-name="{{ $person['name'] }}" data-role="{{ $person['position'] }}"
                               @if ($person['current']) aria-current="page" @endif aria-label="{{ $person['name'] }}, {{ $person['position'] }}">
                                @if ($person['image'])
                                    <img src="{{ $person['image'] }}" alt="" loading="lazy" draggable="false">
                                @else
                                    <span>{{ $person['initials'] }}</span>
                                @endif
                            </a>
                        @endforeach
                    </div>

                    @if ($council['next'])
                        <a href="{{ $council['next']['url'] }}" class="roll__arrow roll__arrow--gold" data-nav data-nav-label="{{ $council['next']['name'] }}" aria-label="Next: {{ $council['next']['name'] }}"><x-exp.icon name="arrow-right" :size="20" /></a>
                    @else
                        <span class="roll__arrow is-disabled" aria-hidden="true"><x-exp.icon name="arrow-right" :size="20" /></span>
                    @endif
                </div>
            </nav>
        @endif
    </div>
</article>
