<?php

namespace App\Support\Bt;

use App\Models\User;
use Tymon\JWTAuth\Facades\JWTAuth;

/**
 * Issues DarazPlay-shaped JWTs. Captured payload claims: {ty, un, exp, iat, uc}
 * where un = username, uc = currencyTypeId. sub = user id (tymon standard).
 */
class BtJwt
{
    public static function issue(User $user, int $currencyTypeId = 8): string
    {
        return JWTAuth::claims([
            'ty' => 'PLAYER',
            'un' => $user->name ?: $user->email,
            'uc' => $currencyTypeId,
        ])->fromUser($user);
    }

    public static function payload(string $token): array
    {
        return JWTAuth::setToken($token)->getPayload()->toArray();
    }
}
