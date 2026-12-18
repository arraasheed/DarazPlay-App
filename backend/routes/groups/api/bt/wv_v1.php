<?php

use App\Http\Controllers\Api\Bt\BtAuthController;
use App\Http\Controllers\Api\Bt\BtCoreController;
use App\Http\Controllers\Api\Bt\BtMessageController;
use App\Http\Controllers\Api\Bt\BtProviderController;
use App\Http\Controllers\Api\Bt\BtSettingController;
use Illuminate\Support\Facades\Route;

/*
 * JeetBuzz wv/v1 aliases onto the same bt controllers (step 10 parity
 * groundwork). JeetBuzz frontend demo (JitBuzz serve.js) proxies these
 * when BT_BACKEND_URL is set; default fixture mode is unchanged.
 * Included from routes/api.php with prefix wv/v1.
 */

Route::match(['GET', 'POST'], '/user/login', [BtAuthController::class, 'login'])->name('wv.user.login');
Route::match(['GET', 'POST'], '/user/register', [BtAuthController::class, 'register'])->name('wv.user.register');
Route::post('/user/refreshToken', [BtAuthController::class, 'refreshToken'])->name('wv.user.refreshToken');
Route::post('/user/logout', [BtAuthController::class, 'logout'])->name('wv.user.logout');
Route::match(['GET', 'POST'], '/user/getPlayerInfo', [BtAuthController::class, 'getPlayerInfo'])->name('wv.user.getPlayerInfo');
Route::post('/user/getServerTime', [BtCoreController::class, 'getServerTime'])->name('wv.user.getServerTime');

Route::match(['GET', 'POST'], '/setting/getSiteSetting', [BtSettingController::class, 'getSiteSetting'])->name('wv.setting.getSiteSetting');
Route::match(['GET', 'POST'], '/setting/getCurrencyMapping', [BtSettingController::class, 'getCurrencyMapping'])->name('wv.setting.getCurrencyMapping');
Route::match(['GET', 'POST'], '/setting/getCustomerService', [BtSettingController::class, 'getCustomerService'])->name('wv.setting.getCustomerService');

Route::match(['GET', 'POST'], '/message/getMessageByTypes', [BtMessageController::class, 'getMessageByTypes'])->name('wv.message.getMessageByTypes');
Route::match(['GET', 'POST'], '/message/getFeaturedGames', [BtMessageController::class, 'getFeaturedGames'])->name('wv.message.getFeaturedGames');
Route::match(['GET', 'POST'], '/message/getPromotionCategories', [BtMessageController::class, 'getPromotionCategories'])->name('wv.message.getPromotionCategories');
Route::match(['GET', 'POST'], '/message/getPromotionListByCategories', [BtMessageController::class, 'getPromotionListByCategories'])->name('wv.message.getPromotionListByCategories');
Route::match(['GET', 'POST'], '/message/getSocialMedia', [BtSettingController::class, 'getSocialMedia'])->name('wv.message.getSocialMedia');

Route::match(['GET', 'POST'], '/provider/getWebsiteCategory', [BtProviderController::class, 'getWebsiteCategory'])->name('wv.provider.getWebsiteCategory');
Route::match(['GET', 'POST'], '/provider/getCategoriesByGroup', [BtProviderController::class, 'getCategoriesByGroup'])->name('wv.provider.getCategoriesByGroup');
Route::match(['GET', 'POST'], '/provider/getVendors', [BtProviderController::class, 'getVendors'])->name('wv.provider.getVendors');
Route::match(['GET', 'POST'], '/provider/getGameListByCategory', [BtProviderController::class, 'getGameListByCategory'])->name('wv.provider.getGameListByCategory');
Route::match(['GET', 'POST'], '/provider/getGameListByKeyWord', [BtProviderController::class, 'getGameListByKeyWord'])->name('wv.provider.getGameListByKeyWord');
Route::get('/provider/getGameListByGameFilter', [BtProviderController::class, 'getGameListByGameFilter'])->name('wv.provider.getGameListByGameFilter');
Route::match(['GET', 'POST'], '/provider/getGameUrl', [BtProviderController::class, 'getGameUrl'])->name('wv.provider.getGameUrl');
