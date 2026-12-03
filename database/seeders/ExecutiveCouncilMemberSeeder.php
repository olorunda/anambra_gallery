<?php

namespace Database\Seeders;

use App\Models\ExecutiveCouncilMember;
use Illuminate\Database\Seeder;

class ExecutiveCouncilMemberSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $members = [
            [
                'name' => 'Prof. Charles Chukwuma Soludo, CFR',
                'position' => 'Governor',
                'slug' => 'prof-charles-chukwuma-soludo',
                'image' => 'seed/exec-governor.png',
                'display_order' => 0,
                'biography' => '<p>Prof. Charles Chukwuma Soludo, CFR, is a renowned development economist, former Governor of the Central Bank of Nigeria (CBN), and the Executive Governor of Anambra State since 17 March 2022.</p><p>A distinguished scholar who served as Professor of Economics at the University of Nigeria, Nsukka, and advised international economic institutions, his administration champions the transformation of Anambra into a liveable, prosperous smart mega-city.</p><p>Under the Solution Agenda, the state is investing heavily in urban regeneration, human capital, digital innovation, and interconnected transport infrastructure across all 21 Local Government Areas.</p>',
            ],
            [
                'name' => 'Dr Onyekachukwu Ibezim',
                'position' => 'Deputy Governor',
                'slug' => 'dr-onyekachukwu-ibezim',
                'image' => 'seed/exec-deputy.png',
                'display_order' => 1,
                'biography' => '<p>Dr Onyekachukwu Ibezim serves as the Deputy Governor of Anambra State, bringing medical expertise, grassroots administrative experience, and steadfast policy leadership to the Executive Council.</p><p>He coordinates inter-ministerial delivery across healthcare systems, boundary harmony, and community development initiatives throughout the state.</p>',
            ],
            [
                'name' => 'Prof. Solo Chukwulobelu',
                'position' => 'Secretary to the State Government',
                'slug' => 'prof-solo-chukwulobelu',
                'image' => 'seed/exec-man.png',
                'display_order' => 2,
                'biography' => '<p>As Secretary to the State Government, Prof. Solo Chukwulobelu oversees cabinet coordination, civil service modernization, and strategic execution of the state\'s governance priorities.</p><p>His tenure bridges academic rigour with institutional discipline across Anambra\'s ministries, departments, and agencies.</p>',
            ],
            [
                'name' => 'Hon. Ernest Ezeajughi',
                'position' => 'Chief of Staff to the Governor',
                'slug' => 'hon-ernest-ezeajughi',
                'image' => 'seed/exec-man.png',
                'display_order' => 3,
                'biography' => '<p>Hon. Ernest Ezeajughi serves as Chief of Staff to the Governor, directing executive operations, stakeholder engagement, and strategic project tracking from Government House, Awka.</p><p>He brings global civic leadership experience and a focus on measurable public-sector performance.</p>',
            ],
            [
                'name' => 'Mrs. Ifeoma Okafor',
                'position' => 'Commissioner for Finance & Economic Planning',
                'slug' => 'mrs-ifeoma-okafor',
                'image' => 'seed/exec-woman.png',
                'display_order' => 4,
                'biography' => '<p>Overseeing fiscal sustainability, transparent digital revenue systems, and capital budgeting, Mrs. Ifeoma Okafor ensures Anambra\'s infrastructure and social investments rest on prudent public finance.</p><p>Her ministry partners with development institutions to expand enterprise credit and industrial competitiveness.</p>',
            ],
            [
                'name' => 'Engr. Ifeanyi Okoma',
                'position' => 'Commissioner for Works & Infrastructure',
                'slug' => 'engr-ifeanyi-okoma',
                'image' => 'seed/exec-deputy.png',
                'display_order' => 5,
                'biography' => '<p>Engr. Ifeanyi Okoma leads the design and delivery of strategic highways, flyovers, erosion control works, and civic monuments connecting all three senatorial zones of Anambra State.</p><p>His ministry enforces rigorous engineering standards to ensure roads built today serve generations to come.</p>',
            ],
            [
                'name' => 'Dr Afam Ben Obidike',
                'position' => 'Commissioner for Health',
                'slug' => 'dr-afam-ben-obidike',
                'image' => 'seed/exec-man.png',
                'display_order' => 6,
                'biography' => '<p>Dr Afam Ben Obidike directs Anambra State\'s healthcare transformation, modernising general hospitals, expanding maternal and child health services, and strengthening primary health centres across rural and urban wards.</p><p>Through digital health records and expanded specialist staffing, the ministry brings quality care within reach of every citizen.</p>',
            ],
            [
                'name' => 'Hon. Don Onyenji',
                'position' => 'Commissioner for Culture, Entertainment & Tourism',
                'slug' => 'hon-don-onyenji',
                'image' => 'seed/exec-woman.png',
                'display_order' => 7,
                'biography' => '<p>Championing Anambra\'s creative economy and ancestral heritage, the Ministry of Culture, Entertainment & Tourism curates heritage landmarks such as Ogbunike Caves, Igbo-Ukwu bronze treasures, and the Solution Fun City experience.</p><p>Through cultural festivals and museum preservation, the ministry shares Anambra\'s story with the world.</p>',
            ],
        ];

        foreach ($members as $data) {
            ExecutiveCouncilMember::updateOrCreate(
                ['slug' => $data['slug']],
                [
                    'name' => $data['name'],
                    'position' => $data['position'],
                    'image' => $data['image'],
                    'biography' => $data['biography'],
                    'display_order' => $data['display_order'],
                    'is_active' => true,
                ]
            );
        }
    }
}
