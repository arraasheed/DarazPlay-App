<?php

namespace App\Http\Controllers\Api\Bt;

use App\Http\Controllers\Controller;
use App\Models\BtContent;
use App\Support\Bt\BtLang;
use App\Support\Bt\BtResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** bt/v1 setting endpoints backed by bt_contents payloads (step 4). */
class BtSettingController extends Controller
{
    private function content(Request $request, string $key): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);
        $data = BtContent::getData($key, $ctx['locale'], $ctx['currencyTypeId']);

        return BtResponse::success(BtResponse::rewriteCdn($data), $ctx['locale']);
    }

    public function getSiteSetting(Request $request): JsonResponse
    {
        return $this->content($request, 'site_setting');
    }

    public function getCurrencyMapping(Request $request): JsonResponse
    {
        return $this->content($request, 'currency_mapping');
    }

    public function getCustomerService(Request $request): JsonResponse
    {
        return $this->content($request, 'customer_service');
    }

    public function getSocialMedia(Request $request): JsonResponse
    {
        return $this->content($request, 'social_media');
    }

    public function getRegisterSetting(Request $request): JsonResponse
    {
        return $this->content($request, 'register_setting');
    }

    public function getSignUpSetting(Request $request): JsonResponse
    {
        return $this->content($request, 'sign_up_setting');
    }

    public function changeCurrencyLang(Request $request): JsonResponse
    {
        return $this->content($request, 'change_currency_lang');
    }
}
