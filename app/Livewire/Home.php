<?php

namespace App\Livewire;

use App\Models\Page;
use Livewire\Attributes\Layout;
use Livewire\Component;

class Home extends Component
{
    #[Layout('components.layouts.experience', ['title' => 'Anambra — Light of the Nation'])]
    public function render()
    {
        $page = Page::where('slug', 'welcome')->where('is_active', true)->first();

        return view('livewire.home', compact('page'));
    }
}
