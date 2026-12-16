<?php

namespace Database\Seeders;

use App\Models\BtCategory;
use App\Models\BtContent;
use App\Models\BtGame;
use App\Models\BtMessage;
use App\Models\BtPromotion;
use App\Models\BtVendor;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Seeds DarazPlay bt content (step 4) from harvested fixtures.
 * Capture dir: env BT_FIXTURE_DIR or ../../frontend/capture (combined layout).
 * Datasets (games/categories/details): frontend/site/gateway/capture/.
 */
class BtContentSeeder extends Seeder
{
    private string $apiDir;
    private string $datasetDir;

    public function run(): void
    {
        $capture = env('BT_FIXTURE_DIR', base_path('../frontend/capture'));
        $this->apiDir = $capture . '/api/bt/v1';
        $this->datasetDir = base_path('../frontend/site/gateway/capture');

        $this->seedContents();
        $this->seedMessages();
        $this->seedPromotions();
        $this->seedVendors();
        $this->seedCategories();
        $this->seedGames();
    }

    /** @return array<int,array{file:string,json:array,lang:string}> */
    private function fixtureFiles(string $relDir, string $prefix): array
    {
        $dir = $this->apiDir . '/' . $relDir;
        if (!is_dir($dir)) {
            return [];
        }
        $out = [];
        foreach (scandir($dir) as $f) {
            if (!str_starts_with($f, $prefix) || !str_contains($f, '.json') && !is_file($dir . '/' . $f)) {
                continue;
            }
            $path = $dir . '/' . $f;
            if (!is_file($path)) {
                continue;
            }
            $json = json_decode((string) file_get_contents($path), true);
            if (!is_array($json) || !array_key_exists('data', $json)) {
                continue;
            }
            $out[] = [
                'file' => $f,
                'json' => $json,
                'lang' => (($json['message'] ?? '') === 'Success') ? 'en' : 'bn',
            ];
        }
        return $out;
    }

    private function pickByLang(array $files, callable $score): array
    {
        $byLang = [];
        foreach ($files as $f) {
            $lang = $f['lang'];
            if (!isset($byLang[$lang]) || $score($f) > $score($byLang[$lang])) {
                $byLang[$lang] = $f;
            }
        }
        return $byLang;
    }

    private function putContent(string $key, array $byLang): void
    {
        foreach ($byLang as $lang => $f) {
            BtContent::updateOrCreate(
                ['key' => $key, 'locale' => $lang, 'currency_type_id' => 8],
                ['data' => $f['json']['data']]
            );
        }
    }

    private function seedContents(): void
    {
        $plainFirst = fn(array $f) => str_contains($f['file'], '__') ? 0 : 1;
        $maxCount = function (array $f) {
            $d = $f['json']['data'] ?? null;
            return is_array($d) ? count($d) : 0;
        };

        $this->putContent('site_setting', $this->pickByLang($this->fixtureFiles('setting', 'getSiteSetting'), $plainFirst));
        $this->putContent('currency_mapping', $this->pickByLang($this->fixtureFiles('setting', 'getCurrencyMapping'), $plainFirst));
        $this->putContent('customer_service', $this->pickByLang($this->fixtureFiles('setting', 'getCustomerService'), $maxCount));
        $this->putContent('register_setting', $this->pickByLang($this->fixtureFiles('setting', 'getRegisterSetting'), $plainFirst));
        $this->putContent('sign_up_setting', $this->pickByLang($this->fixtureFiles('setting', 'getSignUpSetting'), $plainFirst));
        $this->putContent('change_currency_lang', $this->pickByLang($this->fixtureFiles('setting', 'changeCurrencyLang'), $plainFirst));

        $this->putContent('social_media', $this->pickByLang($this->fixtureFiles('message', 'getSocialMedia'), $plainFirst));
        $this->putContent('featured_games', $this->pickByLang($this->fixtureFiles('message', 'getFeaturedGames'), $plainFirst));
        $this->putContent('promotion_categories', $this->pickByLang($this->fixtureFiles('message', 'getPromotionCategories'), $plainFirst));
        $this->putContent('website_category', $this->pickByLang($this->fixtureFiles('provider', 'getWebsiteCategory'), $plainFirst));
        $this->putContent('jackpot_info', $this->pickByLang($this->fixtureFiles('provider', 'getJackpotInfo'), $plainFirst));
    }

