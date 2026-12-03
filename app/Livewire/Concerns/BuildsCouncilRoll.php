<?php

namespace App\Livewire\Concerns;

use App\Models\ExecutiveCouncilMember;

/**
 * The whole Executive Council in display order, for the portrait roll on the
 * leader pages, plus where the current person sits in it.
 */
trait BuildsCouncilRoll
{
    /**
     * @return array{roll: array<int, array<string, mixed>>, position: int, total: int, prev: ?array, next: ?array}
     */
    protected function councilRoll(?ExecutiveCouncilMember $current): array
    {
        $members = ExecutiveCouncilMember::active()->ordered()->get()->values();

        $roll = $members->map(fn (ExecutiveCouncilMember $m) => [
            'name' => $m->name,
            'position' => $m->position,
            'image' => $m->image_url,
            'initials' => collect(preg_split('/\s+/', trim($m->name)))
                ->reject(fn ($w) => in_array(rtrim(strtolower($w), '.'), ['dr', 'prof', 'mr', 'mrs', 'ms', 'chief', 'sir', 'hon', 'engr', 'barr', 'arc'], true))
                ->take(2)
                ->map(fn ($w) => mb_strtoupper(mb_substr($w, 0, 1)))
                ->implode(''),
            'url' => $m->position === 'Governor'
                ? route('executive-council')
                : route('executive-council-member', $m->slug),
            'current' => $current?->is($m) ?? false,
        ])->all();

        $index = $current ? $members->search(fn ($m) => $m->is($current)) : false;
        $index = $index === false ? null : $index;

        return [
            'roll' => $roll,
            'position' => $index === null ? 0 : $index + 1,
            'total' => count($roll),
            'prev' => $index !== null && $index > 0 ? $roll[$index - 1] : null,
            'next' => $index !== null && $index < count($roll) - 1 ? $roll[$index + 1] : null,
        ];
    }
}
