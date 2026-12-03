<?php

namespace Database\Seeders;

use App\Models\Achievement;
use Illuminate\Database\Seeder;

class AchievementSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $achievements = [
            [
                'title' => 'Awka – Onitsha Dual Carriageway & Flyovers',
                'slug' => 'awka-onitsha-dual-carriageway',
                'description' => '<p>A transformative multi-lane arterial corridor linking Awka, the state capital, to the commercial nerve centre of Onitsha and the Second Niger Bridge gateway.</p><p>Engineered with illuminated flyover interchanges, modern stormwater drainage, and durable asphalt surfacing, the corridor cuts transit times across Anambra Central and Anambra North while accelerating regional trade.</p>',
                'category' => 'infrastructure-transportation',
                'achievement_date' => '2025-11-15',
                'images' => [
                    '/storage/seed/ach-awka-flyover.png',
                    '/storage/seed/ach-expressway.png',
                    '/Achievements.jpg',
                ],
            ],
            [
                'title' => 'New Anambra Government House & Civic Complex',
                'slug' => 'new-government-house',
                'description' => '<p>Over three decades after the creation of Anambra State, the landmark new Government House in Awka delivers a permanent, architectural seat of governance built for modern public service.</p><p>Surrounded by manicured civic plazas, executive chambers, and energy-efficient facilities, the complex embodies Anambra\'s forward-looking spirit as the Light of the Nation.</p>',
                'category' => 'infrastructure-transportation',
                'achievement_date' => '2025-09-20',
                'images' => [
                    '/storage/seed/ach-gov-house.png',
                    '/storage/seed/ach-expressway.png',
                    '/Achievements.jpg',
                ],
            ],
            [
                'title' => 'Anambra Specialist Teaching Hospital Expansion',
                'slug' => 'specialist-teaching-hospital-expansion',
                'description' => '<p>Upgrading tertiary and community healthcare across all 21 Local Government Areas through newly built specialist wards, diagnostic imaging suites, and solar-powered maternal care centres.</p><p>Equipped with modern telemedicine links and intensive care infrastructure, the initiative ensures world-class medical attention is accessible closer to every Anambra home.</p>',
                'category' => 'healthcare',
                'achievement_date' => '2025-07-10',
                'images' => [
                    '/storage/seed/ach-hospital.png',
                    '/storage/seed/ach-tech-hub.png',
                    '/Achievements.jpg',
                ],
            ],
            [
                'title' => 'Smart Public Schools & STEM Revitalisation',
                'slug' => 'smart-public-schools-stem',
                'description' => '<p>A sweeping renaissance in basic and secondary education featuring newly constructed solar-powered classrooms, science laboratories, and digital learning studios across Anambra.</p><p>Paired with the recruitment and training of thousands of qualified teachers, the programme equips Anambra youth to lead globally in science, mathematics, and creative enterprise.</p>',
                'category' => 'education-human-capital',
                'achievement_date' => '2025-06-05',
                'images' => [
                    '/storage/seed/ach-school.png',
                    '/storage/seed/ach-tech-hub.png',
                    '/Achievements.jpg',
                ],
            ],
            [
                'title' => 'Solution Innovation District & Youth Skills Academy',
                'slug' => 'solution-innovation-district',
                'description' => '<p>Empowering tens of thousands of young Anambra innovators through structured coding bootcamps, hardware prototyping labs, and entrepreneurship fellowships.</p><p>Graduates transition seamlessly into software engineering, industrial design, and high-growth technology ventures anchored within the state.</p>',
                'category' => 'education-human-capital',
                'achievement_date' => '2025-08-18',
                'images' => [
                    '/storage/seed/ach-tech-hub.png',
                    '/storage/seed/ach-school.png',
                    '/storage/seed/ach-security.png',
                ],
            ],
            [
                'title' => 'Anambra Digital Tribe & Fibre Broadband Spine',
                'slug' => 'anambra-digital-tribe-broadband',
                'description' => '<p>Connecting schools, hospitals, markets, and government ministries via a state-wide fibre optic backbone and zero-right-of-way digital infrastructure policy.</p><p>The Digital Tribe initiative transforms Anambra into West Africa\'s rising hub for e-governance, fintech innovation, and remote digital work.</p>',
                'category' => 'technology-digital',
                'achievement_date' => '2025-10-02',
                'images' => [
                    '/storage/seed/ach-tech-hub.png',
                    '/storage/seed/ach-security.png',
                    '/storage/seed/ach-gov-house.png',
                ],
            ],
            [
                'title' => 'Safe-City Command & Community Vigilance Network',
                'slug' => 'safe-city-command-network',
                'description' => '<p>A coordinated public safety architecture combining modern surveillance command centres, solar street lighting across urban corridors, and rapid-response community policing units.</p><p>Round-the-clock coordination protects commerce, nightlife, and residential neighbourhoods throughout the state.</p>',
                'category' => 'security-safety',
                'achievement_date' => '2025-12-01',
                'images' => [
                    '/storage/seed/ach-security.png',
                    '/storage/seed/ach-expressway.png',
                    '/storage/seed/ach-gov-house.png',
                ],
            ],
            [
                'title' => 'Awka Millennium Housing & Agro-Industrial Parks',
                'slug' => 'awka-housing-agro-industrial-parks',
                'description' => '<p>Unlocking sustainable urban living and agricultural value chains from Ayamelum\'s rice belts to Nnewi\'s manufacturing clusters.</p><p>Modern residential estates, industrial processing zones, and regenerative palm and coconut plantations drive inclusive job creation and export-ready production.</p>',
                'category' => 'economic-social',
                'achievement_date' => '2025-05-22',
                'images' => [
                    '/Achievements.jpg',
                    '/storage/seed/ach-gov-house.png',
                    '/storage/seed/ach-expressway.png',
                ],
            ],
        ];

        foreach ($achievements as $index => $achievementData) {
            $achievement = Achievement::updateOrCreate(
                ['slug' => $achievementData['slug']],
                [
                    'title' => $achievementData['title'],
                    'description' => $achievementData['description'],
                    'category' => $achievementData['category'],
                    'achievement_date' => $achievementData['achievement_date'],
                    'sort_order' => $index + 1,
                    'is_active' => true,
                ]
            );

            $achievement->images()->delete();
            foreach ($achievementData['images'] as $imageIndex => $imageUrl) {
                $achievement->images()->create([
                    'url' => $imageUrl,
                    'alt_text' => $achievementData['title'] . ' - Image ' . ($imageIndex + 1),
                    'sort_order' => $imageIndex + 1,
                ]);
            }
        }
    }
}
