<?php

use App\Http\Controllers\Api\Bt\BtMemberController;
use Illuminate\Support\Facades\Route;

/*
 * DarazPlay bt/v1 member routes (step 6). Included with prefix bt/v1.
 * All require Bearer JWT (envelope error otherwise).
 */

$m = function (string $path, string $method) {
    Route::match(['GET', 'POST'], $path, [BtMemberController::class, $method]);
};

$m('/user/getProfile', 'getProfile');
$m('/user/getInboxList', 'getInboxList');
$m('/user/readInbox', 'readInbox');
$m('/user/deleteInbox', 'deleteInbox');
$m('/user/getPinStatus', 'getPinStatus');
$m('/user/getPlayerApprovedTxn', 'getPlayerApprovedTxn');
$m('/user/getUnNotifiedTxn', 'getUnNotifiedTxn');
$m('/user/getVerifyBankPageDetail', 'getVerifyBankPageDetail');
$m('/user/getVerifyDocumentDetailByGroupType', 'getVerifyDocumentDetailByGroupType');
$m('/user/getRealTimeInfo', 'getRealTimeInfo');

$m('/bonus/getBonusWalletList', 'getBonusWalletList');
$m('/bonus/getMyPromotionList', 'getMyPromotionList');
$m('/bonus/getMyRewardsList', 'getMyRewardsList');
$m('/bonus/getVoucherListWithLatestStatus', 'getVoucherListWithLatestStatus');
$m('/bonus/getMissionData', 'getMissionData');
$m('/bonus/getTicketList', 'getTicketList');
$m('/bonus/getTurnoverList', 'getTurnoverList');
$m('/bonus/getDailyStreakChallengeData', 'getDailyStreakChallengeData');
$m('/bonus/getRealTimeBonusData', 'getRealTimeBonusData');
$m('/bonus/getRealTimeRescueData', 'getRealTimeRescueData');
$m('/bonus/getReferBonus', 'getReferBonus');

$m('/vip/getPointExchangeSetting', 'getPointExchangeSetting');
$m('/vip/getVipExperienceHistory', 'getVipExperienceHistory');
$m('/vip/getVipPointReceivedHistory', 'getVipPointReceivedHistory');

$m('/referral/getRafSettingData', 'getRafSettingData');
$m('/referral/getSiteRafRecordData', 'getSiteRafRecordData');
$m('/referral/getUserRafProfileData', 'getUserRafProfileData');
$m('/referral/getUserRafDetailData', 'getUserRafDetailData');
