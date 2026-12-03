<?php

namespace App\Livewire;

use App\Models\Achievement;
use Livewire\Attributes\Layout;
use Livewire\Component;

class Achievements extends Component
{
    #[Layout('components.layouts.experience', ['title' => 'Our Achievements'])]
    public function render()
    {
        $achievements = Achievement::latest()->get(); // Verify if pagination is needed based on original file

        return view('livewire.achievements', compact('achievements'));
    }
}
