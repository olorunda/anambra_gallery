@props(['filters' => []])
<div class="exp-toolbar" data-reveal>
    @if (count($filters) > 0)
        <nav class="exp-filters" data-filters aria-label="Filter">
            <div class="exp-filters__track">
                <span class="exp-filters__indicator" data-filter-indicator aria-hidden="true"></span>
                <button type="button" class="exp-filters__btn is-active" data-filter="all" aria-pressed="true">
                    <span>All</span>
                    <small class="exp-filters__count" data-filter-count></small>
                </button>
                @foreach ($filters as $key => $label)
                    <button type="button" class="exp-filters__btn" data-filter="{{ $key }}" aria-pressed="false">
                        <span>{{ $label }}</span>
                        <small class="exp-filters__count" data-filter-count></small>
                    </button>
                @endforeach
            </div>
        </nav>
    @endif

    <div class="exp-view-toggle" data-view-toggle role="group" aria-label="View mode">
        <button type="button" class="exp-view-btn is-active" data-view="grid" aria-pressed="true">
            <x-exp.icon name="layout-grid" :size="18" />
            <span>Grid</span>
        </button>
        <button type="button" class="exp-view-btn" data-view="showcase" aria-pressed="false">
            <x-exp.icon name="gallery-horizontal" :size="18" />
            <span>Showcase</span>
        </button>
    </div>
</div>
