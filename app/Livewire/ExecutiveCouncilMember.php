<?php

namespace App\Livewire;

use App\Livewire\Concerns\BuildsCouncilRoll;
use App\Models\ExecutiveCouncilMember as MemberModel;
use Livewire\Attributes\Layout;
use Livewire\Component;

class ExecutiveCouncilMember extends Component
{
    use BuildsCouncilRoll;

    public $slug;

    public $member;

    public function mount($slug)
    {
        $this->slug = $slug;
        $this->member = MemberModel::active()
            ->where('slug', $slug)
            ->firstOrFail();
    }

    #[Layout('components.layouts.experience', ['title' => 'Executive Council Member'])]
    public function render()
    {
        return view('livewire.executive-council-member', [
            'council' => $this->councilRoll($this->member),
        ]);
    }
}
