<div class="page page-leader" data-page="member" data-crumb="Executive Council">
    <x-exp.leader
        :name="$member->name"
        :role="$member->position"
        :eyebrow="$member->position"
        :image="$member->image_url"
        :council="$council"
        :back-url="route('executive-council-members')"
        back-label="All members">
        {!! $member->biography !!}
    </x-exp.leader>
</div>
