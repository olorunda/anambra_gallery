<?php

namespace App\Livewire\Concerns;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;

/**
 * Lets a story page sit inside its collection: "Exhibit 3 of 8" and the
 * neighbouring pieces, so visitors can walk from one exhibit to the next.
 */
trait WalksCollection
{
    /**
     * @param  Collection<int, Model>  $items  the collection, in gallery order, with images loaded
     * @param  callable(Model): string  $url
     * @return array{position: int, total: int, prev: ?array, next: ?array}
     */
    protected function walk(Collection $items, Model $current, callable $url): array
    {
        $items = $items->values();
        $index = $items->search(fn ($item) => $item->is($current));
        $total = $items->count();

        if ($index === false || $total < 2) {
            return ['position' => $index === false ? 0 : 1, 'total' => $total, 'prev' => null, 'next' => null];
        }

        $card = fn (Model $item) => [
            'title' => $item->title,
            'url' => $url($item),
            'image' => $item->images->first()?->url,
        ];

        return [
            'position' => $index + 1,
            'total' => $total,
            'prev' => $card($items[($index - 1 + $total) % $total]),
            'next' => $card($items[($index + 1) % $total]),
        ];
    }
}
