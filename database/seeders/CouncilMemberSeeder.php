<?php

namespace Database\Seeders;

use App\Models\CouncilMember;
use Illuminate\Database\Seeder;

class CouncilMemberSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $members = [
            [
                'name' => 'Prof. Charles Chukwuma Soludo',
                'slug' => 'prof-charles-soludo',
                'position' => 'Governor',
                'image' => '/storage/seed/exec-governor.png',
                'biography' => [
                    'Prof. Charles Chukwuma Soludo, CFR (born 28 July 1960) is a Nigerian politician and economics professor who serves as the fifth democratic Governor of Anambra State since 17 March 2022.',
                    'On 9 November 2021, Prof. Soludo, representing the All Progressives Grand Alliance, was declared winner of the 2021 Anambra State gubernatorial election.',
                    'Prof. Soludo is a former Governor and Chairman of the Board of Directors of the Central Bank of Nigeria (CBN), appointed on 29 May 2004.',
                ],
                'sort_order' => 1,
            ],
            [
                'name' => 'Dr Onyekachukwu Ibezim',
                'slug' => 'dr-onyekachukwu-ibezim',
                'position' => 'Deputy Governor',
                'image' => '/storage/seed/exec-deputy.png',
                'biography' => [
                    'Dr Onyekachukwu Ibezim serves as the Deputy Governor of Anambra State, bringing extensive experience in public administration and governance to the executive council.',
                    'He has been instrumental in implementing key policy initiatives and supporting the governor\'s vision for the transformation of Anambra State.',
                ],
                'sort_order' => 2,
            ],
        ];

        foreach ($members as $memberData) {
            CouncilMember::updateOrCreate(
                ['slug' => $memberData['slug']],
                [
                    'name' => $memberData['name'],
                    'position' => $memberData['position'],
                    'image' => $memberData['image'],
                    'biography' => $memberData['biography'],
                    'sort_order' => $memberData['sort_order'],
                    'is_active' => true,
                ]
            );
        }
    }
}
