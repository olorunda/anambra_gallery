@php
    $categories = [
        'sights-sounds' => 'Sights & Sounds',
        'artefacts' => 'Artefacts',
        'festivals' => 'Festivals',
        'people' => 'People of Anambra',
    ];
@endphp
<div class="page page-collection" data-page="culture" data-crumb="History & Culture">
    <x-exp.filters :filters="$categories" />

    <div class="collection-stage" data-collection-wrap>
        <div class="masonry" data-collection wire:ignore>
            @forelse ($artifacts as $artifact)
                <a href="{{ route('artifact', $artifact->slug) }}" class="tile" data-nav data-item data-category="{{ $artifact->category }}" data-tilt>
                    <div class="tile__media">
                        @if ($artifact->images->first())
                            <img src="{{ $artifact->images->first()->url }}" alt="{{ $artifact->title }}" loading="lazy" draggable="false">
                        @endif
                    </div>
                    <div class="tile__shade"></div>
                    <div class="tile__content">
                        <span class="tile__tag">{{ $categories[$artifact->category] ?? \Illuminate\Support\Str::headline($artifact->category) }}</span>
                        <h3 class="tile__title">{{ $artifact->title }}</h3>
                    </div>
                    <span class="tile__go" aria-hidden="true"><x-exp.icon name="arrow-right" :size="20" /></span>
                </a>
            @empty
                <p class="exp-empty">The collection is being curated. Please check back soon.</p>
            @endforelse
        </div>

        <div class="showcase-nav" data-showcase-nav hidden>
            <button type="button" class="exp-roundbtn exp-roundbtn--lg" data-showcase-prev aria-label="Previous exhibit"><x-exp.icon name="arrow-left" :size="22" /></button>
            <span class="showcase-nav__hint">Drag or swipe to browse</span>
            <button type="button" class="exp-roundbtn exp-roundbtn--lg exp-roundbtn--gold" data-showcase-next aria-label="Next exhibit"><x-exp.icon name="arrow-right" :size="22" /></button>
        </div>
    </div>
</div>
