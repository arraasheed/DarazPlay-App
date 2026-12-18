<?php

namespace App\Http\Controllers\Api\Bt;

use App\Http\Controllers\Controller;
use App\Models\BtContent;
use App\Models\BtInboxMessage;
use App\Support\Bt\BtAccount;
use App\Support\Bt\BtLang;
use App\Support\Bt\BtResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Tymon\JWTAuth\Facades\JWTAuth;

/**
 * bt/v1 member endpoints (step 6). Payload-seeded from captured fixtures;
 * user-specific fields overridden from the authenticated user where the
 * fixture shape makes them identifiable. Inbox is fully dynamic (DB reads).
 */
class BtMemberController extends Controller
{
    private function authUser(Request $request)
    {
        try {
            return JWTAuth::parseToken()->authenticate();
        } catch (\Throwable $e) {
            return null;
        }
    }

    private function guarded(Request $request, callable $fn)
    {
        $user = $this->authUser($request);
        if (!$user) {
            $ctx = BtLang::fromRequest($request);
            return BtResponse::error('C0001', 'msg.error.token.invalid', 'Please login again');
        }
        return $fn($user, BtLang::fromRequest($request));
    }

    private function payload(string $key): mixed
    {
        // EN member harvest not available yet: fall back BN payload (documented).
        return BtContent::getData($key, 'bn', 8);
    }

    private function respond(Request $request, string $key, ?callable $override = null): JsonResponse
    {
        return $this->guarded($request, function ($user, $ctx) use ($key, $override) {
            $data = $this->payload($key);
            if ($override && is_array($data)) {
                $data = $override($data, $user);
            }
            return BtResponse::success(BtResponse::rewriteCdn($data), $ctx['locale']);
        });
    }

    public function getProfile(Request $request): JsonResponse
    {
        return $this->respond($request, 'member_user_profile', function (array $data, $user) {
            $acc = BtAccount::info($user);
            $data['userId'] = $acc['userId'];
            $data['userName'] = $acc['userName'];
            $data['email'] = $acc['email'];
            $data['callingCode'] = $acc['callingCode'];
            $data['phoneNumber'] = $acc['phoneNumber'];
            $data['signUpTimestamp'] = $acc['signUpTimestamp'];
            return $data;
        });
    }

    public function getPinStatus(Request $request): JsonResponse
    {
        return $this->respond($request, 'member_user_pin_status');
    }

    public function getPlayerApprovedTxn(Request $request): JsonResponse
    {
        return $this->respond($request, 'member_user_player_approved_txn');
    }

    public function getUnNotifiedTxn(Request $request): JsonResponse
    {
        return $this->respond($request, 'member_user_unnotified_txn');
    }

    public function getVerifyBankPageDetail(Request $request): JsonResponse
    {
        return $this->respond($request, 'member_user_verify_bank', function (array $data, $user) {
            $data['userName'] = $user->name;
            $data['phoneNumber'] = preg_replace('/\D+/', '', (string) $user->phone);
            return $data;
        });
    }

    public function getVerifyDocumentDetailByGroupType(Request $request): JsonResponse
    {
        return $this->respond($request, 'member_user_verify_document');
    }

    public function getRealTimeInfo(Request $request): JsonResponse
    {
        return $this->respond($request, 'member_user_realtime_info');
    }

    // Bonus
    public function getBonusWalletList(Request $request): JsonResponse { return $this->respond($request, 'member_bonus_wallet_list'); }
    public function getMyPromotionList(Request $request): JsonResponse { return $this->respond($request, 'member_bonus_my_promotions'); }
    public function getMyRewardsList(Request $request): JsonResponse { return $this->respond($request, 'member_bonus_my_rewards'); }
    public function getVoucherListWithLatestStatus(Request $request): JsonResponse { return $this->respond($request, 'member_bonus_vouchers'); }
    public function getMissionData(Request $request): JsonResponse { return $this->respond($request, 'member_bonus_missions'); }
    public function getTicketList(Request $request): JsonResponse { return $this->respond($request, 'member_bonus_tickets'); }
    public function getTurnoverList(Request $request): JsonResponse { return $this->respond($request, 'member_bonus_turnover'); }
    public function getDailyStreakChallengeData(Request $request): JsonResponse { return $this->respond($request, 'member_bonus_daily_streak'); }
    public function getRealTimeBonusData(Request $request): JsonResponse { return $this->respond($request, 'member_bonus_realtime'); }
    public function getRealTimeRescueData(Request $request): JsonResponse { return $this->respond($request, 'member_bonus_rescue'); }
    public function getReferBonus(Request $request): JsonResponse { return $this->respond($request, 'member_bonus_refer'); }

