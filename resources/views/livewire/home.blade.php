<div class="page page-home" data-page="home" data-crumb="Explore the map">
    <div class="home">
        <div class="home__ghost" aria-hidden="true" data-ghost>ANAMBRA</div>

        {{-- Interactive map --}}
        <section class="home__map" aria-label="Map of Anambra State">
            <div class="zone-bar" data-zone-bar role="group" aria-label="Filter by Senatorial Zone">
                <button type="button" class="zone-pill is-active" data-zone="all" aria-pressed="true">All 21</button>
                <button type="button" class="zone-pill" data-zone="north" aria-pressed="false">North &middot; 7</button>
                <button type="button" class="zone-pill" data-zone="central" aria-pressed="false">Central &middot; 7</button>
                <button type="button" class="zone-pill" data-zone="south" aria-pressed="false">South &middot; 7</button>
                <button type="button" class="map-reset" data-map-reset hidden aria-label="Reset map view">
                    <x-exp.icon name="rotate-ccw" :size="16" />
                    <span>Reset view</span>
                </button>
            </div>
            <div class="map-stage" data-map-stage>
                <div class="map-stage__halo" aria-hidden="true"></div>
                <div class="map-stage__tilt" data-map-tilt>
                    <svg class="lga-map" data-map role="img" aria-label="Map of the 21 Local Government Areas of Anambra State"></svg>
                    <svg class="lga-map lga-map--overlay" data-map-overlay aria-hidden="true"></svg>
                </div>
                <div class="map-hint" data-map-hint>
                    <span class="map-hint__pulse"></span>
                    <x-exp.icon name="hand" :size="20" />
                    <span>Touch a region to explore</span>
                </div>
            </div>
        </section>

        <div class="home__side">
            {{-- LGA story panel --}}
            <section class="lga-panel exp-glass" data-lga-panel data-reveal>
                <div class="lga-panel__default" data-panel-default>
                    <p class="exp-eyebrow exp-eyebrow--gold">Begin here</p>
                    <h2 class="lga-panel__title">Twenty-one regions.<br><em>One proud people.</em></h2>
                    <p class="lga-panel__copy">From the river ports of Onitsha to the ancient heart of Nri, every corner of Anambra has a story. Pick one to begin.</p>

                    {{-- Personal hook: visitors find their own home area first --}}
                    <button type="button" class="hometown-cta" data-hometown-open>
                        <span class="hometown-cta__icon"><x-exp.icon name="home" :size="22" /></span>
                        <span class="hometown-cta__text">
                            <b>Where are you from?</b>
                            <small>Find your home on the map</small>
                        </span>
                        <x-exp.icon name="arrow-right" :size="20" />
                    </button>
                    <div class="hometown-badge" data-hometown-badge hidden>
                        <button type="button" class="hometown-badge__home" data-hometown-visit>
                            <x-exp.icon name="home" :size="18" />
                            <span>Your home &middot; <b data-hometown-name></b></span>
                        </button>
                        <button type="button" class="hometown-badge__change" data-hometown-open>Change</button>
                    </div>
                    <div class="lga-chips" data-lga-chips></div>
                </div>

                {{-- Hometown picker --}}
                <div class="lga-panel__picker" data-panel-picker hidden>
                    <div class="lga-panel__head">
                        <div>
                            <p class="exp-eyebrow exp-eyebrow--gold">Make it personal</p>
                            <h2 class="lga-panel__title">Where are you from?</h2>
                        </div>
                        <button type="button" class="exp-roundbtn exp-roundbtn--sm" data-hometown-cancel aria-label="Cancel">
                            <x-exp.icon name="close" :size="20" />
                        </button>
                    </div>
                    <p class="lga-panel__copy">Touch your home area here, or right on the map.</p>
                    <div class="lga-chips lga-chips--home" data-hometown-chips></div>
                </div>

                <div class="lga-panel__detail" data-panel-detail hidden>
                    <p class="lga-greeting" data-lga-greeting hidden>
                        <x-exp.icon name="home" :size="18" />
                        <span><b>Nnọọ</b> &mdash; welcome home</span>
                    </p>
                    <div class="lga-panel__head">
                        <div>
                            <p class="exp-eyebrow exp-eyebrow--gold">Local Government Area &middot; <span data-lga-index></span></p>
                            <h2 class="lga-panel__name" data-lga-name></h2>
                        </div>
                        <button type="button" class="exp-roundbtn exp-roundbtn--sm" data-lga-close aria-label="Close">
                            <x-exp.icon name="close" :size="20" />
                        </button>
                    </div>

                    <div class="lga-facts" data-lga-facts>
                        <span class="lga-fact"><small>Zone</small><b data-lga-zone></b></span>
                        <span class="lga-fact"><small>HQ</small><b data-lga-hq></b></span>
                    </div>

                    <div class="lga-stat" data-lga-stat hidden>
                        <span class="lga-stat__value" data-lga-pop>0</span>
                        <span class="lga-stat__label">People &middot; <span data-lga-pop-note></span></span>
                    </div>

                    {{-- Long area stories: cue, progress rail and swipe-anywhere scrolling (reader.js) --}}
                    <div class="reader lga-panel__reader" data-reader>
                        <div class="lga-panel__body reader__scroll" data-lga-body data-reader-scroll></div>
                        <div class="reader__rail" data-reader-rail aria-hidden="true"><span></span></div>
                        <button type="button" class="reader__cue" data-reader-cue aria-label="Scroll to read more">
                            <span class="reader__hand" aria-hidden="true"><x-exp.icon name="hand" :size="18" /></span>
                            <span data-reader-cue-label>Swipe to read more</span>
                            <svg class="reader__chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
                        </button>
                    </div>

                    <div class="lga-panel__foot">
                        <button type="button" class="exp-chipbtn" data-listen-lga>
                            <x-exp.icon name="volume" :size="20" />
                            <span>Listen</span>
                        </button>
                        <div class="lga-panel__nav">
                            <button type="button" class="exp-roundbtn" data-lga-prev aria-label="Previous region"><x-exp.icon name="arrow-left" :size="22" /></button>
                            <button type="button" class="exp-roundbtn exp-roundbtn--gold" data-lga-next aria-label="Next region"><x-exp.icon name="arrow-right" :size="22" /></button>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    </div>
</div>
