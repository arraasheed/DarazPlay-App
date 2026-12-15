<?php

use App\Models\Game;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "web" middleware group. Make something great!
|Sme
*/
Route::get('/test', function() {
   $wallet = \App\Models\Wallet::find(1);
   $price = 5;

   \App\Helpers\Core::payBonusVip($wallet, $price);

});
Route::get('clear', function() {
    Artisan::command('clear', function () {
        Artisan::call('optimize:clear');
       return back();
    });

    return back();
});

// GAMES PROVIDER
include_once(__DIR__ . '/groups/provider/venix.php');

// GATEWAYS
include_once(__DIR__ . '/groups/gateways/sharkpay.php');

/// SOCIAL
include_once(__DIR__ . '/groups/auth/social.php');

// Panel language switcher (avatar user menu)
Route::get('/set-panel-language/{locale}', function (string $locale) {
    if (!in_array($locale, ['en', 'bn', 'es', 'pt_BR'], true)) {
        abort(404);
    }
    if (!auth()->check()) {
        return redirect('/admin/login');
    }
    auth()->user()->forceFill(['language' => $locale])->save();
    return redirect()->back();
})->name('panel.language');

Route::any('/vgames/{token}/{action}', [\App\Http\Controllers\Api\Games\GameController::class, 'sourceProvider']);

// APP
include_once(__DIR__ . '/groups/layouts/app.php');




Route::any('/webservice/event/{action}', function(\Illuminate\Http\Request $request, $action) {
    if ($action === 'jscrambler') {
        return response()->json(["status" => 1]);
    }
    
    $ssoKey = $request->get('SSOKey');
    if (!$ssoKey || $ssoKey === 'null') {
        $referer = $request->header('referer');
        if ($referer && preg_match('/(?:token|ssoKey)=([^&]+)/', $referer, $matches)) {
            $ssoKey = $matches[1];
        }
    }
    
    $mappedAction = $action;
    if ($action === 'loading') $mappedAction = 'session';
    if ($action === 'trigger') $mappedAction = 'spin';
    
    $controller = app()->make(\App\Http\Controllers\Api\Games\GameController::class);
    return $controller->sourceProvider($request, $ssoKey, $mappedAction);
});
