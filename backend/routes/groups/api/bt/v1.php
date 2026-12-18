<?php

use App\Http\Controllers\Api\Bt\BtCoreController;
use App\Http\Controllers\Api\Bt\BtMessageController;
use App\Http\Controllers\Api\Bt\BtProviderController;
use App\Http\Controllers\Api\Bt\BtSettingController;
use Illuminate\Support\Facades\Route;

/*
 * DarazPlay bt/v1 adapter routes (integration steps 2+).
 * Included from routes/api.php with prefix bt/v1.
 */

Route::match(['GET', 'POST'], '/__ping', [BtCoreController::class, 'ping'])->name('bt.core.ping');
Route::post('/user/getServerTime', [BtCoreController::class, 'getServerTime'])->name('bt.user.getServerTime');

// Setting (step 4)
Route::match(['GET', 'POST'], '/setting/getSiteSetting', [BtSettingController::class, 'getSiteSetting'])->name('bt.setting.getSiteSetting');
Route::match(['GET', 'POST'], '/setting/getCurrencyMapping', [BtSettingController::class, 'getCurrencyMapping'])->name('bt.setting.getCurrencyMapping');
Route::match(['GET', 'POST'], '/setting/getCustomerService', [BtSettingController::class, 'getCustomerService'])->name('bt.setting.getCustomerService');
Route::match(['GET', 'POST'], '/setting/getRegisterSetting', [BtSettingController::class, 'getRegisterSetting'])->name('bt.setting.getRegisterSetting');
Route::match(['GET', 'POST'], '/setting/getSignUpSetting', [BtSettingController::class, 'getSignUpSetting'])->name('bt.setting.getSignUpSetting');
Route::match(['GET', 'POST'], '/setting/changeCurrencyLang', [BtSettingController::class, 'changeCurrencyLang'])->name('bt.setting.changeCurrencyLang');

// Message (step 4)
Route::match(['GET', 'POST'], '/message/getMessageByTypes', [BtMessageController::class, 'getMessageByTypes'])->name('bt.message.getMessageByTypes');
Route::match(['GET', 'POST'], '/message/getMessageDetailById', [BtMessageController::class, 'getMessageDetailById'])->name('bt.message.getMessageDetailById');
Route::match(['GET', 'POST'], '/message/getFeaturedGames', [BtMessageController::class, 'getFeaturedGames'])->name('bt.message.getFeaturedGames');
Route::match(['GET', 'POST'], '/message/getPromotionCategories', [BtMessageController::class, 'getPromotionCategories'])->name('bt.message.getPromotionCategories');
Route::match(['GET', 'POST'], '/message/getPromotionListByCategories', [BtMessageController::class, 'getPromotionListByCategories'])->name('bt.message.getPromotionListByCategories');
Route::match(['GET', 'POST'], '/message/getSocialMedia', [BtSettingController::class, 'getSocialMedia'])->name('bt.message.getSocialMedia');

// Provider (step 4)
Route::match(['GET', 'POST'], '/provider/getWebsiteCategory', [BtProviderController::class, 'getWebsiteCategory'])->name('bt.provider.getWebsiteCategory');
Route::match(['GET', 'POST'], '/provider/getCategoriesByGroup', [BtProviderController::class, 'getCategoriesByGroup'])->name('bt.provider.getCategoriesByGroup');
Route::match(['GET', 'POST'], '/provider/getVendors', [BtProviderController::class, 'getVendors'])->name('bt.provider.getVendors');
Route::match(['GET', 'POST'], '/provider/getGameListByCategory', [BtProviderController::class, 'getGameListByCategory'])->name('bt.provider.getGameListByCategory');
Route::match(['GET', 'POST'], '/provider/getGameListByKeyWord', [BtProviderController::class, 'getGameListByKeyWord'])->name('bt.provider.getGameListByKeyWord');
Route::match(['GET', 'POST'], '/provider/getJackpotInfo', [BtProviderController::class, 'getJackpotInfo'])->name('bt.provider.getJackpotInfo');
Route::match(['GET', 'POST'], '/provider/getGameUrl', [BtProviderController::class, 'getGameUrl'])->name('bt.provider.getGameUrl');
Route::match(['GET', 'POST'], '/provider/getTrailGameUrl', [BtProviderController::class, 'getGameUrl'])->name('bt.provider.getTrailGameUrl');