    private function seedMessages(): void
    {
        $byLangId = ['en' => [], 'bn' => []];
        foreach ($this->fixtureFiles('message', 'getMessageByTypes') as $f) {
            foreach ((array) $f['json']['data'] as $rec) {
                if (isset($rec['id']) && !isset($byLangId[$f['lang']][$rec['id']])) {
                    $byLangId[$f['lang']][$rec['id']] = $rec;
                }
            }
        }
        // Details (BN hash fixtures + EN datasets) enrich data_* payloads.
        foreach ($this->fixtureFiles('message', 'getMessageDetailById') as $f) {
            $d = $f['json']['data'];
            if (isset($d['id'])) {
                $byLangId[$f['lang']][$d['id']] = $d;
            }
        }
        foreach (glob($this->datasetDir . '/message_details_en_*.json') ?: [] as $path) {
            foreach ((array) json_decode((string) file_get_contents($path), true) as $d) {
                if (isset($d['id'])) {
                    $byLangId['en'][$d['id']] = $d;
                }
            }
        }

        $ids = array_unique(array_merge(array_keys($byLangId['en']), array_keys($byLangId['bn'])));
        foreach ($ids as $id) {
            $en = $byLangId['en'][$id] ?? null;
            $bn = $byLangId['bn'][$id] ?? null;
            $base = $bn ?? $en;
            BtMessage::updateOrCreate(['message_id' => $id], [
                'message_type' => $base['messageType'] ?? 0,
                'status' => $base['status'] ?? 1,
                'page_type' => $base['pageType'] ?? -1,
                'display_order' => $base['displayOrder'] ?? 0,
                'content_type' => $base['contentType'] ?? 0,
                'start_timestamp' => $base['startTimestamp'] ?? null,
                'end_timestamp' => $base['endTimestamp'] ?? null,
                'title_en' => $en['title'] ?? null,
                'title_bn' => $bn['title'] ?? null,
                'data_en' => $en,
                'data_bn' => $bn,
            ]);
        }
    }

    private function seedPromotions(): void
    {
        $byLangId = ['en' => [], 'bn' => []];
        foreach ($this->fixtureFiles('message', 'getPromotionListByCategories') as $f) {
            foreach ((array) ($f['json']['data']['records'] ?? []) as $rec) {
                if (isset($rec['id']) && !isset($byLangId[$f['lang']][$rec['id']])) {
                    $byLangId[$f['lang']][$rec['id']] = $rec;
                }
            }
        }
        $ids = array_unique(array_merge(array_keys($byLangId['en']), array_keys($byLangId['bn'])));
        foreach ($ids as $id) {
            $en = $byLangId['en'][$id] ?? null;
            $bn = $byLangId['bn'][$id] ?? null;
            $base = $bn ?? $en;
            BtPromotion::updateOrCreate(['message_id' => $id], [
                'message_type' => $base['messageType'] ?? 0,
                'display_order' => $base['displayOrder'] ?? 0,
                'title_en' => $en['title'] ?? null,
                'title_bn' => $bn['title'] ?? null,
                'data_en' => $en,
                'data_bn' => $bn,
            ]);
        }
    }

    private function seedVendors(): void
    {
        foreach ($this->fixtureFiles('provider', 'getVendors') as $f) {
            foreach ((array) $f['json']['data'] as $group) {
                $gt = (int) ($group['gameTypeId'] ?? 0);
                foreach ((array) ($group['vendorList'] ?? []) as $i => $v) {
                    if (empty($v['vendorCode'])) {
                        continue;
                    }
                    BtVendor::updateOrCreate(
                        ['game_type_id' => $gt, 'vendor_code' => $v['vendorCode']],
                        [
                            'vendor_id' => $v['vendorId'] ?? null,
                            'vendor_name' => $v['vendorName'] ?? null,
                            'has_trial_play' => (bool) ($v['hasTrialPlay'] ?? false),
                            'vendor_status' => $v['vendorStatus'] ?? 1,
                            'display_order' => $i,
                        ]
                    );
                }
            }
        }
    }

