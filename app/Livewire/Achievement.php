<?php

namespace App\Livewire;

use App\Livewire\Concerns\WalksCollection;
use App\Models\Achievement as AchievementModel;
use Livewire\Attributes\Layout;
use Livewire\Component;

class Achievement extends Component
{
    use WalksCollection;

    public $slug;

    public $achievement;

    public $relatedAchievements;

    public function mount($slug)
    {
        $this->slug = $slug;
        $this->achievement = AchievementModel::where('slug', $slug)->firstOrFail();

        // Fetch related achievements (logic from current view/controller)
        $this->relatedAchievements = AchievementModel::where('id', '!=', $this->achievement->id)
            ->where('category', $this->achievement->category)
            ->take(3)
            ->get();
    }

    #[Layout('components.layouts.experience', ['title' => 'Achievements'])]
    public function render()
    {
        return view('livewire.achievement', [
            'walk' => $this->walk(
                AchievementModel::with('images')->latest()->get(),
                $this->achievement,
                fn ($item) => route('achievement', $item->slug),
            ),
        ]);
    }
}
