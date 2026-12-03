<?php

namespace App\Livewire;

use App\Models\Achievement;
use App\Models\Artifact;
use App\Models\ExecutiveCouncilMember;
use App\Models\Page;
use Illuminate\Support\Str;
use Livewire\Attributes\Layout;
use Livewire\Component;

class About extends Component
{
    #[Layout('components.layouts.experience', ['title' => 'About Anambra'])]
    public function render()
    {
        $page = Page::where('slug', 'about')->where('is_active', true)->first();

        return view('livewire.about', [
            'page' => $page,
            'intro' => $this->plain($page?->content)
                ?: 'Anambra State is celebrated for its rich cultural heritage, industrial innovation, and educational excellence. Explore the leaders, achievements, and timeless artefacts shaping the Light of the Nation.',
            'halls' => $this->halls(),
        ]);
    }

    /**
     * The three halls, each with a few real exhibits to peek at before entering.
     *
     * @return array<int, array<string, mixed>>
     */
    protected function halls(): array
    {
        $members = ExecutiveCouncilMember::active()->ordered()->get();
        $achievements = Achievement::with('images')->latest()->get();
        $artifacts = Artifact::with('images')->latest()->get();

        return [
            [
                'key' => 'executive',
                'route' => route('executive-council'),
                'img' => asset('Executive.jpg'),
                'alt' => 'The Governor of Anambra State',
                'icon' => 'users',
                'kind' => 'Leadership',
                'title' => 'Executive Council',
                'copy' => 'Meet the leaders guiding Anambra State towards a prosperous future.',
                'count' => $members->count(),
                'unit' => Str::plural('Leader', $members->count()),
                'peek' => $members->filter(fn ($m) => $m->image_url)->take(5)->map(fn ($m) => [
                    'title' => $m->name,
                    'caption' => $m->position,
                    'image' => $m->image_url,
                    'url' => $m->position === 'Governor'
                        ? route('executive-council')
                        : route('executive-council-member', $m->slug),
                ])->values()->all(),
            ],
            [
                'key' => 'achievements',
                'route' => route('achievements'),
                'img' => asset('Achievements.jpg'),
                'alt' => 'A landmark building in Anambra State',
                'icon' => 'award',
                'kind' => 'Progress',
                'title' => 'Achievements',
                'copy' => 'Roads, hospitals, schools and more: the milestones of a state on the move.',
                'count' => $achievements->count(),
                'unit' => Str::plural('Milestone', $achievements->count()),
                'peek' => $achievements->filter(fn ($a) => $a->images->first())->take(5)->map(fn ($a) => [
                    'title' => $a->title,
                    'caption' => 'Achievement',
                    'image' => $a->images->first()->url,
                    'url' => route('achievement', $a->slug),
                ])->values()->all(),
            ],
            [
                'key' => 'culture',
                'route' => route('history-culture'),
                'img' => asset('Culture.jpg'),
                'alt' => 'Masquerades performing at a festival in Anambra',
                'icon' => 'landmark',
                'kind' => 'Heritage',
                'title' => 'History & Culture',
                'copy' => 'Artefacts, festivals, sights, sounds and the people of Anambra.',
                'count' => $artifacts->count(),
                'unit' => Str::plural('Exhibit', $artifacts->count()),
                'peek' => $artifacts->filter(fn ($a) => $a->images->first())->take(5)->map(fn ($a) => [
                    'title' => $a->title,
                    'caption' => 'Heritage',
                    'image' => $a->images->first()->url,
                    'url' => route('artifact', $a->slug),
                ])->values()->all(),
            ],
        ];
    }

    protected function plain(?string $html): string
    {
        return trim(preg_replace('/\s+/', ' ', html_entity_decode(strip_tags((string) $html))));
    }
}
