<?php

namespace App\Support\Bt;

use App\Models\User;
use Tymon\JWTAuth\Facades\JWTAuth;

/**
 * DarazPlay-shaped JWTs. Captured payload: {ty, un, exp, iat, uc}
 * ty=1 access (20d), ty=0 refresh (60d), uc=currencyTypeId, sub=user id.
 */
class BtJwt
{
    public static function issue(User $user, int $currencyTypeId = 8, int $ty = 1): string
    {
        $ttlSeconds = $ty === 0 ? 60 * 24 * 3600 : 60 * 24 * 20 * 60;

        return JWTAuth::claims([
            'ty' => $ty,
            'un' => $user->name ?: $user->email,
            'uc' => $currencyTypeId,
            'exp' => time() + $ttlSeconds,
        ])->fromUser($user);
    }

    public static function pair(User $user, int $currencyTypeId = 8): array
    {
        return [
            'accessToken' => self::issue($user, $currencyTypeId, 1),
            'refreshToken' => self::issue($user, $currencyTypeId, 0),
        ];
    }

    public static function payload(string $token): array
    {
        return JWTAuth::setToken($token)->getPayload()->toArray();
    }
}
