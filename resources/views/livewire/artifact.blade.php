@php
    $categoryLabels = [
        'sights-sounds' => 'Sights & Sounds',
        'artefacts' => 'Artefacts',
        'festivals' => 'Festivals',
        'people' => 'People of Anambra',
    ];
@endphp
<div class="page page-story" data-page="story" data-crumb="History & Culture">
    <x-exp.story
        :title="$artifact->title"
        :eyebrow="$categoryLabels[$artifact->category] ?? 'History & Culture'"
        :images="$artifact->images->pluck('url')->all()"
        :back-url="route('history-culture')"
        back-label="History & Culture"
        :walk="$walk"
        kind="Exhibit">
        {!! $artifact->description !!}
    </x-exp.story>
</div>
