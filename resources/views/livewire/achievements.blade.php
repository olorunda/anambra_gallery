@php
    $categories = [
        'infrastructure-transportation' => 'Infrastructure & Transport',
        'healthcare' => 'Healthcare',
        'education-human-capital' => 'Education & Human Capital',
        'technology-digital' => 'Technology & Digital',
        'security-safety' => 'Security & Safety',
        'economic-social' => 'Economic & Social',
    ];
@endphp
<div class="page page-collection" data-page="achievements" data-crumb="Achievements">
    <x-exp.filters :filters="$categories" />

    <div class="collection-stage" data-collection-wrap>
        <div class="bento" data-collection wire:ignore>
            @forelse ($achievements as $achievement)
                <a href="{{ route('achievement', $achievement->slug) }}"
                   class="tile {{ $loop->index % 7 === 0 ? 'tile--wide' : '' }} {{ $loop->index % 7 === 3 ? 'tile--tall' : '' }}"
                   data-nav data-item data-category="{{ $achievement->category }}" data-tilt>
                    <div class="tile__media">
                        @if ($achievement->images->first())
                            <img src="{{ $achievement->images->first()->url }}" alt="{{ $achievement->title }}" loading="lazy" draggable="false">
                        @endif
                    </div>
                    <div class="tile__shade"></div>
                    <span class="tile__index">{{ str_pad($loop->iteration, 2, '0', STR_PAD_LEFT) }}</span>
                    <div class="tile__content">
                        <span class="tile__tag">{{ $categories[$achievement->category] ?? \Illuminate\Support\Str::headline($achievement->category) }}</span>
                        <h3 class="tile__title">{{ $achievement->title }}</h3>
                    </div>
                    <span class="tile__go" aria-hidden="true"><x-exp.icon name="arrow-right" :size="20" /></span>
                </a>
            @empty
                <p class="exp-empty">Achievements will appear here soon.</p>
            @endforelse
        </div>

        <div class="showcase-nav" data-showcase-nav hidden>
            <button type="button" class="exp-roundbtn exp-roundbtn--lg" data-showcase-prev aria-label="Previous milestone"><x-exp.icon name="arrow-left" :size="22" /></button>
            <span class="showcase-nav__hint">Drag or swipe to browse</span>
            <button type="button" class="exp-roundbtn exp-roundbtn--lg exp-roundbtn--gold" data-showcase-next aria-label="Next milestone"><x-exp.icon name="arrow-right" :size="22" /></button>
        </div>
    </div>
</div>
