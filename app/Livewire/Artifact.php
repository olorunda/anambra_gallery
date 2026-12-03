<?php

namespace App\Livewire;

use App\Livewire\Concerns\WalksCollection;
use App\Models\Artifact as ArtifactModel;
use Livewire\Attributes\Layout;
use Livewire\Component;

class Artifact extends Component
{
    use WalksCollection;

    public $slug;

    public $artifact;

    public function mount($slug)
    {
        $this->slug = $slug;
        $this->artifact = ArtifactModel::where('slug', $slug)->firstOrFail();
    }

    #[Layout('components.layouts.experience', ['title' => 'History & Culture of Anambra'])]
    public function render()
    {
        return view('livewire.artifact', [
            'walk' => $this->walk(
                ArtifactModel::with('images')->latest()->get(),
                $this->artifact,
                fn ($item) => route('artifact', $item->slug),
            ),
        ]);
    }
}
