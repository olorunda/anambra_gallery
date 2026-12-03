@php
    $categoryLabels = [
        'infrastructure-transportation' => 'Infrastructure & Transport',
        'healthcare' => 'Healthcare',
        'education-human-capital' => 'Education & Human Capital',
        'technology-digital' => 'Technology & Digital',
        'security-safety' => 'Security & Safety',
        'economic-social' => 'Economic & Social',
    ];
@endphp
<div class="page page-story" data-page="story" data-crumb="Achievements">
    <x-exp.story
        :title="$achievement->title"
        :eyebrow="$categoryLabels[$achievement->category] ?? 'Achievement'"
        :images="$achievement->images->pluck('url')->all()"
        :back-url="route('achievements')"
        back-label="All achievements"
        :walk="$walk"
        kind="Milestone">
        {!! $achievement->description !!}
    </x-exp.story>

    @if ($relatedAchievements->isNotEmpty())
        <section class="related">
            <p class="exp-eyebrow exp-eyebrow--gold" data-reveal>More in this category</p>
            <div class="related__row">
                @foreach ($relatedAchievements as $related)
                    <a href="{{ route('achievement', $related->slug) }}" class="tile tile--compact" data-nav data-item data-tilt>
                        <div class="tile__media">
                            @if ($related->images->first())
                                <img src="{{ $related->images->first()->url }}" alt="{{ $related->title }}" loading="lazy" draggable="false">
                            @endif
                        </div>
                        <div class="tile__shade"></div>
                        <div class="tile__content"><h3 class="tile__title">{{ $related->title }}</h3></div>
                        <span class="tile__go" aria-hidden="true"><x-exp.icon name="arrow-right" :size="20" /></span>
                    </a>
                @endforeach
            </div>
        </section>
    @endif
</div>
