<?php

namespace App\Support;

use App\Models\Achievement;
use App\Models\Artifact;
use App\Models\ExecutiveCouncilMember;
use App\Models\Page;
use Illuminate\Support\Str;

/**
 * Everything the offline app shows, in one document. The app keeps the last copy it
 * received and asks again every few minutes; the version hash lets the server answer
 * "nothing changed" without sending the collection again.
 */
class GallerySnapshot
{
    public const ACHIEVEMENT_CATEGORIES = [
        'infrastructure-transportation' => 'Infrastructure & Transport',
        'healthcare' => 'Healthcare',
        'education-human-capital' => 'Education & Human Capital',
        'technology-digital' => 'Technology & Digital',
        'security-safety' => 'Security & Safety',
        'economic-social' => 'Economic & Social',
    ];

    public const ARTIFACT_CATEGORIES = [
        'sights-sounds' => 'Sights & Sounds',
        'artefacts' => 'Artefacts',
        'festivals' => 'Festivals',
        'people' => 'People of Anambra',
    ];

    /** @return array{version: string, data: array} */
    public static function build(): array
    {
        $data = [
            'about' => self::about(),
            'categories' => [
                'achievements' => self::ACHIEVEMENT_CATEGORIES,
                'artifacts' => self::ARTIFACT_CATEGORIES,
            ],
            'achievements' => Achievement::with('images')->latest()->get()
                ->map(fn (Achievement $a) => [
                    'id' => $a->id,
                    'slug' => $a->slug,
                    'title' => $a->title,
                    'category' => $a->category,
                    'date' => $a->achievement_date?->toDateString(),
                    'body' => (string) $a->description,
                    'images' => $a->images->map(fn ($i) => self::url($i->url))->filter()->values(),
                ])->values(),
            'artifacts' => Artifact::with('images')->latest()->get()
                ->map(fn (Artifact $a) => [
                    'id' => $a->id,
                    'slug' => $a->slug,
                    'title' => $a->title,
                    'category' => $a->category,
                    'body' => (string) $a->description,
                    'images' => $a->images->map(fn ($i) => self::url($i->url))->filter()->values(),
                ])->values(),
            'council' => ExecutiveCouncilMember::active()->ordered()->get()
                ->map(fn (ExecutiveCouncilMember $m) => [
                    'id' => $m->id,
                    'slug' => $m->slug,
                    'name' => $m->name,
                    'position' => trim((string) $m->position),
                    'is_governor' => $m->position === 'Governor',
                    'image' => $m->image_url,
                    'body' => self::biography($m->biography),
                ])->values(),
        ];

        return [
            'version' => sha1(json_encode($data)),
            'data' => $data,
        ];
    }

    protected static function about(): array
    {
        $page = Page::where('slug', 'about')->where('is_active', true)->first();
        $intro = trim(preg_replace('/\s+/', ' ', html_entity_decode(strip_tags((string) $page?->content))));

        return [
            'intro' => $intro !== '' ? $intro
                : 'Anambra State is celebrated for its rich cultural heritage, industrial innovation, and educational excellence. Explore the leaders, achievements, and timeless artefacts shaping the Light of the Nation.',
            'halls' => [
                'council' => asset('Executive.jpg'),
                'achievements' => asset('Achievements.jpg'),
                'culture' => asset('Culture.jpg'),
            ],
        ];
    }

    /** Some biographies were saved as a JSON list of paragraphs. */
    protected static function biography(mixed $bio): string
    {
        if (is_string($bio) && Str::startsWith(trim($bio), '[')) {
            $decoded = json_decode($bio, true);
            if (is_array($decoded)) {
                $bio = $decoded;
            }
        }
        if (is_array($bio)) {
            return collect($bio)->map(fn ($p) => '<p>'.e($p).'</p>')->implode('');
        }

        return (string) $bio;
    }

    protected static function url(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        return Str::startsWith($path, ['http://', 'https://']) ? $path : url($path);
    }
}