    private function seedCategories(): void
    {
        foreach (glob($this->datasetDir . '/categories_*_*.json') ?: [] as $path) {
            if (!preg_match('/categories_(\d+)_(\d+)\.json$/', $path, $m)) {
                continue;
            }
            $lang = ((int) $m[1]) === 8 ? 'bn' : 'en';
            $gt = (int) $m[2];
            $j = json_decode((string) file_get_contents($path), true);
            foreach ((array) ($j['data']['categoriesByGroup'] ?? []) as $g) {
                foreach ((array) ($g['categories'] ?? []) as $c) {
                    $attrs = [
                        'group_id' => $g['groupId'] ?? null,
                        'group_is_default' => (bool) ($g['isDefault'] ?? false),
                        'group_is_checkbox' => (bool) ($g['isCheckbox'] ?? false),
                        'name' => $c['name'] ?? null,
                        'display_order' => $c['displayOrder'] ?? 0,
                        'vendor' => $c['vendor'] ?? null,
                    ];
                    $attrs['group_name_' . $lang] = $g['name'] ?? null;
                    $attrs['group_display_' . $lang] = $g['displayName'] ?? null;
                    $attrs['display_name_' . $lang] = $c['displayName'] ?? null;
                    BtCategory::updateOrCreate(
                        ['category_id' => $c['categoryId'], 'game_type_id' => $gt],
                        $attrs
                    );
                }
            }
        }
    }

    private function seedGames(): void
    {
        $seq = 0;
        foreach (glob($this->datasetDir . '/games_seed_*_*.json') ?: [] as $path) {
            $records = json_decode((string) file_get_contents($path), true);
            if (!is_array($records)) {
                continue;
            }
            DB::beginTransaction();
            try {
                foreach ($records as $rec) {
                    $lang = ((int) ($rec['_lang'] ?? 1)) === 8 ? 'bn' : 'en';
                    $existing = BtGame::where('game_id', $rec['gameId'] ?? 0)
                        ->where('game_type_id', $rec['_gt'] ?? $rec['gameTypeId'])
                        ->first();
                    $attrs = [
                        'vendor_id' => $rec['vendorId'] ?? null,
                        'vendor_code' => $rec['vendorCode'] ?? null,
                        'vendor_name' => $rec['vendorName'] ?? null,
                        'trial_play_type' => $rec['trialPlayType'] ?? 0,
                        'game_code' => $rec['gameCode'] ?? null,
                        'game_icon_path' => $rec['gameIconPath'] ?? null,
                        'has_free_spin' => (bool) ($rec['hasFreeSpin'] ?? false),
                    ];
                    $attrs['game_name_' . $lang] = $rec['gameName'] ?? null;
                    if (!$existing) {
                        $attrs['display_order'] = $seq++;
                        $game = BtGame::create(array_merge([
                            'game_id' => $rec['gameId'],
                            'game_type_id' => $rec['_gt'] ?? $rec['gameTypeId'],
                        ], $attrs));
                    } else {
                        $existing->update($attrs);
                        $game = $existing;
                    }
                    if (!empty($rec['_cat'])) {
                        DB::table('bt_game_category')->insertOrIgnore([
                            'bt_game_id' => $game->id,
                            'category_id' => $rec['_cat'],
                            'game_type_id' => $rec['_gt'] ?? $rec['gameTypeId'],
                            'created_at' => now(),
                            'updated_at' => now(),
                        ]);
                    }
                }
                DB::commit();
            } catch (\Throwable $e) {
                DB::rollBack();
                throw $e;
            }
        }
    }
}
