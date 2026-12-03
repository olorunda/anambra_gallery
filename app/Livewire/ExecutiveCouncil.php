<?php

namespace App\Livewire;

use App\Livewire\Concerns\BuildsCouncilRoll;
use App\Models\ExecutiveCouncilMember;
use Livewire\Attributes\Layout;
use Livewire\Component;

class ExecutiveCouncil extends Component
{
    use BuildsCouncilRoll;

    #[Layout('components.layouts.experience', ['title' => 'Executive Council'])]
    public function render()
    {
        $governor = ExecutiveCouncilMember::active()->where('position', 'Governor')->first();

        return view('livewire.executive-council', [
            'governor' => $governor,
            'council' => $this->councilRoll($governor),
        ]);
    }
}
