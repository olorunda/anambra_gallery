<?php

namespace Database\Seeders;

use App\Models\Artifact;
use Illuminate\Database\Seeder;

class ArtifactSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $artifacts = [
            [
                'title' => 'Igbo-Ukwu 9th-Century Roped Bronze Vessel',
                'slug' => 'igbo-ukwu-roped-bronze-vessel',
                'description' => '<p>Cast through extraordinary lost-wax metallurgy in the 9th century AD, the Igbo-Ukwu roped bronze pot stands among the finest achievements of ancient African art and engineering.</p><p>Its delicate bronze ropework, raised relief ornamentation, and leaded-bronze alloy reveal a sophisticated spiritual and commercial civilisation centered in present-day Aguata, Anambra State.</p>',
                'category' => 'artefacts',
                'images' => [
                    '/storage/seed/cul-igbo-ukwu-bronze.png',
                    '/Culture.jpg',
                    '/storage/seed/cul-artisan-craft.png',
                ],
            ],
            [
                'title' => 'Ornate Igbo Terracotta Ceremonial Vases',
                'slug' => 'ornate-terracotta-vases',
                'description' => '<p>Hand-built and burnished by master potters across Anambra\'s historic communities, these ceremonial terracotta vessels combine everyday utility with sacred geometric symbolism.</p><p>Raised ridges, spiral impressions, and natural mineral slips echo motifs found across ancestral shrines and royal palaces.</p>',
                'category' => 'artefacts',
                'images' => [
                    '/Culture.jpg',
                    '/storage/seed/cul-igbo-ukwu-bronze.png',
                    '/storage/seed/cul-artisan-craft.png',
                ],
            ],
            [
                'title' => 'Ancient Awka Blacksmithing & Ritual Ironwork',
                'slug' => 'awka-blacksmithing-ironwork',
                'description' => '<p>For centuries, the smiths of Awka forged ceremonial staffs (<em>Otonsi</em>), agricultural tools, and bronze bells whose reputation travelled across West and Central Africa.</p><p>Their guild traditions laid the cultural foundation for Anambra\'s modern reputation in precision fabrication and industrial enterprise.</p>',
                'category' => 'artefacts',
                'images' => [
                    '/storage/seed/cul-artisan-craft.png',
                    '/storage/seed/cul-igbo-ukwu-bronze.png',
                    '/Culture.jpg',
                ],
            ],
            [
                'title' => 'Ogbunike Caves & Ancient Rainforest Sanctuary',
                'slug' => 'ogbunike-caves-sanctuary',
                'description' => '<p>Carved into sandstone hills in Oyi Local Government Area and listed on the UNESCO World Heritage tentative list, the Ogbunike Caves comprise a network of ancient chambers connected by crystal-clear forest streams.</p><p>Steeped in oral history and biodiversity, visitors descend 317 sculpted steps into cool stone vaults beneath towering rainforest canopies.</p>',
                'category' => 'sights-sounds',
                'images' => [
                    '/storage/seed/cul-ogbunike-caves.png',
                    '/storage/seed/cul-ofala-festival.png',
                    '/Culture.jpg',
                ],
            ],
            [
                'title' => 'River Niger Gateway & Onitsha Heritage Front',
                'slug' => 'river-niger-onitsha-gateway',
                'description' => '<p>Along Anambra\'s western border, the majestic River Niger shapes centuries of commerce, fishing traditions, and cultural exchange from Anambra West through Onitsha to Ogbaru.</p><p>Today, the iconic Second Niger Bridge and bustling riverfront markets carry forward the pulse of West Africa\'s historic waterway.</p>',
                'category' => 'sights-sounds',
                'images' => [
                    '/storage/seed/ach-expressway.png',
                    '/storage/seed/cul-ogbunike-caves.png',
                    '/storage/seed/cul-ofala-festival.png',
                ],
            ],
            [
                'title' => 'Ofala Royal Festival of Anambra',
                'slug' => 'ofala-royal-festival',
                'description' => '<p>Celebrated across ancient kingdoms including Onitsha, Nnewi, Obosi, Aguleri, and Awka, the Ofala Festival marks the annual royal emergence of the monarch (<em>Obi</em> or <em>Igwe</em>) after spiritual retreat.</p><p>Accompanied by royal <em>Ufie</em> drums, scarlet robes, coral regalia, and age-grade processions, Ofala celebrates gratitude, unity, and enduring Igbo kingship.</p>',
                'category' => 'festivals',
                'images' => [
                    '/storage/seed/cul-ofala-festival.png',
                    '/Culture.jpg',
                    '/storage/seed/cul-artisan-craft.png',
                ],
            ],
            [
                'title' => 'Iri Ji (New Yam) Harvest Celebration',
                'slug' => 'iri-ji-new-yam-festival',
                'description' => '<p>Honouring the sacred yam crop—known as the king of crops in Igboland—<em>Iri Ji Ohuru</em> unites communities across every LGA in joyful thanksgiving at the close of the rainy-season harvest.</p><p>Elders bless the first roasted yams before masquerades, traditional dances, and communal feasts fill village squares with music.</p>',
                'category' => 'festivals',
                'images' => [
                    '/storage/seed/cul-ofala-festival.png',
                    '/storage/seed/cul-ogbunike-caves.png',
                    '/Culture.jpg',
                ],
            ],
            [
                'title' => 'Master Artisans & Uli Motif Heritage',
                'slug' => 'master-artisans-uli-heritage',
                'description' => '<p>Across Nri, Inyi, Awka, and Idemili, generations of sculptors, weavers, and Uli muralists preserve a visual language of rhythmic lines, spirals, and cosmic balance.</p><p>From carved wooden palace doors to contemporary galleries, Anambra\'s artisans continue to bridge ancestral wisdom and modern expression.</p>',
                'category' => 'people',
                'images' => [
                    '/storage/seed/cul-artisan-craft.png',
                    '/Culture.jpg',
                    '/storage/seed/cul-igbo-ukwu-bronze.png',
                ],
            ],
        ];

        foreach ($artifacts as $index => $artifactData) {
            $artifact = Artifact::updateOrCreate(
                ['slug' => $artifactData['slug']],
                [
                    'title' => $artifactData['title'],
                    'description' => $artifactData['description'],
                    'category' => $artifactData['category'],
                    'sort_order' => $index + 1,
                    'is_active' => true,
                ]
            );

            $artifact->images()->delete();
            foreach ($artifactData['images'] as $imageIndex => $imageUrl) {
                $artifact->images()->create([
                    'url' => $imageUrl,
                    'alt_text' => $artifactData['title'] . ' - Image ' . ($imageIndex + 1),
                    'sort_order' => $imageIndex + 1,
                ]);
            }
        }
    }
}
