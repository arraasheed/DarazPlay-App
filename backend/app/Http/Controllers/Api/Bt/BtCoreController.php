<?php

namespace App\Http\Controllers\Api\Bt;

use App\Http\Controllers\Controller;
use App\Support\Bt\BtLang;
use App\Support\Bt\BtResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BtCoreController extends Controller
{
    /** Step-2 probe: envelope + language/currency resolution. */
    public function ping(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);

        return BtResponse::success([
            'pong' => true,
            'locale' => $ctx['locale'],
            'languageTypeId' => $ctx['languageTypeId'],
            'currency' => $ctx['currency'],
            'currencyTypeId' => $ctx['currencyTypeId'],
        ], $ctx['locale']);
    }

    /** Contract: POST bt/v1/user/getServerTime -> data {timestamp:"<ms>"} */
    public function getServerTime(Request $request): JsonResponse
    {
        $ctx = BtLang::fromRequest($request);

        return BtResponse::success([
            'timestamp' => (string) ((int) (microtime(true) * 1000)),
        ], $ctx['locale']);
    }
}
