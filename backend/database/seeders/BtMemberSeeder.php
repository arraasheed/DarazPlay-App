<?php

namespace Database\Seeders;

use App\Models\BtContent;
use App\Models\BtInboxMessage;
use Illuminate\Database\Seeder;

/**
 * Seeds bt member-page payloads (step 6) from captured auth fixtures.
 * Fixtures are BN (captured on /bd/bn); EN locale falls back to BN payload
 * in controllers until EN member harvest is available.
 */
class BtMemberSeeder extends Seeder
{
    /** endpoint (dir/prefix) => bt_contents key */
    private array $map = [
        'user/getProfile' => 'member_user_profile',
        'user/getPinStatus' => 'member_user_pin_status',
        'user/getPlayerApprovedTxn' => 'member_user_player_approved_txn',
        'user/getUnNotifiedTxn' => 'member_user_unnotified_txn',
        'user/getVerifyBankPageDetail' => 'member_user_verify_bank',
        'user/getVerifyDocumentDetailByGroupType' => 'member_user_verify_document',
        'user/getRealTimeInfo' => 'member_user_realtime_info',
        'bonus/getBonusWalletList' => 'member_bonus_wallet_list',
        'bonus/getMyPromotionList' => 'member_bonus_my_promotions',
        'bonus/getMyRewardsList' => 'member_bonus_my_rewards',
        'bonus/getVoucherListWithLatestStatus' => 'member_bonus_vouchers',
        'bonus/getMissionData' => 'member_bonus_missions',
        'bonus/getTicketList' => 'member_bonus_tickets',
        'bonus/getTurnoverList' => 'member_bonus_turnover',
        'bonus/getDailyStreakChallengeData' => 'member_bonus_daily_streak',
        'bonus/getRealTimeBonusData' => 'member_bonus_realtime',
        'bonus/getRealTimeRescueData' => 'member_bonus_rescue',
        'bonus/getReferBonus' => 'member_bonus_refer',
        'vip/getPointExchangeSetting' => 'member_vip_point_exchange',
        'vip/getVipExperienceHistory' => 'member_vip_experience_history',
        'vip/getVipPointReceivedHistory' => 'member_vip_points_received',
        'referral/getRafSettingData' => 'member_referral_setting',
        'referral/getSiteRafRecordData' => 'member_referral_site_records',
        'referral/getUserRafProfileData' => 'member_referral_profile',
        'referral/getUserRafDetailData' => 'member_referral_detail',
    ];

    public function run(): void
    {
        $capture = env('BT_FIXTURE_DIR', base_path('../frontend/capture'));
        $api = $capture . '/api/bt/v1';

        foreach ($this->map as $rel => $key) {
            [$dirName, $prefix] = explode('/', $rel);
            $dir = $api . '/' . $dirName;
            if (!is_dir($dir)) {
                continue;
            }
            foreach (scandir($dir) as $f) {
                if (!str_starts_with($f, $prefix)) {
                    continue;
                }
                $j = json_decode((string) file_get_contents($dir . '/' . $f), true);
                if (!is_array($j) || !array_key_exists('data', $j)) {
                    continue;
                }
                $lang = (($j['message'] ?? '') === 'Success') ? 'en' : 'bn';
                // First fixture per locale wins (auth hash variants share shape).
                BtContent::firstOrCreate(
                    ['key' => $key, 'locale' => $lang, 'currency_type_id' => 8],
                    ['data' => $j['data']]
                );
            }
        }

        // Inbox messages (structured) from getInboxList fixture records.
        $inboxDir = $api . '/user';
        foreach (scandir($inboxDir) as $f) {
            if (!str_starts_with($f, 'getInboxList')) {
                continue;
            }
            $j = json_decode((string) file_get_contents($inboxDir . '/' . $f), true);
            foreach ((array) ($j['data']['records'] ?? []) as $rec) {
                if (!isset($rec['inboxId'])) {
                    continue;
                }
                BtInboxMessage::updateOrCreate(['inbox_id' => $rec['inboxId']], [
                    'inbox_type_id' => $rec['inboxTypeId'] ?? 0,
                    'title' => $rec['title'] ?? null,
                    'message' => $rec['message'] ?? null,
                    'content_id' => $rec['contentId'] ?? null,
                    'template_seq' => $rec['templateSeq'] ?? 0,
                    'create_timestamp' => $rec['createTimestamp'] ?? null,
                    'update_timestamp' => $rec['updateTimestamp'] ?? null,
                ]);
            }
        }
    }
}