    // VIP
    public function getPointExchangeSetting(Request $request): JsonResponse
    {
        return $this->respond($request, 'member_vip_point_exchange', function (array $data, $user) {
            $data['userPoints'] = (int) ($user->wallet->vip_points ?? 0);
            $data['userVipLv'] = (int) ($user->wallet->vip_level ?? 0) + 1;
            return $data;
        });
    }
    public function getVipExperienceHistory(Request $request): JsonResponse { return $this->respond($request, 'member_vip_experience_history'); }
    public function getVipPointReceivedHistory(Request $request): JsonResponse { return $this->respond($request, 'member_vip_points_received'); }

    // Referral
    public function getRafSettingData(Request $request): JsonResponse { return $this->respond($request, 'member_referral_setting'); }
    public function getSiteRafRecordData(Request $request): JsonResponse { return $this->respond($request, 'member_referral_site_records'); }
    public function getUserRafDetailData(Request $request): JsonResponse { return $this->respond($request, 'member_referral_detail'); }
    public function getUserRafProfileData(Request $request): JsonResponse
    {
        return $this->respond($request, 'member_referral_profile', function (array $data, $user) {
            $data['recommend'] = BtAccount::referCode($user);
            return $data;
        });
    }

    // Inbox (dynamic)
    public function getInboxList(Request $request): JsonResponse
    {
        return $this->guarded($request, function ($user, $ctx) {
            $page = max(1, (int) request()->input('currentPage', 1));
            $pageSize = max(1, (int) request()->input('pageSize', 10));

            $reads = DB::table('bt_inbox_reads')
                ->where('user_id', $user->id)
                ->get()
                ->keyBy('inbox_id');

            $query = BtInboxMessage::query()
                ->when($reads->isNotEmpty(), function ($q) use ($reads) {
                    $q->whereNotIn('inbox_id', $reads->where('is_deleted', true)->pluck('inbox_id')->all() ?: [0]);
                })
                ->orderByDesc('create_timestamp');

            $total = $query->count();
            $rows = $query->forPage($page, $pageSize)->get();

            $records = $rows->map(function (BtInboxMessage $m) use ($reads) {
                $read = $reads->get($m->inbox_id);
                return [
                    'inboxId' => $m->inbox_id,
                    'isRead' => (bool) ($read->is_read ?? false),
                    'inboxTypeId' => $m->inbox_type_id,
                    'createTimestamp' => $m->create_timestamp,
                    'updateTimestamp' => $m->update_timestamp,
                    'templateSeq' => $m->template_seq,
                    'title' => $m->title,
                    'message' => $m->message,
                    'contentId' => $m->content_id,
                ];
            })->values()->all();

            return BtResponse::success(BtResponse::rewriteCdn([
                'pageInfo' => [
                    'totalPage' => (int) ceil($total / $pageSize),
                    'currentPage' => $page,
                    'totalRecords' => $total,
                    'perPageSize' => $pageSize,
                ],
                'searchAfter' => null,
                'records' => $records,
            ]), $ctx['locale']);
        });
    }

    public function readInbox(Request $request): JsonResponse
    {
        return $this->guarded($request, function ($user, $ctx) {
            $id = request()->input('inboxId') ?? request()->input('id');
            if ($id) {
                DB::table('bt_inbox_reads')->updateOrInsert(
                    ['user_id' => $user->id, 'inbox_id' => $id],
                    ['is_read' => true, 'updated_at' => now(), 'created_at' => now()]
                );
            }
            return BtResponse::success(new \stdClass(), $ctx['locale']);
        });
    }

    public function deleteInbox(Request $request): JsonResponse
    {
        return $this->guarded($request, function ($user, $ctx) {
            $id = request()->input('inboxId') ?? request()->input('id');
            if ($id) {
                DB::table('bt_inbox_reads')->updateOrInsert(
                    ['user_id' => $user->id, 'inbox_id' => $id],
                    ['is_deleted' => true, 'updated_at' => now(), 'created_at' => now()]
                );
            }
            return BtResponse::success(new \stdClass(), $ctx['locale']);
        });
    }
}
