<?php

namespace App\Support\Bt;

use App\Models\BtInboxMessage;
use App\Models\User;
use Illuminate\Support\Str;

/**
 * Maps a ViperPro user+wallet to the DarazPlay accountInfo shape
 * (captured getPlayerInfo fixture keys, doc 38 / step-3 audit).
 */
class BtAccount
{
    public static function info(User $user, int $currencyTypeId = 8): array
    {
        $wallet = $user->wallet;
        $nowMs = (int) (microtime(true) * 1000);
        $signUpMs = $user->created_at ? (int) (\Carbon\Carbon::parse($user->created_at)->timestamp * 1000) : $nowMs;
        $updateMs = $user->updated_at ? (int) (\Carbon\Carbon::parse($user->updated_at)->timestamp * 1000) : $signUpMs;
        $email = $user->email && !str_ends_with($user->email, '@placeholder.com') ? $user->email : null;
        $phoneDigits = preg_replace('/\D+/', '', (string) ($user->phone ?? ''));
        if (str_starts_with($phoneDigits, '880') && strlen($phoneDigits) > 10) {
            $phoneDigits = substr($phoneDigits, 3);
        }
        $vipLevel = (int) ($wallet->vip_level ?? 0) + 1;
        $points = (int) ($wallet->vip_points ?? 0);

        return [
            'userId' => $user->name,
            'userName' => $user->name,
            'email' => $email,
            'currencyTypeId' => $currencyTypeId,
            'accountGroupNames' => [],
            'balance' => (float) ($wallet->balance ?? 0),
            'accountStatus' => ($user->status ?? 'active') === 'active' && empty($user->banned) ? 1 : 0,
            'isResetPassword' => false,
            'signUpTimestamp' => $signUpMs,
            'updateTimestamp' => $updateMs,
            'lastLoginTimestamp' => $nowMs,
            'alreadyUseKycBonusDocument' => false,
            'friendReferCode' => self::referCode($user),
            'affiliateId' => (int) $user->id,
            'affiliateCode' => self::referCode($user),
            'vipInfo' => [
                'nowVipName' => self::vipName($vipLevel),
                'nowVipLV' => $vipLevel,
                'points' => $points,
            ],
            'vipExInfo' => [
                'nowVipName' => self::vipName($vipLevel),
                'nowVipRequire' => 0,
                'nowVipLV' => $vipLevel,
                'nowVipEx' => $points,
                'nextVipName' => self::vipName($vipLevel + 1),
                'nextVipRequire' => 10000,
                'nowVipPercent' => 0,
                'upgradeInfo' => 'You need 10000.0 VIP Experience to proceed to the ' . self::vipName($vipLevel + 1) . ' level.',
                'showUpgradeInfo' => true,
            ],
            'bonusWalletBalance' => (float) ($wallet->balance_bonus ?? 0),
            'alreadyTurnOnPromotionWallet' => false,
            'providerExtraData' => [],
            'totalMainProviderBalance' => 0,
            'pendingOrdersExist' => false,
            'approvedOrdersExist' => false,
            'hasClaimableRealTimeBonus' => false,
            'isShowReferralBalanceTransfer' => false,
            'unreadMessageCount' => self::unreadCount($user),
            'isAvailableClaimRafCommission' => false,
            'allowReferralCommission' => true,
            'callingCode' => '880',
            'phoneNumber' => $phoneDigits,
            'phoneNumber2' => '',
            'callingCode2' => '880',
            'phoneNumber3' => '',
            'callingCode3' => '880',
            'phoneNumber4' => '',
            'callingCode4' => '880',
            'phoneNumber5' => '',
            'callingCode5' => '880',
            'userHash' => BtJwt::issue($user, $currencyTypeId, 1),
            'inactiveBonusWalletCount' => 0,
        ];
    }

    public static function referCode(User $user): string
    {
        if (!$user->inviter_code) {
            $code = Str::random(8);
            $user->forceFill(['inviter_code' => $code])->saveQuietly();
            return $code;
        }
        return (string) $user->inviter_code;
    }

    private static function unreadCount(User $user): int
    {
        try {
            $readIds = \Illuminate\Support\Facades\DB::table('bt_inbox_reads')
                ->where('user_id', $user->id)
                ->where(fn ($q) => $q->where('is_read', true)->orWhere('is_deleted', true))
                ->pluck('inbox_id');
            return (int) BtInboxMessage::whereNotIn('inbox_id', $readIds->all() ?: [0])->count();
        } catch (\Throwable $e) {
            return 0;
        }
    }

    private static function vipName(int $level): string
    {
        return $level <= 1 ? 'Beginner' : 'Player';
    }
}
