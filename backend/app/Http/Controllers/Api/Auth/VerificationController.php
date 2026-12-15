<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;

class VerificationController extends Controller
{
    /**
     * Send WhatsApp OTP
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function sendWhatsAppOTP(Request $request)
    {
        $rules = [
            'phone' => 'required|string',
        ];

        $validator = Validator::make($request->all(), $rules);
        if ($validator->fails()) {
            return response()->json($validator->errors(), 400);
        }

        $phone = \Helper::soNumero($request->phone);

        // Check if phone number is already verified by another user
        $exists = User::where('withdrawal_phone', $phone)->where('id', '!=', auth('api')->id())->exists();
        if ($exists) {
            return response()->json(['error' => 'This phone number is already registered for withdrawal by another user.'], 400);
        }

        $code = sprintf("%06d", mt_rand(100000, 999999));
        Cache::put('otp_whatsapp_' . $phone, $code, now()->addMinutes(10));

        // Mock WhatsApp API gateway handler: Log to laravel.log
        Log::info("=== MOCK WHATSAPP OTP GATEWAY ===");
        Log::info("Sending OTP {$code} to WhatsApp: {$phone}");
        Log::info("=================================");

        $responseData = [
            'success' => true,
            'message' => 'WhatsApp verification code sent successfully.'
        ];

        // Return code in response during local development for easy testing
        if (config('app.env') === 'local') {
            $responseData['code'] = $code;
        }

        return response()->json($responseData, 200);
    }

    /**
     * Send Email OTP
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function sendEmailOTP(Request $request)
    {
        $email = $request->email;
        if (empty($email)) {
            $user = auth('api')->user();
            if ($user) {
                $email = $user->email;
            }
        }

        if (empty($email)) {
            return response()->json(['error' => 'Email is required.'], 400);
        }

        $code = sprintf("%06d", mt_rand(100000, 999999));
        Cache::put('otp_email_' . $email, $code, now()->addMinutes(10));

        $mailSent = false;
        try {
            Mail::send('emails.otp', ['code' => $code], function ($message) use ($email) {
                $message->to($email);
                $message->subject('Viper Pro Security Verification Code');
            });
            $mailSent = true;
        } catch (\Exception $e) {
            Log::warning("Real email send failed, falling back to mock logging. Error: " . $e->getMessage());
        }

        // Log the email OTP
        Log::info("=== EMAIL OTP GATEWAY ===");
        Log::info("Sending OTP {$code} to Email: {$email} (Mail Status: " . ($mailSent ? "SENT" : "MOCKED/FAILED") . ")");
        Log::info("=========================");

        $responseData = [
            'success' => true,
            'message' => $mailSent ? 'Email verification code sent successfully.' : 'Email verification code simulated (see logs).'
        ];

        if (config('app.env') === 'local') {
            $responseData['code'] = $code;
        }

        return response()->json($responseData, 200);
    }

    /**
     * Bind Withdrawal Phone (Verify WhatsApp OTP and update user profile)
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function bindWithdrawalPhone(Request $request)
    {
        $rules = [
            'phone' => 'required|string',
            'code'  => 'required|string|size:6',
        ];

        $validator = Validator::make($request->all(), $rules);
        if ($validator->fails()) {
            return response()->json($validator->errors(), 400);
        }

        $phone = \Helper::soNumero($request->phone);
        $cachedCode = Cache::get('otp_whatsapp_' . $phone);

        if (!$cachedCode || $cachedCode !== $request->code) {
            return response()->json(['error' => 'Invalid or expired verification code.'], 400);
        }

        // Uniqueness check
        $exists = User::where('withdrawal_phone', $phone)->where('id', '!=', auth('api')->id())->exists();
        if ($exists) {
            return response()->json(['error' => 'This phone number is already registered for withdrawal by another user.'], 400);
        }

        $user = auth('api')->user();
        if (!$user) {
            return response()->json(['error' => 'Unauthenticated.'], 401);
        }

        $user->withdrawal_phone = $phone;
        $user->phone_verified_at = now();
        $user->save();

        Cache::forget('otp_whatsapp_' . $phone);

        return response()->json([
            'success' => true,
            'message' => 'Withdrawal phone number verified and bound successfully.',
            'user' => $user
        ], 200);
    }

    /**
     * Verify Email OTP
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function verifyEmailOTP(Request $request)
    {
        $rules = [
            'code'  => 'required|string|size:6',
        ];

        $validator = Validator::make($request->all(), $rules);
        if ($validator->fails()) {
            return response()->json($validator->errors(), 400);
        }

        $user = auth('api')->user();
        if (!$user) {
            return response()->json(['error' => 'Unauthenticated.'], 401);
        }

        $email = $user->email;
        $cachedCode = Cache::get('otp_email_' . $email);

        if (!$cachedCode || $cachedCode !== $request->code) {
            return response()->json(['error' => 'Invalid or expired verification code.'], 400);
        }

        $user->email_verified_at = now();
        $user->save();

        Cache::forget('otp_email_' . $email);

        return response()->json([
            'success' => true,
            'message' => 'Email verified successfully.',
            'user' => $user
        ], 200);
    }
}
