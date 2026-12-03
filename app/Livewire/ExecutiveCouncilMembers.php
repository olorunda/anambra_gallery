<?php

namespace App\Livewire;

use App\Models\ExecutiveCouncilMember;
use Illuminate\Support\Str;
use Livewire\Attributes\Layout;
use Livewire\Component;

class ExecutiveCouncilMembers extends Component
{
    #[Layout('components.layouts.experience', ['title' => 'Members of Executive Council'])]
    public function render()
    {
        $members = ExecutiveCouncilMember::active()->excludegov()->ordered()->get();
        $governor = ExecutiveCouncilMember::active()->where('position', 'Governor')->first();

        return view('livewire.executive-council-members', [
            'members' => $members,
            'governor' => $governor,
            'excerpt' => fn (?ExecutiveCouncilMember $member) => $this->excerpt($member),
        ]);
    }

    /** A short plain-text introduction for the chamber lectern. */
    protected function excerpt(?ExecutiveCouncilMember $member): string
    {
        if (! $member || ! $member->biography) {
            return '';
        }

        $bio = $member->biography;
        if (is_string($bio) && Str::startsWith(trim($bio), '[')) {
            $bio = json_decode($bio, true) ?? $bio;
        }
        $text = is_array($bio) ? implode(' ', $bio) : strip_tags((string) $bio);

        return Str::limit(trim(preg_replace('/\s+/', ' ', html_entity_decode($text))), 210);
    }
}
