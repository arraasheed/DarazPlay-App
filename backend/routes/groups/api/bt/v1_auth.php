<?php

use App\Http\Controllers\Api\Bt\BtAuthController;
use Illuminate\Support\Facades\Route;

/*
 * DarazPlay bt auth routes (v1). Included from routes/api.php with prefix bt/v1.
 */

Route::match(['GET', 'POST'], '/user/getPlayerInfo', [BtAuthController::class, 'getPlayerInfo'])->name('bt.user.getPlayerInfo');
Route::post('/user/refreshToken', [BtAuthController::class, 'refreshToken'])->name('bt.user.refreshToken');
Route::post('/user/logout', [BtAuthController::class, 'logout'])->name('bt.user.logout');
