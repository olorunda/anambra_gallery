<?php

namespace Tests\Feature;

use App\Models\Achievement;
use App\Models\Artifact;
use App\Models\ExecutiveCouncilMember;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** The offline app's sync endpoint. */
class SnapshotApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_returns_the_whole_collection_with_absolute_image_urls(): void
    {
        $achievement = Achievement::create(['title' => 'New School Building', 'slug' => 'new-school-building', 'description' => '<p>A school.</p>', 'category' => 'education-human-capital', 'is_active' => true]);
        $achievement->images()->create(['url' => '/storage/achievements/school.jpg', 'sort_order' => 1]);
        $this->artifact('Ancient Clay Pot');
        ExecutiveCouncilMember::factory()->create(['position' => 'Governor', 'is_active' => true]);
        ExecutiveCouncilMember::factory()->create(['position' => 'Deputy Governor', 'is_active' => true]);
        ExecutiveCouncilMember::factory()->create(['position' => 'Chief of Staff', 'is_active' => false]);

        $response = $this->getJson('/api/v1/snapshot')->assertOk()->assertHeader('ETag');

        $response->assertJsonPath('data.achievements.0.title', 'New School Building')
            ->assertJsonPath('data.achievements.0.images.0', url('/storage/achievements/school.jpg'))
            ->assertJsonPath('data.artifacts.0.title', 'Ancient Clay Pot')
            ->assertJsonCount(2, 'data.council')
            ->assertJsonStructure([
                'version',
                'generated_at',
                'data' => ['about' => ['intro', 'halls'], 'categories' => ['achievements', 'artifacts'], 'achievements', 'artifacts', 'council'],
            ]);
        $this->assertTrue(collect($response->json('data.council'))->contains('is_governor', true));
    }

    public function test_an_unchanged_collection_answers_not_modified(): void
    {
        $this->artifact('Pot');
        $etag = $this->getJson('/api/v1/snapshot')->headers->get('ETag');

        $this->getJson('/api/v1/snapshot', ['If-None-Match' => $etag])->assertStatus(304);
    }

    public function test_a_change_gives_a_new_version(): void
    {
        $artifact = $this->artifact('Before');
        $etag = $this->getJson('/api/v1/snapshot')->headers->get('ETag');

        $artifact->update(['title' => 'After']);

        $this->getJson('/api/v1/snapshot', ['If-None-Match' => $etag])
            ->assertOk()
            ->assertJsonPath('data.artifacts.0.title', 'After');
    }

    private function artifact(string $title): Artifact
    {
        return Artifact::create(['title' => $title, 'slug' => str($title)->slug(), 'description' => '<p>An exhibit.</p>', 'category' => 'artefacts', 'is_active' => true]);
    }
}
