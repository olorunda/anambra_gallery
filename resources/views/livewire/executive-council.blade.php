<div class="page page-leader" data-page="executive" data-crumb="Executive Council">
    <x-exp.leader
        :name="$governor->name ?? 'Executive Council'"
        :role="$governor->position ?? 'Governor'"
        :eyebrow="'Executive Council · ' . ($governor->position ?? 'Governor')"
        :image="$governor?->image_url"
        :council="$council"
        :back-url="route('about')"
        back-label="About Anambra"
        seal>
        @if ($governor && is_array($governor->biography))
            @foreach ($governor->biography as $paragraph)
                <p>{{ $paragraph }}</p>
            @endforeach
        @elseif ($governor && $governor->biography)
            {!! $governor->biography !!}
        @else
            <p>Meet the distinguished leaders and visionaries guiding Anambra State towards a prosperous future.</p>
        @endif

        <x-slot:actions>
            <a href="{{ route('executive-council-members') }}" class="exp-cta exp-cta--gold" data-nav data-magnetic data-tour-target="members">
                <span>Meet the Executive Council</span>
                <x-exp.icon name="arrow-right" :size="22" />
            </a>
        </x-slot:actions>
    </x-exp.leader>
</div>
