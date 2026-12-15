<?php

namespace App\Http\Controllers\Api\Bt;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Models\User;
use App\Models\Wallet;
use App\Support\Bt\BtAccount;
use App\Support\Bt\BtJwt;
use App\Support\Bt\BtLang;
use App\Support\Bt\BtResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Tymon\JWTAuth\Facades\JWTAuth;

/**
 * DarazPlay bt auth contract (doc 38):
 * login/register -> data = accountInfo + accessToken + refreshToken (+successMsg on register)
 * getPlayerInfo  -> data = accountInfo
 * refreshToken   -> data {accessToken, refreshToken}
 */
class BtAuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $account = trim((string) ($request->input('userId') ?? $request->input('userName') ?? $request->input('username') ?? $request->input('email') ?? $request->input('phone') ?? ''));
        $password = (string) ($request->input('password') ?? '');

        $user = User::where('name', $account)
            ->orWhere('email', $account)
            ->orWhere('phone', preg_replace('/\D+/', '', $account))
            ->first();

        if (!$user || !Hash::check($password, $user->password)) {
            return BtResponse::error('C0001', 'msg.error.login.failed', 'Invalid username or password', 'password');
        }

        $user->forceFill(['logged_in' => 1])->saveQuietly();
        $data = BtAccount::info($user, $ctx['currencyTypeId']);
        $data = array_merge($data, BtJwt::pair($user, $ctx['currencyTypeId']));

        return BtResponse::success($data, $ctx['locale']);
    }

    public function register(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $name = trim((string) ($request->input('userId') ?? $request->input('userName') ?? $request->input('username') ?? $request->input('name') ?? ''));
        $password = (string) ($request->input('password') ?? '');
        $email = trim((string) ($request->input('email') ?? ''));
        $callingCode = preg_replace('/\D+/', '', (string) ($request->input('callingCode') ?? '880'));
        $phoneRaw = preg_replace('/\D+/', '', (string) ($request->input('phone') ?? $request->input('phoneNumber') ?? ''));
        // Strip calling code prefix so stored phoneNumber matches fixture style (no 880).
        $phone = $phoneRaw;
        if ($callingCode && str_starts_with($phone, $callingCode) && strlen($phone) > strlen($callingCode) + 6) {
            $phone = substr($phone, strlen($callingCode));
        }

        if ($name === '' || $password === '' || $phone === '') {
            return BtResponse::error('C0001', 'msg.error.validation.fieldNotValid', 'Missing required fields', 'userName');
        }
        if (User::where('name', $name)->exists()) {
            return BtResponse::error('C0001', 'msg.error.register.usernameExists', 'Username already exists', 'userName');
        }
        if ($email !== '' && User::where('email', $email)->exists()) {
            return BtResponse::error('C0001', 'msg.error.register.emailExists', 'Email already exists', 'email');
        }
        if (User::where('phone', $phone)->exists()) {
            return BtResponse::error('C0001', 'msg.error.register.phoneExists', 'Phone number already registered', 'phone');
        }

        $setting = Setting::first();
        $user = User::create([
            'name' => $name,
            'password' => $password, // hashed cast on model
            'phone' => $phone,
            'email' => $email !== '' ? $email : $phone . '@placeholder.com',
            'affiliate_revenue_share' => $setting->revshare_percentage ?? 0,
            'affiliate_cpa' => $setting->cpa_value ?? 0,
            'affiliate_baseline' => $setting->cpa_baseline ?? 0,
            'language' => $ctx['locale'],
            'status' => 'active',
        ]);

        $referrerCode = (string) ($request->input('friendReferrerCode') ?? $request->input('referrerCode') ?? $request->input('inviterCode') ?? '');
        if ($referrerCode !== '') {
            $inviter = User::where('inviter_code', $referrerCode)->first();
            if ($inviter) {
                $user->forceFill(['inviter' => $inviter->id])->saveQuietly();
            }
        }

        Wallet::firstOrCreate(['user_id' => $user->id], [
            'currency' => $setting->currency_code ?? 'BDT',
            'symbol' => $setting->prefix ?? '৳',
            'active' => 1,
        ]);

        $data = BtAccount::info($user, $ctx['currencyTypeId']);
        $data = array_merge($data, BtJwt::pair($user, $ctx['currencyTypeId']), [
            'successMsg' => $ctx['locale'] === 'bn' ? 'সফলভাবে নিবন্ধন সম্পন্ন হয়েছে' : 'Registration successful',
        ]);

        return BtResponse::success($data, $ctx['locale']);
    }

    public function refreshToken(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $token = $request->input('refreshToken') ?: $request->bearerToken();
        if (!$token) {
            return BtResponse::error('C0001', 'msg.error.token.missing', 'Token missing');
        }
        try {
            $payload = BtJwt::payload($token);
            $user = User::find($payload['sub'] ?? null);
            if (!$user) {
                throw new \Exception('user not found');
            }
        } catch (\Throwable $e) {
            return BtResponse::error('C0001', 'msg.error.token.invalid', 'Invalid token');
        }

        return BtResponse::success(BtJwt::pair($user, $ctx['currencyTypeId']), $ctx['locale']);
    }

    public function logout(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $token = $request->bearerToken();
        if ($token) {
            try {
                JWTAuth::invalidate($token);
            } catch (\Throwable $e) {
                // already invalid — logout stays idempotent
            }
        }

        return BtResponse::success(new \stdClass(), $ctx['locale']);
    }

    public function getPlayerInfo(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        try {
            $user = JWTAuth::parseToken()->authenticate();
        } catch (\Throwable $e) {
            $user = null;
        }
        if (!$user) {
            return BtResponse::error('C0001', 'msg.error.token.invalid', 'Please login again');
        }

        return BtResponse::success(BtAccount::info($user, $ctx['currencyTypeId']), $ctx['locale']);
    }
}
