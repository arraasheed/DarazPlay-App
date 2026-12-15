<?php

use App\Http\Controllers\Api\Bt\BtAuthController;
use Illuminate\Support\Facades\Route;

/*
 * DarazPlay bt auth routes (v2_1). Included from routes/api.php with prefix bt/v2_1.
 */

Route::post('/user/login', [BtAuthController::class, 'login'])->name('bt.user.login');
Route::post('/user/register', [BtAuthController::class, 'register'])->name('bt.user.register');
