<div class="page page-about" data-page="about" data-crumb="About Anambra">
    <div class="about">
        {{-- Introduction: who Anambra is, then the three paths through the gallery --}}
        <aside class="about-intro" data-about-intro>
            <div class="about-intro__eyebrow" data-reveal>
                <p class="exp-eyebrow exp-eyebrow--gold">About Anambra</p>
                <button type="button" class="exp-roundbtn exp-roundbtn--sm about-intro__listen" data-listen aria-label="Listen to the introduction">
                    <x-exp.icon name="volume" :size="18" />
                </button>
            </div>

            <h1 class="about-intro__title" data-split data-listen-title>Light of the <em>Nation</em></h1>
            <p class="about-intro__copy" data-reveal data-listen-body>{{ $intro }}</p>

            <dl class="about-facts" data-reveal>
                <div class="about-fact"><dt>Created</dt><dd data-count="1991" data-plain>1991</dd></div>
                <div class="about-fact"><dt>Capital</dt><dd>Awka</dd></div>
                <div class="about-fact"><dt>LGAs</dt><dd data-count="21">21</dd></div>
                <div class="about-fact"><dt>Zones</dt><dd data-count="3">3</dd></div>
            </dl>

            <p class="about-intro__label" data-reveal>Choose a path</p>
            <ol class="about-paths" data-reveal>
                @foreach ($halls as $i => $hall)
                    <li>
                        <button type="button" class="about-path {{ $i === 0 ? 'is-active' : '' }}" data-vista-tab="{{ $i }}" aria-pressed="{{ $i === 0 ? 'true' : 'false' }}">
                            <span class="about-path__icon"><x-exp.icon :name="$hall['icon']" :size="20" /></span>
                            <span class="about-path__text">
                                <b>{{ $hall['title'] }}</b>
                                <small>{{ $hall['count'] > 0 ? $hall['count'] . ' ' . $hall['unit'] : $hall['kind'] }}</small>
                            </span>
                            <span class="about-path__num">{{ sprintf('%02d', $i + 1) }}</span>
                            <span class="about-path__progress" aria-hidden="true"><i data-vista-progress></i></span>
                        </button>
                    </li>
                @endforeach
            </ol>
        </aside>

        {{-- The three halls: tap to open one, tap again (or Enter) to walk in --}}
        <div class="vista" data-vista>
            @foreach ($halls as $i => $hall)
                <div class="vista__panel {{ $i === 0 ? 'is-active' : '' }}" role="link" tabindex="0"
                     aria-label="{{ $hall['title'] }}"
                     data-vista-panel data-href="{{ $hall['route'] }}" data-tour-target="{{ $hall['key'] }}">
                    <div class="vista__media" data-vista-media>
                        <img src="{{ $hall['img'] }}" alt="{{ $hall['alt'] }}" draggable="false" data-vista-img>
                        <img class="vista__preview" alt="" draggable="false" data-vista-preview>
                    </div>
                    <div class="vista__shade"></div>
                    <span class="vista__glow" aria-hidden="true"></span>

                    {{-- Closed: a book-spine label --}}
                    <div class="vista__spine" aria-hidden="true">
                        <span class="vista__spine-icon"><x-exp.icon :name="$hall['icon']" :size="22" /></span>
                        <span class="vista__spine-title">{{ $hall['title'] }}</span>
                        <span class="vista__spine-num">{{ sprintf('%02d', $i + 1) }}</span>
                    </div>

                    {{-- Open: the full hall card --}}
                    <div class="vista__top">
                        <span class="vista__num">{{ sprintf('%02d', $i + 1) }}</span>
                        <span class="vista__meta"><x-exp.icon :name="$hall['icon']" :size="14" /> {{ $hall['kind'] }}</span>
                    </div>

                    <div class="vista__content">
                        @if ($hall['count'] > 0)
                            <p class="vista__stat"><b data-vista-count="{{ $hall['count'] }}">{{ $hall['count'] }}</b> <span>{{ $hall['unit'] }}</span></p>
                        @endif
                        <h2 class="vista__title">{{ $hall['title'] }}</h2>
                        <p class="vista__copy">{{ $hall['copy'] }}</p>

                        @if (count($hall['peek']))
                            <div class="vista__peek" data-vista-peek>
                                <p class="vista__peek-label" data-peek-label>Step straight to</p>
                                <div class="vista__peek-row">
                                    @foreach ($hall['peek'] as $item)
                                        <a href="{{ $item['url'] }}" class="vista__thumb" data-nav data-nav-label="{{ $item['title'] }}"
                                           data-peek-thumb data-title="{{ $item['title'] }}" data-caption="{{ $item['caption'] }}" data-image="{{ $item['image'] }}"
                                           aria-label="{{ $item['title'] }}">
                                            <img src="{{ $item['image'] }}" alt="" loading="lazy" draggable="false">
                                        </a>
                                    @endforeach
                                    @if ($hall['count'] > count($hall['peek']))
                                        <span class="vista__thumb vista__thumb--more">+{{ $hall['count'] - count($hall['peek']) }}</span>
                                    @endif
                                </div>
                            </div>
                        @endif

                        <a href="{{ $hall['route'] }}" class="vista__enter" data-nav data-nav-label="{{ $hall['title'] }}">
                            Enter the hall <x-exp.icon name="arrow-right" :size="20" />
                        </a>
                    </div>
                    <span class="vista__line" aria-hidden="true"><i data-vista-line></i></span>
                </div>
            @endforeach
        </div>
    </div>
</div>
