<?php

namespace Database\Seeders;

use App\Models\Page;
use Illuminate\Database\Seeder;

class PageSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $pages = [
            [
                'title' => 'Welcome to Anambra State',
                'slug' => 'welcome',
                'subtitle' => 'The Light of the Nation',
                'content' => 'Discover the 21 Local Government Areas of Anambra State—from the historic river ports of Onitsha and Ogbaru to the ancient Igbo cradle of Nri and the thriving industrial hubs of Awka and Nnewi.',
                'meta_data' => [
                    'featured_region' => 'Awka South',
                    'call_to_action' => 'Touch any region of the map to explore Anambra',
                    'primary_button_text' => 'Discover Anambra',
                    'secondary_button_text' => 'Anambra State Executive Council',
                ],
                'background_image' => '/Culture.jpg',
                'seal_image' => '/logo.png',
                'sort_order' => 1,
                'is_active' => true,
            ],
            [
                'title' => 'About Anambra State',
                'slug' => 'about',
                'subtitle' => 'Leadership, progress and heritage',
                'content' => 'Anambra State is celebrated for its rich cultural heritage, industrial innovation, and educational excellence. Explore the leaders, achievements, and timeless artefacts shaping the Light of the Nation.',
                'meta_data' => [
                    'sections' => [
                        [
                            'title' => 'Anambra State Executive Council',
                            'description' => 'Meet the leadership driving governance and development',
                            'image' => '/Executive.jpg',
                            'route' => 'executive-council',
                        ],
                        [
                            'title' => 'Achievements',
                            'description' => 'Discover major infrastructure and social developments',
                            'image' => '/Achievements.jpg',
                            'route' => 'achievements',
                        ],
                        [
                            'title' => 'History & Culture',
                            'description' => 'Explore the rich heritage and traditions',
                            'image' => '/Culture.jpg',
                            'route' => 'history-culture',
                        ],
                    ],
                ],
                'background_image' => '/Achievements.jpg',
                'seal_image' => '/logo.png',
                'sort_order' => 2,
                'is_active' => true,
            ],
        ];

        foreach ($pages as $pageData) {
            Page::updateOrCreate(
                ['slug' => $pageData['slug']],
                $pageData
            );
        }
    }
}
