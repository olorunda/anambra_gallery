<div class="page page-chamber" data-page="members" data-crumb="Executive Council">
    <div class="chamber" data-chamber>
        <header class="chamber__head" data-reveal>
            <p class="exp-eyebrow exp-eyebrow--gold">The Chamber &middot; {{ $members->count() }} {{ \Illuminate\Support\Str::plural('Member', $members->count()) }}</p>
            <h1 class="chamber__title">State Executive Council</h1>
        </header>

        <div class="chamber__stage" data-chamber-stage>
            <svg class="chamber__floor" data-chamber-floor aria-hidden="true"></svg>

            <div class="chamber__seats" data-chamber-seats>
                @forelse ($members as $member)
                    <button type="button"
                       class="seat"
                       data-href="{{ route('executive-council-member', $member->slug) }}"
                       data-seat
                       data-name="{{ $member->name }}"
                       data-role="{{ $member->position }}"
                       data-img="{{ $member->image_url }}"
                       data-bio="{{ $excerpt($member) }}"
                       aria-label="{{ $member->name }}, {{ $member->position }}">
                        <span class="seat__chair" aria-hidden="true"></span>
                        <span class="seat__ring">
                            @if ($member->image_url)
                                <img src="{{ $member->image_url }}" alt="" draggable="false">
                            @endif
                        </span>
                        <span class="seat__label">
                            <b>{{ $member->name }}</b>
                            <small>{{ $member->position }}</small>
                        </span>
                    </button>
                @empty
                    <p class="exp-empty">No executive council members found.</p>
                @endforelse
            </div>

            {{-- The lectern: the Governor presides until a member takes the floor --}}
            <div class="lectern" data-lectern>
                <div class="lectern__glow" aria-hidden="true"></div>
                <div class="lectern__card" data-lectern-card>
                    <div class="lectern__portrait">
                        <img data-lectern-img
                             src="{{ $governor?->image_url }}"
                             alt=""
                             draggable="false"
                             @unless ($governor?->image_url) hidden @endunless>
                    </div>
                    <div class="lectern__text">
                        <p class="lectern__eyebrow" data-lectern-eyebrow>Presiding &middot; {{ $governor->position ?? 'Governor' }}</p>
                        <h2 class="lectern__name" data-lectern-name data-listen-title>{{ $governor->name ?? 'Executive Council' }}</h2>
                        <p class="lectern__role" data-lectern-role>Touch a seat to meet a member of the Council</p>
                        <p class="lectern__bio" data-lectern-bio data-listen-body hidden></p>
                        <div class="lectern__actions">
                            <a href="{{ route('executive-council') }}" class="exp-chipbtn exp-chipbtn--gold" data-nav data-lectern-link
                               data-default-href="{{ route('executive-council') }}">
                                <span data-lectern-link-label>Meet the Governor</span>
                                <x-exp.icon name="arrow-right" :size="18" />
                            </a>
                            <button type="button" class="exp-chipbtn" data-listen hidden data-lectern-listen>
                                <x-exp.icon name="volume" :size="18" />
                                <span>Listen</span>
                            </button>
                        </div>
                    </div>
                </div>
                <div class="lectern__desk" aria-hidden="true">
                    <img src="{{ asset('logo.png') }}" alt="">
                </div>
            </div>
        </div>
    </div>
</div>
