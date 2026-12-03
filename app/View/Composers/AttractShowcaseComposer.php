<?php

namespace App\View\Composers;

use App\Models\Achievement;
use App\Models\Artifact;
use App\Models\ExecutiveCouncilMember;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Illuminate\View\View;
use Throwable;

/**
 * Feeds the kiosk welcome screen with real exhibits (council members, achievements,
 * heritage pieces) so passers-by see the content before they touch the screen.
 */
class AttractShowcaseComposer
{
    public function compose(View $view): void
    {
        $view->with('attractShowcase', $this->showcase());
    }

    /** @return array<int, array{kind: string, title: string, caption: string, image: string, url: string}> */
    protected function showcase(): array
    {
        try {
            return Cache::remember('experience.attract-showcase', now()->addMinutes(10), fn () => $this->build());
        } catch (Throwable $e) {
            report($e);

            return [];
        }
    }

    protected function build(): array
    {
        $members = ExecutiveCouncilMember::active()->ordered()->take(4)->get()
            ->filter(fn ($m) => $m->image_url)
            ->map(fn ($m) => [
                'kind' => $m->position === 'Governor' ? 'The Governor' : 'Executive Council',
                'title' => $m->name,
                'caption' => $m->position,
                'image' => $m->image_url,
                'url' => $m->position === 'Governor'
                    ? route('executive-council')
                    : route('executive-council-member', $m->slug),
            ]);

        $achievements = Achievement::with('images')->latest()->take(4)->get()
            ->filter(fn ($a) => $a->images->first())
            ->map(fn ($a) => [
                'kind' => 'Achievement',
                'title' => $a->title,
                'caption' => $this->excerpt($a->description),
                'image' => $a->images->first()->url,
                'url' => route('achievement', $a->slug),
            ]);

        $artifacts = Artifact::with('images')->latest()->take(4)->get()
            ->filter(fn ($a) => $a->images->first())
            ->map(fn ($a) => [
                'kind' => 'History & Culture',
                'title' => $a->title,
                'caption' => $this->excerpt($a->description),
                'image' => $a->images->first()->url,
                'url' => route('artifact', $a->slug),
            ]);

        // Interleave the three halls so consecutive slides always differ in kind.
        return $this->interleave([$artifacts->values(), $achievements->values(), $members->values()])
            ->take(9)
            ->values()
            ->all();
    }

    /** @param array<int, Collection> $lists */
    protected function interleave(array $lists): Collection
    {
        $out = collect();
        $max = max(array_map(fn ($l) => $l->count(), $lists));
        for ($i = 0; $i < $max; $i++) {
            foreach ($lists as $list) {
                if ($list->has($i)) {
                    $out->push($list->get($i));
                }
            }
        }

        return $out;
    }

    protected function excerpt(?string $text): string
    {
        $plain = trim(preg_replace('/\s+/', ' ', html_entity_decode(strip_tags((string) $text))));

        return Str::limit($plain, 110);
    }
}
