<?php

use App\Http\Controllers\Api\Bt\BtCoreController;
use Illuminate\Support\Facades\Route;

/*
 * DarazPlay bt/v1 adapter routes (integration steps 2+).
 * Included from routes/api.php with prefix bt/v1.
 */

Route::match(['GET', 'POST'], '/__ping', [BtCoreController::class, 'ping'])->name('bt.core.ping');
Route::post('/user/getServerTime', [BtCoreController::class, 'getServerTime'])->name('bt.user.getServerTime');
