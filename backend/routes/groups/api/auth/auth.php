<?php

use App\Http\Controllers\Api\Auth\AuthController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'api'], function () {

    Route::post('login', [AuthController::class, 'login']);
    Route::post('register', [AuthController::class, 'register']);

    Route::post('forget-password', [AuthController::class, 'submitForgetPassword']);
    Route::post('reset-password/{token}', [AuthController::class, 'submitResetPassword']);

    Route::group(['middleware' => ['auth.jwt']], function () {
        Route::get('verify', [AuthController::class, 'verify']); // verifica se está autenticado
        Route::post('refresh', [AuthController::class, 'refresh']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::post('me', [AuthController::class, 'me']);

        // Verification routes
        Route::post('send-whatsapp-otp', [\App\Http\Controllers\Api\Auth\VerificationController::class, 'sendWhatsAppOTP']);
        Route::post('send-email-otp', [\App\Http\Controllers\Api\Auth\VerificationController::class, 'sendEmailOTP']);
        Route::post('bind-withdrawal-phone', [\App\Http\Controllers\Api\Auth\VerificationController::class, 'bindWithdrawalPhone']);
        Route::post('verify-email-otp', [\App\Http\Controllers\Api\Auth\VerificationController::class, 'verifyEmailOTP']);
    });
});
