<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $settings = [
            [
                'key' => 'site.name',
                'value' => 'Anambra Experience Centre',
                'type' => 'text',
                'group' => 'general',
                'description' => 'The main site name displayed across the application',
            ],
            [
                'key' => 'site.tagline',
                'value' => 'The Light of the Nation',
                'type' => 'text',
                'group' => 'general',
                'description' => 'The site tagline or slogan',
            ],
            [
                'key' => 'site.description',
                'value' => 'Official interactive exhibition portal for Anambra State, Nigeria — showcasing government achievements, cultural heritage, and executive leadership.',
                'type' => 'text',
                'group' => 'general',
                'description' => 'Site description for SEO and meta tags',
            ],
            [
                'key' => 'site.logo',
                'value' => '/logo.png',
                'type' => 'image',
                'group' => 'branding',
                'description' => 'Main site logo (Anambra State Seal)',
            ],
            [
                'key' => 'site.emblem',
                'value' => '/logo.png',
                'type' => 'image',
                'group' => 'branding',
                'description' => 'Anambra State Emblem used in headers',
            ],
            [
                'key' => 'navigation.main_menu',
                'value' => json_encode([
                    ['name' => 'Home', 'route' => 'home'],
                    ['name' => 'About', 'route' => 'about'],
                    ['name' => 'Executive Council', 'route' => 'executive-council'],
                    ['name' => 'Achievements', 'route' => 'achievements'],
                    ['name' => 'History & Culture', 'route' => 'history-culture'],
                ]),
                'type' => 'json',
                'group' => 'navigation',
                'description' => 'Main navigation menu structure',
            ],
            [
                'key' => 'content.items_per_page',
                'value' => '12',
                'type' => 'text',
                'group' => 'content',
                'description' => 'Default number of items to display per page',
            ],
            [
                'key' => 'content.enable_search',
                'value' => 'true',
                'type' => 'text',
                'group' => 'content',
                'description' => 'Enable/disable search functionality',
            ],
            [
                'key' => 'contact.address',
                'value' => 'Anambra State Government House, Awka, Nigeria',
                'type' => 'text',
                'group' => 'contact',
                'description' => 'Official government address',
            ],
            [
                'key' => 'contact.phone',
                'value' => '+234-800-ANAMBRA',
                'type' => 'text',
                'group' => 'contact',
                'description' => 'Official contact phone number',
            ],
            [
                'key' => 'contact.email',
                'value' => 'info@anambrastate.gov.ng',
                'type' => 'text',
                'group' => 'contact',
                'description' => 'Official government email address',
            ],
            [
                'key' => 'theme.primary_color',
                'value' => '#f59e0b',
                'type' => 'text',
                'group' => 'theme',
                'description' => 'Primary theme color (amber-500)',
            ],
            [
                'key' => 'theme.dark_mode_enabled',
                'value' => 'true',
                'type' => 'text',
                'group' => 'theme',
                'description' => 'Enable/disable dark mode support',
            ],
        ];

        foreach ($settings as $settingData) {
            Setting::updateOrCreate(
                ['key' => $settingData['key']],
                $settingData
            );
        }
    }
}
