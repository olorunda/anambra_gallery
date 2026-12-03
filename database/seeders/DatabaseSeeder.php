<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'password' => bcrypt('password'),
                'email_verified_at' => now(),
            ]
        );

        $this->call([
            AchievementSeeder::class,
            CouncilMemberSeeder::class,
            ExecutiveCouncilMemberSeeder::class,
            PageSeeder::class,
            ArtifactSeeder::class,
            SettingSeeder::class,
        ]);
    }
}
