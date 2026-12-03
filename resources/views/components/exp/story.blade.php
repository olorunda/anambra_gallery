@props(['title', 'eyebrow' => null, 'images' => [], 'backUrl', 'backLabel' => 'Back', 'walk' => null, 'kind' => 'Exhibit'])
@php
    $images = array_values(array_filter($images));
    $count = count($images);
    $walk = $walk ?? ['position' => 0, 'total' => 0, 'prev' => null, 'next' => null];
    $pad = fn ($n) => str_pad($n, 2, '0', STR_PAD_LEFT);
@endphp
<article class="story" data-story>
    @if ($count > 0)
        <div class="story__aura" data-story-aura aria-hidden="true">
            <img src="{{ $images[0] }}" alt="">
        </div>
    @endif

    {{-- The exhibit itself: bleeds off the edges of the screen and fades into the room --}}
    <div class="story__media-col">
        <div class="story__stage" data-gallery data-images='@json($images)'>
            <div class="story__frames">
                @foreach ($images as $index => $image)
                    <figure class="story__frame {{ $index === 0 ? 'is-current' : '' }}" data-frame>
                        <img src="{{ $image }}" alt="{{ $title }} — image {{ $index + 1 }}" draggable="false" @if($index > 0) loading="lazy" @endif>
                    </figure>
                @endforeach
                @if ($count === 0)
                    <div class="story__placeholder"><x-exp.icon name="sparkle" :size="48" /></div>
                @endif
            </div>
            <div class="story__stage-shade" aria-hidden="true"></div>
            <span class="story__light" aria-hidden="true"></span>

            @if ($count > 0)
                <button type="button" class="story__expand" data-gallery-open aria-label="View full screen">
                    <x-exp.icon name="expand" :size="20" />
                    <span>Full screen</span>
                </button>
            @endif

            @if ($count > 1)
                <div class="story__controls">
                    <span class="story__counter"><b data-gallery-current>01</b><i>/ {{ $pad($count) }}</i></span>
                    <div class="story__strip" role="tablist" aria-label="Pictures">
                        @foreach ($images as $index => $image)
                            <button type="button" class="story__thumb {{ $index === 0 ? 'is-current' : '' }}" data-gallery-go="{{ $index }}" aria-label="Picture {{ $index + 1 }}">
                                <img src="{{ $image }}" alt="" loading="lazy" draggable="false">
                                <span class="story__thumb-bar"><span></span></span>
                            </button>
                        @endforeach
                    </div>
                    <div class="story__arrows">
                        <button type="button" class="exp-roundbtn" data-gallery-prev aria-label="Previous picture"><x-exp.icon name="arrow-left" :size="22" /></button>
                        <button type="button" class="exp-roundbtn exp-roundbtn--gold" data-gallery-next aria-label="Next picture"><x-exp.icon name="arrow-right" :size="22" /></button>
                    </div>
                </div>
            @endif
        </div>
    </div>

    {{-- The museum placard --}}
    <div class="story__text">
        <div class="story__placard" data-placard>
            <div class="story__placard-top" data-reveal>
                <a href="{{ $backUrl }}" class="exp-back" data-nav>
                    <x-exp.icon name="arrow-left" :size="18" /><span>{{ $backLabel }}</span>
                </a>
                @if ($walk['total'] > 1)
                    <span class="story__index">{{ $kind }} <b>{{ $pad($walk['position']) }}</b> of {{ $pad($walk['total']) }}</span>
                @endif
            </div>

            @if ($eyebrow)
                <p class="exp-eyebrow exp-eyebrow--gold story__eyebrow" data-reveal>{{ $eyebrow }}</p>
            @endif
            <h1 class="story__title {{ mb_strlen($title) > 34 ? 'story__title--long' : '' }}" data-split data-listen-title>{{ $title }}</h1>
            <div class="story__rule" data-reveal aria-hidden="true"><span></span></div>

            <div class="reader story__reader" data-reader data-reveal>
                <div class="story__scroll reader__scroll" data-reader-scroll>
                    <div class="story__body exp-prose" data-listen-body>
                        {{ $slot }}
                    </div>
                </div>
                <div class="reader__rail" data-reader-rail aria-hidden="true"><span></span></div>
                <button type="button" class="reader__cue" data-reader-cue aria-label="Scroll to read more">
                    <span class="reader__hand" aria-hidden="true"><x-exp.icon name="hand" :size="18" /></span>
                    <span data-reader-cue-label>Swipe to read more</span>
                    <svg class="reader__chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
                </button>
            </div>

            <div class="story__actions" data-reveal>
                <button type="button" class="exp-chipbtn exp-chipbtn--lg story__listen" data-listen>
                    <span class="story__listen-icon"><x-exp.icon name="volume" :size="20" /></span>
                    <span>Listen to this story</span>
                    <span class="story__eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
                </button>
            </div>

            @if ($walk['next'])
                <nav class="story__walk" aria-label="More exhibits" data-reveal>
                    <a href="{{ $walk['prev']['url'] }}" class="story__walk-prev" data-nav data-direction="back" data-nav-label="{{ $walk['prev']['title'] }}" aria-label="Previous: {{ $walk['prev']['title'] }}">
                        <x-exp.icon name="arrow-left" :size="20" />
                    </a>
                    <a href="{{ $walk['next']['url'] }}" class="story__next" data-nav data-nav-label="{{ $walk['next']['title'] }}">
                        <span class="story__next-media">
                            @if ($walk['next']['image'])
                                <img src="{{ $walk['next']['image'] }}" alt="" loading="lazy" draggable="false">
                            @endif
                        </span>
                        <span class="story__next-text">
                            <small>Up next</small>
                            <b>{{ $walk['next']['title'] }}</b>
                        </span>
                        <span class="story__next-go"><x-exp.icon name="arrow-right" :size="20" /></span>
                    </a>
                </nav>
            @endif
        </div>
    </div>

    {{-- Museum Zoom & Pan Loupe Lightbox --}}
    <div class="lightbox" data-lightbox aria-hidden="true">
        <div class="lightbox__viewport" data-lightbox-viewport>
            <img data-lightbox-img alt="{{ $title }}" draggable="false">
        </div>
        <button type="button" class="exp-roundbtn lightbox__close" data-lightbox-close aria-label="Close"><x-exp.icon name="close" :size="24" /></button>
        @if ($count > 1)
            <button type="button" class="exp-roundbtn lightbox__prev" data-lightbox-prev aria-label="Previous"><x-exp.icon name="chevron-left" :size="26" /></button>
            <button type="button" class="exp-roundbtn lightbox__next" data-lightbox-next aria-label="Next"><x-exp.icon name="chevron-right" :size="26" /></button>
        @endif
        <div class="lightbox__tools" data-lightbox-tools>
            <button type="button" class="lightbox__toolbtn" data-lb-zoom-out aria-label="Zoom out"><x-exp.icon name="zoom-out" :size="18" /></button>
            <span class="lightbox__zoomval" data-lb-zoom-val>100%</span>
            <button type="button" class="lightbox__toolbtn" data-lb-zoom-in aria-label="Zoom in"><x-exp.icon name="zoom-in" :size="18" /></button>
            <button type="button" class="lightbox__toolbtn" data-lb-zoom-reset aria-label="Reset zoom"><x-exp.icon name="rotate-ccw" :size="18" /></button>
        </div>
        <span class="lightbox__count" data-lightbox-count></span>
    </div>
</article>
