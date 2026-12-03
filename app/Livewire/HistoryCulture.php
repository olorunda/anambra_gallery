<?php

namespace App\Livewire;

use App\Models\Artifact;
use Livewire\Attributes\Layout;
use Livewire\Component;

class HistoryCulture extends Component
{
    #[Layout('components.layouts.experience', ['title' => 'History & Culture of Anambra'])]
    public function render()
    {
        $artifacts = Artifact::latest()->get();

        return view('livewire.history-culture', compact('artifacts'));
    }
}
